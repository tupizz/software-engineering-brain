# ART-50 · Como a assistência de IA impacta a formação de habilidades de programação

> Um ensaio clínico randomizado com 52 engenheiros mostra que a assistência de IA reduziu em 17 pontos percentuais o domínio imediato de uma nova biblioteca Python sem ganho estatisticamente significativo de velocidade — e revela seis modos de uso que separam atrofia de compreensão profunda.

- **Autor / Organização:** Judy Hanwen Shen & Alex Tamkin (Societal Impacts team) · Anthropic
- **Publicado em:** 2026-01-29
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://www.anthropic.com/research/AI-assistance-coding-skills
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-ai-assistance-coding-skills
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/17 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times de engenharia que adotam ferramentas de IA agressivamente enfrentam uma questão empírica em aberto: a assistência de IA funciona como atalho tanto para velocidade quanto para aprendizado de ferramentas desconhecidas, ou a terceirização cognitiva (cognitive offloading) corrói silenciosamente as habilidades de depuração, leitura de código e domínio conceitual necessárias para supervisionar software gerado por IA?
- **Público-alvo:** Gerentes de engenharia, engenheiros staff/principal que desenham onboarding e normas de uso de IA, desenvolvedores júnior e plenos aprendendo novas stacks com IA e designers de produtos de IA para desenvolvedores.
- **Argumento central:** A assistência de IA ao aprender novas habilidades de programação gera uma penalidade significativa de domínio (-17 pontos percentuais em um quiz imediato, Cohen's d = 0,738, p = 0,01, com maior queda em depuração) sem aceleração estatisticamente significativa (~2 min mais rápido, p = 0,391) — porém o resultado não é inevitável: engenheiros que preservam o esforço cognitivo por meio de investigação conceitual, pedidos híbridos de código com explicação ou geração seguida de compreensão mantêm domínio >=65%, enquanto delegação, dependência progressiva e depuração iterativa via IA derrubam a compreensão para abaixo de 40%.
- **Progressão:** O relatório apresenta a tensão entre terceirização cognitiva e supervisão humana, detalha o ensaio randomizado em 4 etapas com a biblioteca Python Trio e sua avaliação em 4 eixos da educação em computação, traz os resultados quantitativos de velocidade versus nota no quiz, classifica seis modos comportamentais de interação a partir de gravações de tela anotadas e encerra com implicações organizacionais de supervisão, conciliação com o estudo anterior de 80% de produtividade da Anthropic, limitações metodológicas e o alerta de que ferramentas agênticas completas tendem a amplificar esses efeitos.

### Como Explicar para Humanos

Pense em aprender uma biblioteca nova como dirigir em uma cidade desconhecida. Ligar o piloto automático (delegação à IA) até faz você terminar a primeira tarefa dois minutos antes, mas você falha logo em seguida quando precisa explicar como as ruas se conectam — e, pior, não sabe reagir quando o GPS erra. Pedir ao copiloto para explicar o mapa enquanto você continua no volante (investigação conceitual ou geração seguida de compreensão) quase não custa tempo extra e garante capacidade real de depurar quando algo quebra.

### Como Operacionalizar em LLMs

Aplique esta pesquisa sempre que orientar desenvolvedores, estruturar onboarding de juniores ou projetar fluxos de código com IA em bibliotecas ou domínios desconhecidos: diferencie tarefas de execução em domínio já dominado (onde a IA pode acelerar trabalho familiar em até 80%) de tarefas de aquisição de habilidades (onde a terceirização causa queda de ~17 pontos no domínio, sobretudo em depuração). Afaste usuários de delegação pura, dependência progressiva e depuração iterativa via IA; incentive ativamente investigação conceitual, código híbrido com explicação, geração seguida de compreensão ou modos dedicados de aprendizagem/estudo, sempre respeitando as limitações do estudo (N=52, quiz imediato, agrupamento não causal e impacto esperado ainda maior em ferramentas agênticas).

## Princípios Centrais

- **A Forma de Usar IA Determina o Que Você Aprende:** A assistência de IA não destrói o aprendizado automaticamente; a terceirização cognitiva (delegação e depuração terceirizada) derruba o domínio para abaixo de 40%, enquanto fluxos voltados à compreensão sustentam domínio >=65%.
- **O Esforço Produtivo na Depuração Constrói Capacidade de Supervisão:** Encontrar e diagnosticar erros conceituais de forma independente — inclusive ficando dolorosamente travado — constrói exatamente a habilidade de depuração necessária para detectar código defeituoso gerado por IA em produção.
- **Separe Execução Familiar de Aquisição de Novas Habilidades:** A IA pode acelerar drasticamente tarefas em que o engenheiro já domina o assunto (até 80% em dados observacionais anteriores), mas frear o aprendizado e entregar ganho desprezível de velocidade ao aprender bibliotecas desconhecidas.
- **Otimize Fluxos de IA para Capacidade de Supervisão no Longo Prazo:** À medida que organizações aumentam a proporção de código escrito por IA frente ao código humano, pressionar apenas por velocidade sem salvaguardas de aprendizado ameaça corroer a expertise humana da qual a operação segura de IA depende.

---

## 1. Desenho do Ensaio Randomizado, Protocolo em Quatro Etapas e Avaliação Focada em Supervisão

- **Seção original:** Introduction, Study design, Evaluation design & Footnote 01
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-ai-assistance-coding-skills#study-and-evaluation-design

> **Em linguagem simples:** A Anthropic conduziu um ensaio clínico randomizado de 75 minutos com 52 desenvolvedores Python (em sua maioria juniores) aprendendo uma biblioteca assíncrona desconhecida (Trio), dando apenas ao grupo de tratamento um assistente de IA na barra lateral durante a tarefa de 35 minutos e avaliando todos depois, sem IA, nas habilidades exatas necessárias para supervisionar código gerado por IA.

### Teoria Completa e Raciocínio

O estudo (liderado por Judy Hanwen Shen e Alex Tamkin no time de Societal Impacts da Anthropic, arXiv:2601.20245) enfrenta uma tensão central da engenharia de software moderna: embora uma análise observacional anterior da Anthropic sobre dados do Claude.ai tenha encontrado aceleração de até 80% em algumas tarefas, pesquisas sobre terceirização cognitiva (cognitive offloading) mostram que a assistência de IA reduz o engajamento e o esforço mental. Na programação, isso gera um risco estrutural: mesmo com maior automação, humanos continuam precisando detectar falhas, orientar saídas e supervisionar IA em ambientes críticos. O ensaio randomizado investigou duas perguntas diretas: (1) com que rapidez desenvolvedores aprendem uma biblioteca Python nova com e sem IA, e (2) se o uso de IA reduz a compreensão do código recém-escrito.

Os pesquisadores recrutaram 52 engenheiros de software (em sua maioria juniores) com três critérios de elegibilidade: usar Python ao menos uma vez por semana há mais de um ano, ter ao menos alguma familiaridade com assistentes de código por IA e não conhecer a biblioteca Trio — voltada à programação assíncrona, habilidade frequentemente aprendida no ambiente profissional. A tarefa simulou aprender uma ferramenta nova por tutorial autodidata: cada participante recebeu descrição do problema, código inicial e uma explicação breve dos conceitos de Trio necessários em uma plataforma online de programação. No grupo de tratamento, um assistente de IA na barra lateral tinha acesso direto ao código do participante e podia produzir a solução correta a qualquer momento se solicitado. A Nota de Rodapé 01 destaca um ponto crucial: esse formato de barra lateral difere de produtos agênticos como o Claude Code, cujos impactos na formação de habilidades os autores esperam ser ainda mais acentuados.

Conforme detalhado no diagrama de desenho do estudo, a sessão seguiu quatro etapas cronometradas somando 75 minutos: (1) tarefa de aquecimento de 10 minutos (sem IA em ambos os grupos); (2) tarefa principal de Trio de 35 minutos implementando duas funcionalidades distintas (com assistência de IA no grupo de tratamento e sem IA no controle); (3) quiz pós-tarefa de 25 minutos (sem IA para todos); e (4) questionário pós-tarefa de 5 minutos (sem IA para todos). Embora os participantes soubessem antecipadamente que haveria um quiz, foram incentivados a trabalhar o mais rápido possível — espelhando a pressão real de prazo no trabalho.

Em vez de cobrar memorização mecânica de sintaxe, a avaliação de 25 minutos apoiou-se na literatura de educação em ciência da computação para medir quatro dimensões de domínio: Depuração (identificar e diagnosticar erros — essencial para perceber quando código de IA está incorreto e entender por que falha), Leitura de código (compreender o que o código faz para validar saídas de IA antes do deploy), Escrita de código (escrever ou escolher a abordagem correta, reconhecendo que sintaxe de baixo nível perde peso frente ao design de alto nível) e Compreensão conceitual (dominar os princípios da biblioteca para avaliar se o código gerado segue os padrões de design pretendidos). O teste concentrou maior peso em depuração, leitura de código e questões conceituais por serem os pilares mais críticos para supervisionar código gerado por IA.

### Princípio e Regra

- **Avalie Competência na Era da IA por Habilidades de Supervisão, Não por Decoreba de Sintaxe:** Meça a prontidão de engenheiros em bibliotecas novas usando avaliações sem IA com maior peso em depuração, leitura de código e invariantes conceituais da biblioteca, em vez de memorização de sintaxe ou mera velocidade de entrega. *(Um assistente de IA consegue produzir código funcional sob demanda, mascarando se o desenvolvedor sabe diagnosticar falhas, ler diffs com precisão ou identificar mau uso da biblioteca antes de incidentes em produção.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Liderado por Judy Hanwen Shen e Alex Tamkin (time Societal Impacts da Anthropic / Anthropic Safety Fellows Program; arXiv:2601.20245, 'How AI Impacts Skill Formation', publicado em 29/01/2026).
- 52 engenheiros de software (maioria juniores); usavam Python >=1×/semana há mais de 1 ano; alguma familiaridade com assistência de IA em código; sem conhecimento prévio de Trio (biblioteca Python de programação assíncrona).
- Linha do tempo em 4 etapas (Figura 1): 10 min de aquecimento (sem IA) -> 35 min de tarefa Trio implementando duas features (Tratamento: assistência de IA; Controle: sem IA) -> 25 min de quiz pós-tarefa (sem IA) -> 5 min de pesquisa pós-tarefa (sem IA).
- Participantes sabiam que haveria quiz, mas foram incentivados a trabalhar o mais rápido possível; plataforma oferecia enunciado, código inicial, resumo dos conceitos de Trio e (no tratamento) assistente de IA na barra lateral com acesso ao código capaz de gerar a solução correta a qualquer momento.
- Quatro eixos de avaliação da educação em computação: Depuração, Leitura de código, Escrita de código (sintaxe de baixo nível menos importante que design de alto nível) e Conceitual; avaliação priorizou depuração, leitura de código e problemas conceituais.
- Nota de rodapé 01: o formato de assistente lateral difere de produtos agênticos como o Claude Code; espera-se que os impactos de produtos agênticos na formação de habilidades sejam mais acentuados.

**O que inferimos para engenharia:**
- Como os participantes perderam domínio mesmo *sabendo* que fariam um quiz logo após a tarefa, a erosão real sob prazos cotidianos de sprint (onde não existe prova de compreensão) tende a ser ainda maior.
- A rubrica de avaliação em 4 eixos serve também como framework prático para entrevistas técnicas e checkpoints de onboarding de times que precisam verificar se desenvolvedores assistidos por IA realmente dominam a stack que colocam em produção.

*A rubrica de checkpoint de onboarding abaixo é uma adaptação original de engenharia baseada no desenho de avaliação em 4 eixos da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Checkpoint Sem IA de 25 Minutos para Onboarding em Nova Biblioteca

- **Cenário:** Um engenheiro backend júnior acabou de concluir seus dois primeiros PRs usando uma biblioteca assíncrona desconhecida (ex.: Trio, Tokio ou Effect-TS) com assistência de IA, e o tech lead quer validar se ele já consegue assumir depuração em plantão com segurança.
- **Implementação:** Conduza um walkthrough leve de 25 minutos sem IA modelado nos pesos da avaliação da Anthropic: 40% depuração de trechos quebrados, 30% leitura de fluxos desconhecidos, 20% invariantes conceituais e 10% desenho de abordagem em alto nível — pulando explicitamente decoreba de nomes de métodos.

```text
ONBOARDING OVERSIGHT CHECKPOINT (25 min, No AI, Open Docs Allowed)
------------------------------------------------------------------
[40% - Debugging]   Given a failing nursery/cancellation snippet,
                    identify why the exception is swallowed or leaked.
[30% - Code Read]   Trace execution order of 2 concurrent tasks and
                    predict exact state when task A raises mid-flight.
[20% - Conceptual]  Explain why structured concurrency forbids
                    orphaned background tasks vs. raw asyncio.create_task.
[10% - Design]      Outline the task-tree topology for a rate-limited
                    batch fetcher (pseudocode OK; exact syntax not graded).
Pass Bar: >=70% on Debugging + Conceptual before unassisted on-call ownership.
```

- **Resultado:** Expõe rapidamente se a assistência de IA construiu modelos mentais genuínos ou apenas familiaridade frágil de copiar e colar, permitindo mentoria direcionada antes de o engenheiro enfrentar um incidente real em produção.

### Como Aplicar Passo a Passo

1. Identifique bibliotecas críticas ou fundacionais na trilha de onboarding em que engenheiros precisarão assumir depuração e resposta a incidentes.
2. Desenhe checkpoints curtos sem IA com peso concentrado em depuração, leitura de código e princípios conceituais, evitando cobrança de decoreba sintática.
3. Desacople a pressão de tempo de entrega da barra de compreensão para que recém-contratados não troquem entendimento por dois minutos a menos.
4. Audite se o time utiliza ferramentas agênticas (ex.: Claude Code) em tickets de onboarding e reforce os checkpoints de compreensão conforme a Nota de Rodapé 01.

- **Onde usar:** Programas de onboarding de juniores, bootcamps de engenharia, adoção interna de bibliotecas críticas (runtimes assíncronos, ORMs, máquinas de estado) e avaliações internas do impacto de ferramentas de IA.
- **Quando evitar:** Scripts descartáveis pontuais ou domínios já familiares nos quais o engenheiro já demonstrou domínio independente de depuração.
- **Verificação:** Confirme que sua avaliação de onboarding mede depuração, leitura de código e invariantes conceituais sem acesso à IA e não trata um PR mergeado sozinho como prova de domínio da biblioteca.

### Trade-Offs

- **Checkpoints de domínio sem IA vs. onboarding baseado apenas em PRs entregues?** Checkpoints sem IA adicionam 25–30 minutos de mentoria estruturada por marco, mas impedem promover silenciosamente engenheiros que não conseguem depurar código gerado por IA durante incidentes reais.
- **Experimentos controlados com assistente lateral vs. testes de campo com IDEs agênticas?** O RCT com barra lateral da Anthropic isola causalidade de forma limpa em 75 minutos, mas subestima a terceirização cognitiva ainda mais intensa de agentes autônomos de código (como alerta a Nota 01); times devem monitorar fluxos agênticos reais ao longo do tempo.

### Erros Comuns e Anti-Padrões

- Medir progresso de onboarding apenas por velocidade de tickets ou quantidade de PRs mergeados quando juniores usam IA em bibliotecas desconhecidas.
- Avaliar engenheiros por memorização de sintaxe de API deixando de fora depuração e invariantes conceituais da biblioteca.

### Conexões no Cérebro

- **[extends] ai-engineering** (evaluate-ai-systems): Estende a avaliação de sistemas de IA além da acurácia do modelo para a retenção de habilidades humanas: avaliar um assistente de código exige medir depuração e compreensão pós-tarefa do humano, não só conclusão da tarefa.
- **[confirms] anthropic-parallel-c-compiler** (benchmark-limits-and-verification-risk): Conecta-se diretamente ao alerta de verificação do ART-01: se código autônomo ou assistido por IA ainda exige supervisão humana para correção e segurança, avaliações precisam priorizar depuração, leitura de código e domínio conceitual.

---

## 2. A Queda de 17 Pontos no Domínio, Velocidade Sem Significância e Custo de Interação com Prompts

- **Seção original:** Results & Qualitative analysis: Query Overhead and Error Exposure
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-ai-assistance-coding-skills#mastery-gap-and-interaction-overhead

> **Em linguagem simples:** Desenvolvedores com IA terminaram apenas cerca de dois minutos antes (sem significância estatística), mas tiraram 17 pontos percentuais a menos no quiz — com a maior queda em depuração — porque formular prompts consumiu até 30% do tempo disponível enquanto os blindava dos erros conceituais que realmente constroem a habilidade de depurar.

### Teoria Completa e Raciocínio

Os resultados quantitativos do ensaio randomizado com 52 engenheiros revelaram um trade-off assimétrico entre velocidade e aprendizado. No tempo de conclusão da tarefa, participantes com assistência de IA terminaram cerca de dois minutos mais rápido em média (~23 minutos com IA contra ~25 minutos sem IA na Figura 2), mas a diferença não atingiu significância estatística (p = 0,391, com barras de erro amplamente sobrepostas). No quiz pós-tarefa cobrindo conceitos de Trio usados poucos minutos antes, porém, a diferença foi grande e estatisticamente significativa: o grupo com IA obteve média de 50% frente a 67% no grupo que programou manualmente — um déficit de 17 pontos percentuais equivalente a quase dois conceitos escolares (Cohen's d = 0,738, p = 0,01; a Figura 2 marca a diferença com p = 0,010*).

Ao desagregar o desempenho no quiz, a maior lacuna entre os grupos com e sem IA apareceu nas questões de depuração. Isso desmonta diretamente a suposição otimista de que desenvolvedores podem terceirizar a escrita do código para a IA mantendo intacta a capacidade de inspecioná-lo e corrigi-lo. Perceber quando o código está errado e diagnosticar por que ele falha mostrou-se a habilidade mais vulnerável sob assistência de IA.

A anotação manual das gravações de tela dos participantes — medindo tempo gasto escrevendo prompts, tipos de perguntas feitas, tipos de erros cometidos e tempo em codificação ativa — revelou dois mecanismos concretos que explicam tanto o ganho modesto de velocidade quanto o déficit em depuração. Primeiro, interagir com um assistente de IA em uma biblioteca desconhecida impôs um custo oculto expressivo: vários participantes gastaram até 11 minutos (30% da janela total de 35 minutos) escrevendo até 15 prompts. Em vez de avançar sem atrito, iniciantes consumiram tempo relevante tentando traduzir modelos mentais incompletos em perguntas. Os autores observam que a IA tende a gerar ganhos estatisticamente significativos de produtividade sobretudo em tarefas repetitivas ou já familiares.

Segundo, participantes do grupo controle sem IA enfrentaram, sem surpresa, mais erros durante a implementação — tanto erros de sintaxe quanto erros nos conceitos centrais do Trio, sendo que estes últimos correspondiam diretamente aos tópicos cobrados na avaliação. A hipótese mecanística dos autores é que encontrar e resolver de forma independente esses erros conceituais de Trio exigiu esforço cognitivo ativo que construiu o domínio superior de depuração do grupo controle, enquanto desenvolvedores assistidos por IA que pularam esses erros nunca consolidaram esses modelos mentais diagnósticos.

### Princípio e Regra

- **Não Troque Exposição Diagnóstica a Erros por Ganhos Ilusórios de Velocidade:** Em bibliotecas ou arquiteturas desconhecidas, preserve a resolução prática e direta de falhas em vez de queimar 20% a 30% do tempo escrevendo prompts para a IA contornar cada erro de compilação ou execução. *(Em domínios novos, o atrito de formular prompts consome quase todo o ganho esperado de tempo enquanto elimina os ciclos de resolução de erros conceituais que formam habilidade real de depuração.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Velocidade: grupo com IA terminou ~2 minutos antes em média (~23 min vs. ~25 min na Figura 2, p = 0,391), SEM significância estatística.
- Domínio: grupo com IA obteve média de 50% no quiz vs. 67% no grupo manual (17 pontos percentuais abaixo, quase dois conceitos escolares; Cohen's d = 0,738, p = 0,01; Figura 2 exibe ~50% vs. ~65,5%, p = 0,010*).
- A maior lacuna de pontuação entre os grupos com e sem IA ocorreu nas questões de depuração.
- A anotação de gravações de tela mediu tempo formulando prompts, tipos de perguntas, tipos de erros e tempo programando ativamente: vários participantes gastaram até 11 minutos (30% dos 35 minutos totais) escrevendo até 15 prompts.
- Os autores esperam que a IA aumente a produtividade de forma significativa sobretudo em tarefas repetitivas ou familiares.
- O grupo sem IA encontrou mais erros de sintaxe e erros conceituais de Trio (ligados diretamente aos tópicos do quiz); os autores levantam a hipótese de que resolver erros de Trio de forma independente fortaleceu suas habilidades de depuração.

**O que inferimos para engenharia:**
- Um tamanho de efeito grande (Cohen's d = 0,738) em uma única tarefa de 35 minutos sinaliza que mesmo episódios breves de terceirização cognitiva produzem perdas mensuráveis de aprendizado — sugerindo risco cumulativo ao longo de meses de onboarding júnior.
- Monitorar o 'atrito de loop de prompt' (quanto tempo o engenheiro gasta reescrevendo prompts numa ferramenta nova versus ler a documentação primária e rodar reproduções mínimas) é uma heurística pessoal útil para notar quando a IA está prejudicando velocidade e aprendizado ao mesmo tempo.

*A regra de triagem independente de 10 minutos abaixo é um hábito original de engenharia criado para capturar o benefício de aprendizado por resolução de erros do grupo controle sem abandonar a IA por completo.*

### Exemplo Prático (Exemplo Criado para Ensino): Regra de Triagem Diagnóstica de 10 Minutos Antes de Pedir Correção à IA

- **Cenário:** Enquanto aprende um novo framework assíncrono (como Trio), seu teste falha com uma exceção de cancelamento ou nursery. Seu reflexo imediato é colar o traceback na barra lateral da IA e pedir para ela consertar o arquivo.
- **Implementação:** Dedique 5 a 10 minutos lendo o traceback, inspecionando o contrato da primitiva da biblioteca e formulando uma hipótese explícita antes de consultar a IA — e, se perguntar à IA, pergunte sobre o mecanismo conceitual em vez de colar o código pedindo um patch cego.

```text
ERROR-EXPOSURE LEARNING PROTOCOL (New Library / Unfamiliar Domain)
1. HIT ERROR      -> Pause; do NOT paste traceback into AI for a fix yet.
2. READ & HYPOTH  -> Read stack trace + official doc signature (5-10 min).
                     Write 1 sentence: "I think this fails because ___."
3. MINIMAL PROBE  -> Run 1 small edit/assertion to test your hypothesis.
4. CONCEPTUAL ASK -> Only if still stuck, ask AI:
                     "Explain how Trio propagates cancellation inside a nursery;
                      do NOT rewrite my function yet."
5. LOG PATTERN    -> Note the root cause in 2 lines so you recognize it next time.
```

- **Resultado:** Preserva a exposição de alto valor a erros conceituais que deu ao grupo controle da Anthropic uma vantagem de 17 pontos de domínio, evitando espirais improdutivas de 11 minutos escrevendo prompts.

### Como Aplicar Passo a Passo

1. Faça um time-box de depuração independente (5–10 minutos) sempre que encontrar um erro conceitual em uma biblioteca que ainda está aprendendo.
2. Separe ruído de sintaxe de erros conceituais: consulte sintaxe livremente, mas diagnostique primeiro a semântica da biblioteca e falhas em tempo de execução por conta própria.
3. Observe o acúmulo de overhead de prompts: se já enviou mais de 5 prompts tentando forçar a IA a resolver um bug, pare de gerar prompts e inspecione a documentação ou o debugger diretamente.
4. Reserve aceleração pura por IA para boilerplate repetitivo ou domínios nos quais você já passa na barra de depuração sem ajuda.

- **Onde usar:** Aprendizado de novas linguagens, runtimes de concorrência, frameworks distribuídos, motores de consulta ou módulos centrais desconhecidos na base do time.
- **Quando evitar:** Incidentes SEV-1 ativos em produção nos quais a mitigação imediata sob supervisão sênior tem prioridade absoluta sobre aprendizado individual (faça o aprofundamento no pós-incidente).
- **Verificação:** Depois de corrigir um bug numa biblioteca nova, verifique se você consegue explicar o mecanismo exato da falha e reproduzir um caso mínimo falhando do zero sem reabrir o chat da IA.

### Trade-Offs

- **Enfrentar bugs conceituais de forma independente vs. colar o erro na IA imediatamente?** O diagnóstico independente parece mais lento e frustrante no momento, mas o RCT mostra que a IA economizou apenas ~2 minutos sem significância estatística ao custo de 17 pontos no quiz — sobretudo em depuração.
- **Iteração pesada de prompts (até 15 consultas) vs. ler documentação primária concisa primeiro?** Gastar 30% do tempo da tarefa escrevendo prompts sem modelo mental entrega progresso lento e baixa retenção; ler os conceitos centrais antes torna qualquer consulta posterior à IA muito mais precisa.

### Erros Comuns e Anti-Padrões

- Copiar e colar todo stack trace direto no assistente de IA até os testes ficarem verdes, pulando qualquer diagnóstico do motivo da falha.
- Assumir que a IA é automaticamente mais rápida em ferramentas desconhecidas ignorando o imposto de 20% a 30% do tempo gasto escrevendo e refinando prompts.

### Conexões no Cérebro

- **[confirms] legacy-code** (understanding-unfamiliar-code): Confirma o princípio de Feathers de que compreender código desconhecido exige interação exploratória ativa e investigação de falhas — consumir respostas prontas passivamente nunca constrói fluência diagnóstica.
- **[confirms] pragmatic-programmer** (while-you-are-coding): Confirma 'Não Programe por Coincidência' (PRAG Cap. 7): aceitar patches de IA sem entender por que o erro sumiu é programar por coincidência em alta velocidade.

---

## 3. Seis Modos de Uso da IA: Separando Terceirização Cognitiva (<40%) de Fluxos de Compreensão (>=65%)

- **Seção original:** Qualitative analysis: AI interaction modes
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-ai-assistance-coding-skills#ai-interaction-modes-taxonomy

> **Em linguagem simples:** Usar IA não garantiu nota baixa no quiz: a anotação das gravações de tela revelou dois grupos comportamentais bem separados — três modos de terceirização com média entre 24% e 39% contra três modos focados em compreensão com média entre 65% e 86%, sendo que a Investigação Conceitual quase empatou em velocidade com a delegação pura entregando quase o dobro de domínio.

### Teoria Completa e Raciocínio

O achado mais acionável do estudo da Anthropic é que o grupo de tratamento não foi prejudicado de forma uniforme — o modo como cada participante interagiu com o assistente separou alto e baixo aprendizado por uma amplitude de 62 pontos percentuais (de 24% a 86%). Codificando gravações de tela dos participantes do grupo com IA (n = 24 classificados em seis modos), os pesquisadores dividiram os comportamentos em dois blocos distintos: padrões de baixa pontuação abaixo de 40% (marcados por terceirização cognitiva e pouco pensamento independente) e padrões de alta pontuação iguais ou superiores a 65% (combinando IA com compreensão ativa).

Os três modos de baixa pontuação (<40% de média no quiz) expõem dinâmicas de falha distintas: (1) Delegação à IA (n = 4; 19,5 min, 39% no quiz) — participantes dependeram totalmente da IA para escrever o código e concluir a tarefa; foram os mais rápidos no geral e encontraram poucos ou nenhum erro, trocando quase toda a retenção conceitual por velocidade. (2) Dependência progressiva da IA (n = 4; 22 min, 35% no quiz) — começaram fazendo uma ou duas perguntas, mas logo delegaram toda a escrita de código ao assistente; tiraram nota baixa sobretudo por não dominarem nenhum conceito da segunda tarefa de Trio. (3) Depuração iterativa via IA (n = 4; 31 min, 24% no quiz) — o pior quadrante de todos: apoiaram-se na IA para depurar ou verificar o código, enviando mais perguntas para o assistente resolver os problemas em vez de esclarecer seu próprio entendimento, terminando como o grupo mais lento e de pior nota.

Os três modos de alta pontuação (>=65% de média no quiz) mostram que é perfeitamente possível usar IA com produtividade sem sacrificar domínio: (4) Geração seguida de compreensão (n = 2; 24 min, 86% no quiz) — geraram o código primeiro, copiaram/colaram manualmente e, depois, fizeram perguntas de acompanhamento para checar e aprofundar o entendimento; curiosamente, o início do fluxo era quase idêntico à delegação pura, mas adicionar a etapa de compreensão elevou o domínio de 39% para 86%. (5) Código híbrido com explicação (n = 3; 24 min, 68% no quiz) — formularam prompts híbridos pedindo geração de código junto com explicações do código gerado; ler e assimilar as explicações custou um pouco mais de tempo, mas elevou claramente a compreensão. (6) Investigação conceitual (n = 7; 22 min, 65% no quiz) — fizeram apenas perguntas conceituais e escreveram o código usando o entendimento adquirido; enfrentaram muitos erros e os resolveram sozinhos, atingindo o menor tempo entre os modos de alta pontuação e o segundo melhor tempo geral, atrás apenas da delegação pura.

A Anthropic inclui uma ressalva metodológica essencial: essa análise qualitativa não estabelece nexo causal entre modo de interação e nota no quiz (pois os participantes escolheram seus próprios comportamentos e os subgrupos são pequenos, n = 2 a 7). Ainda assim, os padrões identificam comportamentos concretos e ensináveis fortemente associados à formação ou atrofia de habilidades — e demonstram que a 'Depuração iterativa via IA' é uma armadilha dupla, perdendo tanto em velocidade (31 min) quanto em aprendizado (24%).

### Princípio e Regra

- **Feche Toda Geração de Código por IA com Compreensão Ativa, ou Mantenha os Prompts Conceituais:** Em domínios desconhecidos, restrinja as interações com IA a Investigação Conceitual, Código Híbrido com Explicação ou Geração Seguida de Compreensão — e proíba delegação cega, rendição progressiva no meio da tarefa e loops de depuração iterativa via IA. *(A investigação conceitual alcança quase a mesma velocidade da delegação (22 min vs. 19,5 min) com 65% contra 39% de domínio, enquanto a depuração iterativa via IA entrega o pior dos dois mundos (31 min, 24%).)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Grupo de baixa pontuação (<40% média no quiz, alta dependência, terceirização cognitiva): Delegação à IA (n=4; 19,5 min, 39%, mais rápido no geral, poucos ou nenhum erro); Dependência progressiva da IA (n=4; 22 min, 35%, começou com 1–2 perguntas e depois delegou todo o código, não dominou conceitos da Tarefa 2); Depuração iterativa via IA (n=4; 31 min, 24%, usou IA para depurar/verificar e resolver problemas em vez de esclarecer entendimento, mais lento e menor nota).
- Grupo de alta pontuação (>=65% média no quiz, geração + perguntas conceituais): Geração seguida de compreensão (n=2; 24 min, 86%, gerou e copiou/colou código e depois fez perguntas de acompanhamento; quase igual à delegação, exceto por checar o próprio entendimento); Código híbrido com explicação (n=3; 24 min, 68%, pediu código mais explicações; ler explicações consumiu mais tempo mas ajudou a compreensão); Investigação conceitual (n=7; 22 min, 65%, apenas perguntas conceituais, enfrentou e resolveu muitos erros sozinho, modo mais rápido entre os de alta pontuação e 2º mais rápido no geral após delegação).
- Ressalva explícita: a análise qualitativa NÃO estabelece nexo causal entre padrões de interação e resultados de aprendizado, apenas aponta comportamentos associados a desfechos diferentes.

**O que inferimos para engenharia:**
- A dependência progressiva da IA é especialmente insidiosa em sprints com múltiplas subtarefas: o engenheiro começa a feature nova com disciplina na etapa 1, sente fadiga ou pressão de prazo na etapa 2 e escorrega silenciosamente para a delegação total.
- Como Geração seguida de compreensão e Delegação pura diferem principalmente por uma única etapa deliberada de interrogação pós-geração, adicionar um passo obrigatório de 'explicar de volta' ou um checklist de autorrevisão no PR é uma alavanca comportamental de baixíssimo atrito.

*O guia de padrões de prompt abaixo é uma referência original para desenvolvedores traduzindo os três modos de alta pontuação da Anthropic em templates concretos de prompt.*

### Exemplo Prático (Exemplo Criado para Ensino): Três Padrões de Prompt de Alto Domínio vs. Três Armadilhas de Terceirização

- **Cenário:** Você está implementando duas novas funcionalidades em uma biblioteca de concorrência desconhecida sob prazo apertado de sprint e quer velocidade próxima à delegação sem cair na armadilha de <40% de compreensão.
- **Implementação:** Adote Investigação Conceitual (perfil 22m / 65%) como padrão para a arquitetura central, use Código Híbrido com Explicação para idiomas desconhecidos e, sempre que gerar código, feche com uma interrogação obrigatória de Geração Seguida de Compreensão.

```text
# MODE A: Conceptual Inquiry (Fastest high-mastery mode: ~22m, 65%)
"Explain how Trio nurseries handle sibling task cancellation when one
 child raises an exception. Give conceptual rules only—no full solution."

# MODE B: Hybrid Code-Explanation (~24m, 68%)
"Show a minimal Trio example cancelling a worker after a timeout, AND
 annotate each line explaining why `move_on_after` behaves differently
 from `fail_after`."

# MODE C: Generation-then-Comprehension (~24m, 86%)
[After adopting generated snippet]
"Walk me through 2 failure edge cases in this snippet and quiz me on
 what breaks if we remove the `async with` nursery block."

# FORBIDDEN TRAPS (<40% mastery):
- AI Delegation: "Write both Trio features in full so I can paste them."
- Progressive Reliance: Doing Feature 1 carefully, then delegating Feature 2.
- Iterative AI Debugging (31m, 24%): Repeatedly pasting errors saying "still broken, fix it."
```

- **Resultado:** Mantém o tempo de entrega competitivo enquanto preserva os modelos mentais necessários para depurar, estender e revisar a biblioteca sem muletas de IA.

### Como Aplicar Passo a Passo

1. Escolha Investigação Conceitual como modo padrão ao iniciar qualquer biblioteca ou subsistema desconhecido: pergunte sobre modelos mentais e invariantes, escreva o código você mesmo e resolva erros de forma independente.
2. Se gerar código com IA (Híbrido ou Geração seguida de compreensão), faça uma pausa antes de avançar para perguntar 'por quê' e 'o que quebra se' até conseguir explicar cada fluxo de controle.
3. Fique atento especialmente à Dependência Progressiva da IA na segunda metade da tarefa (fadiga da Tarefa 2): resista a trocar o modo de aprendizado por delegação cega quando o prazo apertar.
4. Interrompa imediatamente a Depuração Iterativa via IA: após duas tentativas falhas da IA de consertar o mesmo bug, encerre o loop de patches, leia o erro e a documentação diretamente e faça apenas perguntas conceituais.

- **Onde usar:** Sessões diárias de programação assistida por IA, coaching de pair-programming, mentoria de desenvolvedores juniores e configuração de system prompts customizados para times de engenharia.
- **Quando evitar:** Boilerplate rotineiro e já dominado (ex.: gerar DTOs repetitivos ou scripts de migração em uma stack que você já depura há anos) onde aquisição de habilidade não é um objetivo.
- **Verificação:** Inspecione suas últimas 5 conversas com IA em uma ferramenta desconhecida: confirme zero ocorrências de loops de 'conserte esse erro para mim' e verifique se todo bloco gerado teve perguntas de acompanhamento para compreensão.

### Trade-Offs

- **Delegação à IA (19,5 min, 39%) vs. Investigação Conceitual (22 min, 65%)?** A delegação à IA economiza cerca de 2,5 minutos em uma tarefa curta ao custo de um colapso de 26 pontos no domínio — uma troca péssima sempre que o engenheiro precisar manter, revisar ou depurar o sistema depois.
- **Geração Seguida de Compreensão (24 min, 86%) vs. Investigação Conceitual (22 min, 65%)?** Geração seguida de compreensão teve a nota mais alta nesse subgrupo pequeno (n=2) e oferece um exemplo concreto para dissecar, mas exige forte disciplina para não escorregar para delegação pura; já a investigação conceitual (n=7) força naturalmente a depuração prática de erros.

### Erros Comuns e Anti-Padrões

- Depuração iterativa via IA: devolver repetidamente erros de compilação/execução ao assistente esperando que ele remende o código — o modo mais lento (31 min) e de menor aprendizado (24%) observado.
- Dependência progressiva da IA: manter rigor na primeira funcionalidade de uma tarefa e delegar silenciosamente a segunda quando bate a fadiga ou a pressão de prazo.

### Conexões no Cérebro

- **[updates] pragmatic-programmer** (a-pragmatic-philosophy): Operacionaliza 'Invista Regularmente no Seu Portfólio de Conhecimento' para a era da IA ao definir modos exatos de interação que acumulam conhecimento de engenharia em vez de esvaziá-lo.
- **[extends] ai-engineering** (prompt-engineering): Estende a engenharia de prompts além de otimizar a qualidade da saída do modelo para otimizar o aprendizado humano: a estrutura do prompt (conceitual vs. híbrido vs. delegação) molda diretamente a retenção cognitiva do usuário.

---

## 4. O Paradoxo da Supervisão, Conciliação dos 80% de Produtividade, Limites do Estudo e o Horizonte Agêntico

- **Seção original:** Conclusion & Footnotes
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-ai-assistance-coding-skills#oversight-paradox-reconciliation-and-limits

> **Em linguagem simples:** Empresas que impõem adoção agressiva de IA enfrentam um paradoxo estrutural: o volume crescente de código gerado por IA exige supervisão humana mais forte, mas o uso sem critério atrofia as habilidades de validação dos juniores — e conciliar este estudo com o ganho de 80% da Anthropic sugere que a IA acelera habilidades já dominadas enquanto atrapalha a aquisição de novas, um efeito provavelmente amplificado por ferramentas agênticas.

### Teoria Completa e Raciocínio

A conclusão da Anthropic identifica uma armadilha organizacional crítica conforme empresas migram para uma proporção cada vez maior de código escrito por IA frente ao código humano: o paradoxo da supervisão. Sob pressão de prazos e metas organizacionais, desenvolvedores juniores tendem naturalmente a delegar tarefas à IA o mais rápido possível. Embora pareça produtivo localmente, isso atrofia exatamente as habilidades — sobretudo depuração — necessárias para validar código escrito por IA e supervisionar sistemas automatizados com segurança. Ganhos de produtividade de curto prazo correm assim o risco de canibalizar a expertise humana de longo prazo da qual a operação segura de IA depende.

Tanto gestores quanto engenheiros individuais dispõem de alavancas concretas contra essa erosão. Gestores precisam implantar ferramentas de IA de forma intencional em escala — projetando fluxos, normas de revisão e sistemas de onboarding que garantam aprendizado contínuo no trabalho para preservar supervisão real. Para profissionais iniciantes em engenharia de software ou outras áreas, o estudo fornece evidência em favor do desenvolvimento intencional de habilidades: esforço cognitivo — e até ficar dolorosamente travado — é provavelmente essencial para construir domínio. Criadores de ferramentas também têm papel central: grandes plataformas de LLM já oferecem modos dedicados de aprendizagem, como o modo Learning and Explanatory do Claude Code e o ChatGPT Study Mode, desenhados para estimular compreensão em vez de simples entrega pronta.

De forma crucial, os autores conciliam uma contradição aparente com sua própria pesquisa anterior. Um estudo observacional prévio da Anthropic com dados do Claude.ai encontrou redução de até 80% no tempo de conclusão de certas tarefas, parecendo colidir com a diferença não significativa de ~2 minutos deste RCT. A explicação está nas perguntas e métodos diferentes: o estudo observacional mediu produtividade em tarefas nas quais os participantes já tinham as habilidades necessárias, enquanto este RCT examinou o que acontece ao aprender algo novo. Ambas as conclusões podem coexistir — a IA pode acelerar fortemente habilidades já maduras enquanto dificulta a aquisição de novas, embora mais pesquisa seja necessária para mapear essa fronteira.

Por fim, os autores delimitam com transparência as fronteiras metodológicas do estudo e apontam a próxima fronteira. A amostra foi relativamente pequena (N = 52) e a avaliação mediu compreensão imediata logo após a sessão de 35 minutos — deixando em aberto se a nota imediata prevê desenvolvimento de habilidades no longo prazo. Questões abertas incluem efeitos da IA em tarefas fora da programação, se o efeito se dissipa longitudinalmente conforme o engenheiro ganha fluência e se a assistência de IA difere da assistência humana durante o aprendizado. Somado ao alerta da Nota de Rodapé 01 de que produtos agênticos como o Claude Code tendem a ter impactos ainda mais acentuados na formação de habilidades do que um assistente lateral, o estudo atua como alerta inicial, não veredito definitivo.

### Princípio e Regra

- **Ajuste a Autonomia da IA ao Domínio Humano Verificado, Não Apenas à Urgência da Sprint:** Aplique aceleração de alta autonomia com IA onde os engenheiros já possuem domínio comprovado de depuração, e exija modos centrados em compreensão (Learning/Explanatory, Study Mode ou Investigação Conceitual) sempre que juniores ou engenheiros em transição estiverem formando novas habilidades. *(Conciliar a aceleração de 80% em tarefas familiares com a perda de 17 pontos ao aprender habilidades novas mostra que a autonomia da IA só escala de forma sustentável sobre uma base real de supervisão humana.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Restrições de tempo e pressões organizacionais podem empurrar desenvolvedores juniores para delegação rápida à IA ao custo da formação de habilidades — especialmente depuração.
- Paradoxo da supervisão: conforme empresas aumentam a razão de código escrito por IA versus humanos, ganhos de produtividade podem minar as habilidades de validação necessárias para supervisionar código de IA caso a formação de juniores seja atrofiada.
- Gestores devem implantar IA de forma intencional com sistemas/escolhas de design que garantam aprendizado contínuo para supervisão efetiva.
- Esforço cognitivo — e até ficar dolorosamente travado — é provavelmente importante para consolidar domínio; cita modos dedicados de aprendizagem: modo Learning and Explanatory do Claude Code e ChatGPT Study Mode.
- Concilia estudo observacional anterior (redução de 80% no tempo em tarefas em que os participantes já tinham as habilidades relevantes) vs. este RCT (aprender algo novo): a IA pode acelerar habilidades maduras enquanto atrapalha a aquisição de novas.
- Limitações e perguntas em aberto: amostra relativamente pequena, compreensão imediata pós-tarefa vs. retenção longitudinal não verificada, tarefas fora da programação, se o efeito se dissipa ao longo do tempo com fluência e comparação entre assistência de IA e assistência humana no aprendizado.
- Nota de rodapé 01: espera-se que produtos agênticos de código como o Claude Code tenham impactos mais pronunciados na formação de habilidades do que o assistente de barra lateral estudado.

**O que inferimos para engenharia:**
- Organizações que avaliam juniores exclusivamente por story points inflados por IA criam um incentivo perverso que esvazia silenciosamente seu futuro pipeline de engenheiros seniores.
- Uma política de IA em duas faixas — marcando tickets como 'Executar (Stack Dominada -> aceleração agêntica total)' vs. 'Aprender (Stack/Subsistema Novo -> modo Learning/Explanatory + checagem de depuração sem IA)' — traduz o achado duplo da Anthropic diretamente para a gestão diária de engenharia.

*A matriz de política de IA em duas faixas (Executar vs. Aprender) abaixo é um template original de gestão de engenharia sintetizando o paradoxo da supervisão e a conciliação dos 80% de velocidade.*

### Exemplo Prático (Exemplo Criado para Ensino): Política de IA em Duas Faixas para Times: Modo Execução vs. Modo Formação

- **Cenário:** Um diretor de engenharia quer que seniores capturem a aceleração de ~80% em migrações familiares usando ferramentas agênticas (como Claude Code), sem deixar juniores em onboarding perderem domínio de depuração nos serviços centrais.
- **Implementação:** Classifique cada tarefa em um eixo binário simples — o engenheiro alocado já passou por um checkpoint de depuração sem IA nesse subsistema? — e ajuste o modo da ferramenta de IA e o critério de revisão de PR de acordo.

```text
TEAM AI OPERATING POLICY (Two-Tier Routing)
========================================================================
TIER 1: EXECUTE MODE (Engineer has verified mastery in stack/subsystem)
  - Goal       : Maximize throughput (capture familiar-task speedup)
  - AI Tooling : Full agentic coding (e.g., Claude Code standard mode)
  - PR Gate    : Automated tests + standard peer code review

TIER 2: LEARN MODE (Junior / new library / first 2 sprints in service)
  - Goal       : Build debugging, code-reading & conceptual oversight
  - AI Tooling : Claude Code Learning/Explanatory mode or ChatGPT Study Mode
                 (Conceptual Inquiry / Hybrid Explanation / Gen-then-Comp)
  - Guardrail  : Ban multi-turn 'fix this error' iterative AI debugging;
                 protect 10-min independent struggle before conceptual hints.
  - PR Gate    : Author explains 2 failure modes & library invariants live
                 or in PR description without copying AI output verbatim.
```

- **Resultado:** Captura ganhos de produtividade da IA em domínios maduros enquanto constrói sistematicamente a expertise de depuração necessária para supervisão humana de longo prazo em bases com alto volume de código gerado por IA.

### Como Aplicar Passo a Passo

1. Audite onde os engenheiros do time estão executando trabalho familiar versus adquirindo novas habilidades e pare de aplicar métricas idênticas de velocidade pura aos dois casos.
2. Habilite e normalize modos dedicados de aprendizagem (ex.: modo Learning and Explanatory do Claude Code, ChatGPT Study Mode) em trilhas de onboarding e ramp-up de novas tecnologias.
3. Ajuste expectativas de desempenho júnior e rubricas de revisão de PR para recompensar explicações diagnósticas e precisão conceitual — não apenas volume bruto de commits gerados por IA.
4. Monitore a independência longitudinal em depuração (ex.: qualidade da triagem em plantão, taxa de captura de bugs em code review) conforme o time adota ferramentas agênticas completas, considerando a expectativa da Nota 01 de efeitos amplificados.

- **Onde usar:** Políticas de adoção de IA na liderança de engenharia, desenho de trilhas de carreira, programas de juniores/estágio e times de Developer Experience configurando ferramentas de IA em toda a organização.
- **Quando evitar:** Evite transformar salvaguardas de formação de habilidades em proibição total de ferramentas de IA — o RCT prova que a IA combinada com modos focados em compreensão preserva o domínio mantendo os engenheiros eficazes.
- **Verificação:** Verifique se as diretrizes de IA do time distinguem explicitamente execução familiar de onboarding em novas habilidades, especificam modos focados em compreensão e medem capacidade de supervisão e depuração — não apenas vazão de PRs.

### Trade-Offs

- **Maximizar velocidade júnior de PR no curto prazo vs. proteger o pipeline futuro de supervisão sênior?** Otimizar estritamente para velocidade de tickets no curto prazo empurra iniciantes para a delegação, esvaziando a competência de depuração de que a empresa precisará desesperadamente conforme sobe a fatia de código gerado por IA.
- **Adotar modos Learning/Explanatory hoje vs. aguardar estudos longitudinais?** Embora a Anthropic aponte com franqueza o N pequeno (52) e a medição em quiz imediato, ajustar fluxos de onboarding para modos focados em compreensão tem custo quase zero (22–24 min vs. 19,5 min) e protege contra atrofia severa sob ferramentas agênticas.

### Erros Comuns e Anti-Padrões

- Citar a métrica de 80% de aceleração em tarefas familiares para impor delegação agêntica agressiva a engenheiros juniores em onboarding de sistemas desconhecidos.
- Tratar 'ficar travado' durante o aprendizado como desperdício puro a ser eliminado instantaneamente pela IA, em vez de um mecanismo essencial para construir intuição de depuração.

### Conexões no Cérebro

- **[updates] fundamentos-arq** (making-teams-effective): Atualiza o Cap. 24 de FSA2 sobre times eficazes ao introduzir governança de formação de habilidades na era da IA: normas do time precisam proteger ativamente o crescimento em depuração e supervisão sob pressão de entrega.
- **[updates] ai-engineering** (ai-architecture-user-feedback): Atualiza o Cap. 10 de AIE sobre UX de IA e feedback do usuário: interfaces de produto (barra lateral padrão geradora de código vs. modos Learning/Explanatory e Study) direcionam fortemente se o usuário terceiriza o pensamento ou constrói domínio.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Study Design Diagram) — Linha do Tempo do Ensaio Randomizado em Quatro Etapas (75 Minutos no Total)

- **O que mostra:** Um pipeline experimental sequencial em quatro etapas comparando os grupos de Tratamento e Controle ao longo de 10 minutos de aquecimento, 35 minutos de tarefa Trio assíncrona, 25 minutos de quiz pós-tarefa e 5 minutos de questionário — isolando a assistência de IA estritamente ao grupo de Tratamento na Etapa 2.
- **Como ler:** Leia da esquerda para a direita na linha do tempo de 75 minutos e compare as duas linhas verticalmente: ambos os grupos operam identicamente sem IA no aquecimento, no quiz e no questionário, garantindo que a diferença no domínio pós-tarefa isole o efeito causal da assistência de IA durante a tarefa de 35 minutos em Trio.
- **Insight central:** Ao remover a IA estritamente na avaliação de 25 minutos (focada em depuração, leitura de código e domínio conceitual), o protocolo mede habilidade genuinamente internalizada, não entrega escorada na IA.

```text
STAGE 1 (10 min)         STAGE 2 (35 min)         STAGE 3 (25 min)         STAGE 4 (5 min)
Warm-up coding task  --> Trio task (2 features) --> Post-task quiz       --> Post-task survey
+-------------------+    +---------------------+    +-------------------+    +-------------------+
| Treatment: No AI  | -> | Treatment: [AI ON]  | -> | Treatment: No AI  | -> | Treatment: No AI  |
|                   |    | (sidebar assistant) |    | (debug/read/conc) |    |                   |
+-------------------+    +---------------------+    +-------------------+    +-------------------+
| Control:   No AI  | -> | Control:   No AI    | -> | Control:   No AI  | -> | Control:   No AI  |
|                   |    | (hand-coding Trio)  |    | (debug/read/conc) |    |                   |
+-------------------+    +---------------------+    +-------------------+    +-------------------+
N = 52 mostly junior Python engineers (>1 yr weekly Python, AI-familiar, unfamiliar with Trio)
```

### Figure 2 (Inspected Two-Part Results & Usage Modes Chart) — Efeitos do Tratamento (Velocidade vs. Nota no Quiz) e Seis Modos de Uso da IA

- **O que mostra:** Painel esquerdo: gráficos de ponto e barras de erro mostrando economia de tempo sem significância (~23m IA vs. ~25m Sem IA, p = 0,391) ao lado de uma queda significativa no quiz (~50% IA vs. ~65,5% no gráfico / 67% no texto Sem IA, p = 0,010*, d = 0,738). Painel direito: gráfico de dispersão de nota no quiz (%) vs. tempo de conclusão (min) separando três modos de alto domínio (65%–86%) de três modos de terceirização com baixo domínio (24%–39%).
- **Como ler:** No gráfico de dispersão à direita, o quadrante ideal é o superior esquerdo (rápido E alto domínio) e o pior quadrante é o inferior direito (lento E baixo domínio). Note como Investigação Conceitual fica quase tão à esquerda quanto Delegação à IA subindo 26 pontos percentuais, enquanto Depuração Iterativa via IA afunda isolada na armadilha inferior direita.
- **Insight central:** A fronteira eficiência vs. aprendizado é dominada pelos modos que preservam compreensão (Investigação Conceitual em 22m/65%, Geração seguida de compreensão em 24m/86%), enquanto a Depuração Iterativa via IA (31m/24%) perde simultaneamente em velocidade e domínio.

```text
LEFT: RCT TREATMENT EFFECTS           RIGHT: MODES OF AI USAGE (Quiz % vs. Time)
---------------------------           Quiz %
Task Time (p = 0.391, n.s.)           100 |   [HIGH SKILL DEVELOPMENT >= 65%]
  AI    : ~23.0m (20.7..25.5)          86 |              * Gen-then-comprehension (24m, n=2)
  No AI : ~24.7m (21.7..27.6)          68 |              * Hybrid code-explanation (24m, n=3)
                                       65 |            * Conceptual inquiry (22m, n=7)
Quiz Score (p = 0.010*, d=0.738)       50 | - - - - - - - - - - - - - - - - - - - - - -
  AI    :  50% (prose)                 39 |         o AI delegation (19.5m, n=4)
  No AI :  67% (prose; ~65.5% plot)    35 |            o Progressive AI reliance (22m, n=4)
  Gap   : -17 pts (largest: debug)     24 |                     o Iterative AI debug (31m, n=4)
                                        0 +----+----+----+----+----+--> Time (min)
                                               10   20   30   40
                                          [LOW SKILL DEVELOPMENT < 40%]
```

## Seis Modos de Interação com IA Observados no RCT da Anthropic (Taxonomia por Gravação de Tela)

| Modo de Interação | Grupo (n) | Tempo Médio | Nota Quiz | Comportamento Observado e Mecanismo |
| --- | --- | --- | --- | --- |
| Geração seguida de compreensão | Alto (n=2) | 24 min | 86% | Gerou e copiou/colou o código primeiro e depois fez perguntas de acompanhamento para validar o próprio entendimento. |
| Código híbrido com explicação | Alto (n=3) | 24 min | 68% | Fez prompts híbridos pedindo código e explicações; ler as explicações levou mais tempo, mas elevou a compreensão. |
| Investigação conceitual | Alto (n=7) | 22 min | 65% | Fez apenas perguntas conceituais, programou de forma independente e resolveu muitos erros sozinho; mais rápido entre os altos e 2º no geral. |
| Delegação à IA | Baixo (n=4) | 19,5 min | 39% | Dependeu totalmente da IA para escrever o código; mais rápido no geral com poucos/nenhum erro, forte terceirização cognitiva. |
| Dependência progressiva da IA | Baixo (n=4) | 22 min | 35% | Começou com 1–2 perguntas e depois delegou todo o código; nota baixa sobretudo por não dominar nenhum conceito da Tarefa 2. |
| Depuração iterativa via IA | Baixo (n=4) | 31 min | 24% | Usou a IA para depurar/verificar e resolver problemas em vez de esclarecer entendimento; modo mais lento E de pior nota. |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] pragmatic-programmer#a-pragmatic-philosophy** (2026-01-29): Atualiza a filosofia do Portfólio de Conhecimento de O Programador Pragmático com evidência de RCT de jan/2026: delegar bibliotecas desconhecidas à IA reduz o domínio imediato em 17 pontos percentuais (50% vs. 67%, d = 0,738), tornando hábitos focados em compreensão essenciais para acumular habilidade de engenharia.
- **[CONFIRMS] legacy-code#understanding-unfamiliar-code** (2026-01-29): Confirma o princípio de Feathers de que compreender código desconhecido exige investigação diagnóstica ativa: no RCT da Anthropic, engenheiros que enfrentaram e resolveram erros desconhecidos de Trio de forma independente (controle e investigação conceitual) desenvolveram domínio de depuração muito superior aos que delegaram a escrita ou a depuração iterativa à IA.
- **[UPDATES] fundamentos-arq#making-teams-effective** (2026-01-29): Atualiza a orientação do FSA2 sobre times eficazes para organizações aumentadas por IA: sob pressão de prazo, engenheiros juniores tendem à delegação rápida à IA (19,5 min, 39% no quiz) que corrói a capacidade de supervisão e depuração exigida em bases com muito código de IA, exigindo que líderes separem execução familiar de fluxos de onboarding protegidos para aprendizado.
- **[UPDATES] ai-engineering#ai-architecture-user-feedback** (2026-01-29): Atualiza o Cap. 10 de AIE sobre design de produtos de IA e interação humano-IA: geradores de código padrão em barra lateral convidam sistematicamente à terceirização cognitiva, demonstrando o valor de engenharia de modos intencionais de aprendizagem (como o modo Learning and Explanatory do Claude Code ou o ChatGPT Study Mode) que otimizam formação humana junto à entrega.
