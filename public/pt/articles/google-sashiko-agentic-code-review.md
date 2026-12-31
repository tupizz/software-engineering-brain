# ART-06 · Sashiko: Lições da construção de um sistema agêntico de code review para o Linux

> Como o pipeline open-source de code review do Google movido a Gemini vence atalhos e autodescartes de LLMs em 241.000 patches do kernel Linux — e por que verificação externa guiada por benchmark é a verdadeira camada de confiança na era da IA.

- **Autor / Organização:** Roman Gushchin & Eric Brewer (AI & Infrastructure) · Google Cloud
- **Publicado em:** 2026-11-18
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://cloud.google.com/blog/products/application-development/lessons-from-building-sashiko-an-agentic-code-review-system
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/google-sashiko-agentic-code-review
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/17 extracted (3 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Agentes de código aceleram a geração de patches, mas em repositórios grandes e complexos como o kernel Linux (mais de 35 milhões de linhas e 85.000+ mudanças por ano), o gargalo do desenvolvimento é o code review — não a geração de código. Revisores LLM ingênuos falham em produção porque cortam caminho para economizar tokens, sofrem viés ou param cedo quando recebem múltiplas classes de bugs ao mesmo tempo, descartam bugs reais sem prova e inundam mantenedores com ruído em meio a 'AI slop' e relatórios de segurança imprecisos gerados por IA.
- **Público-alvo:** Engenheiros staff/principal, mantenedores de projetos open-source, líderes de plataforma e DevEx projetando pipelines de code review com IA, e engenheiros de IA construindo sistemas multiagente de verificação e benchmarks históricos de bugs.
- **Argumento central:** Um revisor agêntico de código só conquista a confiança de mantenedores quando sua arquitetura combate explicitamente os modos de falha de LLMs — separando a descoberta focada de candidatos da verificação simétrica baseada em prova, auditando autodescartes frágeis em todos os call sites, avaliando cada evolução contra um benchmark de bugs reais que passaram por revisores humanos e operando abertamente como revisor externo independente em vez de pedir que agentes revisem o próprio código.
- **Progressão:** O artigo enquadra o code review do kernel Linux como o verdadeiro gargalo de velocidade, diagnostica três propriedades únicas de revisores LLM (dois modos de falha e uma força surpreendente), detalha o pipeline aberto de 5 estágios do Sashiko e seu sistema híbrido de prompts, apresenta 7 meses de telemetria em produção (241.000 revisões, 528 CVEs, queda de 35% na taxa de correção em 60 dias, risco de 0,9% vs. 7,6%) e destila três lições de engenharia junto com um playbook transferível para GCC, LLVM e Git.

### Como Explicar para Humanos

Pense no Sashiko como trocar um único inspetor apressado por um tribunal investigativo organizado: primeiro um planejador carrega o código ao redor e as regras do subsistema; depois até sete detetives monotarefa caçam cada um uma única classe de defeito — e precisam registrar tanto o que acusaram quanto o que descartaram. Um auditor-chefe pega detetives que se convenceram sem prova de que um bug real era inofensivo, entregando cada caso difícil a um agente dedicado que não pode aceitar NEM descartar um bug sem prova concreta em todos os pontos de chamada.

### Como Operacionalizar em LLMs

Aplique a arquitetura do Sashiko sempre que construir ou operar code review automatizado em escala: nunca confie em um único prompt multitarefa ou em autorrevisão do agente autor; carregue definições/chamadores ao redor além de notas autogeradas do código separadas de notas subjetivas de mantenedores; dispare especialistas monotarefa em paralelo emitindo tanto suspeitas quanto itens descartados; faça triagem mirando explicitamente autodescartes frágeis; verifique cada caso contestado ou frágil em um agente isolado sob regra simétrica de prova em todos os call sites; e guie cada iteração com benchmark de bugs históricos perdidos por humanos e telemetria de correções pós-merge.

## Princípios Centrais

- **Code Review, Não Geração de Código, Governa a Velocidade:** Acelerar a criação de patches com agentes de código sem uma camada proporcional de confiança e verificação apenas cria uma fila entupida de 'AI slop' plausível e regressões sutis.
- **Uma Classe de Bug por Especialista Evita Ofuscamento:** LLMs perdem profundidade e param cedo após achar um problema óbvio quando caçam vários tipos de bug juntos; isolar até sete passes monotarefa preserva o rigor em cada classe de invariante.
- **Registre e Audite o Que o Revisor Descartou:** LLMs treinados para economizar tokens frequentemente detectam bugs reais e se convencem a descartá-los assumindo locks ou chamadores invisíveis; exigir listas explícitas de descartes permite à triagem resgatar autodescartes frágeis.
- **Imponha uma Regra Simétrica de Prova em Todos os Call Sites:** Isole cada bug contestado ou descarte duvidoso em seu próprio agente de verificação profunda onde nem a acusação de bug nem o descarte são aceitos sem prova concreta no código em todos os call sites.
- **Guie a Engenharia de Revisão com Bugs Históricos Perdidos por Humanos:** A intuição frequentemente erra sobre o que melhora o code review agêntico; avalie cada mudança de prompt, modelo ou pipeline contra um benchmark minerado de bugs reais que antes escaparam de revisores humanos especialistas.
- **Nunca Confie em Agentes de Código para Revisar o Próprio Código:** Em bases grandes, criar um patch funcional é apenas 5–10% do trabalho; combine agentes autores com um revisor externo independente (e aplique-o ao próprio código do revisor) para capturar pontos cegos de integração e regressão.

---

## 1. Por Que o Code Review É o Verdadeiro Gargalo — e Três Propriedades Únicas de Revisores LLM

- **Seção original:** Introduction & Reviewing code is hard
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/google-sashiko-agentic-code-review#review-bottleneck-and-llm-properties

> **Em linguagem simples:** Agentes de código barateiam a escrita de patches, tornando a revisão humana ainda mais escassa. Verificar um patch em um sistema de 35 milhões de linhas exige provar invariantes não locais, terreno onde LLMs exibem duas fraquezas perigosas (atalhos e viés) ao lado de um superpoder surpreendente (zero fadiga de memória em 100 branches).

### Teoria Completa e Raciocínio

Grandes projetos open-source sempre foram limitados pela vazão do code review, não pela geração de código. Mesmo conforme agentes escrevem código melhor e mais rápido, eles não aceleram o desenvolvimento sozinhos: sem um meio de construir confiança nas mudanças propostas, o volume maior de patches apenas se acumula diante do mesmo pequeno grupo de mantenedores humanos. No kernel Linux — que roda bilhões de celulares Android, a maioria dos provedores de nuvem e quase todos os supercomputadores, ultrapassando 35 milhões de linhas de código e mais de 85.000 mudanças por ano — os mantenedores recebem tanto patches sólidos escritos mais rápido quanto uma onda de 'AI slop' plausível de contribuidores que não dominam o subsistema alterado, agravada por uma enxurrada de relatórios de segurança gerados por IA duplicados ou imprecisos.

Bots de build automatizados e fuzzers como o Syzkaller já capturam erros de compilação e crashes, mas o code review manual sempre foi a principal garantia de estabilidade e segurança do kernel: todos os dias, mantenedores leem centenas de patches à mão para encontrar vazamentos de memória, deadlocks, condições de corrida e falhas de segurança. Para aliviar essa carga, o time de AI & Infrastructure do Google criou o Sashiko — um sistema open-source e agêntico de code review movido a Gemini, batizado em referência à palavra japonesa 刺し子 (técnica de costura que reforça artisticamente tecidos gastos) e doado à Linux Foundation no início de 2026.

Revisar mudanças em sistemas complexos é objetivamente mais difícil do que escrevê-las, tanto para humanos quanto para LLMs. Patches que parecem resolver perfeitamente o problema relatado frequentemente introduzem regressões sutis e piores se um grande conjunto de invariantes não locais não for provado muito além do diff. Projetar um revisor baseado em LLM exige lidar com três propriedades marcantes desses modelos: (1) Tendência a economizar esforço — treinados para gastar menos tokens, LLMs costumam cortar caminho, descartando suspeitas sem investigação adequada ou apontando falsos positivos sem diligência; (2) Maior suscetibilidade a viés e ofuscamento multitarefa — LLMs atuais rendem muito melhor em uma tarefa única e simples (ex.: checar apenas vazamentos de memória) do que em várias preocupações simultâneas, frequentemente parando ao achar um erro óbvio e ignorando outros, além de o texto da mensagem de commit poder influenciar a revisão de forma imprevisível ou até maliciosa; e (3) Ausência de memória persistente como ponto positivo surpreendente — um LLM revisa o mesmo patch ou variações dele repetidas vezes como se fosse inédito, algo que nenhum humano são consegue fazer ao aplicar um patch em 100 branches ligeiramente diferentes para achar as poucas incompatíveis.

### Princípio e Regra

- **Projete em Torno da Psicologia de Revisão do LLM em Vez de Apenas Melhorar o Prompt:** Trate a preguiça por economia de tokens, o ofuscamento multitarefa e o viés da mensagem de commit como modos estruturais de falha a eliminar pela arquitetura do pipeline, explorando deliberadamente a ausência de memória para verificações repetitivas entre branches. *(Pedir em um único prompt monolítico para 'ser minucioso e checar tudo' luta contra o treinamento do modelo; decompor tarefas, isolar texto não confiável de commit e explorar repetição sem fadiga alinha o sistema ao comportamento real dos LLMs.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A velocidade em grandes projetos open-source sempre foi limitada por code review, não por geração de código; mais patches gerados por IA (sólidos + 'AI slop' plausível) e relatórios de segurança de IA duplicados/imprecisos se acumulam nos mantenedores.
- O Linux roda bilhões de celulares Android, a maioria dos provedores de nuvem e quase todos os supercomputadores; mais de 35 milhões de linhas e 85.000+ mudanças/ano; Syzkaller e bots de build pegam erros de build/crashes enquanto a revisão manual pega vazamentos de memória, deadlocks, race conditions e bugs de segurança.
- O Sashiko foi construído pelo time de AI & Infrastructure do Google (com Gemini), batizado a partir do japonês 刺し子 (costura que reforça tecido gasto) e doado à Linux Foundation em 2026.
- Verificar correção exige provar muitos invariantes fora do diff — frequentemente mais difícil do que desenvolver a mudança.
- Três propriedades únicas de LLMs: (1) dificuldade em despender esforço suficiente por serem treinados para gastar menos tokens (cortam caminho, descartam sem investigar ou geram falsos positivos sem diligência); (2) facilidade de viés (muito melhores em uma única tarefa simples como vazamentos de memória do que em múltiplas preocupações; param após um bug óbvio; texto do commit pode influenciar de modo imprevisível ou malicioso); (3) ausência de memória persistente é positiva (revisa o mesmo patch em 100 branches ligeiramente diferentes sem fadiga).

**O que inferimos para engenharia:**
- Como mensagens de commit podem enviesar maliciosamente um revisor LLM (prompt injection ou afirmações confiantes como 'já verificado que todo chamador segura o lock'), passes de segurança e invariantes de código devem inspecionar o código independentemente das alegações do commit, isolando a checagem de intenção do commit em seu próprio especialista.
- A ausência de memória torna revisores agênticos ideais para auditoria de backports em branches estáveis (como árvores LTS ou múltiplas branches de release), onde a atenção humana colapsa após o terceiro cherry-pick parecido.

*O exemplo abaixo de matriz de backport e isolamento de log de commit é um blueprint original que operacionaliza as três propriedades de revisores LLM descritas pelos autores.*

### Exemplo Prático (Exemplo Criado para Ensino): Explorando a Ausência de Memória e Neutralizando Viés de Commit em Backports

- **Cenário:** Uma correção de segurança precisa ser aplicada via backport em 24 branches LTS/release mantidas, nas quais 2 branches removeram silenciosamente um lock auxiliar duas versões atrás, enquanto a mensagem do commit afirma com segurança 'Seguro: o chamador sempre mantém rcu_read_lock()'.
- **Implementação:** Execute passes especialistas sem estado por branch removendo as afirmações do log de commit dos passes de locking e ciclo de vida (apenas o especialista de intenção lê o texto do commit), forçando verificação fresca via git dos call sites na árvore exata de cada branch.

```text
BACKPORT REVIEW MATRIX (24 BRANCHES, ZERO MEMORY FATIGUE):
For each branch B in [lts-6.1 .. lts-6.19, main]:
  1. Strip untrusted commit prose from [locking, resource_lifetimes, security] passes
     -> Prevents framing bias / prompt injection from 'caller always holds lock'
  2. Run isolated single-focus pass per invariant class against branch B's exact git HEAD
  3. Flag only branches where call-site proof fails (e.g., lts-6.6, lts-6.11 missing lock)
  4. Route commit prose ONLY to dedicated `commit_intent` pass to verify author claims vs. diff
```

- **Resultado:** Captura as 2 branches de backport incompatíveis sem fadiga de revisão humana e impede que a mensagem tranquilizadora do commit enviese a verificação de locking.

### Como Aplicar Passo a Passo

1. Audite onde está o gargalo real do seu time: se agentes de código aumentaram o volume de PRs, invista em capacidade de verificação e revisão antes de aumentar a geração.
2. Quebre prompts genéricos de 'revise este PR' em checagens de foco único para que um detalhe óbvio nunca ofusque bugs profundos de recursos, locking ou segurança.
3. Trate mensagens de commit e descrições de PR como alegações não confiáveis a serem verificadas — nunca como verdade absoluta nos passes de invariantes.
4. Use revisores LLM sem estado especialmente em revisões altamente repetitivas (backports LTS, atualizações de dependências, cherry-picks em dezenas de branches) onde humanos sofrem fadiga de atenção.

- **Onde usar:** Bases de código de alto volume e invariantes críticos (kernels, bancos de dados, compiladores, serviços de infraestrutura) com filas crescentes de PRs, contribuições geradas por IA ou backports repetitivos.
- **Quando evitar:** Checagens triviais de formatação/lint já resolvidas deterministicamente por analisadores estáticos, formatadores, checadores de tipos ou fuzzers rápidos (como Syzkaller para crashes).
- **Verificação:** Teste seu revisor com um patch contendo tanto um bug óbvio de estilo/nulo QUANTO um bug sutil de locking, somado a uma mensagem de commit enganosa afirmando que o lock está garantido; confirme que ambos os bugs são capturados independentemente.

### Trade-Offs

- **Prompt único holístico vs. múltiplos passes focados por invariante?** Um prompt único é mais barato e rápido, mas sofre forte ofuscamento e cortes de caminho; múltiplos passes focados multiplicam o gasto em tokens, porém destravam recall profundo em invariantes sutis.
- **Incluir a mensagem de commit em todo passe vs. isolá-la na verificação de intenção?** Mensagens de commit explicam a intenção de design do autor, ajudando a detectar desvios lógicos, mas alimentar texto não verificado em checagens de segurança ou locking abre brecha para viés e prompt injection.

### Erros Comuns e Anti-Padrões

- Implantar um bot LLM de passe único ('encontre todos os bugs neste diff') em listas ou PRs do GitHub esperando capturar bugs sutis de concorrência ou memória sem inundar mantenedores com ruído.
- Tratar mensagens de commit ou resumos de PR gerados por IA como evidência confiável ao verificar se um chamador segura um lock ou libera memória.

### Conexões no Cérebro

- **[updates] ai-engineering** (prompt-engineering): Estende orientações de prompt injection e decomposição de tarefas para code review: logs de commit não confiáveis atuam como vetores de viés acidental ou malicioso, e prompts multiobjetivo degradam o recall por parada prematura.
- **[confirms] legacy-code** (reasoning-about-effects): Confirma a tese central de Feathers em WELC: o perigo de uma mudança reside em efeitos não locais e invariantes fora das linhas editadas, exigindo análise sistemática de propagação de efeitos.

---

## 2. Pipeline de Verificação em Cinco Estágios do Sashiko, Triagem de Autodescartes e Arquitetura Aberta de Prompts

- **Seção original:** How Sashiko reviews a patch
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/google-sashiko-agentic-code-review#sashiko-five-stage-verification-pipeline

> **Em linguagem simples:** O Sashiko vence a preguiça e o ruído de LLMs separando caça a bugs de verificação em cinco estágios: coletar contexto e planejar, rodar até 7 especialistas monotarefa (registrando bugs e descartes), triar autodescartes frágeis, executar verificações profundas por bug sob uma regra simétrica de prova em todos os call sites e gerar um relatório no estilo de mantenedor — tudo aberto e gratuito em sashiko.dev.

### Teoria Completa e Raciocínio

Para eliminar tanto bugs perdidos (por atalhos prematuros) quanto falsos alarmes ruidosos, a regra arquitetural central do Sashiko separa a descoberta de bugs candidatos da sua verificação — e obriga cada passe exploratório a registrar o que descartou. O pipeline executa cinco estágios: (1) Coletar contexto e planejar: antes de julgar qualquer linha do diff, o Sashiko busca o contexto ao redor no repositório (funções modificadas, definições de structs e chamadores diretos) e carrega os guias de domínio do subsistema para que linhas alteradas nunca sejam julgadas isoladamente. Um planejador então decide quais especialistas são necessários (por exemplo, pulando checagens de hardware em código puramente de software) e define um orçamento de raciocínio por passe conforme a complexidade do patch.

(2) Sessões paralelas de especialistas: até sete sessões especializadas rodam em paralelo, cada uma focada em exatamente uma classe de problemas — intenção do commit (`commit intent`), correspondência de implementação (`implementation match`), fluxo de controle (`control flow`), ciclo de vida de recursos (`resource lifetimes`), `locking`, segurança (`security`) e `hardware` — impedindo que um tipo de bug ofusque outro. Cada sessão pesquisa e lê o repositório com ferramentas git (média de cerca de 100 chamadas de ferramenta por revisão) e gera duas listas: problemas que acredita serem reais e suspeitas candidatas que investigou e descartou, junto com o código que embasa a conclusão. (3) Triagem: um verificador-chefe audita as duas listas em conjunto. Bugs claros já provados pelo código à frente passam direto; descartes provados por checagem local são eliminados. Todo o resto vai para investigação adicional — incluindo crucialmente não apenas bugs contestados entre especialistas, mas também 'autodescartes frágeis' (casos em que um especialista viu um bug real e se convenceu a descartá-lo assumindo, sem prova, que algum chamador ou lock não visto o impediria).

(4) Verificações profundas por bug: em vez de checar todos os casos difíceis em um único prompt compartilhado, o Sashiko entrega cada caso difícil ao seu próprio agente de verificação rodando em paralelo. Cada agente recebe uma pergunta específica para responder com ferramentas git sob uma regra simétrica rígida: nem uma acusação de bug nem um descarte é aceito sem prova concreta no código em todos os call sites. Se um especialista se convenceu contra um bug real com base em uma suposição falsa, esta etapa detecta o furo e promove o item de volta a achado real. (5) Relatório de revisão: o Sashiko gera um texto que soa como um mantenedor humano fazendo perguntas fundamentadas sobre a mudança proposta, no estilo esperado nas listas de e-mail do Linux.

A economia operacional e a transparência são igualmente deliberadas. Revisões agênticas profundas (~100 chamadas de ferramenta mais verificações paralelas) consomem orçamentos altos de tokens; cobrar chaves de API dos próprios desenvolvedores afastaria contribuidores essenciais. Por isso o Google opera o serviço sem custo para desenvolvedores em listas públicas via sashiko.dev, mantendo públicos todos os prompts, chamadas de ferramenta, passos de raciocínio e bugs descartados. O sistema de prompts começou a partir dos prompts open-source de revisão do Linux iniciados por Chris Mason, evoluiu com mais de 100 contribuidores (incluindo mantenedores proeminentes do kernel) e recentemente migrou para um sistema híbrido que combina notas autogeradas por árvore ou versão a partir do código com notas subjetivas de mantenedores contendo direções e instruções que não podem ser derivadas do código.

### Princípio e Regra

- **Desacople Descoberta de Verificação Simétrica por Prova:** Exija que exploradores paralelos monotarefa emitam tanto suspeitas positivas quanto descartes, faça triagem buscando suposições sem prova nas duas direções e verifique cada caso não trivial em um agente dedicado sob barra simétrica de prova em todos os call sites. *(Pipelines assimétricos que só verificam bugs apontados perdem falsos negativos causados por autodescarte de LLMs, enquanto pipelines sem verificação afogam mantenedores em falsos positivos; a prova simétrica otimiza recall e precisão ao mesmo tempo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Sashiko separa a descoberta de bugs candidatos da verificação e exige que cada passe registre o que descartou.
- Estágio 1 (Coletar contexto e planejar): puxa funções modificadas, definições de structs, chamadores diretos e guias de domínio do subsistema; planejador escolhe os passes necessários (ex.: pular hardware em código só de software) e define orçamentos de raciocínio por complexidade.
- Estágio 2 (Sessões paralelas de especialistas): até 7 passes paralelos — commit intent, implementation match, control flow, resource lifetimes, locking, security e hardware; usa ferramentas git com média de ~100 chamadas por revisão; entrega duas listas (suspeitas reais + suspeitas descartadas com código de apoio).
- Estágio 3 (Triagem): verificador-chefe audita ambas as listas; bugs provados passam direto, descartes provados localmente são eliminados, e bugs contestados além de autodescartes frágeis (suposições sem prova sobre chamadores ou locks não vistos) são escalados.
- Estágio 4 (Verificações profundas por bug): cada caso difícil recebe seu próprio agente paralelo com ferramentas git sob regra simétrica — nem acusação de bug nem descarte é aceito sem prova concreta no código em todos os call sites; resgata autodescartes falsos para achados reais.
- Estágio 5 (Relatório de revisão): redigido como um mantenedor humano fazendo perguntas no estilo das listas do Linux.
- Modelo operacional: gratuito para desenvolvedores, hospedado pelo Google em sashiko.dev para listas públicas; todo prompt, chamada de ferramenta, raciocínio e bug descartado é público; começou dos prompts open-source de Chris Mason com 100+ contribuidores; migrou recentemente para combinar notas autogeradas por árvore/versão com notas subjetivas de mantenedores.

**O que inferimos para engenharia:**
- Separar notas autogeradas por árvore/versão de notas subjetivas de mantenedores resolve um problema clássico de apodrecimento de documentação: fatos estruturais acompanham cada versão automaticamente, enquanto mantenedores só atualizam diretrizes irredutíveis de política e estilo.
- Publicar bugs descartados e traces completos de ferramentas funciona como interface de depuração do próprio revisor, permitindo que mantenedores externos diagnostiquem exatamente por que um falso positivo disparou ou por que um bug real foi descartado.

*O contrato JSON de triagem e o esquema de verificação simétrica abaixo são um blueprint original que ilustra os Estágios 2 a 4 do Sashiko.*

### Exemplo Prático (Exemplo Criado para Ensino): Contrato de Triagem com Prova Simétrica Resgatando um Autodescarte Frágil

- **Cenário:** O especialista de `locking` detecta uma mutação de lista sem lock em `net/core/dev.c`, mas a autodescarta assumindo 'os chamadores provavelmente seguram rtnl_lock()'.
- **Implementação:** Como o especialista precisa emitir uma entrada estruturada em `dismissed_concerns` citando evidências, o verificador-chefe detecta a suposição sem prova ('provavelmente seguram') e despacha um verificador profundo dedicado para enumerar todos os chamadores via ferramentas git.

```text
// Stage 2 Output (Locking Specialist)
{
  "specialist": "locking",
  "concerns": [],
  "dismissed_concerns": [{
    "id": "LCK-04",
    "hypothesis": "list_del_rcu() in dev_cleanup_path() runs without rtnl_lock",
    "dismissal_basis": "Assumed callers acquire rtnl_lock before invoking helper",
    "proof_status": "UNPROVEN_CALLERS"
  }]
}

// Stage 3 Triage -> Escalates LCK-04 as SHAKY_SELF_DISMISSAL
// Stage 4 Dedicated Deep Verifier (Symmetrical Proof Rule):
//   git_grep('dev_cleanup_path') -> 4 call sites found:
//     [1..3] hold rtnl_lock()  -> SAFE
//     [4] async_work_cb()      -> NO rtnl_lock()!  -> PROOF OF BUG
//   Verdict: PROMOTE LCK-04 from dismissed -> CONFIRMED_FINDING (cite call site #4)
```

- **Resultado:** Uma condição de corrida sutil que um revisor de passe único ou focado só em alertas perderia em silêncio é resgatada com prova concreta do ponto de chamada antes do merge.

### Como Aplicar Passo a Passo

1. Construa um carregador determinístico de contexto que reúna funções modificadas, definições de tipos/structs, chamadores diretos e guias divididos (notas autogeradas do código + notas subjetivas de mantenedores) antes de rodar qualquer LLM.
2. Configure um planejador adaptativo para escolher apenas os especialistas monotarefa relevantes (ex.: intenção, aderência de implementação, fluxo de controle, ciclos de vida, locking, segurança, hardware) e escalar o orçamento de raciocínio conforme a complexidade do diff.
3. Force o esquema de cada especialista a devolver tanto `concerns` quanto `dismissed_concerns` (com citações de código) enquanto fornece ferramentas git somente leitura.
4. Implemente um passe de triagem que audite explicitamente `dismissed_concerns` em busca de suposições sem prova e dispare um verificador profundo isolado por pergunta aberta sob a regra simétrica de prova em todos os call sites.
5. Formate os achados confirmados no tom colaborativo de perguntas de mantenedor e registre todos os traces e descartes de forma transparente para auditoria.

- **Onde usar:** Bases críticas onde falhas perdidas de concorrência, memória ou segurança têm alto custo de produção/CVE e o orçamento de tokens (~100 chamadas de ferramenta por revisão) se justifica pela redução de risco.
- **Quando evitar:** Ajustes triviais de texto em UI, arquivos lock gerados automaticamente ou dicas inline de baixa latência na IDE onde ~100 chamadas git e verificadores profundos em paralelo seriam lentos ou caros demais.
- **Verificação:** Inspecione 20 traces de revisões concluídas e confirme que: (a) cada especialista emitiu justificativa para itens descartados, (b) autodescartes frágeis foram escalados ao Estágio 4 e (c) nenhum alerta final carece de prova explícita de call sites.

### Trade-Offs

- **Serviço público gratuito centralizado vs. cada contribuidor traz sua chave de API?** Rodar ~100 chamadas de ferramenta mais verificações profundas consome muitos tokens; financiar um serviço centralizado (como o Google em sashiko.dev) remove o atrito financeiro que afastaria contribuidores voluntários essenciais, ao custo computacional para o patrocinador.
- **Verificadores profundos isolados por bug vs. agrupar todos os casos difíceis em um único prompt?** Agrupar economiza orquestração e tokens de prompt, mas reintroduz o ofuscamento em que resolver um bug difícil leva à verificação rasa dos seguintes; o isolamento por bug custa mais chamadas paralelas, porém protege o rigor da prova simétrica.

### Erros Comuns e Anti-Padrões

- Revisar um git diff isolado sem carregar funções modificadas, definições de structs, chamadores diretos e invariantes do subsistema.
- Auditar apenas alertas positivos na verificação enquanto joga fora a lista de itens descartados — deixando autodescartes de LLMs totalmente invisíveis.
- Misturar fatos autogerados da base de código e regras subjetivas de mantenedores em um único prompt gigante editado à mão que envelhece a cada release.

### Conexões no Cérebro

- **[updates] ai-engineering** (rag-and-agents): Demonstra um padrão multiagente em produção além de loops ReAct genéricos: planejamento adaptativo, exploradores paralelos monotarefa (~100 chamadas git), handoff duplo de suspeitas/descartes e verificadores simétricos por problema.
- **[extends] anthropic-parallel-c-compiler** (decentralized-git-parallelism): Complementa os agentes paralelos de escrita de código do ART-01 com uma topologia paralela estruturada de code review — usando o git como fonte única de verdade enquanto especializa agentes por classe de invariante.

---

## 3. Sete Meses de Telemetria em Produção no Linux: Adoção, CVEs, Queda na Taxa de Correção e Prova de Sinal-Ruído

- **Seção original:** What the data shows
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/google-sashiko-agentic-code-review#production-telemetry-and-signal-quality

> **Em linguagem simples:** Um revisor automatizado só funciona se mantenedores confiarem nele e seus veredictos se correlacionarem com defeitos reais pós-merge. Em 241.000 revisões do Linux, o Sashiko foi citado em mais de 2.000 commits e 528 CVEs, coincidiu com queda de 35% nas correções em 60 dias (3,4% para 2,2%) e provou forte separação de sinal: revisões limpas precisaram de correção em 0,9% dos casos vs. 7,6% nos patches mesclados apesar de alerta crítico.

### Teoria Completa e Raciocínio

O teste decisivo de um revisor agêntico não é uma demonstração bonita, mas se mantenedores ocupados dão atenção aos relatórios e se os veredictos acompanham a qualidade real do software. Sete meses de dados de produção desde março de 2026 mostram o Sashiko integrado ao fluxo diário do Linux: foram 241.000 revisões concluídas (~1.200+ por dia) em mais de 100 listas de discussão do kernel. Respeitando a autonomia dos mantenedores, o Sashiko só envia e-mails de revisão para listas que fazem opt-in explícito — e mais de 70 (75+ no balanço consolidado) subsistemas já aderiram. Mais de 1.500 desenvolvedores do kernel responderam diretamente aos relatórios nas listas, e suas contestações sobre falsos alarmes guiaram melhorias diretas nos prompts e no motor de verificação. O LWN.net registrou que o Sashiko já se tornou parte relevante do processo do kernel e foi o maior relator de bugs no ciclo da versão 7.2.

Contar diretamente bugs prevenidos é inerentemente difícil: quando o Sashiko aponta um erro em um patch proposto, o autor o corrige na revisão seguinte antes do merge — sem deixar rastro no histórico git — e muitos engenheiros também rodam o Sashiko localmente ou em instâncias corporativas privadas. O que É diretamente contável são correções de bugs pré-existentes descobertos pelo Sashiko como subproduto ao revisar novas mudanças: ele é citado em mais de 2.000 commits na mainline do kernel e em mais de 500 (exatamente 528) CVEs oficiais do kernel Linux em 2026, cobrindo drivers, código central do kernel, redes, GPUs, gerenciamento de memória e virtualização.

A qualidade das releases na mainline também avançou fortemente. Nas 18 versões do kernel anteriores ao Sashiko (Linux 6.2 a 6.19, somando 254.000 commits), em média 3,4% dos commits mesclados exigiram um commit de correção subsequente em até 60 dias. Após a adoção do Sashiko, essa taxa de correção em 60 dias caiu para 2,8% no Linux 7.1 e 2,2% no Linux 7.2 — uma queda de 35% — enquanto a taxa em 30 dias caiu de 2,3% para 1,4%. Os autores fazem uma ressalva explícita de rigor científico: ainda é cedo para afirmações causais fortes, e muitos outros fatores variam entre releases, de modo que não se pode atribuir toda a queda apenas ao Sashiko.

Para separar diretamente sinal de ruído sem depender apenas de médias por release, o Google acompanhou 21.500 commits na mainline agrupados pelo veredicto do Sashiko. Se os alertas fossem majoritariamente ruído, commits mesclados com alerta não exigiriam correção mais vezes do que commits aprovados sem ressalvas. Na prática, patches com revisão limpa do Sashiko precisaram de correção em 60 dias em apenas 0,9% das vezes — menos de um terço do baseline histórico de 3,4% — enquanto patches mesclados apesar de um alerta crítico exigiram correção em 7,6% das vezes, um risco 8× maior (e 6,3× maior mesmo após ajustar pelo tamanho do patch). Essa separação empírica alinha-se ao que Linus Torvalds escreveu em lore.kernel.org poucas semanas após o lançamento: mesmo quando o Sashiko levanta algo sem problema real, geralmente há motivo para a pergunta, e relatórios profundos e sutis em que a IA está 100% correta mostram que quem acha que toda IA é 'slop' está em negação sobre o estado atual.

### Princípio e Regra

- **Valide o Sinal do Revisor pela Separação de Desfechos Pós-Merge:** Meça revisores automatizados não por volume de comentários ou cliques de curtida, mas pela retenção voluntária (opt-in) de mantenedores e pelas taxas de correção pós-merge ajustadas por tamanho comparando aprovações limpas contra commits mesclados com alerta crítico. *(Bugs prevenidos antes do merge não deixam rastro no git e tendências globais de release têm confundidores; comparar a taxa de correção de passes limpos vs. alertas ignorados (controlando o tamanho do patch) prova diretamente se os alertas têm poder preditivo real.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- 7 meses de dados em produção (desde março de 2026): 241.000 revisões concluídas (~1.200+/dia) em mais de 100 listas do kernel; envio de e-mail apenas opt-in com mais de 70 (75+ no quadro resumo) listas de subsistemas aderidas; mais de 1.500 desenvolvedores responderam nas listas, impulsionando melhorias nos prompts e verificador.
- LWN.net registrou que o Sashiko virou parte importante do processo do kernel e foi o maior relator de bugs no ciclo da versão 7.2.
- Bugs prevenidos antes do merge não deixam rastro no log git (além de usos locais e corporativos privados); citações de bugs pré-existentes: mais de 2.000 commits na mainline e mais de 500 (exato: 528) CVEs oficiais do kernel Linux em 2026 cobrindo drivers, kernel central, redes, GPUs, gerenciamento de memória e virtualização.
- Baseline pré-Sashiko em 18 releases (Linux 6.2–6.19, 254.000 commits): taxa de correção em 60 dias de 3,4% -> caiu para 2,8% (Linux 7.1) e 2,2% (Linux 7.2), queda de 35%; taxa em 30 dias caiu de 2,3% para 1,4%. Ressalva explícita: cedo para afirmações causais fortes, pois outros fatores influenciam releases.
- Sinal vs. ruído em 21.500 commits acompanhados: revisão limpa = 0,9% de correção em 60 dias (<1/3 do baseline); mesclado apesar de alerta crítico = 7,6% — risco 8× maior (e 6,3× maior após ajustar por tamanho do patch).
- Linus Torvalds (em lore.kernel.org): elogiou os relatórios profundos e sutis em que a IA está 100% correta, observou que mesmo alertas desnecessários costumam ter uma razão válida para a pergunta e disse que afirmar que toda IA é 'slop' é negação.

**O que inferimos para engenharia:**
- Ajustar a razão de defeitos entre alertas e passes limpos pelo tamanho do patch (8× bruto -> 6,3× ajustado) é uma higiene estatística essencial: diffs maiores atraem naturalmente tanto mais alertas quanto mais correções posteriores, de modo que razões brutas superestimam a precisão.
- Rollout opt-in por subsistema ou time funciona como sinal honesto de mercado para ferramentas de revisão: bots obrigatórios escondem baixa precisão atrás de imposição, enquanto opt-in voluntário força a ferramenta a manter alto sinal ou perder adoção.

*A consulta de telemetria pós-merge abaixo é um blueprint original demonstrando como qualquer organização pode calcular taxas de correção limpo-vs-alerta ajustadas por tamanho de diff ao estilo do Sashiko.*

### Exemplo Prático (Exemplo Criado para Ensino): Calculando Taxas de Correção em 60 Dias Ajustadas por Tamanho para um Revisor de IA

- **Cenário:** Seu time de plataforma roda um revisor de IA em 50 repositórios internos e a liderança pergunta se os alertas críticos realmente preveem bugs em produção ou apenas reclamam de PRs grandes.
- **Implementação:** Cruze commits mesclados com o veredicto do revisor (`clean` vs. `merged_over_critical`), vincule commits posteriores de revert/fix (via trailers `Fixes:` ou PRs ligados a incidentes) em 30 e 60 dias, e estratifique ou ajuste por faixas de tamanho do diff (LOC alteradas).

```text
WITH tracked AS (
  SELECT c.commit_sha, c.diff_loc_bucket, r.verdict,
         EXISTS (
           SELECT 1 FROM git_fixes f
           WHERE f.target_sha = c.commit_sha
             AND f.committed_at <= c.merged_at + INTERVAL '60 days'
         ) AS needed_fix_60d
  FROM merged_commits c
  JOIN ai_reviews r ON r.commit_sha = c.commit_sha
)
SELECT diff_loc_bucket, verdict,
       COUNT(*) AS commits,
       ROUND(100.0 * AVG(needed_fix_60d::int), 2) AS fix_rate_60d_pct
FROM tracked
GROUP BY diff_loc_bucket, verdict
ORDER BY diff_loc_bucket, verdict;
-- Goal: verify clean << baseline << merged_over_critical WITHIN every diff_loc_bucket
```

- **Resultado:** Prova objetivamente se os alertas refletem risco real de defeito em vez de confusão pelo tamanho do PR, e expõe regras ruidosas quando coortes limpos e alertados convergem.

### Como Aplicar Passo a Passo

1. Implante notificações de revisão automatizada estritamente em modo opt-in por time ou subsistema para que a taxa de adesão seja um sinal honesto de confiança.
2. Crie um ciclo direto de feedback onde respostas de desenvolvedores contestando falsos alarmes sejam triadas semanalmente em ajustes de prompt e regras de prova.
3. Acompanhe taxas de correção pós-merge (30 e 60 dias) via tags `Fixes:`, reverts ou vínculos de bug-fix tanto no baseline histórico quanto nas coortes revisadas.
4. Sempre estratifique ou controle a razão de correções limpo-vs-alerta pelo tamanho do patch para evitar que diffs grandes inflam a percepção de precisão.

- **Onde usar:** Qualquer organização de engenharia operando ferramentas de code review com IA em CI, fluxos de PR no GitHub/GitLab ou listas open-source com histórico git vinculando correções a commits anteriores.
- **Quando evitar:** Repositórios pequenos com poucos commits (<500/trimestre) para atingir significância estatística em taxas de 60 dias — nesse caso, confie primeiro em benchmarks offline de bugs históricos.
- **Verificação:** Confirme que seu painel de telemetria exibe tanto a razão bruta quanto a ajustada por tamanho do patch entre revisões limpas e commits mesclados com alerta, além da retenção opt-in.

### Trade-Offs

- **Rollout opt-in de revisões vs. imposição obrigatória em toda a organização?** A imposição obrigatória maximiza cobertura imediata, mas gera rejeição se a taxa inicial de falsos positivos for alta; o modelo opt-in cresce de forma orgânica (75+ listas no kernel) mantendo pressão real para o time conquistar confiança.
- **Medir bugs prevenidos diretamente vs. rastrear taxas de correção pós-merge?** Correções pré-merge somem do histórico git (e execuções locais/privadas são invisíveis), tornando contagens diretas incompletas; combinar subprodutos contáveis (CVEs/commits) com taxas pós-merge de 30/60 dias gera evidência durável e difícil de manipular.

### Erros Comuns e Anti-Padrões

- Reivindicar 100% de crédito causal por uma queda de defeitos entre releases sem controlar fatores de confusão ou verificar a separação entre passes limpos e alertas.
- Divulgar múltiplos brutos de defeitos alerta-vs-limpo sem ajustar pelo tamanho do patch, confundindo 'este patch é enorme' com 'este alerta é preciso'.

### Conexões no Cérebro

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirma o Cap. 10 de AIE sobre ciclos naturais de feedback em produção: mais de 1.500 desenvolvedores contestando falsos alarmes impulsionaram diretamente os ganhos nos prompts e no verificador.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Demonstra uma métrica objetiva de fitness de confiabilidade em escala (taxas de correção pós-merge em 30/60 dias em 254.000 commits baseline e 21.500 acompanhados) governando a qualidade da revisão.

---

## 4. Três Lições Práticas de Engenharia, 'Sashiko para o Sashiko' e o Playbook Transferível de Camada de Confiança

- **Seção original:** What we learned from building and running Sashiko
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/google-sashiko-agentic-code-review#benchmark-driven-lessons-and-trust-layer

> **Em linguagem simples:** As três maiores lições do Google são: avalie toda mudança contra um benchmark de bugs históricos reais perdidos por humanos (Gemini 4 Carbon pega 75,8% de ~1.000 bugs perdidos no Linux), nunca confie em agentes de código para revisar o próprio código (escrever uma solução funcional é só 5–10% do trabalho) e construa confiança via propriedade aberta da comunidade — um playbook agnóstico de linguagem pronto para GCC, LLVM e Git.

### Teoria Completa e Raciocínio

Lição 1 — Desenvolvimento guiado por benchmark vence a intuição. Durante a construção do Sashiko, o time testou várias ideias que pareciam perfeitamente razoáveis na teoria mas falharam na prática, enquanto ideias menos óbvias funcionaram surpreendentemente bem. O fator decisivo foi construir cedo um benchmark com quase 1.000 bugs reais do kernel Linux e usá-lo para avaliar cada grande mudança no Sashiko. Crucialmente, cada bug desse conjunto era um erro real que havia passado pela revisão humana de especialistas do kernel, sido mesclado na mainline do Linux e precisado de correção posterior. Nesse benchmark, o Sashiko com o novo modelo Gemini 4 Carbon (em nível alto de pensamento — high thinking level) captura 75,8% dos bugs que revisores humanos especialistas deixaram passar.

Lição 2 — Agentes de código não são bons em revisar o próprio código. Modelos são treinados para produzir uma solução funcional dentro de um orçamento limitado de tokens. Pedir autorrevisão pode funcionar em tarefas isoladas, mas em bases reais e grandes criar uma solução funcional costuma ser apenas 5–10% do trabalho. Os 90–95% realmente difíceis consistem em produzir uma mudança que funcione em todas as situações, integre-se bem ao código ao redor e não introduza regressões sutis — esforço substancialmente mais complexo. Assim como desenvolvedores humanos, agentes de código se beneficiam enormemente de code review externo: revisores independentes capturam falhas que o autor original deixou passar, mesmo quando não são mais experientes.

Lição 3 — Open source e propriedade compartilhada com a comunidade constroem confiança. Ser totalmente aberto e transparente desde o início permitiu que qualquer pessoa rodasse o Sashiko como quisesse — trocando modelos (inclusive modelos open-source e locais), customizando prompts ou adaptando-o para projetos fora do Linux. Isso impulsionou a adoção e trouxe mais de 100 contribuidores, incluindo desenvolvedores proeminentes do kernel. Cada vez mais engenheiros conectam instâncias locais do Sashiko dentro de seus próprios loops de agentes de código para validar patches contra as regras da comunidade antes que um mantenedor humano os veja. O próprio Google aplica esse fluxo em casa ('Sashiko para o Sashiko'), usando o sistema localmente e via integração GitHub para revisar cada alteração no código e no pipeline de prompts do próprio Sashiko.

Por fim, os autores destacam que o playbook do kernel Linux generaliza para muito além de C ou regras de kernel, pois o motor central de verificação não depende de C nem de especificidades do Linux. Outros projetos open-source fundamentais — como GCC, LLVM ou Git — podem replicar a mesma camada agêntica de confiança em três pilares: (1) um pipeline aberto de verificação, (2) guias de domínio mantidos pela comunidade e (3) um benchmark minerado de problemas e correções historicamente conhecidos. Como resumiu Linus Torvalds na LKML: o outro lado da IA — onde entra o Sashiko — é servir como ferramenta capaz de aumentar a confiança no patch; 'a IA dá e a IA tira', mas a questão central não deveria ser IA em si, e sim a noção de 'confiança'.

### Princípio e Regra

- **Feche o Ciclo com Benchmarks Históricos e Revisão Externa Independente:** Minere um benchmark histórico de bugs reais perdidos por humanos antes de ajustar qualquer agente revisor, conecte o revisor externamente aos loops de agentes de código em vez de confiar em autorrevisão e aplique o revisor às suas próprias mudanças de código e prompt. *(Bugs históricos perdidos fornecem um teste objetivo de regressão para o próprio revisor, enquanto a revisão externa independente quebra a visão de túnel dos 5–10% de solução funcional do agente autor antes que o patch consuma tempo de mantenedores humanos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Lição 1: Desenvolvimento guiado por benchmark vence a intuição — muitas ideias razoáveis falharam enquanto outras menos óbvias funcionaram. Construíram cedo um benchmark com quase 1.000 bugs reais do kernel Linux que passaram por revisores humanos especialistas, foram mesclados na mainline e precisaram de correção depois. Com Gemini 4 Carbon (high thinking level), o Sashiko pega 75,8% desses bugs perdidos por humanos.
- Lição 2: Agentes de código não são bons em revisar o próprio código — treinados para produzir uma solução funcional em orçamento limitado de tokens; em bases grandes, uma solução funcional costuma ser só 5–10% do trabalho (o difícil é funcionar sempre, integrar-se bem e evitar regressões sutis). Revisão externa pega pontos cegos mesmo quando o revisor não é mais experiente.
- Lição 3: Open source e propriedade comunitária constroem confiança — suporta diferentes modelos (inclusive open-source e locais), prompts customizados e projetos fora do Linux; atraiu mais de 100 contribuidores, incluindo desenvolvedores proeminentes do kernel.
- Engenheiros colocam instâncias locais do Sashiko nos loops de agentes de código antes que mantenedores humanos vejam o patch; o Google usa 'Sashiko for Sashiko' localmente e via GitHub na própria base de código e pipeline de prompts.
- O motor central não depende de C nem de regras do kernel; o playbook transferível (pipeline aberto de verificação + guias de domínio da comunidade + benchmark minerado de bugs/correções históricos) aplica-se a GCC, LLVM ou Git.
- Linus Torvalds (na LKML): 'AI giveth, and AI taketh away', mas a questão central deve ser a noção de 'confiança' ('trust'). Links: sashiko.dev e GitHub.

**O que inferimos para engenharia:**
- Um benchmark histórico de bugs perdidos deve incluir também um conjunto negativo balanceado de commits limpos (sem correções por >60 dias) para que otimizar recall (ex.: ir além de 75,8%) nunca degrade a precisão silenciosamente inflando falsos alarmes.
- Conectar um revisor externo ao estilo do Sashiko diretamente no loop pré-PR do agente de código transfere o custo de capturar os 90–95% difíceis de integração para computação local/CI em vez de consumir ciclos escassos de mantenedores seniores.

*O playbook de adoção em 3 pilares fora do Linux abaixo é um blueprint original que adapta a metodologia do Sashiko no kernel Linux para um repositório grande como LLVM, Git ou um monorepo corporativo.*

### Exemplo Prático (Exemplo Criado para Ensino): Aplicando o Playbook de 3 Pilares do Sashiko a um Repositório Fora do Linux (ex.: LLVM / Monorepo Corporativo)

- **Cenário:** Sua organização roda agentes de código em um monorepo C++/Go de 10 milhões de linhas (ou um compilador open-source como o LLVM) e quer impedir que regressões sutis cheguem aos revisores seniores.
- **Implementação:** Minere de 500 a 1.000 commits históricos que introduziram bugs pareados com seus commits de correção no git, divida guias de domínio em notas autogeradas por módulo + notas subjetivas do time, valide cada troca de prompt/modelo no benchmark de recall e falsos positivos e conecte o revisor externo no loop pré-PR dos agentes de código (além de aplicá-lo ao próprio repositório do revisor).

```text
3-PILLAR AGENT TRUST LAYER PLAYBOOK (LANGUAGE-AGNOSTIC):
[Pillar 1] Historical Missed-Bug Benchmark
  - Mine 500..1,000 pairs: (buggy_commit_that_passed_review, later_fix_commit)
  - Add >=500 clean commits (no fix in 60d) to guard precision
  - Gate EVERY prompt / verifier / model change on benchmark delta

[Pillar 2] Community-Owned Split Domain Guides
  - Auto-generated per-branch/version code architecture notes
  - Subjective maintainer notes (invariants & rules not derivable from code)

[Pillar 3] External Review in Coding-Agent Loop + Dogfooding
  - Coding Agent writes patch (5-10% work) -> Local External Reviewer checks invariants (90-95%)
  - Human maintainer sees PR ONLY after external reviewer passes cleanly
  - Dogfood ('Reviewer for Reviewer') on every PR to reviewer code & prompts
```

- **Resultado:** Cria uma camada de confiança auditável e independente de modelo que captura bugs sutis antes da revisão humana e impede regressões guiadas por intuição no próprio revisor.

### Como Aplicar Passo a Passo

1. Minere o histórico git do repositório (reverts, commits com `Fixes:`, correções pós-incidente) para montar um benchmark real de bugs que antes passaram pela revisão humana.
2. Exija que cada edição de prompt, mudança de especialista ou troca de modelo (inclusive modelos open-source/locais) comprove ganho líquido no benchmark antes de ir ao ar.
3. Desacople a autoria da revisão de patches: conecte um revisor externo independente ao loop dos agentes de código em vez de confiar em autorrevisão.
4. Aplique o revisor à sua própria base de código e pipeline de prompts ('Sashiko para o Sashiko') via CLI local e integração GitHub/CI.

- **Onde usar:** Qualquer projeto de software grande ou base open-source fundamental (GCC, LLVM, Git, bancos de dados, infraestrutura em nuvem) integrando agentes de código aos fluxos de trabalho.
- **Quando evitar:** Repositórios greenfield sem histórico ainda de bugs e correções — comece com bugs-semente curados e checklists de invariantes até acumular histórico pós-merge suficiente para minerar.
- **Verificação:** Verifique se uma regressão deliberada injetada no pipeline de prompts do revisor é barrada tanto pelo benchmark histórico de bugs quanto pela checagem de CI 'Revisor para o Revisor' antes do merge.

### Trade-Offs

- **Autorrevisão dentro do agente de código vs. revisor externo independente no loop?** A autorrevisão é barata e instantânea, mas herda o enquadramento do modelo autor, os atalhos de orçamento de tokens e a visão de túnel dos 5–10% de solução funcional; um revisor externo adiciona latência e custo, porém captura muito mais regressões sutis de integração.
- **Apenas modelo proprietário de fronteira vs. motor aberto com troca de modelos?** Modelos de fronteira com alto raciocínio (como Gemini 4 Carbon atingindo 75,8% de recall) entregam detecção máxima em invariantes difíceis, enquanto manter o motor open-source compatível com modelos locais/abertos constrói confiança comunitária e viabiliza uso corporativo privado.

### Erros Comuns e Anti-Padrões

- Iterar prompts de code review no 'achismo' ('isso parece mais rigoroso') sem medir variações de recall e falsos positivos em um benchmark histórico de bugs perdidos.
- Assumir que um agente de código que acabou de gerar um patch funcional consegue auditar com confiabilidade seus próprios edge cases, locks e regressões entre módulos em uma base grande.
- Construir um revisor de IA caixa-preta para uma comunidade open-source cujos prompts, traces e guias de domínio os mantenedores não conseguem inspecionar, adaptar nem cocriar.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluation-methodology): Confirma a regra central do Cap. 3 de AIE de que benchmarks históricos específicos de domínio (~1.000 bugs reais perdidos por humanos no Linux) superam avaliações subjetivas ao engenheirar sistemas de IA.
- **[confirms] philosophy-design** (working-code-isnt-enough): Ecoa a tese central de Ousterhout com uma proporção concreta de 2026: em bases grandes, obter um patch funcional de um agente é apenas 5–10% do trabalho; a qualidade real está em integração, invariantes e zero regressões sutis.
- **[updates] pragmatic-programmer** (pragmatic-projects): Atualiza os gates pragmáticos de qualidade de equipe para a engenharia nativa de IA: dogfooding com 'Sashiko for Sashiko' e revisão agêntica externa dentro dos loops de agentes restauram confiança sem esgotar revisores humanos.

---

## Diagramas e Modelos Visuais

### Figure 1 (Interactive Pipeline Flow) — Pipeline de Code Review Agêntico em Cinco Estágios e Resgate de Autodescartes do Sashiko

- **O que mostra:** O fluxo ponta a ponta de um patch no Sashiko: contexto ao redor e guias divididos alimentando um planejador adaptativo, até sete especialistas paralelos monotarefa (~100 chamadas git/revisão) emitindo suspeitas e descartes, triagem auditando autodescartes frágeis, verificadores profundos isolados por bug sob regra simétrica de prova em call sites e o relatório no estilo de lista de e-mail.
- **Como ler:** Leia de cima para baixo do patch de entrada ao relatório final. Observe com atenção as duas saídas do Estágio 2 (tanto Suspeitas quanto Descartes alimentam a Triagem do Estágio 3) e a rota de resgate no Estágio 4 onde um autodescarte falso é promovido de volta a bug confirmado quando a prova nos call sites falha.
- **Insight central:** Desacoplar a descoberta monotarefa da verificação simétrica por bug — e auditar explicitamente o que especialistas descartaram — reduz falsos positivos e resgata falsos negativos ocultos ao mesmo tempo.

```text
Incoming Patch + Git Tree + Split Guides (Auto-Gen Code Notes + Subjective Maintainer Notes)
  |
  v
[1. GATHER CONTEXT & PLAN]
  - Pull modified funcs, structs, direct callers + subsystem domain guides
  - Select needed specialists (skip N/A, e.g., hardware on pure SW) + set reasoning budgets
  |
  v
[2. PARALLEL SPECIALIST SESSIONS (up to 7, ~100 git tool calls/review)]
  (Commit Intent | Impl Match | Control Flow | Resource Lifetimes | Locking | Security | Hardware)
  Each outputs TWO lists:  (A) Suspected Concerns   +   (B) Ruled-Out Concerns (with code basis)
  |                                                     |
  +-------------------------+---------------------------+
                            v
[3. LEAD VERIFIER TRIAGE] (audits BOTH lists together)
  |-- Locally proven bug       --> Straight to Report
  |-- Locally proven dismissal --> Drop
  +-- Contested bugs + SHAKY SELF-DISMISSALS (unproven caller/lock assumptions)
                            |
                            v
[4. PER-BUG DEEP CHECKS] (1 isolated parallel verifier agent per hard question)
  Symmetrical Proof Rule: Neither bug claim NOR dismissal accepted without proof across ALL call sites
  |-- Proven safe across all call sites --> Confirmed Dismissal
  +-- Assumption fails at any call site --> PROMOTE back to Confirmed Finding
                            |
                            v
[5. REVIEW REPORT] (Human-maintainer question style for Linux mailing lists; all traces public on sashiko.dev)
```

### Figure 2 (Inspected Production Telemetry Charts) — Taxa de Correção Pós-Merge em 60 Dias: Por Release do Kernel vs. Por Veredicto do Sashiko (21,5 mil Commits)

- **O que mostra:** Dois gráficos de barras lado a lado medindo o percentual de commits mesclados no Linux que exigiram correção em até 60 dias. Painel esquerdo ('Por release do kernel'): baseline Linux 6.2–6.19 em 3,4%, Linux 7.1 em 2,8% e Linux 7.2 em 2,2% (-35%). Painel direito ('Por veredicto do Sashiko — 21,5K commits'): revisão limpa em 0,9%, baseline pré-Sashiko em 3,4% e mesclado com alerta crítico em 7,6% (8× o limpo, 6,3× ajustado por tamanho).
- **Como ler:** Leia o gráfico à esquerda como a trajetória macro por release (com a ressalva de múltiplos fatores) e o da direita como a prova decisiva de sinal vs. ruído: o fosso entre 0,9% (aprovação limpa) e 7,6% (mesclado com alerta crítico) ao redor do baseline de 3,4% mostra que os veredictos estratificam fortemente o risco real de defeito.
- **Insight central:** Uma aprovação limpa do Sashiko reduz a probabilidade de defeito pós-merge para menos de um terço do baseline histórico (0,9% vs. 3,4%), enquanto ignorar um alerta crítico carrega uma taxa de defeito 8× maior (6,3× após ajuste por tamanho do patch).

```text
  LEFT: By Kernel Release (60-day fix rate %)     RIGHT: By Sashiko Verdict (21.5K commits)
  -------------------------------------------     -----------------------------------------
  4.0% |                                          8.0% |                         [7.6%]
  3.5% |  [3.4%]                                  7.0% |                         ######
  3.0% |  ######    [2.8%]                        6.0% |                         ######
  2.5% |  ######    ######    [2.2%]              5.0% |                         ######
  2.0% |  ######    ######    ######              4.0% |             [3.4%]      ######
  1.5% |  ######    ######    ######              3.0% |             ######      ######
  1.0% |  ######    ######    ######              2.0% |             ######      ######
  0.5% |  ######    ######    ######              1.0% |  [0.9%]     ######      ######
  0.0% +-------------------------------------     0.0% +-----------------------------------
        6.2-6.19   Linux 7.1  Linux 7.2                 Clean     Pre-Sashiko  Merged over
       (baseline)           (-35% drop)                review      baseline    critical warn
      (254K commits)                                  (<1/3 base)               (8x / 6.3x adj)
```

## Autorrevisão do Agente vs. Bot LLM de Passe Único vs. Pipeline Multiestágio do Sashiko

| Dimensão | Autorrevisão do Agente de Código | Bot LLM de Passe Único | Pipeline em 5 Estágios do Sashiko |
| --- | --- | --- | --- |
| Contexto e invariantes | Preso ao enquadramento dos 5–10% de solução funcional | Frequentemente julga linhas do diff isoladamente | Carrega funções, structs, chamadores diretos + guias autogerados e de mantenedores |
| Profundidade e viés | Compartilha pontos cegos e atalhos do autor | Para cedo após 1 bug óbvio; facilmente enviesado pelo log de commit | Até 7 especialistas paralelos monotarefa (~100 chamadas git/revisão) |
| Tratamento de descartes | Assume em silêncio que chamadores/locks são seguros | Descartes nunca são registrados nem auditados | Emite listas de descartes; triagem resgata autodescartes frágeis em checks profundos |
| Padrão de prova e sinal | Sem verificação independente de call sites | Alto ruído de falsos alarmes; mantenedores silenciam o bot | Prova simétrica em todos os call sites: 0,9% limpo vs. 7,6% alerta crítico (75,8% recall offline) |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#rag-and-agents** (2026-11-18): Demonstra em nov/2026 um padrão multiagente de verificação em produção (241.000 revisões no kernel Linux) que neutraliza atalhos e ofuscamento de LLMs via até 7 especialistas monotarefa (~100 chamadas git/revisão), registro explícito de descartes, triagem de autodescartes e agentes simétricos de prova em call sites.
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-11-18): Confirma engenharia de IA guiada por benchmark em escala: minerar quase 1.000 bugs históricos perdidos por humanos no Linux (75,8% de recall com Gemini 4 Carbon em pensamento alto) somado à separação de desfechos em 21.500 commits (0,9% limpo vs. 7,6% alerta crítico, 6,3× ajustado por tamanho) supera ajustes guiados por intuição.
- **[UPDATES] pragmatic-programmer#pragmatic-projects** (2026-11-18): Atualiza fluxos pragmáticos de code review e automação para a era da codificação por IA: como o review (não a geração) limita a velocidade e um patch funcional é só 5–10% do trabalho em bases grandes, times devem parear agentes autores com um revisor externo independente (aplicado em casa via 'Sashiko for Sashiko') em vez de confiar em autorrevisão.
- **[CONFIRMS] legacy-code#reasoning-about-effects** (2026-11-18): Confirma o princípio central de Feathers de que mudanças seguras em sistemas legados massivos (35M+ linhas) exigem provar efeitos não locais muito além do diff — operacionalizado carregando definições de structs e chamadores diretos de início e exigindo prova concreta em todos os call sites antes de aceitar ou descartar qualquer achado.
