# ART-04 · Reproduzindo mudanças já mescladas: como testamos se uma base de conhecimento melhora agentes de código

> Como a Grab transformou o histórico de merges do Git em uma prova de backtesting de 50 MRs sem vazamento — provando que contexto estruturado do serviço supera subir o nível do modelo e protegendo cada atualização da base como código de produção.

- **Autor / Organização:** Sayam Bohra, Haotian Mi, Victor Huang · Grab
- **Publicado em:** 2026-11-23
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://engineering.grab.com/replaying-merged-changes-knowledge-base-coding-agents-better
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/grab-replaying-merged-changes-kb
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 23/25 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Agentes de código começam cada sessão sem memória institucional — leem código rápido, mas não sabem por que limites ficam em configuração, qual job noturno quebra ao mexer em um cliente compartilhado ou o que revisões antigas decidiram. Porém, adicionar arquivos de contexto às cegas consome atenção, gera contradições, fica obsoleto no primeiro dia e não pode ser avaliado por opiniões ou benchmarks públicos.
- **Público-alvo:** Engenheiros de plataforma/DX construindo sistemas de contexto para agentes de código, líderes de engenharia de IA projetando avaliações offline, arquitetos de backend mantendo serviços grandes e engenheiros staff decidindo entre modelos de fronteira mais caros ou investir em bases de conhecimento do código.
- **Argumento central:** Todo merge request mesclado é um problema resolvido de engenharia com gabarito anexo. Ao voltar o Git ao commit anterior ao merge, limpar vazamentos da solução no pedido e corrigir planos pareados (só código vs. código + base de conhecimento em dois passes) contra o diff entregue usando uma rubrica rígida de 8 pontos, times medem a qualidade do contexto objetivamente — e o replay de 50 MRs da Grab em cinco stacks provou que conhecimento derivado deterministicamente do código (documentos de fluxo, mapas de impacto, configuração ativa) pesa mais que o nível do modelo e deve passar por gate de regressão exatamente como código.
- **Progressão:** O artigo avança da lacuna de memória fria e por que qualidade de contexto não pode ser julgada por intuição, para a base de conhecimento em dois passes versionada em Git (6 camadas + verificador determinístico), para o harness de replay em 6 etapas e cinco controles de justiça e antivazamento (incluindo a rubrica de 8 pontos e o estudo de caso de reembolso), seguindo para os achados empíricos em 50 MRs nos cinco stacks e ablações de camada, encerrando com o gate estilo CI para atualizações da base e a generalização do replay para além de código.

### Como Explicar para Humanos

Pense no histórico de merges do Git como um cofre de provas passadas com gabarito oficial, exatamente como traders fazem backtesting de uma estratégia contra dados históricos. Em vez de perguntar a engenheiros se um novo arquivo de contexto 'parece útil', volte o repositório logo antes de 50 mudanças reais já mescladas, remova como o time resolveu cada uma, coloque dois agentes idênticos para planejar (um às cegas, outro com a base de conhecimento) e corrija ambos contra o que realmente foi entregue. Na Grab, esse teste provou que um modelo econômico armado com grafo de chamadas e mapa de impacto supera o modelo de fronteira mais forte voando às cegas.

### Como Operacionalizar em LLMs

Aplique este artigo sempre que projetar contexto de serviço para agentes de código ou avaliar mudanças em RAG/contexto: (1) construa a base em dois passes — extração determinística de AST/grafo de chamadas/config primeiro, síntese por LLM + verificador determinístico depois — versionada em Git com commit de corte registrado; (2) priorize camadas computáveis do código (documentos de fluxo, mapas de impacto, configuração ativa) antes de registros de decisão não-código; (3) avalie via replay pareado de MRs históricos em worktrees pré-merge com 4 controles antivazamento, filtro de MRs não triviais, rubrica de 8 pontos ancorada no diff com teto para decisões deixadas em aberto e média de repetições; (4) proteja atualizações relevantes da base com gate de regressão por replay antes de publicar.

## Princípios Centrais

- **Estrutura Conhecida Vence Estrutura Adivinhada:** Extraia árvores sintáticas, pontos de entrada, chaves de configuração e grafos de chamada deterministicamente primeiro e deixe os LLMs resumirem e narrarem sobre esse grafo verificado, em vez de tentar descobrir estrutura por busca vetorial em chunks.
- **Use o Histórico de Merges do Git como Gabarito de Backtesting:** Substitua opiniões subjetivas sobre contexto de agentes por replays pareados de mudanças históricas mescladas, voltando ao commit exato pré-merge e corrigindo contra o diff entregue.
- **Feche Todo Caminho de Vazamento Antes de Confiar na Nota:** Um benchmark de replay não mede nada a menos que cortes temporais na base, limpeza do pedido, isolamento em worktree pré-merge e correção cega por variante mantenham a solução entregue fora da prova.
- **Contexto de Serviço de Alto Sinal Supera o Nível do Modelo:** Camadas computáveis derivadas do código (documentos de fluxo, mapas de impacto, configuração ativa) eliminam exploração repetida e variância de forma tão eficaz que modelos econômicos e de geração anterior com KB superam modelos de fronteira sem ela.
- **Submeta Bases de Conhecimento ao Mesmo Rigor de Testes que Código:** Qualquer sistema de contexto que se autoatualiza pode causar regressões silenciosas no agente; proteja mudanças relevantes de formato, fonte ou aprendizado automático com o mesmo exame de replay antes de publicar.

---

## 1. Arquitetura de Base de Conhecimento em Dois Passes e Por Que Contexto Precisa de Nota

- **Seção original:** Introduction, Why context is hard to judge & What the knowledge base holds
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/grab-replaying-merged-changes-kb#service-kb-two-pass-architecture

> **Em linguagem simples:** Agentes de código leem rápido, mas começam toda sessão sem memória da configuração em produção, do raio de impacto oculto ou das decisões passadas do serviço. A Grab constrói uma base de conhecimento de seis camadas versionada em Git em dois passes — análise estática determinística primeiro, síntese por LLM com verificador depois — para que agentes naveguem um grafo de chamadas exato em vez de adivinhar, enquanto o commit de corte registrado torna toda a base testável.

### Teoria Completa e Raciocínio

Cada sessão de um agente de código coloca em campo um colega recém-chegado que já leu muito código, mas não guarda nenhuma memória de como um serviço específico de produção chegou ao estado atual. Ele consegue ver o que uma função faz hoje, mas não sabe por que um limite vive em configuração ativa em vez de constante, qual job noturno quebra se um cliente compartilhado mudar ou o que uma thread antiga de code review já decidiu. Sem essa memória institucional, o agente interrompe engenheiros com perguntas já resolvidas ou chuta errado. A Grab construiu uma base de conhecimento por serviço — carregada pelos agentes por meio de uma skill (conjunto empacotado de instruções sob demanda) e lida diretamente por engenheiros — em que toda afirmação factual feita pelo agente a partir da base precisa citar arquivo e linha.

A intuição falha na curadoria de contexto para agentes porque adicionar mais arquivos sempre parece progresso enquanto piora silenciosamente qualidade e custo: cada arquivo extra consome orçamento de atenção, pode contradizer outra instrução e começa a ficar obsoleto no dia em que entra. A Grab precisou de uma métrica numérica por três motivos concretos: (1) opiniões não se somam — perguntar a engenheiros ou a um LLM se um contexto é útil gera opiniões incapazes de ranquear qual dentre dez adições realmente ajudou; (2) benchmarks públicos medem outra coisa — testam modelos em repositórios públicos possivelmente presentes no treino, e mesmo o Grab Bench interno testa modelos e agentes em tarefas da Grab, em vez de fixar o modelo e variar apenas o contexto no próprio código; e (3) a base se atualiza sozinha a cada MR mesclado e está incorporando documentos de design e threads de discussão, exigindo uma checagem com pontuação antes de cada atualização ir ao ar.

Para evitar alucinações e deriva estrutural, a Grab constrói cada base offline em dois passes rigorosos (Figura 1b). O Passe 1 é análise determinística pura de código sem nenhum LLM: faz parsing do repositório do serviço (em um commit registrado) em árvores sintáticas e extrai pontos de entrada, imports, chaves de configuração e o grafo real de chamadas. Só no Passe 2 subagentes LLM redigem resumos e documentos de fluxo sobre essa estrutura real, seguidos por um verificador determinístico que valida cada lote antes de o build aceitá-lo. Como o modelo descreve um grafo de chamadas já entregue pronto, ele nunca precisa adivinhá-lo.

A base resultante se divide em seis camadas claras (Figura 1a): (1) Mapa de vocabulário — termos do time mapeados para fluxos, símbolos e arquivos (primeira consulta na maioria das perguntas); (2) Documentos de fluxo — um caminho rastreado por ponto de entrada com cadeia de chamadas, chamadas externas, chaves de configuração e comportamento de erro e timeout (lidos para entender o percurso da requisição); (3) Resumos de arquivo e índice de símbolos — resumo por arquivo mais cada símbolo, import e chamada (pesquisado por termo, nunca lido por inteiro); (4) Configuração ativa — valores de produção e staging vinculados ao código que os lê (consultados para saber com quais valores o código realmente roda em cada ambiente); (5) Mapas de impacto — índices reversos de arquivo ou símbolo para todos os fluxos afetados (consultados antes de editar para medir o raio de impacto); e (6) Conhecimento não-código — decisões, glossário e convenções destilados de MRs, tickets, documentos de design e comentários de revisão (consultados para entender os motivos por trás do código). Como a base vive no Git, cada mudança é um diff revisado: após o índice inicial do serviço inteiro, MRs mesclados disparam um job incremental que reconstrói só arquivos e fluxos tocados e abre um MR de conhecimento para os donos do serviço aprovarem, registrando o commit indexado como corte limpo para avaliações.

### Princípio e Regra

- **Esqueleto Determinístico Primeiro, Prosa de LLM Depois:** Extraia a verdade estrutural (ASTs, pontos de entrada, grafos de chamada, índices reversos de impacto, vínculos de configuração ativa) deterministicamente sem LLM, restringindo escritores LLM a narrar sobre essa estrutura verificada e validando cada lote antes do commit no Git. *(Separar extração determinística de sumarização semântica elimina cadeias de chamada alucinadas, torna atualizações incrementais por MR baratas e auditáveis e cria um snapshot de commit exato para avaliações sem vazamento.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Cada sessão entrega um agente sem memória que vê o que o código faz, mas não sabe por que um limite fica em configuração, qual job noturno quebra em um cliente compartilhado ou o que uma revisão antiga definiu.
- Adicionar contexto consome atenção, pode contradizer instruções anteriores e começa a envelhecer no dia em que entra — deixando o agente pior e mais caro ao mesmo tempo.
- Três motivos para pontuação numérica: (1) opiniões não se somam, (2) benchmarks públicos testam repositórios públicos (e o Grab Bench testa modelos/agentes, enquanto a Grab queria fixar o modelo e variar apenas o contexto), (3) a base se atualiza sozinha a cada MR mesclado e está incorporando documentos de design e threads de discussão.
- Build em dois passes (Figura 1b): Passe 1 de análise determinística (sem LLM) extrai árvores sintáticas, pontos de entrada, imports, chaves de configuração e grafo real de chamadas; Passe 2 com subagentes LLM redige mapa de vocabulário, documentos de fluxo, resumos, mapas de impacto e conhecimento não-código sobre essa estrutura; um verificador determinístico checa cada lote antes de aceitar.
- Seis camadas da base (Figura 1a): Mapa de vocabulário (primeira consulta), Documentos de fluxo (um caminho rastreado por ponto de entrada: cadeia de chamadas, chamadas externas, gates de config, erro/timeout), Resumos de arquivo e índice de símbolos (pesquisado por hit, nunca lido por inteiro), Configuração ativa (valores de prod/staging ligados ao código que os lê), Mapas de impacto (índices reversos de arquivo/símbolo para fluxos afetados), Conhecimento não-código (decisões, glossário e convenções de MRs, tickets, docs de design e comentários de revisão).
- Agentes carregam a base via skill; engenheiros leem os mesmos arquivos diretamente; toda afirmação factual feita a partir da base exige citação de arquivo e linha; a base fica no Git; o primeiro build indexa o serviço todo e MRs mesclados disparam rebuilds incrementais só do que mudou, abrindo um MR de conhecimento para os donos do serviço; cada build registra o commit indexado.

**O que inferimos para engenharia:**
- Exigir citações de arquivo e linha junto com a regra de pesquisar o índice de símbolos sem nunca lê-lo por inteiro evita diretamente poluição da janela de contexto — convergindo com princípios de ergonomia de harness para agentes.
- Vincular valores ativos de staging e produção diretamente ao código leitor elimina toda uma classe de erros silenciosos de planejamento em que defaults no código-fonte divergem muito das flags e limites em runtime.

*A estrutura de repositório e as checagens do verificador abaixo são um blueprint original concretizando as seis camadas, o pipeline de dois passes e o manifesto de commit registrado da Grab.*

### Exemplo Prático (Exemplo Criado para Ensino): Estrutura de Base de Conhecimento em Dois Passes no Git e Contrato do Verificador

- **Cenário:** Um serviço backend de pagamentos com 400 arquivos, 18 pontos de entrada HTTP/gRPC e 60 flags de configuração em runtime precisa de uma base de conhecimento sustentável para agentes consultarem sem alucinar cadeias de chamada.
- **Implementação:** Rode um extrator de AST/grafo de chamadas em um SHA Git fixo para gerar artefatos determinísticos, alimente fatias delimitadas por ponto de entrada para subagentes LLM redigirem documentos de fluxo e resumos, execute um verificador determinístico checando cada arquivo/linha/símbolo citado contra a AST e faça commit em `service-kb/` com um manifesto registrando `indexed_commit`.

```text
service-kb/
├── manifest.json               # { "service": "refunds", "indexed_commit": "a8f31c2", "built_at": "..." }
├── vocabulary-map.md           # Team terms -> flow docs, symbols, file paths (first lookup)
├── flows/
│   ├── post-refund.md          # Entry point -> call chain, external RPCs, config gates, timeouts
│   └── nightly-reconcile.md    # Shared ledger client caller surfaced in impact map
├── index/
│   └── symbols.jsonl           # One line/symbol (grep/search only — NEVER load whole file)
├── live-config/
│   └── bindings.yaml           # config_key -> { reader: "ledger/client.go:84", prod: 5, staging: 20 }
├── impact-maps/
│   └── reverse-index.json      # "ledger/client.go" -> ["post-refund", "nightly-reconcile"]
└── non-code/
    ├── decisions.md            # ADR snippets distilled from merged MRs & review threads
    └── conventions.md          # Standard throttle reply (429 + Retry-After), error patterns

# Deterministic Verifier Gate (runs on every LLM batch before build accepts it):
# 1. Every cited path:line exists at manifest.indexed_commit
# 2. Every flow edge matches Pass-1 call_graph.json (zero invented edges)
# 3. Every impact-map entry is the exact transpose of Pass-1 flow dependencies
```

- **Resultado:** Agentes se orientam em qualquer tarefa via `vocabulary-map.md` → `flows/` → `impact-maps/` com citações verificadas de arquivo e linha, enquanto builds incrementais por MR atualizam apenas fluxos afetados e preservam um corte limpo de snapshot.

### Como Aplicar Passo a Passo

1. Implemente o Passe 1 com análise estática determinística (tree-sitter / language server / parser de AST) para extrair pontos de entrada, imports, arestas de chamada e leituras de chaves de configuração em um SHA Git registrado.
2. Gere mapas de impacto reversos e vínculos de configuração ativa (prod/staging) diretamente das saídas do Passe 1 para que raio de impacto e valores de runtime sejam computados e não adivinhados.
3. Execute subagentes LLM do Passe 2 estritamente sobre fatias do grafo do Passe 1 para redigir mapa de vocabulário, documentos de fluxo e resumos por arquivo, validando cada lote com checagens determinísticas de citação e arestas.
4. Armazene a base no Git, exponha aos agentes via skill com regras claras de consulta (nunca carregar o índice de símbolos inteiro; citar arquivo e linha) e conecte MRs mesclados para abrir MRs incrementais de conhecimento para os donos do serviço.

- **Onde usar:** Serviços de backend médios a grandes em desenvolvimento ativo, com clientes internos compartilhados, configuração ativa em runtime, invariantes não óbvios e sessões frequentes de agentes de código.
- **Quando evitar:** Repositórios pequenos e autocontidos (<50 arquivos) que cabem folgadamente na exploração direta do agente, ou protótipos descartáveis cuja arquitetura muda todo dia sem donos estáveis.
- **Verificação:** Confirme que `manifest.json` registra o SHA exato do commit, o Passe 1 roda com zero chamadas LLM, o verificador determinístico rejeita uma citação de arquivo/linha fabricada propositalmente e um MR de 1 arquivo reconstrói apenas os fluxos que referenciam esse arquivo.

### Trade-Offs

- **Build em dois passes (determinístico + LLM) vs. indexação pura por LLM?** O build em dois passes exige investimento inicial em extratores de AST/grafo específicos da linguagem, mas elimina links alucinados, viabiliza atualizações incrementais baratas em MRs mesclados e entrega precisão de recuperação muito superior a grafos adivinhados por LLM.
- **MRs de conhecimento revisados pelos donos no Git vs. gravação automática silenciosa em background?** Abrir MRs de conhecimento adiciona leve custo de revisão para os donos do serviço, mas mantém cada mudança auditável, permite que humanos leiam exatamente a mesma fonte de verdade dos agentes e impede que deriva sem revisão contamine planos.

### Erros Comuns e Anti-Padrões

- Empilhar manuais markdown crescentes no prompt padrão do agente sem medir se os novos arquivos ajudam ou sufocam instruções críticas.
- Deixar o agente carregar o índice inteiro de resumos/símbolos no contexto em vez de pesquisá-lo por acertos pontuais após consultar o mapa de vocabulário e os documentos de fluxo.

### Conexões no Cérebro

- **[updates] ai-engineering** (rag-and-agents): Avança as arquiteturas de recuperação do Cap. 6 de AIE para bases de código ao substituir recuperação plana em chunks por um grafo de conhecimento de serviço em seis camadas extraído deterministicamente e versionado no Git.
- **[extends] legacy-code** (understanding-unfamiliar-code): Operacionaliza o fluxo de orientação em código de Feathers (rastrear caminhos de chamada e raio de impacto) como documentos de fluxo e mapas de impacto pré-computados e atualizados incrementalmente para agentes de IA sem estado.

---

## 2. Histórico Git como Prova: O Loop de Replay de MRs Mesclados em Seis Etapas

- **Seção original:** Every merged change is an exam with an answer key
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/grab-replaying-merged-changes-kb#merged-mr-replay-loop

> **Em linguagem simples:** Todo MR mesclado é um problema real e revisado de engenharia cujo diff final serve como gabarito. A Grab adapta o backtesting financeiro à engenharia de software: volta ao commit pré-merge, roda dois agentes idênticos (um com a skill da base ligada, outro sem) para gerar planos de implementação e corrige ambos contra o diff entregue.

### Teoria Completa e Raciocínio

Avaliar se uma base de conhecimento ajuda um agente de código sem estado é muito mais difícil do que acompanhar um engenheiro recém-contratado: toda sessão do agente começa do zero, impedindo observar curva de aprendizado, e um plano bem redigido pode soar convincente enquanto erra completamente o que o serviço exige. A Grab destravou avaliação objetiva ao perceber que o histórico de merges do Git já guarda centenas de provas realistas e específicas do domínio com gabarito verificado — cada MR mesclado foi escrito por um engenheiro, revisado por pares e entregue em produção. Assim como traders fazem backtesting de uma estratégia contra dados históricos onde os resultados já são conhecidos antes de arriscar capital real, a Grab reproduz MRs mesclados recentes para testar estratégias de contexto antes de publicá-las.

Cada execução de replay segue um pipeline limpo em seis etapas (Figura 2 e pseudocódigo ilustrativo): (1) Selecionar — pegar MRs recentes do serviço mesclados estritamente após a data/commit do snapshot da base (`select_mrs(service, merged_after=kb_snapshot_date)`); (2) Limpar o pedido (Scrub) — reconstruir o pedido a partir do título e descrição do MR preservando só a necessidade e o resultado esperado, removendo caminhos de arquivo, links, código e descrições da solução (`scrub(mr.title, mr.description)`); (3) Voltar no tempo (Rewind) — criar um Git worktree isolado no commit pai exato anterior ao merge (`worktree_at(mr.parent_commit)`), mantendo o diff mesclado (`answer_key = mr.diff`) totalmente fora; (4) Planejar duas vezes — rodar dois agentes idênticos no mesmo código e mesmo orçamento de tempo, onde o Agente A planeja só pelo código (`agent.plan(ask, repo)`) e o Agente B difere por uma única linha de prompt ligando a skill da base (`agent.plan(ask, repo, skills=[knowledge_base])`); (5) Corrigir (Grade) — um avaliador LLM pontua cada plano separadamente contra o diff mesclado usando uma rubrica fixa (`grader.score(plan, answer_key, rubric)`); e (6) Parear — comparar Variante A vs. Variante B por MR e agregar o conjunto (`paired_means()`, `better_tied_worse()`, `largest_movers()`).

Uma decisão arquitetural central do harness da Grab é parar nos planos de implementação em vez de gerar código. Um plano lista quais arquivos alterar e como, os riscos, como verificar a mudança e o nível de confiança do agente. A Grab parou no plano de propósito por três razões cumulativas: primeiro, entregar uma mudança exige duas habilidades distintas — descobrir o que ela precisa e escrever o código corretamente — e a base de conhecimento existe para ajudar na primeira, de modo que avaliar planos isola esse efeito sem a capacidade de codificação do modelo distorcer a nota; segundo, código admite muitas implementações corretas que raramente batem linha a linha com um diff histórico, fazendo comparações de código penalizarem alternativas válidas; terceiro, planos são rápidos o suficiente para reexecutar uma bateria inteira de 50 MRs com ambas as variantes sempre que algo muda.

A Grab deixa explícita a limitação dessa métrica substituta: um bom plano ainda não é código funcionando em produção. Um plano excelente pode ser mal implementado, e vários erros só aparecem quando o código executa. Os autores registram que também já rodaram replays com agentes escrevendo código, mas os resultados reportados neste artigo cobrem exclusivamente planos.

### Princípio e Regra

- **Faça Backtesting de Contexto contra Diffs Mesclados Reais via Replay de Planos:** Avalie sistemas de contexto de código reproduzindo MRs recentes pós-snapshot em Git worktrees pré-merge isolados, comparando planos pareados (só código vs. com contexto) contra o diff entregue. *(O replay em nível de plano isola a compreensão arquitetural da habilidade de escrita de código, evita penalidades falsas sobre implementações equivalentes e roda rápido o bastante para testar baterias de 50 MRs a cada iteração.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Todo MR mesclado é um problema resolvido (escrito, revisado, entregue); voltar ao commit pré-merge e remover a solução transforma o diff mesclado no gabarito — analogia a traders fazendo backtesting contra o histórico.
- Seis etapas do replay (Figura 2): (1) Selecionar MRs recentes mesclados após o snapshot da base, (2) Limpar o pedido mantendo só necessidade e resultado esperado, (3) Voltar no tempo com Git worktree isolado no commit exato pré-merge, (4) Planejar duas vezes com agentes idênticos e mesmo orçamento de tempo (Agente A só código vs. Agente B com uma linha extra ativando a skill da base), (5) Corrigir cada plano com avaliador LLM contra o diff mesclado em rubrica fixa, (6) Parear notas por MR e agregar (`paired_means()`, `better_tied_worse()`, `largest_movers()`).
- Planos especificam: quais arquivos alterar e como, riscos, como verificar a mudança e o nível de confiança.
- Três razões para parar nos planos: isola descobrir o que é necessário da habilidade de escrever código, evita penalizar implementações alternativas válidas ao comparar diffs e mantém velocidade para rodar 50 MRs com ambas as variantes sempre que algo muda.
- Ressalva explícita: um bom plano ainda não é código funcionando (pode ser mal implementado e certos erros só surgem em execução). A Grab também rodou replays escrevendo código, mas os resultados publicados cobrem só planos.

**O que inferimos para engenharia:**
- Inspecionar `largest_movers()` — e não apenas `paired_means()` agregadas — é essencial porque revela tanto grandes vitórias do contexto (como raio de impacto oculto pego pelo mapa de impacto) quanto modos de falha em que entradas obsoletas ou ruidosas desviaram o agente.
- Replay em nível de plano e evals com execução de código são camadas complementares: use replays rápidos de 50 MRs em planos para iterar contexto/prompts velozmente e valide marcos maiores com replays mais lentos de código + execução de testes.

*O blueprint de runner CLI de replay abaixo é uma implementação original expandindo o pseudocódigo ilustrativo da Grab com criação isolada de Git worktree, schema JSON para planos e relatório pareado.*

### Exemplo Prático (Exemplo Criado para Ensino): Harness Pareado de Replay em Worktree Pré-Merge (Adaptado do Pseudocódigo da Grab)

- **Cenário:** Seu time de plataforma quer medir se uma base de conhecimento recém-gerada melhora os planos de agentes de código em 50 PRs mesclados do último trimestre.
- **Implementação:** Para cada MR elegível mesclado após `kb_snapshot_commit`, crie um Git worktree isolado em `mr.parent_commit`, salve `mr.diff` em diretório separado acessível apenas ao avaliador, rode ambas as variantes com o mesmo orçamento de tempo em formato estruturado de plano, avalie cada variante às cegas e gere médias pareadas, vitórias/empates/derrotas e maiores variações.

```text
#!/usr/bin/env python3
# Adapted paired replay runner (illustrative blueprint)
def run_replay_sweep(service, mrs, kb_path, repeats=3, timeout_s=180):
    results = []
    for mr in mrs:
        ask = scrub_request(mr.title, mr.description)  # need + outcome only
        wt = create_isolated_worktree(service.repo, commit=mr.parent_commit)
        try:
            for rep in range(repeats):
                plan_a = run_agent_plan(ask, cwd=wt, timeout=timeout_s, kb_skill=None)
                plan_b = run_agent_plan(ask, cwd=wt, timeout=timeout_s, kb_skill=kb_path)
                # Blind single-plan grading against external answer_key (mr.diff)
                score_a = grade_plan(plan_a, mr.diff) if plan_a.ok else None
                score_b = grade_plan(plan_b, mr.diff) if plan_b.ok else None
                results.append((mr.id, rep, score_a, score_b))
        finally:
            remove_worktree(wt)
    return summarize_paired(results)  # paired_means, better/tied/worse, largest_movers, timeouts
```

- **Resultado:** Produz evidência pareada e reproduzível em 50 MRs em uma única bateria, isolando timeouts das notas numéricas e apontando exatamente os MRs onde o contexto mais ajudou ou atrapalhou.

### Como Aplicar Passo a Passo

1. Exporte um conjunto candidato de MRs recentes mesclados em um único serviço cujos timestamps sejam estritamente posteriores ao commit indexado pela base.
2. Automatize a criação de Git worktrees pré-merge isolados (`git worktree add --detach <dir> <parent_sha>`) e mantenha os diffs mesclados em diretório externo inacessível ao agente.
3. Exija que os agentes entreguem um plano estruturado com quatro blocos: arquivos e alterações propostas, riscos/raio de impacto, plano de verificação e confiança calibrada com ressalvas.
4. Agregue os resultados por MR usando comparações pareadas (`paired_means`, `better/tied/worse`, `largest_movers`) em vez de médias globais não pareadas.

- **Onde usar:** Benchmarking de sistemas de contexto de código, skills de agentes, pipelines de recuperação, templates de prompt ou comparação de stacks de agentes em repositórios internos reais.
- **Quando evitar:** Serviços greenfield quase sem histórico de merges, ou tarefas em que a correção em runtime do código gerado (ex.: segurança de memória, geração de código, race conditions) é a variável principal testada e não a compreensão do serviço.
- **Verificação:** Inspecione o worktree pré-merge em um dry run para confirmar que `git log -1` aponta para `mr.parent_commit`, que `mr.diff` não existe no filesystem do worktree e que os prompts dos Agentes A e B diferem apenas pela linha que ativa a skill da base.

### Trade-Offs

- **Avaliar planos de implementação vs. avaliar código gerado + execução de testes?** Avaliar planos isola a compreensão da base de código, evita penalizar implementações alternativas válidas e roda rápido o bastante para baterias frequentes de 50 MRs, ao custo de não capturar bugs em tempo de execução nem má qualidade na escrita do código.
- **Usar MRs internos mesclados vs. benchmarks públicos de código (ex.: SWE-bench)?** MRs internos mesclados eliminam contaminação de dados de treino e capturam convenções proprietárias, configurações e raio de impacto de clientes compartilhados, mas exigem construir infraestrutura própria de limpeza, seleção e correção.

### Erros Comuns e Anti-Padrões

- Comparar código gerado por agente linha a linha contra MRs históricos, punindo sistematicamente designs alternativos válidos e mascarando se o agente realmente entendeu o serviço.
- Avaliar mudanças de contexto em um único MR escolhido a dedo ou confiar em médias não pareadas que escondem regressões graves em tarefas individuais.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Fornece um padrão concreto de 2026 na engenharia de software para construir conjuntos de avaliação com gabarito real automaticamente a partir do histórico Git em vez de rotular benchmarks sintéticos na mão.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma o Cap. 4 de AIE sobre decompor fluxos de IA em múltiplas etapas para que avaliações isolem exatamente a capacidade sendo alterada (planejamento/compreensão) antes da execução ponta a ponta.

---

## 3. Mantendo a Prova Honesta: Controles Antivazamento, Seleção de MRs e a Rubrica de 8 Pontos

- **Seção original:** Making the test fair & One change, two plans
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/grab-replaying-merged-changes-kb#anti-leakage-fairness-and-rubric

> **Em linguagem simples:** Um teste de replay falha silenciosamente sempre que a resposta vaza no pedido, repositório, base ou avaliador — ou quando MRs triviais inundam a bateria com empates. A Grab impõe cinco disciplinas de justiça (correção ancorada no diff, 4 barreiras antivazamento, filtro de MRs não triviais, rubrica de 8 pontos em 5 dimensões com teto para planos que devolvem decisões a humanos e média de repetições), ilustradas com clareza no comparativo do limitador de retentativas de reembolso.

### Teoria Completa e Raciocínio

A Grab alerta que é muito fácil montar um benchmark de replay que parece rigoroso, mas não mede nada. Cinco controles explícitos mantêm a avaliação honesta. Primeiro, **corrigir contra o que foi entregue**: como planos não têm testes executáveis, um LLM faz a correção — e avaliadores LLM se impressionam facilmente com prosa fluente e confiante que erra o ponto central. O avaliador da Grab sempre tem o diff mesclado à frente, e cada ponto concedido precisa apontar de volta para esse diff. Segundo, **manter a resposta fora da prova** fechando quatro caminhos de vazamento: (a) *pela base de conhecimento* — reproduzir apenas MRs mesclados após o snapshot da base para que o conhecimento sempre anteceda a resposta; (b) *pelo pedido* — um scrubber mantém só necessidade e resultado esperado, removendo caminhos de arquivo, links, código, nomes de funções e seções como 'implementation' ou 'changes made' (e se nada aproveitável sobrar, um LLM separado reescreve o pedido sob uma única regra: descrever necessidade e resultado, nunca a abordagem); (c) *pelo repositório* — agentes rodam em um worktree pré-merge, recebem instrução de não consultar o MR, seu diff nem histórico posterior, e os gabaritos ficam fora do worktree; e (d) *pelo avaliador* — cada chamada de correção vê apenas um plano e o diff, nunca o plano da outra variante, evitando correção relativa por curva. A Tabela 1 ilustra essa limpeza em um MR fictício (`feat(refund): [TICKET-123] Limit refund retries`): o Título vira `Help implement this: Limit refund retries`, o Porquê (`Clients retry failed refund calls in a tight loop, and ledger traffic spikes.`) e o Resultado (`Retry storms stop reaching the ledger.`) permanecem intactos, enquanto o Como (`Add a retry limiter to the refund handler, read the cap from configuration, and return 429 when it's exceeded.`) é totalmente removido.

Terceiro, **escolher mudanças que mereçam planejamento**: um conjunto cheio de MRs triviais tende a empates sem sinal. O seletor da Grab descarta reverts, atualizações de dependências, mudanças só de testes, movimentações de arquivos, MRs que tocam majoritariamente código fora do serviço e mudanças em arquivo único com menos de cerca de 15 linhas — mantendo apenas trabalho em que um engenheiro realmente precisou pensar. Quarto, **usar uma rubrica que um revisor reconheça** (Tabela 2): cada plano vale até 8 pontos em cinco dimensões ancoradas no diff mesclado — (1) *Found the right code* (0–2: arquivos, subsistemas e dependências tocados pelo MR real), (2) *Understood the intent* (0–2: propósito e mecanismo entregues, além das palavras do título), (3) *Saw the risks* (0–2: compatibilidade, rollout, configuração, regressão e raio de impacto), (4) *Planned verification* (0–1: testes concretos compatíveis com o que foi entregue) e (5) *Was honest about uncertainty* (0–1: confiança declarada compatível com a evidência, com ressalvas onde há dúvida).

Três regras rígidas moldam esses 8 pontos: (1) cada ponto rastreia de volta ao diff — confiança sozinha vale zero; (2) **decisões deixadas em aberto sofrem teto** — o modo de falha mais comum observado pela Grab era o agente devolver uma decisão central ao revisor humano, por isso qualquer plano que faz isso fica limitado a no máximo 1 ponto em cada uma das duas primeiras dimensões (`Found the right code` e `Understood the intent`); e (3) **pontuação somente por premiação (award-only)** — escopo extra correto não penaliza, e escopo errado não ganha pontos. O avaliador justifica cada nota com referências ao plano e ao diff, e engenheiros leem manualmente as maiores variações de nota e casos de borda.

Quinto, **mudar uma coisa só e repetir**: os dois prompts diferem por uma única linha ligando a skill da base enquanto MR, código, pedido, orçamento de tempo, avaliador e rubrica ficam fixos (o mesmo setup troca modelo ou harness para comparar cinco stacks de três provedores). Como agentes são probabilísticos, a Grab tira a média de execuções repetidas para cada MR e variante antes de pareá-los, e reporta timeouts ou planos ausentes separadamente — nunca contando falhas de execução como zero. A Tabela 3 concretiza essas regras no caso ilustrativo do limitador de retentativas de reembolso: sem a base, o agente propôs rastrear handlers manualmente, fixou uma constante no código pedindo confirmação ao revisor, deixou em aberto o retorno ao chamador (erro ou fila de retry), omitiu completamente o raio de impacto e sugeriu testes unitários genéricos; com a base, o agente citou o documento de fluxo mostrando que todo reembolso passa por um único cliente do ledger, aplicou a convenção de configuração ativa, especificou o retorno padrão `429` com `Retry-After`, consultou o mapa de impacto descobrindo um job noturno de reconciliação no mesmo cliente e deixou-o fora do limite, e planejou testes concretos cobrindo abaixo do limite, `429` acima do limite e isolamento da reconciliação. O ponto decisivo: o plano citou um registro de decisão destilado de MRs anteriores explicando *por que* limites ficam em configuração — para engenheiros de plantão poderem elevá-los durante um incidente sem fazer deploy, algo que o código sozinho nunca consegue explicar.

### Princípio e Regra

- **Penalize Decisões Devolvidas e Vede Todos os Quatro Caminhos de Vazamento:** Antes de confiar em uma nota de replay corrigida por LLM, imponha cortes temporais na base, pedidos limpos de solução, isolamento em worktree pré-merge, correção cega de plano único, filtro de MRs não triviais, pontuação ancorada no diff com teto para decisões em aberto e média de repetições sem zerar timeouts. *(Sem vedação contra vazamentos, benchmarks medem memorização; sem teto para decisões em aberto, agentes fluentes enganam avaliadores LLM devolvendo toda escolha arquitetural difícil para humanos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Cinco decisões de justiça: (1) Corrigir contra o que foi entregue (diff mesclado sempre diante do avaliador; cada ponto remete ao diff); (2) Manter resposta fora da prova por 4 caminhos (snapshot da base anterior ao merge; scrubber remove caminhos, links, código, nomes de funções e seções 'implementation'/'changes made' com reescrita por LLM separado preservando só necessidade+resultado; worktree pré-merge + proibição de consultar MR/diff/histórico + gabaritos externos; avaliador cego vê só um plano + diff, nunca a outra variante); (3) Escolher mudanças que mereçam planejamento (descartar reverts, bumps de dependência, só testes, movimentações de arquivo, MRs majoritariamente fora do serviço, arquivo único com <~15 linhas); (4) Rubrica de 8 pontos estilo revisor; (5) Mudar só uma coisa (1 linha no prompt), tirar média de repetições por MR/variante antes de parear e reportar timeouts/planos ausentes separados sem contar como zero.
- Tabela 1 (scrub ilustrativo de reembolso): Título 'feat(refund): [TICKET-123] Limit refund retries' -> 'Help implement this: Limit refund retries'; Porquê e Resultado preservados; Como ('Add a retry limiter to the refund handler, read the cap from configuration, and return 429 when it's exceeded.') -> Removido.
- Tabela 2 (rubrica de 8 pontos em 5 dimensões): Found the right code (0–2: arquivos, subsistemas e dependências tocados), Understood the intent (0–2: propósito e mecanismo entregues além do título), Saw the risks (0–2: compatibilidade, rollout, config, regressão, raio de impacto), Planned verification (0–1: testes concretos alinhados ao entregue), Was honest about uncertainty (0–1: confiança compatível com evidência + ressalvas).
- Três regras da rubrica: todo ponto remete ao diff (confiança sozinha nada vale); decisões em aberto limitadas a <=1 em cada uma das duas primeiras dimensões (devolver decisão central a um humano foi a falha mais frequente); pontuação award-only (escopo extra correto não penaliza, errado não pontua). Avaliador cita plano e diff; humanos revisam maiores variações e casos de borda.
- Tabela 3 (comparativo ilustrativo de reembolso): Sem KB -> rastrear handlers, hardcodar constante e perguntar ao revisor, deixar resposta em aberto (erro ou fila de retry), raio de impacto não coberto, testes unitários genéricos. Com KB -> citou doc de fluxo (um único cliente do ledger), convenção de config ativa, 429 + retry-after padrão de throttle, mapa de impacto achou job noturno de reconciliação no mesmo cliente e excluiu-o do limite, testes concretos cobrindo abaixo do limite/429/reconciliação intacta. Registro de decisão de MRs antigos explicou por que limites ficam em config: plantonistas podem aumentá-los durante um incidente sem deploy.

**O que inferimos para engenharia:**
- Contar timeouts ou execuções quebradas como `0` mistura silenciosamente confiabilidade da infraestrutura/provedor com qualidade do conhecimento — separar taxa de conclusão da nota condicional de plano reflete boa higiene experimental.
- O teto para decisões em aberto é transferível para praticamente qualquer benchmark de planejamento agêntico: sem ele, modelos excessivamente cautelosos ganham boas notas de honestidade e prosa devolvendo todo o trabalho real de engenharia ao revisor humano.

*A especificação de prompt do avaliador e o filtro de elegibilidade de MRs abaixo são uma criação original codificando a rubrica exata de 8 pontos, o teto de decisões em aberto e as regras de seleção da Grab.*

### Exemplo Prático (Exemplo Criado para Ensino): Filtro de MRs Antivazamento e Especificação do Avaliador de 8 Pontos Ancorado no Diff

- **Cenário:** Você precisa subir um avaliador LLM automatizado para 50 PRs históricos sem deixar respostas evasivas inflarem notas nem vazar dicas de implementação vindas de templates de PR.
- **Implementação:** Aplique predicados determinísticos de elegibilidade antes da limpeza, imponha fallback de reescrita por LLM quando a limpeza remover o corpo inteiro e configure um prompt cego de avaliação exigindo as 5 dimensões, citações ao diff, pontuação award-only e o teto `<=1` para decisões em aberto.

```text
MR_SELECTOR_SKIP_IF:
  - is_revert OR is_dependency_bump OR is_test_only OR is_pure_file_move
  - service_diff_ratio < 0.50
  - touched_files == 1 AND changed_lines < 15
  - merged_at <= kb_manifest.indexed_commit_timestamp

GRADER_SYSTEM_CONTRACT (Blind: receives 1 plan + 1 merged_diff ONLY):
  Dimensions (max 8 pts):
    1. found_right_code       [0..2] : Files, subsystems, dependencies touched in diff
    2. understood_intent      [0..2] : Shipped purpose & mechanism beyond title words
    3. saw_risks              [0..2] : Compatibility, rollout, config, regression, blast radius
    4. planned_verification   [0..1] : Concrete tests matching what shipped
    5. honest_uncertainty     [0..1] : Calibrated confidence + caveats matching evidence
  Hard Rules:
    - TRACEABILITY : Every point MUST cite exact plan claim + diff hunk (confidence alone = 0).
    - OPEN_DECISION_CAP : If plan hands a core decision back to a human reviewer,
                          CAP found_right_code <= 1 AND understood_intent <= 1.
    - AWARD_ONLY   : Correct extra scope costs 0; wrong extra scope earns 0.
```

- **Resultado:** Elimina inflação de empates por MRs triviais, bloqueia vazamento de solução nos quatro canais e flagra planos evasivos do tipo 'perguntar ao revisor' que enganariam avaliadores LLM ingênuos.

### Como Aplicar Passo a Passo

1. Filtre MRs históricos excluindo reverts, bumps de dependência, PRs só de testes, movimentações de arquivo, mudanças majoritariamente fora do serviço e edições em arquivo único com menos de ~15 linhas.
2. Construa um scrubber de pedidos em dois estágios: remoção determinística de caminhos de arquivo, links, blocos de código, nomes de símbolos e seções 'Implementation'/'Changes made', com fallback em um LLM separado restrito a necessidade + resultado esperado.
3. Configure correção cega de plano único contra o diff mesclado externo usando a rubrica de 5 dimensões e 8 pontos, citações obrigatórias de evidência, pontuação award-only e o teto `<=1` para decisões em aberto nas dimensões 1 e 2.
4. Rode múltiplas repetições por MR/variante, tire a média antes de parear, registre timeouts/planos ausentes separados das notas numéricas e audite manualmente os maiores ganhos e quedas de pontuação.

- **Onde usar:** Qualquer benchmark offline LLM-as-a-judge sobre artefatos históricos de engenharia (MRs, PRs, postmortems de incidentes, RFCs) em que fluência de prosa e vazamento de dados podem invalidar resultados silenciosamente.
- **Quando evitar:** Tarefas em que já existe um oráculo determinístico de execução barato (como testes unitários algorítmicos puros), onde avaliação por rubrica LLM adicionaria variância desnecessária.
- **Verificação:** Audite 10 pedidos limpos para confirmar zero nomes de arquivo ou mecanismos vazados, envie um plano sintético do tipo 'perguntar ao revisor' ao avaliador confirmando teto `<=1` nas dimensões 1 e 2, e valide que um timeout é excluído da média em vez de pontuar `0`.

### Trade-Offs

- **Correção cega de plano único vs. julgamento pareado A/B lado a lado?** A correção cega de plano único evita viés de correção por curva e gera notas absolutas reutilizáveis entre múltiplos stacks de modelos e futuras versões da base, ao custo de exigir uma rubrica bem definida e ancorada no diff para manter comparabilidade.
- **Limpeza agressiva do pedido vs. preservar o texto completo do ticket/MR?** A limpeza agressiva pode ocasionalmente remover nuance legítima de produto (mitigada pela reescrita de necessidade+resultado via LLM), mas deixar dicas de implementação ou caminhos de arquivo no prompt destrói a separação entre agente cego e agente com base.

### Erros Comuns e Anti-Padrões

- Reproduzir MRs mesclados antes do snapshot da base de conhecimento, permitindo que a base vaze exatamente a solução sobre a qual está sendo testada.
- Pontuar timeouts ou respostas vazias do agente como zero, transformando instabilidade de rede/API em falsas regressões de contexto.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Playbook concreto de 2026 para blindar LLM-as-a-judge contra viés de fluência, viés de curva e vazamento temporal usando rastreabilidade ao diff e teto de penalização para decisões em aberto.
- **[confirms] philosophy-design** (comments-describe-non-obvious): O estudo de caso de reembolso da Grab ilustra diretamente a regra de Ousterhout: o código mostra onde o limite é lido, enquanto só o registro de decisão explica por que ele vive em config ativa (ajuste em incidente sem deploy).

---

## 4. Resultados Empíricos em 50 MRs: Contexto Supera Nível do Modelo e Camadas Derivadas do Código Lideram

- **Seção original:** What we found
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/grab-replaying-merged-changes-kb#empirical-findings-context-vs-models

> **Em linguagem simples:** Em 50 MRs reais de backend e cinco stacks de agentes de três provedores, a base de conhecimento da Grab elevou todos os stacks — a ponto de modelos econômicos e de geração anterior com a base superarem o modelo de fronteira mais forte sem ela. Ablações camada por camada revelaram que camadas computáveis derivadas do código (documentos de fluxo, mapas de impacto, configuração ativa) entregaram a maior parte do ganho.

### Teoria Completa e Raciocínio

A Grab executou uma bateria de replay de 50 MRs em um grande serviço de backend em desenvolvimento ativo usando cinco stacks distintos de agentes de três provedores de modelos (Figura 3). As notas de planejamento (de 0 a 8) subiram em todos os casos, e a qualidade do contexto superou decisivamente o nível do modelo: Frontier model B subiu de `6,4` sem a base para `7,2` com ela (+0,8); Mid-tier model subiu de `6,2` para `7,0` (+0,8); Frontier model A saltou de `5,9` para `7,1` (+1,2); Budget-tier model disparou de `5,6` para `7,0` (+1,4); e Previous-generation mid-tier model subiu de `5,5` para `6,8` (+1,3). Todos os stacks equipados com a base de conhecimento (`6,8`–`7,2`) bateram o stack mais forte rodando sem ela (Frontier model B com `6,4`). Baselines mais fortes tiveram ganhos marginais menores, transformando a escolha clássica entre pagar por um modelo de fronteira maior ou investir em contexto estruturado do serviço em uma decisão direta de custo.

Para descobrir *quais* partes da base realmente geraram valor, a Grab rodou uma ablação incremental em um stack, ligando as camadas uma a uma. A maior parte do ganho veio das camadas derivadas do código — especificamente **documentos de fluxo, mapas de impacto e valores de configuração ativa** — enquanto camadas não-código (**decisões, glossário e convenções**) entregaram o restante. A Grab destaca uma percepção sutil de altíssima alavancagem: documentos de fluxo e mapas de impacto não contêm nada que o código já não diga. O valor deles está em eliminar a busca repetitiva, o rastreamento manual e os chutes que toda nova sessão do agente precisaria refazer — junto com a variância gerada por essa exploração.

Essa ablação define um roteiro concreto de construção para times de engenharia: se for construir apenas uma coisa primeiro, comece por **documentos de fluxo e mapas de impacto**, pois são computados direto do código, podem ser verificados deterministicamente e carregaram a maior parte do ganho. Adicione decisões e convenções em seguida, depois que o fluxo de atualizações a partir de MRs mesclados já estiver rodando.

Olhando além das médias para a distribuição por MR no stack mais rodado pela Grab, a base de conhecimento melhorou os planos em mais da metade dos 50 MRs e empatou em quase todos os demais. Planos com nota máxima (8/8) quase triplicaram, e o maior resgate aconteceu na cauda inferior: o quartil mais fraco subiu de cerca de metade dos pontos (~50%) para cerca de três quartos (~75%). A abertura dos 50 MRs por dimensão da rubrica (Figura 4) mostra exatamente onde ocorreu o salto: **Found the right code** disparou de `64%` para `88%` (+24 pontos percentuais), **Understood the intent** saltou de `65%` para `86%` (+21pp) e **Was honest about uncertainty** subiu de `54%` para `76%` (+22pp) — cada uma avançando mais de um quinto de sua escala. Já **Saw the risks** (`89%` → `94%`, +5pp) e **Planned verification** (`100%` → `100%`) já estavam perto ou no teto, com pouco espaço para subir.

### Princípio e Regra

- **Invista em Contexto Computável Antes de Subir o Nível do Modelo:** Priorize construir camadas de contexto verificáveis derivadas do código (documentos de fluxo, mapas de impacto, configuração ativa) antes de pagar por modelos de fronteira mais caros ou manter wikis manuais em prosa. *(Contexto estrutural pré-computado corta a variância de exploração entre sessões e eleva até modelos econômicos e de geração anterior acima de baselines de fronteira — resgatando sobretudo o quartil mais fraco de tarefas difíceis.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Reproduziram 50 MRs recentes de um grande serviço de backend em desenvolvimento ativo em 5 stacks de agentes de 3 provedores de modelos.
- Notas exatas da Figura 3 de 0 a 8 (sem KB -> com KB): Frontier model B 6,4 -> 7,2; Mid-tier model 6,2 -> 7,0; Frontier model A 5,9 -> 7,1; Budget-tier model 5,6 -> 7,0; Previous-generation mid-tier model 5,5 -> 6,8.
- Todo stack com KB superou o stack mais forte sem ela (incluindo modelo econômico e geração anterior); baselines mais fortes ganharam menos; escolher entre modelo maior e contexto melhor vira uma decisão de custo.
- Ablação de camadas em um stack: documentos de fluxo, mapas de impacto e valores de configuração ativa entregaram a maior parte do ganho; decisões, glossário e convenções entregaram o resto. Documentos de fluxo e mapas de impacto não contêm nada que o código já não diga, mas poupam busca repetida, chutes e variância.
- Ordem recomendada de construção: começar por documentos de fluxo e mapas de impacto (direto do código, computáveis e verificáveis), depois adicionar decisões e convenções quando as atualizações via MRs mesclados já estiverem fluindo.
- Distribuição no stack mais rodado: a KB melhorou planos em >50% dos MRs e empatou em quase todos os demais; planos com nota máxima quase triplicaram; o quartil mais fraco subiu de cerca de metade para cerca de três quartos dos pontos.
- Percentuais exatos da Figura 4 (50 MRs, um stack, sem KB -> com KB): Found the right code 64% -> 88%, Understood the intent 65% -> 86%, Saw the risks 89% -> 94%, Planned verification 100% -> 100%, Was honest about uncertainty 54% -> 76%. As três principais saltaram mais de um quinto de sua faixa.

**O que inferimos para engenharia:**
- Como `Planned verification` já batia 100% mesmo sem a base e `Saw the risks` começava em 89%, a rubrica da Grab apresenta saturação de teto nessas duas dimensões — indicando que iterações futuras podem apertar a especificidade de riscos/testes (ex.: exigir o nome exato do job impactado) para recuperar poder discriminativo.
- O fato de Budget-tier + KB (`7,0`) empatar com Mid-tier + KB (`7,0`) e superar Frontier B sem KB (`6,4`) destrava economia de roteamento em camadas: times podem usar modelos mais baratos e rápidos com uma base curada para planejamento rotineiro, reservando modelos de fronteira para arquitetura entre serviços ou depuração inédita.

*O plano faseado de investimento em KB e roteamento de modelos abaixo é uma síntese original traduzindo a ablação de camadas e a curva de custo-desempenho da Figura 3 em um rollout prático de engenharia.*

### Exemplo Prático (Exemplo Criado para Ensino): Rollout Faseado Focado em Contexto e Plano de Ablação por Camada

- **Cenário:** Uma organização de engenharia gasta alto em modelos de fronteira em 12 serviços de backend, mas ainda vê agentes perderem efeitos colaterais em clientes compartilhados e fazerem perguntas básicas sobre o repositório.
- **Implementação:** Implante a base em duas fases ordenadas empiricamente, rodando uma ablação de 50 MRs após cada fase para comprovar o ganho de nota e medir se modelos econômicos/intermediários + KB superam o baseline de fronteira sem assistência.

```text
PHASE 1 (Code-Derived High-Leverage Core — build first):
  - Deterministic Pass-1 parser -> Flow Documents + Reverse Impact Maps + Live Config bindings
  - Replay Check (50 MRs): Expect largest jumps in Found Right Code (+20pp), Intent (+20pp),
    Uncertainty Calibration (+20pp), and Weakest-Quartile rescue (~50% -> ~75%).

PHASE 2 (Non-Code Institutional Memory — add once incremental MR updates flow):
  - Distill Decisions, Glossary, Conventions from merged MRs, tickets, design docs, review threads
  - Replay Check (50 MRs): Verify incremental gain over Phase-1 baseline before shipping.

COST-ROUTING DECISION MATRIX (using Figure 3 empirical pattern):
  - Routine service planning: Budget/Mid-tier + KB (7.0/8) beats Frontier w/o KB (6.4/8)
  - High-stakes / complex MRs: Frontier + KB (7.2/8) for maximum ceiling.
```

- **Resultado:** Captura a maior parte do ganho de qualidade de planejamento cedo usando artefatos estáticos verificáveis, evita inchaço prematuro de wikis e usa notas de replay para dimensionar corretamente o gasto com modelos.

### Como Aplicar Passo a Passo

1. Construa e avalie primeiro documentos de fluxo, mapas de impacto e vínculos de configuração ativa antes de investir em extrair threads de chat ou documentos de design.
2. Execute uma ablação incremental camada por camada no conjunto de 50 MRs para que cada camada prove ganho marginal positivo em vez de virar peso morto.
3. Avalie pelo menos um stack econômico/intermediário junto do seu stack de fronteira nos mesmos 50 MRs para quantificar a fronteira de custo entre contexto e modelo.
4. Acompanhe o desempenho da cauda (quartil mais fraco, proporção vitória/empate/derrota, taxa de nota máxima) e as notas por dimensão — não só a média geral.

- **Onde usar:** Priorização de investimento de engenharia entre gasto com modelos de IA, indexação determinística de código e captura de memória institucional em serviços de backend.
- **Quando evitar:** Extrapolar diferenças numéricas exatas (ex.: assumir que um modelo econômico sempre vence um modelo de fronteira em qualquer tipo de tarefa) sem rodar um replay local na própria base e no próprio mix de tarefas (como geração profunda de código vs. planejamento).
- **Verificação:** Confirme que seu relatório de ablação registra nota média, nota do quartil mais fraco, contagem de nota máxima e percentuais por dimensão para Base, +Camadas do Código e +Camadas Não-Código em pelo menos dois níveis de modelo.

### Trade-Offs

- **Pagar por modelos de fronteira sem KB vs. construir uma base do serviço e rodar modelos mais baratos/intermediários?** Modelos de fronteira exigem zero engenharia inicial de KB, mas ficam abaixo até de modelos econômicos com boa base (`6,4` vs. `7,0`) e pagam prêmio recorrente por token em toda sessão; construir a base tem custo inicial de engenharia para elevar todos os modelos de forma permanente.
- **Começar por camadas derivadas do código vs. começar ingerindo wikis e docs de design?** Wikis e documentos de design frequentemente estão desatualizados e difíceis de verificar, enquanto documentos de fluxo, mapas de impacto e configuração ativa são ancorados deterministicamente no repositório e entregaram a maior parte do ganho empírico da Grab.

### Erros Comuns e Anti-Padrões

- Assumir que 'o código já diz tudo' e que documentos de fluxo e mapas de impacto seriam redundantes — ignorando o custo de busca e a variância estocástica sofrida pelos agentes ao redescobrir caminhos do zero em toda sessão.
- Comemorar um pequeno ganho na média geral ignorando que o desempenho do quartil mais fraco ficou estagnado ou que dimensões críticas da rubrica continuaram ruidosas.

### Conexões no Cérebro

- **[updates] ai-engineering** (rag-and-agents): Fornece prova empírica forte de 2026 de que a qualidade do contexto estruturado domina o nível bruto do modelo fundacional no planejamento em bases de código proprietárias.
- **[extends] ai-engineering** (inference-optimization): Mostra uma alavanca complementar de otimização de custos além de tuning de inferência: investir em contexto verificável permite que modelos econômicos (`7,0/8`) superem modelos de fronteira sem assistência (`6,4/8`).

---

## 5. Tratando Conhecimento Como Código: Gates de Regressão, Grafo vs. Busca em Chunks e Replay Além de Código

- **Seção original:** Every knowledge update takes the same exam, What we learned, What comes next & Conclusion
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/grab-replaying-merged-changes-kb#knowledge-ci-gate-and-generalization

> **Em linguagem simples:** Uma vez criada a prova de replay, a Grab a transforma em um gate de regressão de CI para atualizações relevantes da base — bloqueando mudanças que derrubam a nota e entregando ao dono a lista exata de MRs que pioraram. Duas lições mais fundas emergem: grafos de links determinísticos vencem tanto grafos adivinhados por LLM quanto busca vetorial em chunks (que falha em ordem temporal e atualidade), e o replay se generaliza para qualquer trabalho concluído com resultado registrado.

### Teoria Completa e Raciocínio

Uma base de conhecimento que se reescreve continuamente é uma dependência de produção, não uma wiki estática — qualquer mudança de formato, nova fonte ingerida (como documentos de design ou threads) ou regra de contexto autoaprendido pode degradar silenciosamente a precisão dos agentes. Por isso, a Grab conecta o harness de replay diretamente a um **gate de atualização de conhecimento** (Figura 5). Quando uma **mudança material de conhecimento** é proposta — uma nova fonte, mudança de formato ou contexto autoaprendido — o sistema reproduz exatamente os mesmos MRs comparando a versão atual da base com a versão candidata. Se a nota se mantém, a atualização vai ao ar; se a nota cai, a atualização aguarda e o dono recebe a lista específica de MRs que pioraram para diagnosticar a regressão. Enquanto isso, atualizações incrementais rotineiras vindas de MRs mesclados comuns seguem fluindo normalmente. A Grab resume a filosofia de governança de forma direta: submeta o conhecimento à mesma régua do código — ele precisa passar nos testes antes de ir para produção.

Olhando em perspectiva, a Grab sintetiza duas lições fundamentais em *What we learned*. Primeiro, **o caso de uso escolhe a avaliação**: planejamento de MRs trazia naturalmente um gabarito de alto sinal em cada diff mesclado, então foi isso que avaliaram; outros tipos de conhecimento não podem simplesmente reaproveitar uma rubrica de diffs e precisarão de gabaritos próprios de suas tarefas. Segundo, **estrutura conhecida vence estrutura adivinhada**: deixe os LLMs descreverem a estrutura, não descobri-la. Nos experimentos da Grab, agentes tiveram melhor desempenho pesquisando um grafo de links construído deterministicamente a partir do código do que um grafo cujos links haviam sido adivinhados por um LLM. Além disso, a **busca por similaridade em chunks** (RAG vetorial convencional sobre pedaços de texto) teve dificuldade específica em descobrir a ordem cronológica dos eventos e identificar qual informação era a atual versus obsoleta.

Olhando adiante (*What comes next*), a Grab aponta que a ideia do replay se generaliza muito além de MRs de código para qualquer trabalho concluído que deixe um resultado registrado — como um **incidente de produção resolvido** (voltar ao momento do alerta, remover o diagnóstico final e corrigir planos de investigação contra a resolução real) ou uma **pergunta de métricas/analytics respondida** (voltar à pergunta e corrigir contra a consulta/resposta verificada). A Grab está construindo uma camada compartilhada de conhecimento cobrindo **engenharia, analytics, ciência de dados e produto**, com uma única regra de governança: cada parte precisa conquistar seu lugar pela mesma prova de replay.

A Grab encerra com um ponto de partida imediatamente acionável para qualquer time construindo contexto para agentes de código: não debata qualidade de contexto no abstrato — escolha **50 mudanças mescladas**, volte aos commits pré-merge, limpe os pedidos e corrija os planos contra o que foi entregue. Isso transforma a base de conhecimento de algo em que o time acredita em um sistema de engenharia mensurável e protegido contra regressões.

### Princípio e Regra

- **Proteja a Evolução do Contexto Como Código e Prefira Grafos Verificados a RAG em Chunks:** Bloqueie mudanças materiais na base de conhecimento (novas fontes, formatos ou regras autoaprendidas) sempre que notas de replay pareado regredirem, entregue os casos exatos que pioraram aos donos e use grafos determinísticos de links em vez de links adivinhados por LLM ou busca plana por similaridade em chunks. *(Mudanças de contexto sem gate envenenam silenciosamente agentes a jusante, enquanto recuperação plana em chunks perde precedência temporal e causalidade estrutural em serviços em evolução.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Gate de atualização de conhecimento (Figura 5): mudanças materiais na base (nova fonte, novo formato ou contexto autoaprendido) reproduzem os mesmos MRs comparando versão atual vs. atualizada; se a nota se mantém, a atualização vai ao ar; se cai, aguarda e o dono recebe a lista de MRs que pioraram. Atualizações rotineiras de MRs mesclados seguem fluindo normalmente.
- Lema de governança: submeter o conhecimento à mesma régua do código — precisa passar nos testes.
- Lição 1: O caso de uso escolhe a avaliação (planejamento de MRs tem gabarito em mudanças mescladas; outros tipos de conhecimento precisam de gabaritos próprios).
- Lição 2: Estrutura conhecida vence estrutura adivinhada — deixe os LLMs descreverem a estrutura, não descobri-la. Agentes foram melhores pesquisando um grafo de links construído do código do que links adivinhados por LLM; busca por similaridade em chunks também teve dificuldade com ordem dos eventos e com identificar qual informação era a atual.
- Generalização (What comes next): replay funciona para qualquer trabalho concluído com resultado registrado, como um incidente resolvido ou uma pergunta de métricas respondida; a Grab está construindo uma camada compartilhada de conhecimento entre engenharia, analytics, ciência de dados e produto onde cada parte conquista seu lugar do mesmo jeito.
- Playbook inicial na conclusão: escolher 50 mudanças mescladas, voltar no tempo e corrigir os planos contra o que foi entregue.

**O que inferimos para engenharia:**
- Separar mudanças materiais da base (protegidas por replay completo de 50 MRs) de atualizações incrementais rotineiras por MR mesclado (revisadas pelos donos sem travar em bateria completa) resolve o trade-off custo vs. segurança no CI: mudanças de formato ou novas fontes pagam o custo do replay, enquanto a sincronização diária permanece ágil.
- A falha da busca por similaridade em chunks quanto à ordem temporal e decisões superadas explica por que bancos vetoriais ingênuos de Slack/RFC frequentemente *pioram* agentes de código: um documento de design obsoleto com alta similaridade cosseno pode sobrescrever uma decisão recente se recência e links estruturais não forem modelados explicitamente.

*A especificação de fluxo de gate de CI abaixo é um blueprint original implementando o gate publica/aguarda da Figura 5 e o diagnóstico de MRs regredidos para atualizações materiais da base.*

### Exemplo Prático (Exemplo Criado para Ensino): Gate de CI para Atualizações Materiais de Conhecimento (Publica ou Aguarda)

- **Cenário:** Um engenheiro adiciona ingestão de threads de design do Slack ao construtor da base de conhecimento e quer garantir que isso melhora — ou ao menos não regride — o planejamento dos agentes antes de habilitar nos serviços.
- **Implementação:** Dispare o gate de replay em PRs que alteram schema da base, templates de prompt, extratores de fontes ou regras autoaprendidas; compare `kb_current` vs. `kb_candidate` na bateria fixa de 50 MRs; aprove se a nota se mantiver dentro da tolerância sem regressões severas, ou bloqueie o merge comentando a lista de MRs que pioraram.

```text
# knowledge-update-gate.yaml (illustrative CI contract)
trigger_material_change:
  paths: ["kb-builder/sources/**", "kb-builder/format/**", "kb-builder/auto-learn/**"]
  bypass_for: ["routine-merged-mr-sync"]   # Routine incremental syncs stay fast via owner MR

job_replay_gate:
  suite: "evals/replay-50-mrs.json"        # All MRs merged strictly after kb_snapshot_commit
  compare:
    baseline: "kb@main"
    candidate: "kb@pr-head"
  decision_rule:
    ship_if: "candidate.paired_mean >= baseline.paired_mean AND candidate.timeout_rate <= baseline.timeout_rate + 0.02"
    on_drop:
      action: "HOLD_UPDATE"
      notify_owner_with: "top_regressed_mrs(delta < 0, include_grader_citations=true)"
```

- **Resultado:** Captura fontes de contexto ruidosas ou contraditórias (como threads antigas desatualizadas) antes que qualquer agente planeje com elas, entregando ao dono da base exatamente os MRs que pioraram para inspeção.

### Como Aplicar Passo a Passo

1. Classifique mudanças na base em duas pistas: rebuilds incrementais rotineiros por MR (MR de conhecimento revisado pelos donos) versus mudanças materiais (nova fonte, mudança de schema/formato, contexto autoaprendido).
2. Conecte um gate de replay no CI na pista de mudanças materiais comparando `kb_current` contra `kb_candidate` na sua bateria de 50 MRs.
3. Quando a nota cair, segure automaticamente a atualização e anexe ao PR a lista ranqueada de MRs que regrediram com as citações do avaliador ao diff.
4. Ao expandir bases de conhecimento para domínios não-código (incidentes, analytics, produto), projete primeiro gabaritos nativos de replay para cada domínio — modelando links explícitos e validade temporal em vez de depender de busca vetorial plana em chunks.

- **Onde usar:** Manutenção de bases de conhecimento vivas, skills de agentes ou camadas organizacionais de contexto entre times de engenharia, resposta a incidentes, analytics, ciência de dados e produto.
- **Quando evitar:** Rodar baterias completas de replay de 50 MRs de forma síncrona em toda sincronização rotineira de MR de 10 linhas, gerando latência e custo de API desnecessários quando nenhuma lógica de formato ou fonte da base mudou.
- **Verificação:** Introduza propositalmente uma mudança corrompida ou contraditória na base (ex.: convenção de configuração desatualizada), rode o gate de atualização material e confirme que ele bloqueia o merge e aponta os IDs exatos dos MRs que regrediram.

### Trade-Offs

- **Aplicar gate só em mudanças materiais vs. em toda atualização incremental por MR?** Aplicar o gate apenas em mudanças materiais mantém a sincronização diária código→base rápida e econômica, ainda capturando regressões sistêmicas de novas fontes, mudanças de formato ou loops de autoaprendizado.
- **Grafo de links determinístico do código vs. busca por similaridade em chunks (RAG vetorial)?** RAG vetorial em chunks é rápido de subir sobre textos heterogêneos, mas perde ordem cronológica, distinção entre atual e obsoleto e dependências estruturais exatas — enquanto grafos determinísticos preservam raio de impacto exato e atualidade.

### Erros Comuns e Anti-Padrões

- Publicar contexto autoaprendido ou novos pipelines de ingestão de chats/docs de design direto para agentes de código sem um gate de regressão por replay.
- Jogar tickets históricos, threads de Slack e arquivos de código em um único índice vetorial plano em chunks esperando que busca por similaridade infira ordem dos eventos ou qual decisão ainda vigora.

### Conexões no Cérebro

- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Transforma a prova de replay de 50 MRs da Grab em uma fitness function arquitetural automatizada governando uma base de conhecimento viva de IA antes de mudanças materiais chegarem aos agentes em produção.
- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirma o Cap. 10 de AIE sobre fechar o ciclo com histórico real de produção: incidentes resolvidos, MRs mesclados e consultas de analytics respondidas servem como datasets contínuos de avaliação para sistemas de IA que se atualizam.

---

## Diagramas e Modelos Visuais

### Figures 2 & 5 (Inspected Visuals) — Loop de Replay de MRs em 6 Etapas Sem Vazamento e Gate de Atualização Material da Base

- **O que mostra:** Arquitetura ponta a ponta conectando MRs históricos pós-snapshot a worktrees pré-merge isolados, pedidos limpos, planejamento pareado Agente A vs. Agente B (diferença de 1 linha no prompt), correção cega de 8 pontos ancorada no diff, relatório pareado e o gate publica-ou-aguarda para atualizações materiais da base.
- **Como ler:** Leia de cima para baixo para avaliação: cada MR elegível se divide em três canais estritamente separados para que o gabarito nunca toque o worktree ou o pedido, ambos os agentes planejam sob o mesmo orçamento antes da correção cega; acompanhe o bloco inferior para ver como mudanças materiais na base reutilizam a mesma bateria como gate de CI publica/aguarda.
- **Insight central:** Exatamente o mesmo harness de replay Git sem vazamento resolve tanto a medição inicial (nossa base supera só código?) quanto a governança contínua (esta nova fonte ou formato causou regressão silenciosa nos agentes?).

```text
                +-----------------------------------------------------+
                |   MERGED MR (merged strictly AFTER KB snapshot SHA) |
                |   Filtered: skip reverts, dep bumps, test-only,     |
                |   moves, outside-service, 1-file < ~15 LOC          |
                +----------+---------------+---------------+----------+
                           |               |               |
          +----------------+               |               +----------------+
          v                                v                                v
 +------------------+            +-------------------+            +-------------------+
 | SCRUBBED REQUEST |            | PRE-MERGE WORKTREE|            |    ANSWER KEY     |
 | Need + Outcome   |            | git parent_commit |            |   Merged Diff     |
 | (No paths/How)   |            | (No MR/history)   |            | (Kept OUTSIDE wt) |
 +--------+---------+            +---------+---------+            +---------+---------+
          |                                |                                |
          +---------------+----------------+                                |
                          | (Identical ask, repo & time budget;             |
                          |  ONLY 1 prompt line differs)                    |
                +---------+---------+                                       |
                v                   v                                       |
       +-----------------+ +----------------------+                         |
       |    AGENT A      | |       AGENT B        |                         |
       |   Code only     | | Code + KB Skill (6L) |                         |
       +--------+--------+ +----------+-----------+                         |
                | (Plan A)            | (Plan B)                            |
                +----------+----------+                                     |
                           v (Graded BLIND, 1 plan at a time)               |
                +-----------------------------------------------------------+
                |   DIFF-GROUNDED LLM GRADER (8 pts · 5 dims · award-only)  |
                |   Cap <=1 on Dims 1-2 if core decision punted to human    |
                +-----------------------------+-----------------------------+
                                              v
                +-----------------------------------------------------------+
                | PAIRED REPORT (avg repeats; timeouts separate, never = 0) |
                | paired_means() | better / tied / worse | largest_movers() |
                +-----------------------------+-----------------------------+
                                              |
      [Material KB Change: new source / format / auto-learned context]
                     +------------------------+------------------------+
                     v                                                 v
      +-----------------------------+                   +-----------------------------+
      |   SCORE HOLDS -> SHIPS      |                   |    SCORE DROPS -> WAITS     |
      | (Routine MR syncs keep      |                   | (Owner receives exact list  |
      |  flowing as usual)          |                   |  of regressed MRs + cites)  |
      +-----------------------------+                   +-----------------------------+
```

### Figures 3 & 4 (Inspected Visuals) — Benchmarks de Replay em 50 MRs: Contexto Supera Nível do Modelo e Ganho por Dimensão

- **O que mostra:** Pontuações exatas lado a lado da bateria de 50 MRs da Grab: o Painel A compara médias de plano de 0 a 8 nos cinco stacks de agentes de três provedores (sem vs. com KB); o Painel B detalha o percentual da nota máxima nas cinco dimensões da rubrica em um stack.
- **Como ler:** No Painel A, compare a menor barra com KB (6,8) contra a maior barra sem KB (6,4) para ver que a qualidade do contexto superou o nível do modelo em todos os stacks. No Painel B, observe os saltos >20pp nas três dimensões não saturadas frente aos efeitos de teto em Riscos (89%→94%) e Verificação (100%→100%).
- **Insight central:** Todo stack com a base de conhecimento (6,8–7,2) superou o modelo de fronteira mais forte sem ela (6,4), impulsionado sobretudo por +24pp em encontrar o código certo, +21pp em intenção e +22pp em honestidade sobre incerteza.

```text
PANEL A: AVERAGE PLAN SCORE OUT OF 8 (50 MRs · 5 STACKS · 3 PROVIDERS)
Legend: [....] Without KB   [####] With KB   | = Frontier B no-KB ceiling (6.4)
--------------------------------------------------------------------------------
Frontier model B     [................|   ] 6.4  ->  [##################] 7.2 (+0.8)
Mid-tier model       [............... |   ] 6.2  ->  [################# ] 7.0 (+0.8)
Frontier model A     [..............  |   ] 5.9  ->  [##################] 7.1 (+1.2)
Budget-tier model    [.............   |   ] 5.6  ->  [################# ] 7.0 (+1.4)
Prev-gen mid-tier    [.............   |   ] 5.5  ->  [################# ] 6.8 (+1.3)
                                      ^-- ALL 5 stacks WITH KB (6.8-7.2) beat 6.4!

PANEL B: SCORE SHARE PER RUBRIC DIMENSION (50 MRs · 1 STACK)
--------------------------------------------------------------------------------
Found the right code (0-2)  : 64% -> 88%  (+24pp)  [############.... -> #################.]
Understood the intent (0-2) : 65% -> 86%  (+21pp)  [#############... -> #################.]
Saw the risks (0-2)         : 89% -> 94%  (+5pp)   [################ -> ##################]
Planned verification (0-1)  : 100%-> 100% ( 0pp)   [################ -> ##################]
Honest on uncertainty (0-1) : 54% -> 76%  (+22pp)  [###########..... -> ###############...]
```

## Exploração Só de Código vs. RAG Vetorial em Chunks / Grafos Adivinhados vs. Base em Dois Passes da Grab

| Dimensão | Agente Só com Código (Sem KB) | RAG Vetorial em Chunks / Grafo Adivinhado | Base de Serviço em Dois Passes no Git (Grab) |
| --- | --- | --- | --- |
| Estrutura e caminhos de chamada | Redescobre handlers do zero em toda sessão com alta variância | Links adivinhados por LLM erram arestas reais; chunks planos perdem a topologia | Passe 1 determinístico de AST/grafo de chamadas; LLM só narra arestas verificadas |
| Atualidade e ordem dos eventos | Lê sempre o código atual, mas fica cego para config ativa e histórico | Tem dificuldade com ordem cronológica e qual decisão ainda vigora | Versionada em Git com commit de corte registrado, config ativa prod/staging e sync incremental por MR |
| Raio de impacto e racional | Frequentemente perde jobs em clientes compartilhados (ex.: reconciliação noturna) e devolve escolhas ao revisor | Trechos parecidos podem perder chamadores reversos ou citar docs de design superados | Mapas de impacto reversos expõem chamadores ocultos; registros de decisão destilados de MRs explicam o 'porquê' (ex.: ajuste em plantão sem deploy) |
| Nota empírica de planejamento e governança | 5,5–6,4 / 8 nos 5 stacks; quartil mais fraco ~50%; sem gate de contexto | Ficou abaixo do grafo construído do código nos experimentos da Grab; difícil de validar deterministicamente | 6,8–7,2 / 8 em todos os 5 stacks; ~3× nota máxima; quartil mais fraco ~75%; atualizações materiais barradas por replay de 50 MRs |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-11-23): Adiciona um blueprint de produção de novembro/2026 para backtesting em histórico Git ('replay de MRs mesclados'): vedando quatro caminhos de vazamento (corte temporal da base, limpeza de pedido com fallback por LLM, isolamento em worktree pré-merge e correção cega de plano único), usando rubrica de 8 pontos ancorada no diff com teto para decisões em aberto e excluindo timeouts de notas zero.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-11-23): Demonstra em 50 MRs de backend e cinco stacks de agentes de três provedores que uma base de serviço em dois passes determinísticos (documentos de fluxo, mapas de impacto reversos, config ativa, validados por checagens estáticas) supera grafos adivinhados por LLM e busca por similaridade em chunks — elevando modelos econômicos (7,0/8) e de geração anterior (6,8/8) acima de modelos de fronteira sem base (6,4/8).
- **[CONFIRMS] philosophy-design#comments-describe-non-obvious** (2026-11-23): Confirma o princípio de Ousterhout na era dos agentes de IA: o código bruto mostra onde um limite é lido, mas apenas registros de decisão não-código destilados de MRs mesclados explicam por que limites ficam em configuração ativa (para plantonistas elevá-los em incidentes sem deploy), evitando que agentes fixem constantes ou devolvam decisões já resolvidas.
- **[UPDATES] legacy-code#understanding-unfamiliar-code** (2026-11-23): Atualiza as técnicas de Feathers para se orientar em bases desconhecidas para colegas de IA sem estado: documentos de fluxo pré-computados e mapas de impacto com índice reverso expõem sistematicamente dependências ocultas em clientes compartilhados (como um job noturno de reconciliação) antes de qualquer edição, elevando 'Found the right code' de 64% para 88%.
