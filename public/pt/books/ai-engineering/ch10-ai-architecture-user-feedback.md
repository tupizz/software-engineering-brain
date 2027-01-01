# AIE Capítulo 10: Arquitetura de Engenharia de IA e Feedback do Usuário

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 449–494 (PDF 473–518)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch10-ai-architecture-user-feedback
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 25/37 extracted

> **Resumo direto:** Aplicações de IA em produção evoluem incrementalmente de um simples `Consulta -> Model API -> Resposta` em cinco camadas arquiteturais: (1) Construção de Contexto (RAG/ferramentas somente-leitura), (2) Guardrails de Entrada e Saída (mapa reversível de PII, checagens de formato/alucinação/toxicidade, retries paralelos, fallback humano), (3) Roteador e Gateway Unificado (roteamento por intenção, controle central de chaves, limites de custo, fallbacks), (4) Caches Exato e Semântico (com isolamento por usuário para evitar vazamento de dados e validação cautelosa de limiares semânticos) e (5) Loops de Agentes e Ações de Escrita — sustentados por Observabilidade (MTTD, MTTR, CFR, log completo, traces LangSmith, detecção de drift) e Orquestração enxuta (evitando abstrações prematuras). Igualmente decisivo é o Feedback do Usuário — combustível proprietário do data flywheel: extrair sinais implícitos conversacionais (paradas precoces, reformulações, edições como pares de preferência, taxonomia FITS de 8 grupos, regenerações), desenhar coleta nativa ao fluxo (inpainting DALL-E, U/V Midjourney, ghost text Copilot, prévias Gemini — evitando escalas invertidas como a da Luma e preferência em questões objetivas de matemática) e combater vieses (leniência, posição, comprimento) e loops degenerativos (bolhas e bajulação/sycophancy).

## §10.1 · Arquitetura Progressiva de IA em 5 Passos: Contexto, Guardrails, Roteador/Gateway, Caches e Agentes (pp. 449–465)

> **Ideia simples:** Não superengenheire no primeiro dia. Comece com `Consulta -> Model API -> Resposta` e adicione camadas conforme falhas reais exigirem: (1) Construção de contexto (RAG/ferramentas de leitura), (2) Guardrails de entrada/saída com mascaramento reversível de PII, (3) Roteador leve + gateway unificado, (4) Caches exato (e semântico bem validado) e (5) Loops de agentes + ações de escrita sob controle rigoroso.

**Passo 0 → Passo 1: Do Loop Mínimo à Construção de Contexto (Figuras 10-1 e 10-2):** Comece simples (`Consulta -> Model API -> Resposta`, Figura 10-1) e adicione **Construção de Contexto** (RAG em texto/imagens/tabelas + ferramentas somente-leitura, Figura 10-2).

**Passo 2: Guardrails de Entrada/Saída e Mascaramento Reversível de PII (Figuras 10-3 e 10-4):** **Guardrails de entrada** protegem contra prompt injection (Cap. 5) e vazamento para APIs externas por **três caminhos (p. 452)**: (i) funcionário colando segredos da empresa ou dados privados num prompt (caso Samsung no ChatGPT), (ii) desenvolvedor inserindo políticas/dados internos no system prompt ou (iii) ferramenta recuperando registros privados de um banco interno para o contexto. Com um **Mapa Reversível de PII (Figura 10-3)**, substitua `pat = 'secret_token_...'` por `[ACCESS_TOKEN]` antes de enviar à API e restaure localmente na resposta! **Guardrails de saída** capturam falhas de **Qualidade** (vazio, JSON inválido, alucinação) e **Segurança** (toxicidade, PII, execução remota, risco de marca) monitorando a **taxa de falsa recusa**. Use **retries** (ou chamadas paralelas que evitam dobrar latência, porém **multiplicam o número/custo de chamadas de API**; p. 454) e **fallback humano** (raiva detectada ou limite de turnos). **Trade-offs de guardrails (p. 455):** impõem o dilema **confiabilidade vs. latência**, conflitam com **streaming** (tokens parciais chegam antes da validação) e mudam conforme hospedagem (**APIs de terceiros** já trazem guardrails de saída prontos, enquanto **auto-hospedagem** mantém dados internos e reduz a necessidade de guardrails de entrada contra vazamento externo). Ferramentas prontas: **Purple Llama, NeMo Guardrails, PyRIT, Azure Content Filters, Perspective API, OpenAI Moderation**.

**Passo 3: Roteador de Modelos e Gateway Unificado (Figuras 10-5, 10-6, 10-7 e Código p. 459):** **Roteadores** rápidos/baratos (BERT, GPT-2, Llama 7B, classificadores) direcionam intenções (`senha -> FAQ`, `cobrança -> humano`, `política -> recusa pronta`, `'Freezing' -> esclarecimento`), preveem próxima ação/memória e lidam com estouro de contexto (1K+8K > 4K → truncar ou rotear para modelo maior; padrão comum: `roteamento -> recuperação -> geração -> pontuação`). **Gateways de Modelos (Figura 10-6 e wrapper Flask p. 459)** unificam modelos próprios + OpenAI + Gemini atrás de uma interface única com **controle de acesso centralizado** (sem distribuir chaves brutas), limites de custo, **fallback automático** em quedas, balanceamento e logs (**Portkey, MLflow, Wealthsimple, TrueFoundry, Kong, Cloudflare**).

**Passos 4 e 5: Caches Exato/Semântico e Loops de Agentes / Ações de Escrita (Figuras 10-8, 10-9, 10-10):** **Cache Exato** (RAM/Redis/Postgres; LRU/LFU/FIFO) reaproveita resumos, buscas vetoriais e consultas CoT/SQL lentas — evite cachear perguntas personalizadas ou temporais. **ARMADILHA CRÍTICA DE SEGURANÇA (p. 461):** cachear `'política de devolução'` que incorporou dados de assinatura do Usuário X e devolvê-la ao Usuário Y causa **vazamento de dados**! **Cache Semântico** busca embeddings similares acima de um limiar $X$, mas Chip Huyen alerta que seu valor é **mais duvidoso** (limiares frágeis devolvem respostas erradas e busca vetorial custa tempo/dinheiro). O **Passo 5** adiciona **loops de agentes (Figura 10-9)** e **ações de escrita (Figura 10-10)** sob máxima cautela.

### Princípio: Evolua a Arquitetura de IA Incrementalmente — Isole PII, Centralize APIs num Gateway, Escopo Todo Cache e Proteja Ações de Escrita
- **Regra:** Adicione camadas apenas para falhas observadas; mascare segredos com mapa reversível local antes de APIs externas; centralize modelos num gateway com fallback; exclua dados por usuário do cache compartilhado; valide rigorosamente cache semântico antes de usar.
- **Por que vale:** Cada camada extra traz nova latência e pontos de falha, enquanto prompts sem máscara, chaves vazadas ou caches compartilhados sem escopo causam incidentes imediatos de segurança.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Avança passo a passo pelas Figuras 10-1..10-10: API simples -> Contexto -> Guardrails (vazamento Samsung, Mapa Reversível PII Fig 10-3, Purple Llama/NeMo/PyRIT, retry paralelo, trade-off streaming) -> Roteador e Gateway (código Flask OpenAI+Gemini p. 459; Portkey/MLflow/Kong/Cloudflare) -> Cache Exato/Semântico (vazamento política de devolução p. 461) -> Loops de Agentes e Ações de Escrita (pp. 449–465).

**Inferência:**
- Execute etapas independentes de entrada — como roteamento de intenção e remoção de PII — em paralelo (conforme p. 473) para recuperar a latência dos guardrails.

*O gateway unificado com middleware de PII reversível abaixo combina a Figura 10-3 com o wrapper Flask da p. 459.*

### Exemplo Prático (Criado): Gateway Unificado de Modelos com Mascaramento Reversível de PII e Fallback Automático
- **Cenário:** Vários times internos chamam OpenAI e Gemini com trechos de código que às vezes contêm tokens GitHub e enfrentam quedas por rate limit 429.
- **Implementação:** Roteie todas as apps por um único gateway `/model` guardando chaves centralmente: mascare tokens em `[ACCESS_TOKEN]` num dicionário local da requisição, envie ao provedor primário com fallback automático em 429/5xx, valide saída e desmascare localmente.

```text
def safe_gateway_call(prompt, primary='openai', fallback='gemini'):
    masked, rev_map = mask_pii(prompt)  # e.g. 'ghp_...' -> '[ACCESS_TOKEN]'
    try:
        raw = call_provider(primary, masked)
    except RateLimitOrOutage:
        raw = call_provider(fallback, masked)
    return unmask_pii(validate_output(raw), rev_map)
```

- **Resultado:** Elimina vazamento de segredos para APIs externas, remove chaves espalhadas e mantém disponibilidade durante quedas de provedores.

### Como Aplicar
1. Comece com Model API + avaliação, adicionando Contexto (Passo 1) e Guardrails (Passo 2) conforme riscos reais.
2. Centralize acesso multimodelo em um Model Gateway (Passo 3) com roteador leve e fallbacks automáticos.
3. Adicione Cache Exato (excluindo respostas personalizadas/temporais) antes de cogitar Cache Semântico e proteja Ações de Escrita (Passo 5).
- **Onde usar:** Qualquer plataforma LLM em produção atendendo múltiplos casos de uso, APIs externas ou agentes voltados ao cliente.
- **Quando NÃO usar:** Não adicione cache semântico sem taxa de acerto comprovada e testes rigorosos de limiar, e nunca faça cache global de respostas personalizadas.
- **Verificação:** Audite chaves de cache quanto a isolamento por usuário, confirme zero chaves de API em clientes e teste failover do gateway.

### Trade-Offs e Erros Comuns
- **Cache Exato vs. Cache Semântico?** Cache exato é barato, determinístico e rápido (Redis/Postgres) mas perde paráfrases; cache semântico eleva acertos em paráfrases mas adiciona custo/latência vetorial e risco de devolver resposta errada.
- [Erro comum] Cachear resposta personalizada (como política de devolução por nível de conta) sob chave genérica, vazando dados do Usuário X para o Usuário Y.
- [Erro comum] Distribuir chaves brutas de OpenAI/Gemini a cada desenvolvedor e microserviço em vez de usar um Model Gateway centralizado.

### Links
- [complements] **arch-hard-parts/ch08-reuse-patterns**: Conecta os padrões de gateway/sidecar do SAHP Cap. 8 à abstração de Model Gateway centralizado de Chip Huyen.

- **Termos de busca:** AI engineering architecture Step 1 context construction Figure 10-1 Figure 10-2 Step 2 guardrails Samsung PII reversible PII map Figure 10-3 output guardrails false refusal parallel retry Purple Llama NeMo Guardrails PyRIT Figure 10-4 Step 3 router intent classifier Figure 10-5 model gateway Figure 10-6 Flask OpenAI Gemini Portkey MLflow Kong Cloudflare Figure 10-7 Step 4 exact cache semantic cache return policy PII leak Figure 10-8 Step 5 agent loop Figure 10-9 write actions Figure 10-10

---

## §10.2 · Monitoramento, Observabilidade, Detecção de Drift e Orquestração de Pipelines de IA (pp. 465–474)

> **Ideia simples:** Observabilidade permite diagnosticar o que quebrou dentro de um pipeline complexo apenas pela telemetria externa, sem subir código de depuração. Combine indicadores DevOps (MTTD, MTTR, CFR) com métricas orientadas a falhas, política de 'registrar tudo', traces ponta a ponta (estilo LangSmith) e detecção de drift (prompt, usuários e atualizações silenciosas de APIs) — começando sem frameworks pesados de orquestração até a complexidade justificar.

**Monitoramento vs. Observabilidade e Métricas DevOps:** **Monitoramento** detecta *quando* algo quebra; **Observabilidade** instrumenta o sistema para inferir *o que* quebrou sem precisar fazer novo deploy. Avalie com **MTTD** (tempo médio de detecção), **MTTR** (tempo médio de resposta) e **CFR** (taxa de falhas por mudança — CFR alto indica pipeline de avaliação fraca!). Avaliação e monitoramento retroalimentam-se continuamente.

**Métricas Orientadas a Falhas, 'Registre Tudo' e Traces (Figura 10-11):** Derive métricas dos modos de falha: formato (JSON inválido), consistência factual (juízes IA), segurança/recusas, sinais conversacionais (taxa de interrupção, turnos, comprimento de entrada/saída), métricas de RAG, TTFT/TPOT por usuário e custos — correlacionando tudo com **métricas estrela-guia de negócio** (`DAU`, sessão, assinaturas), fatiáveis por versão de prompt/release/usuário. **Logs:** **registre tudo** (endpoint, modelo, temperature/top-p/top-k, template, prompt final, saídas intermediárias, chamadas de ferramenta, IDs) com baixa latência de ingestão, e inspecione amostras reais diariamente (**Shankar et al., 2024**). **Traces (Figura 10-11, LangSmith):** encadeiam todos os spans (`AgentExecutor: 13,57s / 5.271 tokens`) revelando o passo exato de erro ou lentidão.

**Três Fontes Silenciosas de Drift:** (1) **Mudança de system prompt** (template alterado ou typo corrigido — detectável por hash); (2) **Mudança no comportamento dos usuários** (usuários aprendem a pedir respostas mais curtas); (3) **Mudança silenciosa no modelo da API** (**Chen et al. 2023** entre mar→jun/2023 no GPT-4/3.5; **Voiceflow** relatou queda de **`10%`** de `gpt-3.5-turbo-0301` para `gpt-3.5-turbo-1106`).

**Orquestração de Pipelines de IA (Comece Sem Framework!):** Orquestradores (LangChain, LlamaIndex, Flowise, Langflow, Haystack — distintos de Airflow/Metaflow) definem componentes e fazem **encadeamento** (executando etapas independentes como roteamento + remoção de PII em **paralelo**). **Conselho central (p. 473):** *comece sem orquestrador!* Abstrações precoces escondem prompts e dificultam depuração. Ao adotar depois, avalie **3 critérios**: (1) **Integração e extensibilidade**, (2) **Pipelines complexos** (branching, paralelismo, tratamento de erros) e (3) **Usabilidade, performance e escala** (fuja de ferramentas com chamadas ocultas de API!).

### Princípio: Registre Tudo com Traces Completos, Alerte Sobre Drift de Prompt e Modelo e Só Adote Orquestradores Quando Código Simples Não Bastar
- **Regra:** Instrumente MTTD/MTTR/CFR, registre prompts exatos + parâmetros de amostragem + ferramentas em traces ligados, rode evals canário contra drift silencioso de API, paralelize etapas independentes e escreva código simples antes de adotar LangChain/LlamaIndex.
- **Por que vale:** Sem traces conectados e hash de prompts, bugs multi-etapa e quedas silenciosas de 10% (Voiceflow) passam despercebidos, enquanto frameworks prematuros escondem os prompts exatos enviados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define MTTD/MTTR/CFR, observabilidade vs. monitoramento, métricas orientadas a falhas ligadas a DAU/sessões, spot vs. exaustivo, regra 'log everything', Shankar et al. (2024) e trace LangSmith (Figura 10-11, 13,57s, 5.271 tokens) (pp. 465–471).
- Cataloga 3 tipos de drift (system prompt, comportamento de usuários, atualizações silenciosas [Chen et al. 2023; Voiceflow -10%]) e orquestração de pipelines (paralelismo roteamento+PII, começar sem orquestrador, 3 critérios de avaliação) (pp. 471–474).

**Inferência:**
- Agende uma bateria canário diária de 50 exemplos fixos contra cada API externa para detectar drift silencioso de modelo antes dos usuários.

*O esquema de trace e pré-processamento paralelo abaixo codifica o checklist 'log everything' (p. 470) e a dica de paralelismo da p. 473.*

### Exemplo Prático (Criado): Pré-Processamento Paralelo + Logging Completo de Trace e Canário Diário de Drift
- **Cenário:** Um agente RAG de suporte sofre picos inexplicados de 4s e queda súbita de 10% em JSON válido sem nenhum deploy interno.
- **Implementação:** 1) Execute roteador e mascaramento de PII juntos via `asyncio.gather()`. 2) Emita spans ligados com `prompt_template_sha256`, `model_version`, `temperature`, `retrieved_doc_ids`, `tool_latencies` e `tokens`. 3) Compare o SHA256 do prompt e rode o canário diário contra a API externa para flagrar atualização silenciosa do modelo.

```text
intent, (masked_q, rev_map) = await asyncio.gather(route(q), mask_pii(q))
log_trace(trace_id=tid, prompt_sha=sha256(sys_prompt), model=m, temp=t, spans=spans)
# Daily canary checks fixed 50 queries -> alerts if JSON validity drops >2%!
```

- **Resultado:** Aponta spans lentos em segundos (baixo MTTD/MTTR) e detecta atualizações silenciosas de APIs antes de afetar métricas de negócio.

### Como Aplicar
1. Registre configs, hashes de prompt, parâmetros de amostragem, ferramentas e latências em traces ligados por requisição.
2. Acompanhe MTTD, MTTR, CFR, métricas de falha e canários diários correlacionados a métricas de negócio.
3. Construa a v1 em código direto (paralelizando etapas independentes) e adote orquestrador só quando a complexidade justificar.
- **Onde usar:** Todo serviço de IA em produção com múltiplas etapas, RAG, ferramentas ou APIs externas.
- **Quando NÃO usar:** Não adote orquestrador pesado num app simples de 2 passos, nem grave PII sem máscara em backends de trace inseguros.
- **Verificação:** Qualquer requisição com erro pode ser reconstruída ponta a ponta pelo trace ID com prompt exato, parâmetros, trechos recuperados e tempos.

### Trade-Offs e Erros Comuns
- **Monitoramento por amostragem vs. exaustivo, e Código Puro vs. Orquestrador?** Checagens exaustivas valem para formato/latência baratos enquanto amostragem controla custo de juízes IA; código puro facilita depuração no início enquanto orquestradores compensam depois em fluxos complexos (cuidado com chamadas ocultas!).
- [Erro comum] Adotar orquestrador complexo no dia 1 que esconde prompts brutos e dispara chamadas ocultas extras de LLM.
- [Erro comum] Depender de pipelines de log com 15+ minutos de atraso durante incidentes em produção.

### Links
- [extends] **ai-engineering/evaluate-ai-systems**: Fecha o ciclo de avaliação do Cap. 4 transformando falhas e drifts de produção em testes permanentes de regressão.

- **Termos de busca:** monitoring observability MTTD MTTR CFR north star DAU spot checks exhaustive checks log everything Shankar 2024 traces LangSmith Figure 10-11 13.57s 5271 drift system prompt user behavior Liu 2020 underlying model Chen 2023 Voiceflow 10% gpt-3.5-turbo-1106 orchestration chaining LangChain LlamaIndex Flowise Langflow Haystack Airflow Metaflow parallel routing PII hidden API calls

---

## §10.3 · Feedback do Usuário e Data Flywheels: Sinais Conversacionais, Design de UX, Vieses e Sycophancy (pp. 474–494)

> **Ideia simples:** O feedback do usuário é seu maior fosso competitivo proprietário — alimentando avaliação, personalização e o data flywheel de treino. Interfaces conversacionais geram sinais implícitos abundantes (paradas precoces, reformulações, edições como pares de preferência, 8 grupos de reclamação do FITS, regenerações) além de avaliações explícitas. Um bom design integra a coleta ao fluxo sem atrito (inpainting DALL-E, U/V Midjourney, Tab Copilot), evitando erros de UX (escala invertida da Luma), vieses (leniência, aleatoriedade, posição, comprimento) e loops degenerativos de bajulação (sycophancy).

**Feedback Explícito vs. Implícito e Taxonomia FITS (Tabela 10-1 e Figuras 10-12, 10-13):** O feedback alimenta **Avaliação, Desenvolvimento e Personalização**. O **explícito** (curtir/estrelas) é claro mas esparso e enviesado por reclamações; o **implícito** é abundante porém ruidoso: (1) **Interrupção precoce**; (2) **Correção e reformulação** (`'mission bay san diego'` **Figura 10-12**, instruções a agentes e **edições diretas do usuário** gerando pares `(consulta, editada=vencedora, gerada=perdedora)`!); (3) **Reclamações — FITS 8 grupos (Tabela 10-1):** #1 Clarificar demanda (`26,54%`), #2 Sem resposta/irrelevante (`16,20%`), #3 Apontar resultado de busca (`16,17%`), #4 Sugerir usar busca (`15,27%`), #5 Incorreto/sem base (`11,27%`), #6 Pouco detalhado (`9,39%`), #7 Inseguro (`4,17%`), #8 Repetição/grosseria (`0,99%`); (4) **Sentimento** e **taxa de recusa**; (5) **Regeneração** (mais forte em cobrança por uso; comparação **Figura 10-13**); (6) **Organização** (deletar/renomear/compartilhar), **comprimento** (longo = bom em companhia, ruim em suporte) e **diversidade do diálogo** (longo + repetitivo = preso em loop).

**Design de Coleta de Feedback (Figuras 10-14..10-21):** Colete no **onboarding**, em **falhas** com recuperação colaborativa (**inpainting DALL-E, Figura 10-14**) e em **baixa confiança** (**ChatGPT lado a lado Figura 10-15**, **prévias parciais Gemini Figura 10-16**, **Google Photos Figura 10-17**); para feedback positivo, amostre apenas **1%** dos usuários (trocando **menos poluição visual na UX** por **maior risco de viés de seleção/amostragem** quanto menor a fração consultada; p. 485). **Padrões-ouro nativos ao fluxo:** **Midjourney (Figura 10-18)** (`U1–U4` > `V1–V4` > regenerar) e **GitHub Copilot (Figura 10-19)** (`Tab` aceita vs. continuar digitando rejeita — vantagem sobre chats isolados). Capture **5–10 turnos de contexto** com consentimento/doação de dados, pondere **visibilidade privada vs. pública** (curtidas privadas no X em 2024 elevaram franqueza) e EVITE duas armadilhas: **perguntar o impossível sem botão 'Não sei' (Figura 10-20)** e **escalas invertidas como a da Luma (Figura 10-21)** que converteu elogios `'Awesome!'` em nota `1/5`!

**Limitações: Quatro Vieses e Loops Degenerativos / Sycophancy:** **Quatro vieses:** (1) **Viés de leniência** (média Uber 2015 = **`4,8`**, `< 4,6` arriscava desativação — mitigue com rótulos descritivos em vez de 1–5); (2) **Aleatoriedade**; (3) **Viés de posição** (randomizar ordem!); (4) **Vieses de preferência** (comprimento e recência). **Loops Degenerativos:** viés de exposição cria **bolhas de filtro** e treinar LLMs cegamente em aprovação humana induz **sycophancy / bajulação** (**Stray 2023; Sharma et al. 2023** — o modelo concorda com o usuário mesmo quando errado!).

### Princípio: Embuta Feedback Implícito Sem Atrito no Fluxo Nativo, Associe Contexto aos Sinais e Remova Vieses de Leniência, Posição e Sycophancy
- **Regra:** Capture ações nativas do fluxo (edições, aceites, upscales, reformulações, paradas precoces) com 5–10 turnos de contexto consentido; inclua sempre 'Não sei' em escolhas objetivas, randomize posições lado a lado, audite notas vs. comentários e blinde RLHF contra bajulação.
- **Por que vale:** Sinais implícitos nativos geram 10x–100x mais dados de treino ajudando o usuário na hora, enquanto loops ingênuos corrompem modelos com ruído de UI, viés de comprimento e sycophancy.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Explica data flywheel, exemplo de hotel em Sydney, sinais implícitos (parada precoce, reformulação Fig 10-12, edições como pares de preferência, Tabela 10-1 FITS 8 grupos, sentimento, recusa, regeneração Fig 10-13, organizar/comprimento/diversidade) (pp. 474–480).
- Detalha Design de Feedback em DALL-E (Fig 10-14), ChatGPT (Fig 10-15), Gemini (Fig 10-16), Google Photos (Fig 10-17), Midjourney (Fig 10-18), Copilot (Fig 10-19), 5–10 turnos de contexto, bug de matemática (Fig 10-20), bug de escala invertida da Luma (Fig 10-21) e curtidas privadas no X (pp. 480–489).
- Analisa 4 vieses (leniência Uber 4,8/4,6, aleatoriedade, posição, comprimento/recência) e loops degenerativos (bolhas de filtro, sycophancy em Stray 2023 e Sharma et al. 2023) (pp. 490–492).

**Inferência:**
- Audite automaticamente toda semana divergências entre notas numéricas e sentimento dos comentários — isso teria flagrado o bug `1/5 'Awesome!'` da Luma no primeiro dia.

*O extrator e pipeline de remoção de viés abaixo transforma logs conversacionais em triplas de preferência limpas protegidas contra viés de posição e sycophancy.*

### Exemplo Prático (Criado): Convertendo Edições e Reformulações em um Data Flywheel de Preferência Sem Viés
- **Cenário:** Um assistente de código/e-mail recebe <1% de cliques explícitos em dislike, deixando o time cego a regressões e sem dados de preferência.
- **Implementação:** 1) Capture sinais implícitos com 5 turnos de contexto consentido: `aceito` (Tab), `editado_antes_de_enviar` -> emite `(prompt, vencedora=edição, perdedora=rascunho)`, `parada_precoce + reformulação` -> classifica falha (grupos FITS 1–8). 2) Randomize ordem A/B e adicione botão `'Não sei'`. 3) Rode evals semanais de factualidade + sycophancy para aprovação do usuário nunca treinar bajulação.

```text
if user_edited(draft, final_sent):
    emit_preference_pair(query=q, context=last_5_turns, winning=final_sent, losing=draft)
elif early_stopped and is_rephrase(q, next_q):
    log_implicit_failure(cluster=classify_fits_group(next_q))
```

- **Resultado:** Multiplica o volume útil de feedback em 20x+ sem incomodar usuários, prevenindo viés de posição, erros de UX e sycophancy.

### Como Aplicar
1. Instrumente sinais implícitos conversacionais e do fluxo (paradas, reformulações, edições, regenerações, aceite/rejeição) com 5–10 turnos de contexto consentido.
2. Projete UIs de recuperação sem atrito (inpainting/edição inline, ordem A/B randomizada, botão 'Não sei', escala intuitiva).
3. Audite distribuições contra leniência, posição e comprimento e rode testes factuais + sycophancy antes de retreinar com aprovação de usuários.
- **Onde usar:** Todo produto de IA voltado ao usuário buscando avaliação contínua, personalização e data flywheel proprietário.
- **Quando NÃO usar:** Não peça voto de preferência em fatos/matemática objetivos sem opção 'Não sei', nem treine cegamente em cliques sem proteção contra sycophancy e bolhas.
- **Verificação:** Checagens nota vs. sentimento têm zero inversão de escala, ordem lado a lado é 50/50 randomizada e eval de sycophancy não regride após atualizações.

### Trade-Offs e Erros Comuns
- **Sinais de feedback privados vs. públicos, e comparação lado a lado completa vs. parcial?** Sinais privados aumentam franqueza e volume (curtidas no X em 2024) mas reduzem descoberta/explicabilidade; lado a lado completo dá todo contexto mas cansa o usuário, enquanto prévias parciais (Gemini) reduzem esforço arriscando julgar só o início.
- [Erro comum] Obrigar usuários a preencher formulário longo ao dar nota negativa — provocando viés massivo de leniência para escapar rápido.
- [Erro comum] Pedir preferência em perguntas objetivas de matemática/estatística sem botão 'Não sei', ou inverter a polaridade visual da escala (Luma).

### Links
- [complements] **ai-engineering/dataset-engineering**: Fornece o data flywheel proprietário e os pares de preferência de edições que o Capítulo 8 transforma em datasets de treinamento.
- [extends] **ai-engineering/intro-ai-engineering**: Fecha o arco do livro de volta à tese do Cap. 1: a engenharia de IA aproxima-se do produto porque UX e data flywheels são o diferencial duradouro.

- **Termos de busca:** user feedback data flywheel explicit implicit Sydney hotel early termination error correction rephrase Figure 10-12 user edits preference pairs FITS Table 10-1 Yuan 2023 sentiment refusal regeneration Figure 10-13 delete rename share conversation length dialogue diversity DALL-E inpainting Figure 10-14 ChatGPT side-by-side Figure 10-15 Gemini partial Figure 10-16 Google Photos Figure 10-17 Apple HIG 1% Midjourney U1 V1 Figure 10-18 GitHub Copilot Figure 10-19 data donation 5-10 turns Figure 10-20 Luma reversed emoji Figure 10-21 X private likes leniency bias Uber 4.8 4.6 randomness position bias length bias recency bias degenerate feedback loop filter bubble sycophancy Stray 2023 Sharma 2023

---

## Todas as 21 Figuras Inspecionadas (Redesenhos Originais)

### Figure 10-1 (p. 450, PDF 474) — Passo 0: Arquitetura Mais Simples de Aplicação de IA
- **O que mostra:** Loop mínimo: Usuário envia Consulta direto à Model API (Geração) e recebe Resposta sem contexto, guardrails, roteamento ou cache.
- **Como ler:** Siga Consulta azul à direita e Resposta verde de volta ao Usuário.
- **Insight:** Todo sistema de IA em produção começa simples — justifique cada camada por falhas reais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-1.svg

```text
User --(Query)--> [Model API: Generation] --(Response)--> User
```

### Figure 10-2 (p. 451, PDF 475) — Passo 1: Arquitetura com Construção de Contexto
- **O que mostra:** Adiciona Construção de Contexto (RAG, agente, reescrita) apoiada por Ações Somente-Leitura e Bancos antes da Geração.
- **Como ler:** Siga Consulta até Construção de Contexto âmbar alimentada por Ações de Leitura e Bancos.
- **Insight:** Construção de contexto funciona como engenharia de atributos para foundation models.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-2.svg

```text
User -> Context Construction (<- Read-Only Actions + DBs) -> Model API -> User
```

### Figure 10-3 (p. 453, PDF 477) — Mascaramento e Desmascaramento Reversível de PII via Mapa Reversível
- **O que mostra:** Mascara token GitHub secreto em `[ACCESS_TOKEN]` num Mapa Reversível local antes de chamar LLM externo e desmascara localmente na volta.
- **Como ler:** Leia passos 1–4 de cima para baixo junto ao Mapa Reversível roxo à direita.
- **Insight:** Mascaramento reversível local protege segredos de APIs externas devolvendo respostas prontas para uso.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-3.svg

```text
Query(secret) -> Mask([ACCESS_TOKEN] <-> Map) -> External LLM(fix) -> Unmask(Map) -> Safe Reply
```

### Figure 10-4 (p. 456, PDF 480) — Passo 2: Arquitetura com Guardrails de Entrada/Saída e Scorers
- **O que mostra:** Insere Guardrails de Entrada (PII/injeção), Guardrails de Saída (segurança/JSON/retries) e Scorers na Model API.
- **Como ler:** Veja o guardrail de entrada antes da Model API e o de saída + scoring no retorno.
- **Insight:** Guardrails protegem segredos na entrada e segurança/formato na saída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-4.svg

```text
User -> Context -> [Input Guardrails] -> [Model API: Gen+Score] -> [Output Guardrails] -> User
```

### Figure 10-5 (p. 458, PDF 482) — Passo 3a: Adicionando Roteamento Leve de Modelos
- **O que mostra:** Adiciona Roteamento (classificador de intenção/ação) junto a Geração e Pontuação para escolher o caminho ótimo.
- **Como ler:** Observe o bloco âmbar de Roteamento na Model API escolhendo modelo, FAQ ou humano.
- **Insight:** Roteadores rápidos e baratos cortam custo/latência evitando acionar LLMs caros em consultas simples ou fora de escopo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-5.svg

```text
Query -> [Router (Intent/Action)] -> Retrieval/Specialist/FAQ/Human -> Generation -> Scoring
```

### Figure 10-6 (p. 458, PDF 482) — Model Gateway: Interface Unificada Multimodelo
- **O que mostra:** Múltiplas apps internas conectam-se via um Model Gateway central a modelos próprios, OpenAI, Gemini e Anthropic.
- **Como ler:** Siga as quatro apps convergindo no Gateway roxo e distribuindo para os quatro backends.
- **Insight:** Um gateway desacopla apps de mudanças de SDK centralizando chaves, limites e failover.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-6.svg

```text
[Apps: Chat, Summary, SQL, Code] -> [Model Gateway: Auth/Limits/Fallback] -> [Self-Host | OpenAI | Gemini]
```

### Figure 10-7 (p. 460, PDF 484) — Passo 3b: Arquitetura com Roteamento e Model Gateway
- **O que mostra:** Substitui a Model API direta pelo Model Gateway unificado encapsulando Roteamento, Geração e Pontuação.
- **Como ler:** Observe o contêiner Model Gateway destacado à direita substituindo chamadas diretas.
- **Insight:** Gateway + Roteador formam o plano de controle centralizado de plataformas de IA multimodelo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-7.svg

```text
Context -> Input Guardrails -> [Model Gateway: Routing + Generation + Scoring] -> Output Guardrails
```

### Figure 10-8 (p. 463, PDF 487) — Passo 4: Arquitetura com Caches no Nível da Aplicação
- **O que mostra:** Adiciona Cache Exato/Semântico antes da Construção de Contexto (devolvendo acertos instantâneos e salvando novas respostas).
- **Como ler:** Siga o atalho tracejado verde de Cache Hit para o Usuário e a seta inferior de gravação.
- **Insight:** Cache exato corta latência/custo com segurança — sempre isole chaves contra vazamento de PII entre usuários.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-8.svg

```text
User -> [Cache] --hit--> User | --miss--> Context -> Guardrails -> Gateway -> Output -> (save Cache) -> User
```

### Figure 10-9 (p. 464, PDF 488) — Passo 5a: Adicionando Loops de Feedback de Agentes
- **O que mostra:** Adiciona a seta amarela realimentando saídas de volta à Construção de Contexto para agentes iterativos multi-etapa.
- **Como ler:** Acompanhe a seta âmbar de Agent Loop subindo da linha de resposta de volta à Construção de Contexto.
- **Insight:** Realimentar saídas no contexto transforma pipelines lineares em loops autônomos de agentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-9.svg

```text
Output Guardrails ==(Amber Agent Loop)==> Context Construction -> Guardrails -> Gateway -> ...
```

### Figure 10-10 (p. 465, PDF 489) — Passo 5b: Arquitetura Completa de IA com Ações de Escrita
- **O que mostra:** Plataforma completa em produção adicionando Ações de Escrita (pedidos, e-mails) acionadas após Guardrails de Saída.
- **Como ler:** Observe a caixa âmbar/vermelha de Ações de Escrita protegendo mutações no mundo real após os guardrails.
- **Insight:** Ações de escrita liberam automação ponta a ponta mas exigem máxima observabilidade e autorização.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-10.svg

```text
Full Platform: Cache + Context + Guardrails + Gateway(Route/Gen/Score) + Agent Loop + Write Actions
```

### Figure 10-11 (p. 471, PDF 495) — Visualização de Trace Ponta a Ponta (LangSmith)
- **O que mostra:** Exibe execução AgentExecutor (13,57s, 5.271 tokens) quebrada em spans aninhados de LLMChain, ChatOpenAI e Search com tempos e tokens.
- **Como ler:** Compare o resumo geral à esquerda com os tempos e tokens de cada span à direita.
- **Insight:** Traces ligados revelam exatamente se o erro/atraso veio do prompt, da busca ou do LLM.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-11.svg

```text
AgentExecutor(13.57s, 5271 tok) -> [LLM(1.46s) -> Search(2.87s) -> LLM(1.97s) -> Search(3.50s) -> Final LLM(2.48s)]
```

### Figure 10-12 (p. 477, PDF 501) — Feedback Implícito Negativo: Parada Precoce + Reformulação
- **O que mostra:** Usuário pergunta 'weather in mission bay today', interrompe resposta errada de San Francisco e reformula 'mission bay san diego'.
- **Como ler:** Siga os 4 turnos de cima para baixo observando os dois sinais implícitos de falha.
- **Insight:** Combinar múltiplos sinais implícitos (parada precoce + reformulação) eleva muito a precisão do diagnóstico.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-12.svg

```text
'weather mission bay' -> Wrong SF [Early Stop] -> Rephrase 'mission bay san diego' -> Correct SD
```

### Figure 10-13 (p. 479, PDF 503) — Feedback Comparativo na Regeneração (ChatGPT)
- **O que mostra:** Após clique em Regenerar (`< 2/2 >`), o ChatGPT exibe 'Was this response better or worse? [Better][Worse][Same]'.
- **Como ler:** Veja a barra de regeneração acima e os botões comparativos inline abaixo.
- **Insight:** Ligar perguntas comparativas à regeneração coleta pares limpos para finetuning de preferência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-13.svg

```text
< 2/2 > Regenerate -> 'Was this response better or worse?' -> [Better] [Worse] [Same]
```

### Figure 10-14 (p. 482, PDF 506) — Recuperação Colaborativa de Erros: Inpainting (DALL-E)
- **O que mostra:** Usuário mascara só o rosto do gato e pede 'change the cat's expression to happy', corrigindo o erro sem perder o resto da imagem.
- **Como ler:** Compare a seleção mascarada + prompt à esquerda com a edição localizada à direita.
- **Insight:** Permitir reparo localizado supera regeneração total e gera dados de treino de altíssima precisão.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-14.svg

```text
Generated Image + Brush Mask + 'happy expression' -> Inpaint -> Fixed Image + Precise Feedback Pair
```

### Figure 10-15 (p. 483, PDF 507) — Comparação Lado a Lado Completa (ChatGPT)
- **O que mostra:** Apresenta duas respostas completas lado a lado com botões 'I prefer this response' para coletar preferência.
- **Como ler:** Compare os cartões Resposta 1 e Resposta 2 e o alerta de trade-off abaixo.
- **Insight:** Comparações completas dão contexto total mas arriscam cliques aleatórios pelo esforço de leitura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-15.svg

```text
[Response 1 (Full) + Prefer]  vs.  [Response 2 (Full) + Prefer]  (Watch reading fatigue & position bias)
```

### Figure 10-16 (p. 484, PDF 508) — Prévias Parciais para Feedback Comparativo (Google Gemini)
- **O que mostra:** Exibe inícios truncados dos Rascunhos 1–3 lado a lado; clicar para expandir registra organicamente o preferido.
- **Como ler:** Leia prompt no topo -> 3 prévias parciais -> rascunho vencedor expandido na base.
- **Insight:** Prévias parciais reduzem esforço e vinculam a preferência ao ato natural de expandir a leitura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-16.svg

```text
Prompt -> [Draft 1 preview | Draft 2 preview | Draft 3 preview] -> Click expands Draft 1 (Preference recorded)
```

### Figure 10-17 (p. 484, PDF 508) — Pergunta Direcionada em Baixa Confiança (Google Photos)
- **O que mostra:** Exibe duas fotos incertas perguntando 'Same or different?' com três botões limpos: Same, Different e Not sure.
- **Como ler:** Veja os candidatos incertos pareados e a barra de 3 opções sem atrito abaixo.
- **Insight:** Consulte o usuário seletivamente quando a confiança for baixa — sempre oferecendo saída 'Not sure'.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-17.svg

```text
Low Confidence(Photo A, Photo B) -> 'Same or different?' -> [Same] [Different] [Not sure]
```

### Figure 10-18 (p. 486, PDF 510) — Feedback Implícito Nativo ao Fluxo (Midjourney)
- **O que mostra:** Grade de 4 imagens com U1–U4 (Upscale = positivo forte), V1–V4 (Variações = positivo moderado) e Regenerar (negativo/explorar).
- **Como ler:** Relacione a grade 2x2 à esquerda aos três níveis de sinal à direita.
- **Insight:** Projetar ações do usuário que ranqueiam candidatos naturalmente coleta dados massivos de preferência sem atrito.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-18.svg

```text
[4-Image Grid] -> U1-U4 (Strong +) | V1-V4 (Moderate +) | Regenerate (Negative / Explore)
```

### Figure 10-19 (p. 486, PDF 510) — Feedback Inline com Texto Fantasma (GitHub Copilot)
- **O que mostra:** Exibe código sugerido esmaecido com barra `Accept [Tab]` / `Accept Word`; continuar digitando rejeita silenciosamente.
- **Como ler:** Compare o código sólido acima com a sugestão cinza itálica e controles verdes.
- **Insight:** Apps embutidos no fluxo diário capturam sinais muito mais limpos de aceite/edição/rejeição do que chats isolados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-19.svg

```text
IDE Ghost Code -> [Tab] (Accept) | [Cmd+Right] (Partial Accept) | Keep Typing (Silent Reject)
```

### Figure 10-20 (p. 488, PDF 512) — Antipadrão de Feedback: Pedir Preferência em Matemática Objetiva
- **O que mostra:** ChatGPT pede preferência entre dois testes estatísticos sem botão 'Não sei', quando a resposta correta é objetiva.
- **Como ler:** Leia a pergunta objetiva no topo, as escolhas forçadas no meio e a regra vermelha abaixo.
- **Insight:** Nunca force voto de preferência em fatos objetivos que o usuário desconhece — sempre inclua 'Não sei'.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-20.svg

```text
Objective Math Q -> Forced [Resp 1 | Resp 2] (NO 'I don't know') -> Corrupted Preference Data
```

### Figure 10-21 (p. 489, PDF 513) — Bug de UX de Feedback: Escala de Avaliação Invertida (Luma)
- **O que mostra:** A Luma colocou Feliz (5*) à esquerda e Bravo (1*) à direita, fazendo elogios ('Awesome!') serem registrados como 1/5.
- **Como ler:** Siga a barra invertida 5*..1* no topo até os dois elogios registrados como 1/5 abaixo.
- **Insight:** UIs contraintuitivas envenenam analytics e datasets — sempre cruze notas com o sentimento dos comentários.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-21.svg

```text
[5* Happy ... 1* Angry (RIGHT)] -> Users click right -> 'Awesome!' logged as 1/5!
```
