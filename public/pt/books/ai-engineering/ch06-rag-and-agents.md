# AIE Capítulo 6: RAG e Agentes

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 253–306 (PDF 277–330)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch06-rag-and-agents
- **Verificação:** 9/10 (2027-01-01) · Ledger 24/35 extracted

> **Resumo direto:** Construção de contexto para foundation models equivale à engenharia de atributos no ML clássico — tendo RAG e Agentes como seus dois padrões dominantes sem alteração de pesos. O RAG enriquece consultas a partir de memória externa textual, multimodal (CLIP) e tabular (Text-to-SQL) via recuperação lexical (BM25/índice invertido), semântica (busca vetorial ANN: HNSW/IVF+PQ/LSH/Annoy) ou híbrida (RRF), otimizada por chunking com sobreposição/recursivo, reranking, reescrita de consulta e Contextual Retrieval da Anthropic. Agentes generalizam o RAG em sistemas autônomos definidos por Ambiente + Ferramentas (aumento de conhecimento, extensão de capacidade, ações de escrita) + Planejamento (desacoplado da execução, function calling, fluxos sequencial/paralelo/if/loop) + Reflexão (ReAct, Reflexion), exigindo avaliação rigorosa de falhas (erro composto 0,95^10=60%, 0,95^100=0,6%) e hierarquia de Memória em três níveis (conhecimento interno, contexto de curto prazo e memória externa de longo prazo).

## §6.1 · Arquitetura RAG e Algoritmos de Recuperação: Lexical (BM25), Busca Vetorial Semântica (ANN) e Busca Híbrida (RRF) (pp. 253–267)

> **Ideia simples:** O RAG constrói contexto específico para cada consulta a partir de memória externa — funcionando como engenharia de atributos para foundation models. Contextos longos não matam o RAG porque dados crescem indefinidamente e tokens extras pioram foco, custo e latência. Em produção, combina-se busca lexical rápida (BM25/Elasticsearch) com busca vetorial semântica (índices ANN como HNSW/IVF+PQ) via fusão híbrida RRF.

**Origens, Construção de Contexto e Por Que Contexto Longo Não Mata o RAG:** O padrão recuperar-e-gerar nasceu em **Chen et al. (2017, DrQA, Figura 6-1)** — buscando 5 páginas da Wikipedia para um leitor LSTM responder `'833.500'` sobre Varsóvia em 1933 — e **Lewis et al. (2020)** cunharam **RAG**, provando maior riqueza e menos alucinações (ex.: especificações da `'fancy-printer-A300'`). Construir contexto equivale à **engenharia de atributos** no ML clássico. Mesmo com contextos gigantes, o RAG persiste porque dados corporativos crescem indefinidamente e tokens extras degradam atenção (Lost-in-the-Middle), custo e latência — embora a **Anthropic (2024)** indique que bases menores que **200.000 tokens (~500 páginas)** no Claude podem ir inteiras no prompt sem RAG.

**Arquitetura RAG e Recuperação Baseada em Termos (Lexical):** Um RAG combina **Retriever** (indexação offline + consulta online) e **Gerador** (Figura 6-2) — no artigo original, **Lewis et al. (2020) treinaram recuperador e gerador em conjunto**, enquanto hoje costumam ser treinados separadamente (p. 256). Chip Huyen prefere separar **baseada em termos vs. baseada em embeddings** em vez de *esparsa vs. densa*, pois o **SPLADE** (Formal et al., 2021) usa embeddings esparsos de BERT. A busca ingênua por palavras-chave sofre **dois problemas (pp. 258–259)**: (1) muitos documentos contêm o termo sem caber no contexto, motivando **Term Frequency (TF)**, e (2) consultas longas misturam termos informativos (`vietnamese`, `recipes`) com termos comuns (`for`, `at`), motivando **Inverse Document Frequency (IDF)**. Combinando ambos nasce o **TF-IDF**: $\text{IDF}(t) = \log(N/C(t))$ e $\text{Score}(D,Q)=\sum \text{IDF}(t_i)\times f(t_i,D)$. O **Elasticsearch/Lucene** usa um **índice invertido** (Tabela 6-1), e o **Okapi BM25** (Robertson et al., anos 1980; BM25+/BM25F) normaliza TF pelo tamanho do documento — linha de base fortíssima (CEO da Perplexity, Aravind Srinivas: *'Superar genuinamente o BM25 ou busca full-text é difícil'*). Da mesma forma, **sobreposição bruta de n-gramas falha quando documentos são muito mais longos que a consulta** (p. 260), pois textos extensos tendem a conter quase todos os n-gramas da consulta e recebem notas igualmente altas.

**Recuperação Semântica (Embeddings) e Busca Vetorial ANN:** Converte trechos e consulta pelo **mesmo modelo de embedding** em um banco vetorial (Figura 6-3). Como **kNN** exato é lento demais em escala, bancos vetoriais usam algoritmos **ANN** (**FAISS, ScaNN, Annoy, Hnswlib, SPTAG, FLANN**): **LSH** (buckets rápidos, menos RAM, menor precisão), **HNSW** (grafo multicamadas, alta precisão e consulta rápida, porém alto tempo de build e RAM), **Product Quantization (PQ)** (compressão em subvetores), **IVF** (clusters K-means de ~100–10.000 vetores; IVF+PQ sustenta o FAISS) e **Annoy** (árvores binárias aleatórias).

**Trade-Offs, Avaliação e Busca Híbrida (RRF):** A Tabela 6-2 compara busca lexical (barata, rápida, preserva códigos exatos como `EADDRNOTAVAIL (99)`) vs. semântica (mais cara — **gastos com banco vetorial chegam a 1/5 até 1/2 da fatura de APIs de LLM** — mas ajustável por finetuning e superior em linguagem natural). Avalie em **3 níveis**: Recuperação (**Context Precision**, **Context Recall**, **NDCG/MAP/MRR**, **BEIR** 14 benchmarks, **ANN-Benchmarks** (p. 266): **Recall** (fração de vizinhos mais próximos encontrados), **QPS** (consultas por segundo), **Build time** (tempo para construir/atualizar o índice) e **Index size** (tamanho/custo de armazenamento do índice)), Embeddings (**MTEB**) e Geração ponta a ponta. Em produção, use **Busca Híbrida** sequencial (BM25 → reranking vetorial) ou paralela com **Reciprocal Rank Fusion (RRF)** (Cormack et al., 2009): $\text{Score}(D) = \sum_{i=1}^n \frac{1}{k + r_i(D)}$ com constante típica $k = 60$.

### Princípio: Comece com BM25 Como Linha de Base e Evolua para Busca Híbrida (BM25 + Semântica via RRF) Avaliada em Precisão, Revocação e Custo
- **Regra:** Teste primeiro BM25 lexical rápido (ou contexto longo direto se a base <200K tokens); adote busca híbrida BM25 + ANN fundida com RRF (k=60) quando consultas misturarem códigos exatos (erros/SKUs) com perguntas semânticas.
- **Por que vale:** Busca vetorial pura apaga termos exatos como `EADDRNOTAVAIL (99)` e pode consumir 20–50% do orçamento de APIs, enquanto BM25 puro perde sinônimos — RRF híbrido combina o melhor dos dois mundos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Traça retrieve-then-generate a Chen et al. (2017, Figura 6-1, 5 páginas Wikipedia, leitor LSTM, Varsóvia 833.500), RAG a Lewis et al. (2020) e Petroni et al. (2020), 'fancy-printer-A300' e cita a regra de 200K tokens (~500 páginas) da Anthropic (pp. 254–256).
- Explica SPLADE (Formal et al., 2021), fórmula TF-IDF, índice invertido do Elasticsearch (Tabela 6-1), Okapi BM25 com frase de Aravind Srinivas e arquitetura semântica (Figura 6-3) (pp. 257–261).
- Cataloga bibliotecas ANN (FAISS, ScaNN, Annoy, Hnswlib, SPTAG, FLANN) e 5 algoritmos (LSH, HNSW, PQ, IVF 100–10K/cluster, Annoy), compara lexical vs. semântica na Tabela 6-2 (custos vetoriais = 1/5 a 1/2 da API e `EADDRNOTAVAIL (99)`), define Context Precision/Recall, NDCG/MAP/MRR, 4 eixos ANN-Benchmarks, BEIR (14 benchmarks) e fórmula RRF com k=60 (pp. 262–267).

**Inferência:**
- Como calcular Context Recall exige rótulos sobre o corpus, mantenha um benchmark offline de 100–300 consultas (medindo recall e NDCG completos) enquanto monitora Context Precision via juízes de IA em produção.
- Usar `pgvector` no Postgres ou busca híbrida no Elasticsearch existente evita adicionar um banco vetorial separado até que QPS ou recall exijam tuning dedicado.

*A função Python de fusão híbrida RRF abaixo implementa a fórmula exata com `k=60` de Cormack et al. da p. 267.*

### Exemplo Prático (Criado): Busca Híbrida BM25 + Vetorial HNSW com Reciprocal Rank Fusion (k=60)
- **Cenário:** Um assistente de DevOps precisa responder tanto códigos exatos de erro (`EADDRNOTAVAIL (99)`) quanto perguntas conceituais (`por que containers derrubam conexões sob carga?`).
- **Implementação:** Execute BM25 e busca vetorial HNSW em paralelo para top-50 candidatos cada, funda as listas com RRF (`k=60`) e valide Context Recall@10 e MRR em um benchmark de 150 consultas mistas.

```text
from collections import defaultdict
def rrf_fuse(ranked_lists: list[list[str]], k: int = 60) -> list[tuple[str, float]]:
    scores = defaultdict(float)
    for results in ranked_lists:
        for rank, doc_id in enumerate(results, start=1):
            scores[doc_id] += 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda x: x[1], reverse=True)
```

- **Resultado:** Códigos de erro exatos sobem ao topo via BM25 enquanto paráfrases conceituais aparecem via embeddings HNSW, superando qualquer recuperador isolado em Recall@10 e MRR.

### Como Aplicar
1. Verifique o tamanho da base primeiro: se <200K tokens e estável, teste contexto longo direto + cache de prompt antes de construir RAG.
2. Suba uma linha de base limpa em BM25 e meça Recall@k, Precision@k e NDCG em um conjunto de 100+ consultas do domínio.
3. Adicione busca semântica ANN (escolhendo HNSW vs. IVF+PQ/LSH conforme RAM/QPS/tempo de indexação) e funda com RRF (k=60) quando consultas semânticas justificarem.
- **Onde usar:** Bases de conhecimento corporativas (>500 páginas), dados privados dinâmicos por usuário, busca em documentação técnica e Q&A factual.
- **Quando NÃO usar:** Não construa um pipeline distribuído complexo de banco vetorial quando todo o corpus cabe com folga em <200K tokens com cache de prompt.
- **Verificação:** A recuperação é avaliada separadamente (Context Precision, Context Recall offline, NDCG/MRR) junto à fidelidade ponta a ponta e custo do banco vetorial.

### Trade-Offs e Erros Comuns
- **HNSW vs. IVF+PQ vs. LSH para indexação vetorial ANN?** HNSW entrega maior recall e QPS em consulta às custas de alta RAM e build lento; IVF+PQ comprime vetores drasticamente para corpora gigantes; LSH indexa rápido com pouca memória, sacrificando recall e velocidade de busca.
- [Erro comum] Indexar trechos com um modelo de embedding e consultar acidentalmente com outro modelo ou dimensão.
- [Erro comum] Usar busca vetorial densa pura em logs técnicos ou catálogos de SKU sem BM25, perdendo códigos exatos como `EADDRNOTAVAIL (99)`.

### Links
- [extends] **ai-engineering/evaluation-methodology**: Apoia-se diretamente nos embeddings densos (Tabela 3-2), similaridade de cosseno e benchmark MTEB do Capítulo 3.
- [complements] **ai-engineering/finetuning**: O Capítulo 7 compara diretamente quando resolver lacunas via RAG vs. Finetuning vs. combinação de ambos.

- **Termos de busca:** RAG DrQA Chen 2017 833500 Lewis 2020 Petroni 200K tokens Anthropic retriever generator SPLADE TF-IDF inverted index Table 6-1 Elasticsearch BM25 Aravind Srinivas vector database kNN ANN FAISS ScaNN Annoy HNSW LSH Product Quantization IVF Table 6-2 Context Precision Recall NDCG MAP MRR BEIR ANN-Benchmarks hybrid search RRF k=60

---

## §6.2 · Otimização de Recuperação (Chunking, Reranking, Reescrita de Consulta, Contextual Retrieval) e RAG Multimodal / Tabular (pp. 267–275)

> **Ideia simples:** Quatro táticas de alta alavancagem elevam drasticamente a precisão do RAG sem trocar o LLM: chunking recursivo com sobreposição, reranking por precisão ou recência, reescrita de consultas em conversas multi-turno e Contextual Retrieval (prefixar cada trecho com 50–100 tokens de contexto do documento). Além de texto, o RAG estende-se a imagens/vídeo (CLIP) e tabelas SQL (Text-to-SQL).

**1. Estratégia de Chunking e Trade-Off de Tamanho:** Inclui cortes fixos (2.048 caracteres, 512 palavras, 20 frases), **divisão recursiva** (seções → parágrafos → frases), splitters dedicados para código/Q&A/chinês e **chunking por tokens** (que exige reindexação se você trocar para um modelo com outro tokenizador!). **Sobreposição (overlap)** evita cortar o sentido ao meio (`'I left my wife a note'` virando `'I left my wife'` e `'a note'`). Trade-off central: **cortar o tamanho do chunk pela metade** dobra a diversidade de trechos no contexto, MAS aumenta perda de contexto vizinho E **dobra o número de vetores, armazenamento e espaço de busca**.

**2. Reranking, 3. Reescrita de Consulta e 4. Contextual Retrieval:** **Reranking** reordena candidatos iniciais com um modelo mais preciso ou por **recência temporal** (notícias, e-mails, mercado financeiro). **Reescrita de Consulta** (Figura 6-4) usa um LLM para transformar perguntas dependentes de histórico (`'E a Emily Doe?'`) em consultas autocontidas (`'Quando Emily Doe comprou pela última vez?'`), recorrendo a consulta em banco (nunca alucinação!) para resolução de identidade (`'E a esposa dele?'`). **Contextual Retrieval** enriquece cada trecho com tags, entidades (`EADDRNOTAVAIL (99)`), perguntas frequentes associadas e o padrão da **Anthropic (2024, Figura 6-5)**: um LLM recebe `(<documento>, <trecho>)`, gera **50–100 tokens** situando o trecho no documento inteiro e indexa o trecho aumentado tanto no Banco Vetorial quanto no índice TF-IDF/BM25! Ao avaliar soluções de recuperação, audite os **6 fatores da p. 272**: busca híbrida, embeddings/ANN suportados, escala de dados/QPS, velocidade de indexação/bulk, latência e modelo de preço (por volume vs. por consulta).

**RAG Além de Texto — Multimodal e Tabular (Text-to-SQL):** (a) **RAG Multimodal (Figura 6-6)** recupera texto + imagens/vídeo/áudio (ex.: casa do filme *Up*) usando metadados/legendas ou embeddings conjuntos **CLIP** no mesmo banco vetorial. (b) **RAG Tabular / Text-to-SQL (Tabela 6-3 e Figura 6-7)** atua sobre tabelas relacionais (tabela `Sales` da loja fictícia Kitty Vogue) em 3 passos: (1) **Text-to-SQL** (com etapa prévia de seleção de tabelas quando há muitos esquemas), (2) **Execução SQL** (`SELECT SUM(units)...`) e (3) **Geração da resposta** ancorada no resultado exato do banco.

### Princípio: Otimize as Entradas de Recuperação (Chunks, Consultas Reescritas e Contexto Situado) Antes de Culpar o LLM Gerador
- **Regra:** Use chunks recursivos com sobreposição enriquecidos com contexto do documento (50–100 tokens) e entidades, reescreva consultas multi-turno em forma autocontida, aplique reranking por relevância/recência e roteie perguntas numéricas estruturadas para Text-to-SQL em vez de chunks de texto.
- **Por que vale:** A maioria das 'alucinações de RAG' nasce de recuperação quebrada — cortes sem sobreposição, perguntas ambíguas, falta de contexto do documento ou tentar somar tabelas SQL via busca de texto solto.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Detalha chunking fixo, recursivo, especializado e por tokens (alerta de reindexação), exemplo de sobreposição 'I left my wife a note' e trade-offs de cortar chunk pela metade (pp. 268–269).
- Explica reranking por precisão/recência, reescrita de consulta ('John Doe / Emily Doe' Figura 6-4 e resolução de identidade 'his wife'), Contextual Retrieval com prompt de 50–100 tokens da Anthropic (Figura 6-5) e checklist de 6 pontos para fornecedores (pp. 269–272).
- Cobre RAG Multimodal via metadados ou CLIP (casa de Up Figura 6-6) e RAG Tabular Text-to-SQL (tabela Sales da Kitty Vogue Tabela 6-3, SQL exato, Figura 6-7 em 3 passos e pré-seleção de tabelas) (pp. 273–275).

**Inferência:**
- Contextual Retrieval casa perfeitamente com cache de prompt (Cap. 9): manter `<document>` em cache enquanto gera contextos de 50–100 tokens para todos os 50 trechos do documento reduz o custo de indexação em >80%.
- Em assistentes corporativos com documentos e KPIs relacionais, um roteador enviando agregações numéricas para Text-to-SQL e políticas para RAG Híbrido Contextual supera de longe jogar tabelas como texto solto.

*O pipeline de chunking contextual + reescrita multi-turno abaixo implementa os passos de Contextual Retrieval e reescrita da Seção 6.2.*

### Exemplo Prático (Criado): RAG Híbrido Contextual + Roteador Text-to-SQL para Copiloto de E-commerce
- **Cenário:** Um assistente de varejo responde tanto dúvidas multi-turno de política ('E devoluções em chapéus em liquidação?') quanto analítica de pedidos ('Quantos Fruity Fedoras venderam na última semana?').
- **Implementação:** Offline: divida PDFs recursivamente (1.024 caracteres, sobreposição 120), prefixe 60 tokens de contexto do documento + códigos de SKU/política e indexe em Banco Vetorial + BM25. Online: reescreva a pergunta em forma autocontida → roteie consultas numéricas para Text-to-SQL somente-leitura (`Sales`) e políticas para Híbrido RRF + reranker (top 50 → top 6).

```text
Offline: RecursiveSplit(1024, overlap=120) -> Prepend 60-tok Doc Context -> [VectorDB + BM25]
Online:  RewriteQuery(history, msg) -> Router:
           - Tabular/KPI -> SchemaSelect -> ReadOnly Text-to-SQL -> Execute -> Answer
           - Docs/Policy -> Hybrid RRF(k=60) -> Rerank(top-6) -> Grounded Answer
```

- **Resultado:** Elimina falhas de recuperação por pronomes, situa cláusulas isoladas no documento original e entrega agregações SQL exatas em vez de somas alucinadas.

### Como Aplicar
1. Comece com divisão recursiva + ~10% de sobreposição (evitando acoplar ao tokenizador até fixar o modelo) e teste tamanhos de chunk contra Recall@k.
2. Adicione reescrita de consulta para chats multi-turno e Contextual Retrieval (50–100 tokens) + tags antes da indexação dupla.
3. Roteie consultas numéricas estruturadas para Text-to-SQL somente-leitura e buscas multimodais para recuperação conjunta via CLIP.
- **Onde usar:** Assistentes RAG corporativos multi-turno, busca em PDFs jurídicos/médicos e catálogos de e-commerce com imagens + tabelas SQL.
- **Quando NÃO usar:** Não rode chamadas de LLM de Contextual Retrieval em milhões de logs efêmeros sem cache de prompt ou análise de custo — a fatura de indexação explode.
- **Verificação:** A sobreposição preserva sentido nas bordas, perguntas multi-turno são reescritas sem inventar entidades e consultas SQL/imagem usam caminhos dedicados.

### Trade-Offs e Erros Comuns
- **Chunks menores (ex.: 256 palavras) vs. Chunks maiores (ex.: 1.024 palavras)?** Chunks menores encaixam mais passagens diversas no contexto e aumentam granularidade, mas quebram contexto vizinho e multiplicam vetores, armazenamento e latência; chunks maiores preservam contexto barato, mas reduzem diversidade e diluem o foco do embedding.
- [Erro comum] Enviar perguntas dependentes como `'E a Emily Doe?'` diretamente ao banco vetorial sem reescrita de consulta.
- [Erro comum] Transformar grandes tabelas SQL em texto corrido e esperar que o LLM some corretamente vendas de 7 dias.

### Links
- [complements] **ai-engineering/inference-optimization**: O cache de prompt do Capítulo 9 torna o Contextual Retrieval da Anthropic economicamente viável em escala corporativa.
- [extends] **ai-engineering/prompt-engineering**: Aplica diretamente o achado Lost-in-the-Middle do Capítulo 5 à ordenação dos documentos reranqueados no contexto.

- **Termos de busca:** chunking strategy recursive overlap I left my wife a note tokenizer reindex chunk size reranking recency query rewriting John Doe Emily Doe Figure 6-4 identity resolution Contextual Retrieval Anthropic 50-100 tokens Figure 6-5 multimodal RAG Up CLIP Figure 6-6 tabular RAG Text-to-SQL Kitty Vogue Sales Table 6-3 Figure 6-7

---

## §6.3 · Agentes de IA: Ambiente, Taxonomia de Ferramentas, Matemática de Erros Compostos, Planejamento Desacoplado, Function Calling e Fluxos de Controle (pp. 275–292)

> **Ideia simples:** Um agente de IA percebe um ambiente e age sobre ele com ferramentas, tendo o foundation model como planejador. Como a acurácia em múltiplas etapas decai exponencialmente (95% por passo cai para 60% em 10 passos e 0,6% em 100 passos), agentes confiáveis desacoplam planejamento de execução, validam planos antes de chamar ferramentas, usam planos em linguagem natural para sobreviver a renomeações de API e suportam fluxos paralelos/condicionais/loop.

**Definição de Agente, SWE-agent e Matemática de Erros Compostos:** Segundo **Russell & Norvig (1995)**, um **agente** percebe seu **ambiente** e age sobre ele com **ferramentas**. O **SWE-agent (Yang et al., 2024, Figura 6-8)** exemplifica isso com uma **Interface Agente-Computador (ACI)** oferecendo comandos amigáveis ao LLM (`Navigate repo`, `Search files`, `View files`, `Edit lines`) e feedback estruturado sobre Terminal/Filesystem. Agentes exigem modelos muito mais fortes por dois motivos: (1) **Erros compostos** — com **95% de acurácia por passo**, a acurácia total cai para **`60%` em 10 passos** e **`0,6%` em 100 passos**! (2) **Riscos maiores** em ações de alto impacto.

**Três Categorias de Ferramentas:** (1) **Aumento de conhecimento** (somente-leitura: retrievers, SQL, Slack/e-mail, navegação web — evita obsolescência mas expõe a lixo/ataques da internet); (2) **Extensão de capacidade** (calculadora para `199.999 / 292`, calendário, conversor de unidades/fuso, interpretador de código em sandbox, composição multimodal como ChatGPT + DALL-E/OCR/ASR — o **Chameleon** com 13 ferramentas elevou o GPT-4 em **`+11,37%` no ScienceQA** e **`+17%` no TabMWP**!); (3) **Ações de escrita** (atualizar bancos, enviar e-mails, transferências bancárias — exige segurança rigorosa como não dar a um estagiário permissão de deletar o banco de produção).

**Planejamento Desacoplado e o Debate 'LLMs Sabem Planejar?':** Planos eficientes escolhem boa ordem (filtrar empresas que captaram `$1B` *antes* de filtrar receita zero). Para evitar loops descontrolados de 1.000 passos queimando créditos, **desacople Planejamento, Validação e Execução (Figura 6-9)**: `Consulta -> Planejador -> Plano -> Avaliador (heurísticas/juiz) -> Executor <-> Ferramentas -> Avaliador -> Fim`, com classificador de intenção rejeitando pedidos `IRRELEVANT` e pontos de aprovação humana. **Yann LeCun (2023)** e **Kambhampati (2023)** argumentam que LLMs autorregressivos não planejam de forma confiável, enquanto **Hao et al. (2023)** defendem que atuam como modelos de mundo implícitos e conseguem fazer backtracking revisando trajetórias — **Planejadores FM vs. RL (p. 286):** num agente de **RL**, o planejador é treinado por algoritmos de aprendizado por reforço (caro e lento), enquanto num agente de **FM**, o próprio foundation model atua como planejador e evolui via **prompting ou finetuning** com muito menos tempo e recursos (tendendo a convergir no longo prazo).

**Function Calling, Granularidade e 4 Fluxos de Controle:** APIs oferecem **function calling** (Figura 6-10: `lbs_to_kg`/`ft_to_meters`, `tool_choice`: `required`/`none`/`auto`), garantindo nomes válidos mas **NÃO valores corretos de parâmetros** — sempre inspecione os argumentos! **Granularidade**: nomes literais de funções quebram ao renomear `get_time()` para `get_current_time()`; planos em **linguagem natural** + um tradutor leve (*program generator*) e **planejamento hierárquico** resistem melhor a mudanças de API. Por fim, avalie se o framework suporta os 4 **Fluxos de Controle (Figura 6-11)**: **Sequencial**, **Paralelo** (corta latência ao buscar 100 preços/sites de uma vez), **If condicional** e **For loop**.

### Princípio: Desacople Planejamento de Execução, Limite Profundidade Contra Erros Compostos e Inspecione Todo Argumento de Ferramenta
- **Regra:** Valide planos com heurísticas determinísticas (ferramentas válidas, limite máximo de passos, aprovação humana para escrita) antes de executar, mantenha cadeias curtas ou paralelizadas contra o decaimento 0,95^N e registre/valide todos os argumentos gerados.
- **Por que vale:** A matemática de erros compostos derruba 95% por passo para 60% em 10 passos e 0,6% em 100 passos, e APIs de function calling nunca garantem correção semântica dos parâmetros.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cita Russell & Norvig (1995), diagrama SWE-agent ACI (Yang et al., 2024, Figura 6-8), percorre os 8 passos da Kitty Vogue e calcula erros compostos (95%^10 = 60%, 95%^100 = 0,6%) (pp. 275–278).
- Classifica ferramentas em aumento de conhecimento, extensão de capacidade (calculadora 199.999/292, Chameleon +11,37% ScienceQA e +17% TabMWP) e ações de escrita (analogia do estagiário) (pp. 278–281).
- Ilustra ordem de filtros $1B/sem receita, ciclo desacoplado Planejador→Avaliador→Executor (Figura 6-9), filtro IRRELEVANT, debate LeCun/Kambhampati vs. Hao et al. (2023) e FM vs. RL (pp. 281–286).
- Mostra prompt de plano da Kitty Vogue, pseudocódigo de function calling (`lbs_to_kg`/`ft_to_meters`, `required`/`none`/`auto`, Figura 6-10), planos em linguagem natural vs. renomeação de funções e 4 fluxos de controle (Figura 6-11) (pp. 286–292).

**Inferência:**
- Projetar uma Interface Agente-Computador (ACI) sob medida para LLMs — como visualizador paginado e linter imediato do SWE-agent — frequentemente eleva mais a acurácia do que trocar o modelo.
- Limitar planos autônomos a <=8–10 passos com fan-out paralelo para leituras preserva a probabilidade composta de sucesso e evita explosão de gastos.

*O middleware validador de planos abaixo implementa o portão heurístico + aprovação humana da Figura 6-9 antes da execução de ferramentas.*

### Exemplo Prático (Criado): Validador Desacoplado de Planos com Limite de Passos, Fan-Out Paralelo e Portão de Escrita
- **Cenário:** Um agente de operações pesquisa preços de fornecedores em 10 catálogos e rascunha uma atualização de pedido de compra no ERP.
- **Implementação:** Passo 1: Planejador gera passos em linguagem natural (`max_steps <= 8`). Passo 2: Avaliador heurístico verifica existência de cada ferramenta, dispara as 10 buscas de catálogo em paralelo e pausa exigindo aprovação humana explícita antes de qualquer ferramenta de escrita (`update_erp_po`).

```text
def validate_plan(plan, allowed_tools, write_tools, max_steps=8):
    if len(plan) > max_steps: return False, 'Exceeds step cap (compound-error guard)'
    for step in plan:
        if step.tool not in allowed_tools: return False, f'Invalid tool: {step.tool}'
        if step.tool in write_tools and not step.human_approved: return False, 'Needs human sign-off'
    return True, 'OK'
```

- **Resultado:** Previne loops infinitos, corta latência de leitura via execução paralela e garante zero alterações não autorizadas no ERP.

### Como Aplicar
1. Separe ferramentas de leitura/capacidade de ferramentas de escrita e proteja toda ação de escrita com autorização determinística ou aprovação humana.
2. Desacople planejamento, validação e execução (Figura 6-9), impondo limite máximo de passos e checagem de ferramenta válida antes da execução.
3. Prefira execução paralela para leituras independentes, registre todos os argumentos chamados e use planos em linguagem natural + tradutor se as APIs mudarem com frequência.
- **Onde usar:** Assistentes de código multi-etapas, fluxos automatizados de pesquisa/analytics e copilotos corporativos com ferramentas.
- **Quando NÃO usar:** Não implante um loop autônomo solto quando um DAG determinístico de 2 passos ou RAG simples resolve mais rápido, barato e com maior confiabilidade.
- **Verificação:** Planos são validados antes da execução, limites de passos são aplicados, parâmetros são logados/auditados e ferramentas de escrita exigem aprovação explícita.

### Trade-Offs e Erros Comuns
- **Planejamento direto com nomes exatos de função vs. Planejamento em linguagem natural + tradutor?** Nomes exatos eliminam a tradução e reduzem latência em APIs estáveis, mas quebram prompts e modelos ajustados a cada renomeação; linguagem natural resiste a mudanças de API e alucina menos ao custo de um tradutor leve.
- [Erro comum] Acoplar planejamento e execução em um loop sem limite de passos — deixando o agente queimar créditos por 100+ iterações.
- [Erro comum] Assumir que APIs de function calling validam o sentido dos parâmetros (elas só garantem esquema/nome, não que `lbs=100` deveria ser `120`).

### Links
- [extends] **ai-engineering/prompt-engineering**: Exige diretamente a Hierarquia de Instruções, sandbox em VM e aprovações humanas do Capítulo 5 sempre que agentes recebem ferramentas de escrita ou código.
- [prerequisite] **ai-engineering/ai-architecture-user-feedback**: O Passo 5 do Capítulo 10 conecta ciclos agênticos e ações de escrita na arquitetura completa de produção.

- **Termos de busca:** agents Russell Norvig environment tools SWE-agent ACI Yang 2024 Figure 6-8 compound mistakes 95% 60% 0.6% knowledge augmentation capability extension Chameleon 11.37% 17% write actions decoupled planning Figure 6-9 LeCun Kambhampati Hao world model RL planner function calling required none auto Figure 6-10 lbs_to_kg planning granularity hierarchical control flows sequential parallel if for loop Figure 6-11

---

## §6.4 · Reflexão de Agentes (ReAct e Reflexion), Ablação/Transição de Ferramentas e Avaliação de Modos de Falha (pp. 292–300)

> **Ideia simples:** Reflexão não é obrigatória para o agente rodar, mas é indispensável para ele acertar — via loops ReAct ou Reflexion multi-tentativa. Da mesma forma, dar mais ferramentas NÃO é sempre melhor: corte ferramentas ociosas ou propensas a erro via ablações, funda transições frequentes em ferramentas compostas e avalie sistematicamente falhas de planejamento, falhas de ferramenta e eficiência.

**Reflexão e Correção de Erros (ReAct e Reflexion):** A reflexão atua em **quatro pontos**: viabilidade inicial, após gerar plano, após cada passo e ao fim da execução (via autocrítica ou avaliador separado estilo ator-crítico de RL). Dois padrões centrais: (a) **ReAct (Yao et al., 2022, Figura 6-12)** alterna `Thought -> Act -> Observation` até `Finish[...]` (no HotpotQA, corrige a busca falha `Front Row` para `Front Row (software)` e responde `keyboard function keys`); (b) **Reflexion (Shinn et al., 2023, Figura 6-13)** separa **Avaliador** e **Autorreflexão** entre tentativas (*trajectories*), corrigindo alucinação de `stoveburner 1→2` no ALFWorld e erro de ordem de parênteses em `match_parens` após falha de testes unitários! Trade-off: ambos elevam latência/custo de tokens e exigem prompts few-shot longos.

**Seleção de Ferramentas, Ablação, Transições e Criação de Skills:** Inventários variam de **Toolformer** (5 ferramentas) e **Chameleon** (13) a **Gorilla** (1.645 APIs), mas excesso de ferramentas infla descrições e confunde o planejador. Faça **estudos de ablação** (remova ferramentas cuja saída não reduz acurácia), troque ferramentas mal utilizadas e plote **distribuições de uso (Figura 6-14)**: tarefas e modelos têm perfis distintos (`GPT-4` usa mais `knowledge_retrieval` 81% e `text_detector` 30% no ScienceQA; `ChatGPT` usa mais `row_lookup` 47% vs. 26% no TabMWP). **Árvore de Transição de Ferramentas (Figura 6-15)**: probabilidades de `1,0` como `query_generator -> bing_search` indicam pares ideais para fundir em ferramentas compostas; o **Voyager (Wang et al., 2023)** salva programas bem-sucedidos numa **biblioteca de skills** reutilizável.

**Modos de Falha e Avaliação de Agentes:** Além de benchmarks como **Berkeley Function Calling Leaderboard**, **AgentOps** e **TravelPlanner**, meça **três classes específicas**: (1) **Falhas de Planejamento** — 3 erros de chamada (**ferramenta inválida**, **parâmetros inválidos**, **valores incorretos** ex. `100` vs `120`), falha de objetivo/restrição (Ho Chi Minh vs. Hanói, estourar `$5.000`, perder prazo) e erro de reflexão (alocar 40/50 pessoas e afirmar sucesso), quantificados em **6 métricas explícitas sobre K planos (p. 299)**; (2) **Falhas de Ferramenta** — saída errada da ferramenta, erro do tradutor ou falta de ferramenta de domínio (observe especialistas humanos!); (3) **Eficiência** — média de passos, custo e latência por ação (lembrando a assimetria IA vs. humano em tarefas paralelas).

### Princípio: Pode Inventários de Ferramentas por Ablação, Adicione Loops de Reflexão e Meça Todas as Seis Métricas de Falha de Planejamento
- **Regra:** Execute ablações e análises de transição para manter o inventário enxuto e ergonômico, insira ciclos ReAct/Reflexion para autocorreção e registre separadamente taxas de ferramenta inválida, esquema inválido, valor de argumento incorreto, erro de ferramenta e eficiência de passos.
- **Por que vale:** Listas inchadas degradam a escolha de ferramentas, fundir pares com transição 1,0 elimina passos redundantes (reduzindo erro composto) e separar falhas de planejamento, ferramenta e reflexão aponta a causa raiz exata.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define 4 pontos de reflexão, analogia ator-crítico, ReAct (Yao et al., 2022, Figura 6-12 HotpotQA Front Row) e Reflexion (Shinn et al., 2023, Figura 6-13 ALFWorld e match_parens) com trade-offs de tokens/latência (pp. 292–295).
- Contrasta Toolformer (5), Chameleon (13) e Gorilla (1.645), recomenda ablações e gráficos de uso (Figura 6-14), cita AutoGPT vs. Composio, apresenta Árvore de Transição (Figura 6-15) e biblioteca de skills do Voyager (Wang et al., 2023) (pp. 295–297).
- Cita Berkeley Function Calling Leaderboard, AgentOps, TravelPlanner; divide avaliação em Falhas de Planejamento (3 sub-erros de ferramenta, objetivo/prazo, reflexão 40/50 quartos, 6 métricas), Falhas de Ferramenta e Eficiência (pp. 298–300).

**Inferência:**
- Inspecionar sua própria matriz de transição de ferramentas após 1.000 execuções em produção traz altíssimo ROI: cada par com P(Y|X) > 0,90 pode virar uma ferramenta composta determinística, cortando uma rodada inteira de LLM.
- Separar 'ferramenta válida + valor de argumento errado' de 'ferramenta retornou saída errada' via logs estruturados impede times de perder semanas mexendo em prompts quando o bug está na API externa.

*O harness de 6 métricas abaixo implementa diretamente as métricas de falha de planejamento e auditoria de ablação da p. 299.*

### Exemplo Prático (Criado): Auditoria de Planejamento em Seis Métricas e Consolidação de Transições
- **Cenário:** Um agente de reservas de viagem com 18 ferramentas apresenta 28% de falha e alta latência em 500 roteiros de avaliação.
- **Implementação:** Calcule todas as 6 métricas de planejamento nas 500 tarefas, rode ablações removendo 6 ferramentas sem impacto, funda `search_airport_code -> fetch_flights` (`P=0,98`) em `search_flights_by_city` e adicione verificador determinístico de orçamento no Reflexion.

```text
6 Planning Metrics: valid_plan%, avg_plans_to_valid, valid_call%, invalid_tool%, bad_schema%, wrong_arg_val%
Tool Audit:         Ablate 18 -> 12 tools | Merge P(fetch_flights | airport_code)=0.98 into 1 composite tool
Reflexion Gate:     Verify constraints (city == Hanoi, cost <= $5,000, assigned == 50/50) before Finish!
```

- **Resultado:** Reduz passos médios por tarefa em 30%, elimina ruído de parâmetros de ferramentas redundantes e intercepta alucinações silenciosas de reflexão.

### Como Aplicar
1. Adicione autocorreção ReAct/Reflexion com verificadores determinísticos (testes unitários, checagens de orçamento/contagem) sempre que o resultado for verificável.
2. Registre toda chamada + argumento + saída bruta, plote distribuições de uso e transições, faça ablação de ferramentas ociosas e funda pares com P>0,90.
3. Acompanhe as 6 taxas de falha de planejamento, acurácia por ferramenta e eficiência (passos, custo, latência) em uma suíte `(tarefa, inventário)`.
- **Onde usar:** Agentes multi-turno com ferramentas, agentes autônomos de código/pesquisa e observabilidade de agentes em produção.
- **Quando NÃO usar:** Não adicione loops multi-tentativa de Reflexion em UX de tempo real (<2s SLA) sem teto rígido de tentativas.
- **Verificação:** Todas as 6 métricas de planejamento, acurácia por ferramenta e eficiência de passos/custo são rastreadas no CI, com ferramentas ociosas podadas por ablação.

### Trade-Offs e Erros Comuns
- **Inventário amplo de ferramentas (50+) vs. Inventário mínimo curado com ferramentas compostas (5–15)?** Inventários grandes ampliam o alcance teórico (Gorilla 1.645 APIs), mas inflam tokens, elevam erros de ferramenta/parâmetro e confundem planejadores; inventários curados e compostos reduzem passos e erros drasticamente ao custo de curadoria periódica.
- [Erro comum] Expor 40 microsserviços brutos como ferramentas sem teste de ablação nem auditoria de quais ferramentas o modelo erra.
- [Erro comum] Confiar no 'Tarefa concluída!' autorreportado pelo agente sem verificação determinística de restrições (falha de reflexão dos 40/50 quartos).

### Links
- [extends] **ai-engineering/evaluate-ai-systems**: Estende o pipeline de avaliação por componente e por tarefa do Capítulo 4 especificamente para trajetórias e ferramentas de agentes.
- [complements] **ai-engineering/prompt-engineering**: Combina Chain-of-Thought e autocrítica do Capítulo 5 com observações de ferramentas externas no ReAct e Reflexion.

- **Termos de busca:** reflection error correction ReAct Yao 2022 HotpotQA Front Row Figure 6-12 Reflexion Shinn 2023 trajectory Figure 6-13 match_parens stoveburner tool selection Toolformer Chameleon Gorilla ablation tool transition tree Figure 6-15 Voyager skill library agent failure modes Berkeley Function Calling AgentOps TravelPlanner 6 planning metrics tool failures efficiency

---

## §6.5 · Sistemas de Memória para Agentes: Hierarquia em Três Níveis e Gestão de Transbordamento (FIFO, Sumarização e Reflexão) (pp. 300–306)

> **Ideia simples:** Sistemas de IA espelham a memória humana em três níveis — Conhecimento interno (pesos treinados), Memória de curto prazo (janela de contexto rápida e limitada) e Memória de longo prazo (RAG/banco externo persistente e deletável). Bons sistemas de memória gerenciam transbordamento, personalizam entre sessões, elevam consistência e preservam dados estruturados — substituindo FIFO ingênuo (que apaga objetivos iniciais!) por sumarização, rastreamento de entidades e reflexão com inserção/fusão/substituição.

**Hierarquia de Memória em Três Níveis (Figura 6-16):** Posicione dados conforme **frequência de uso e mutabilidade**: (1) **Conhecimento interno** (pesos do modelo — disponível em toda consulta, mas imutável sem retreinar/finetuning); (2) **Memória de curto prazo** (janela de contexto — rápida, específica da sessão e limitada); (3) **Memória de longo prazo** (RAG/banco externo — persiste entre sessões, escala barato e permite **exclusão exata** sem alterar pesos!).

**Quatro Benefícios de Sistemas de Memória:** (1) **Gerenciar transbordamento na sessão** em agentes multi-passo; (2) **Persistir personalização entre sessões** (lembrar que o usuário adorou *O Problema dos Três Corpos*); (3) **Elevar consistência subjetiva** (referenciar notas anteriores de 1–5); (4) **Preservar integridade estrutural** (armazenar leads em planilha ou ações em fila estruturada em vez de texto corrido no contexto).

**Gestão de Memória (Orçamento, Descarte e Atualização por Reflexão):** Todo prompt combina memória de curto prazo + itens recuperados de longo prazo, exigindo **particionar o orçamento de contexto** (ex.: reservar **30%** para LTM → teto de **70%** para STM antes de despejar excedente na LTM). Três estratégias de gestão: (1) **FIFO** (descartar mensagens mais antigas — simples, mas **fatal** quando as primeiras mensagens definem o objetivo da conversa!); (2) **Sumarização + Rastreamento de Entidades Nomeadas** — **Bae et al. (2022)** usaram um classificador por frase para fundir o resumo com detalhes importantes perdidos; (3) **Gestão por Reflexão (Liu et al., 2023)** — após cada ação, o agente decide explicitamente **Inserir**, **Mesclar** ou **Substituir** memórias antigas contraditórias (resolvendo conflitos por recência ou juiz de IA).

### Princípio: Particione o Orçamento de Contexto Explicitamente e Substitua FIFO Ingênuo por Sumarização com Entidades ou Atualizações por Reflexão
- **Regra:** Coloque fatos perenes nos pesos, estado ativo numa fatia orçada do contexto (ex.: 70% STM / 30% LTM) e dados mutáveis/deletáveis/estruturados em memória externa — usando fixação de objetivos, sumarização+entidades ou reflexão (inserir/mesclar/substituir) em vez de truncamento FIFO cego.
- **Por que vale:** FIFO cego descarta silenciosamente a especificação inicial e restrições do usuário em sessões longas, enquanto memória externa estruturada garante conformidade de exclusão e integridade de esquema.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define a hierarquia de memória em 3 níveis (Conhecimento interno, Contexto de curto prazo, Memória externa de longo prazo; Figura 6-16, pp. 301–302).
- Detalha 4 benefícios: transbordamento na sessão, persistência entre sessões (O Problema dos Três Corpos), consistência (notas 1–5) e integridade estrutural (planilha Excel / fila) (pp. 302–303).
- Explica particionamento de contexto (30% LTM / 70% STM), falhas do FIFO (perda do propósito inicial, Notas 15–16), sumarização + entidades nomeadas, classificador de Bae et al. (2022) e reflexão inserir/mesclar/substituir de Liu et al. (2023) (pp. 303–304).

**Inferência:**
- Sob LGPD/GDPR ('direito ao esquecimento'), dados pessoais DEVEM residir exclusivamente em memória externa de longo prazo — nunca ajustados nos pesos — para que a exclusão seja um DELETE imediato no banco.
- Mantenha sempre a especificação inicial e restrições do usuário fixadas fora da janela rolante FIFO para que conversas longas nunca percam o objetivo.

*O gerenciador de memória orçado com reflexão abaixo operacionaliza a divisão 70/30 e o ciclo inserir/mesclar/substituir de Liu et al. da Seção 6.5.*

### Exemplo Prático (Criado): Contexto Orçado 70/30 + Gerenciador de Memória por Reflexão (Inserir / Mesclar / Substituir)
- **Cenário:** Um assistente pessoal de carreira acumula 60+ sessões ao longo de meses em que o usuário muda de emprego, salário e metas.
- **Implementação:** Reserve 30% dos tokens para Memória de Longo Prazo recuperada (perfil JSON estruturado + vetores episódicos) e 70% para Curto Prazo (meta da sessão fixada + resumo + últimos 8 turnos). Após cada turno, rode reflexão emitindo operações `INSERT`, `MERGE` ou `REPLACE` na LTM (substituindo cargo antigo por novo em conflito) com suporte a exclusão imediata LGPD/GDPR.

```text
Context Budget = Pinned Goal (10%) + Retrieved LTM (30%) + STM Rolling Summary & Recent Turns (60%)
Post-Turn Reflection -> Memory Op:
  - New fact        -> INSERT(ltm)
  - Refinement      -> MERGE(ltm, existing_id)
  - Contradiction   -> REPLACE(ltm, old_id, new_fact, timestamp)  # zero stale conflict!
```

- **Resultado:** Evita amnésia FIFO em sessões longas, resolve atualizações contraditórias com limpeza e garante exclusão imediata de dados sem retreino.

### Como Aplicar
1. Aloque cada tipo de dado à camada certa: conhecimento universal estável (pesos), turnos ativos (STM) e estado persistente/deletável/estruturado (LTM).
2. Particione o orçamento de contexto explicitamente (ex.: 70% STM / 30% LTM) e fixe os objetivos centrais fora do descarte rolante.
3. Evolua FIFO ingênuo para sumarização + rastreamento de entidades ou atualizações por reflexão INSERT/MERGE/REPLACE com política clara de contradições.
- **Onde usar:** Coaches conversacionais contínuos, assistentes personalizados, agentes multi-turno de debug/pesquisa e apps sujeitos a conformidade de dados.
- **Quando NÃO usar:** Não adicione memória persistente entre sessões em APIs stateless de classificação ou extração pontual onde persistência gera risco de privacidade sem benefício.
- **Verificação:** O orçamento limita explicitamente STM vs. LTM, metas da sessão sobrevivem a >30 turnos sem perda FIFO e dados pessoais residem apenas na LTM externa deletável.

### Trade-Offs e Erros Comuns
- **Truncamento FIFO vs. Sumarização + Entidades vs. LTM por Reflexão (Inserir/Mesclar/Substituir)?** FIFO tem custo zero de LLM mas apaga instruções iniciais cruciais; sumarização+entidades preserva continuidade com baixo custo mas pode omitir detalhes pontuais (Bae et al. 2022); LTM por reflexão trata contradições e personalização melhor ao custo de uma chamada extra após o turno.
- [Erro comum] Usar truncamento FIFO cego em chats longos, apagando silenciosamente as restrições originais do usuário após o turno 10.
- [Erro comum] Fazer finetuning com dados pessoais específicos de usuários nos pesos do modelo em vez de guardá-los em memória externa deletável.

### Links
- [prerequisite] **ai-engineering/finetuning**: Prepara diretamente a fronteira de decisão do Capítulo 7 entre modificar pesos internos (finetuning) vs. manter fatos mutáveis em RAG/memória externa.
- [complements] **ai-engineering/ai-architecture-user-feedback**: Conecta persistência de memória entre sessões aos loops de cache e aprendizado com feedback de produção do Capítulo 10.

- **Termos de busca:** memory hierarchy internal knowledge short-term memory context window long-term memory external RAG Figure 6-16 overflow persistence Three-Body Problem consistency structural integrity Excel queue memory management 30% 70% FIFO Bae 2022 summarization named entities Liu 2023 reflection insert merge replace contradiction

---

## Todas as 16 Figuras Inspecionadas (Redesenhos Originais)

### Figure 6-1 (p. 254, PDF 278) — Origens do RAG: Recuperar-e-Gerar (DrQA, Chen et al., 2017)
- **O que mostra:** Traça o sistema original de Q&A aberto de Chen et al.: Consulta ('Quantos habitantes de Varsóvia falavam polonês em 1933?') -> Retriever busca Top-5 páginas da Wikipedia -> Leitor Bi-LSTM extrai '833.500'.
- **Como ler:** Siga da esquerda para a direita da Consulta + Wikipedia -> Top-5 páginas -> Leitor Bi-LSTM -> 833.500.
- **Insight:** Q&A aumentado por recuperação antecede Transformers — combinar um recuperador rápido a um leitor neural destravou factualidade aberta.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-1.svg

```text
Query('Warsaw 1933 Polish') + Wikipedia -> Retriever(Top-5) -> LSTM Document Reader -> 833,500
```

### Figure 6-2 (p. 256, PDF 280) — Arquitetura Básica de um Sistema RAG
- **O que mostra:** Ciclo central de dois componentes do RAG: Prompt do usuário vai tanto ao (1) Retriever (busca contexto na Memória Externa) quanto ao (2) Modelo Gerador (combina Prompt + Contexto para gerar resposta ancorada).
- **Como ler:** Acompanhe o Prompt dourado dividindo-se para Retriever e Gerador, e a Resposta verde retornando ao Usuário.
- **Insight:** RAG transforma modelos estáticos em sistemas sensíveis ao contexto ao desacoplar armazenamento externo de conhecimento dos pesos paramétricos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-2.svg

```text
User Prompt -> [1. Retriever <- External Memory] -> Context -> [2. Generative Model (+ Prompt)] -> Grounded Response
```

### Figure 6-3 (p. 261, PDF 285) — Arquitetura de Recuperação Semântica (Baseada em Embeddings)
- **O que mostra:** Separa Indexação Offline (Memória Externa -> Splitter -> Modelo de Embedding -> Banco Vetorial ANN) de Inferência Online (Consulta -> mesmo Modelo de Embedding -> Retriever Top-k -> Contexto -> Modelo Gerador -> Resposta).
- **Como ler:** Distinga as setas tracejadas de indexação offline na caixa amarela das setas sólidas de consulta online na base.
- **Insight:** Consulta e trechos indexados DEVEM usar exatamente o mesmo modelo de embedding para que distâncias ANN/cosseno sejam compatíveis.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-3.svg

```text
Offline: Docs -> Splitter -> EmbModel -> VectorDB | Online: Query -> EmbModel -> Retriever(VectorDB) -> LLM -> Response
```

### Figure 6-4 (p. 270, PDF 294) — Reescrita Conversacional de Consultas com um LLM
- **O que mostra:** Demonstra a reescrita da pergunta ambígua 'How about Emily Doe?' (após perguntar sobre John Doe) na consulta autocontida 'When was the last time Emily Doe bought something from us?'.
- **Como ler:** Leia o histórico no topo destacando a pergunta ambígua em vermelho e siga até a consulta autocontida verde abaixo.
- **Insight:** Nunca envie perguntas soltas de histórico ao retriever — reescreva-as em forma autocontida (usando lookup em banco para resolução de identidade).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-4.svg

```text
History(John Doe bought...) + 'How about Emily Doe?' -> Rewriter LLM -> 'When was the last time Emily Doe bought...?'
```

### Figure 6-5 (p. 272, PDF 296) — Contextual Retrieval da Anthropic: Situando Chunks Antes da Indexação Dupla
- **O que mostra:** Mostra Corpus -> Chunks 1..X -> LLM Gerador de Contexto prefixando 50–100 tokens situando o trecho no documento -> Chunks Aumentados indexados tanto em Banco Vetorial quanto em Índice Lexical TF-IDF/BM25 para Busca Híbrida.
- **Como ler:** Siga da esquerda para a direita de Corpus -> Chunks -> LLM âmbar -> Chunks Aumentados verdes -> índices Vetorial e Lexical.
- **Insight:** Prefixar um breve contexto do documento inteiro corrige chunks isolados e melhora simultaneamente recuperação semântica e BM25.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-5.svg

```text
Corpus -> Chunks -> LLM(+50-100 tok doc context) -> [Context+Chunk] -> (Vector DB + BM25 Index) -> Hybrid Search
```

### Figure 6-6 (p. 273, PDF 297) — RAG Multimodal: Recuperando Texto e Imagens Juntos
- **O que mostra:** Mostra Banco de Texto e Banco de Imagens alimentando um Retriever Multimodal (espaço CLIP) em 'Qual a cor da casa em Up?', retornando texto e imagem a um LLM Multimodal.
- **Como ler:** Acompanhe os dois bancos superiores convergindo no Retriever e fornecendo tokens de texto + visão ao LLM Multimodal.
- **Insight:** Embeddings multimodais conjuntos (CLIP) unificam recuperação textual e visual em uma única consulta vetorial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-6.svg

```text
[Text DB + Image DB] -> Multimodal Retriever (CLIP) -> [Text Chunk + Up House Image] -> Multimodal LLM -> Response
```

### Figure 6-7 (p. 275, PDF 299) — RAG Tabular: Aumento de Contexto com Text-to-SQL (Sales da Kitty Vogue)
- **O que mostra:** Fluxo tabular em 3 passos sobre a tabela `Sales` da Kitty Vogue: (1) Parsing Text-to-SQL -> (2) Execução SQL na tabela relacional -> resultado exato -> (3) Modelo Gerador sintetiza resposta.
- **Como ler:** Siga a pergunta do usuário para o pipeline SQL tracejado alimentado pela tabela `Sales` acima e daí pelo Resultado SQL até o Gerador.
- **Insight:** Agregações estruturadas pertencem à execução SQL, não a trechos de texto soltos — garantindo respostas numéricas exatas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-7.svg

```text
User Q + Sales Table -> [1. Text-to-SQL -> 2. SQL Execution] -> Exact SQL Result -> 3. LLM -> Grounded Response
```

### Figure 6-8 (p. 277, PDF 301) — Arquitetura de Agente de Código: SWE-agent (Yang et al., 2024)
- **O que mostra:** Mostra o SWE-agent ligando LM Agent (GPT-4) <-> Interface Agente-Computador (ACI com comandos e feedback estruturado) <-> Ambiente Computador (Terminal + Filesystem).
- **Como ler:** Siga comandos da esquerda para a direita (azul/ouro) até o Computador e feedback estruturado retornando da direita para a esquerda (vermelho/verde).
- **Insight:** Projetar uma Interface Agente-Computador ergonômica para LLMs é tão crítico para o desempenho do agente quanto o modelo base.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-8.svg

```text
[LM Agent] <==(ACI: Navigate/Search/View/Edit + Feedback)==> [Computer: Terminal + Filesystem]
```

### Figure 6-9 (p. 283, PDF 307) — Desacoplando Planejamento, Validação e Execução
- **O que mostra:** Arquitetura multicomponente: Consulta -> 1. Planejador -> Plano Gerado -> 2. Avaliador (replaneja se inválido; envia válidos ao 3. Executor <-> Ferramentas -> Saídas -> Avaliador -> Fim).
- **Como ler:** Siga a espinha inferior de planejamento da esquerda para a direita, o loop vermelho de replanejamento abaixo e o ciclo superior de execução de ferramentas.
- **Insight:** Separar geração de plano da execução permite que validadores baratos bloqueiem planos ruins antes de qualquer chamada de ferramenta.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-9.svg

```text
Query -> Planner -> Plan -> Evaluator --(bad)-> Planner | --(valid)-> Executor <-> Tools -> Evaluator -> Finish
```

### Figure 6-10 (p. 289, PDF 313) — Fluxo de Function Calling: Declarando e Invocando Ferramentas
- **O que mostra:** Pseudocódigo em 3 blocos: (1) Funções Python (`lbs_to_kg`, `ft_to_meters`), (2) Esquemas `FunctionDeclaration` e (3) Chamada `tools=[...], tool_choice='auto'` gerando `ToolCall` com aviso de inspecionar argumentos.
- **Como ler:** Leia os três blocos de código de cima para baixo pareados aos quadros explicativos à direita.
- **Insight:** Function calling garante nomes válidos de ferramenta, nunca correção semântica dos valores — inspecione sempre os argumentos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-10.svg

```text
[1. Python Funcs] + [2. FunctionDeclaration Schemas] + [3. tools=[...], tool_choice='auto'] -> ToolCall(lbs=40)
```

### Figure 6-11 (p. 292, PDF 316) — Quatro Fluxos de Controle de Agentes (Sequencial, Paralelo, If e For Loop)
- **O que mostra:** Quatro quadrantes: (1) Sequencial (Text-to-SQL -> Executar SQL), (2) Paralelo (buscar 100 preços juntos), (3) If condicional (Comprar vs. Vender) e (4) For loop (seguir reposts até a origem).
- **Como ler:** Inspecione as setas de controle de cada quadrante e o exemplo concreto logo abaixo.
- **Insight:** Verificar se um framework suporta fluxos não sequenciais (sobretudo paralelismo) determina diretamente a latência real.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-11.svg

```text
[1. Seq: A->B] | [2. Par: A->{B,C}] | [3. If: A->B or C] | [4. Loop: A->Check?->A]
```

### Figure 6-12 (p. 294, PDF 318) — Agente ReAct em Ação (Traço Multi-Salto HotpotQA, Yao et al., 2022)
- **O que mostra:** Quatro ciclos Thought/Act/Obs respondendo sobre o Apple Remote: Search[Apple Remote] -> encontra Front Row -> falha em Search[Front Row] -> corrige para Search[Front Row (software)] -> Finish[keyboard function keys].
- **Como ler:** Leia de cima para baixo da pergunta HotpotQA pelos Passos 1–3 até a barra verde final de autocorreção.
- **Insight:** Intercalar raciocínio explícito com observações ao vivo permite que agentes se recuperem dinamicamente de buscas sem saída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-12.svg

```text
T1/Act1[Apple Remote]->Front Row -> T2/Act2[Front Row]->NotFound -> T3/Act3[Front Row (software)] -> Finish[keyboard fn keys]
```

### Figure 6-13 (p. 295, PDF 319) — Reflexion: Avaliador Dedicado + Autorreflexão Verbal Entre Tentativas (Shinn et al., 2023)
- **O que mostra:** Progressão em 5 etapas (Tarefa -> Trajetória -> Avaliação -> Reflexão -> Próxima Tentativa) lado a lado em (1) ALFWorld (`stoveburner 1->2`) e (2) Programação (`match_parens` corrigido após falha de teste unitário).
- **Como ler:** Leia os rótulos (a)–(e) à esquerda de cima para baixo nas colunas de Decisão e Programação.
- **Insight:** Reflexão verbal explícita armazenada entre tentativas permite que agentes aprendam com erros sem alterar pesos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-13.svg

```text
(a)Task -> (b)Trajectory -> (c)Evaluator(Fail) -> (d)Verbal Reflection -> (e)Fixed Next Trajectory (Pass!)
```

### Figure 6-14 (p. 296, PDF 320) — Distribuições de Uso de Ferramentas por Modelo e Tarefa no Chameleon (Lu et al., 2023)
- **O que mostra:** Barras horizontais comparando % de uso de cada ferramenta entre Chameleon ChatGPT (azul) e GPT-4 (verde) no ScienceQA (knowledge_retrieval 72% vs 81%, text_detector 17% vs 30%) e TabMWP (program_gen 71% vs 72%, row_lookup 47% vs 26%).
- **Como ler:** Compare esquerda (ScienceQA) vs. direita (TabMWP) para dependência de tarefa e azul (ChatGPT) vs. verde (GPT-4) para preferências de modelo.
- **Insight:** O uso de ferramentas varia fortemente por tarefa e modelo — sempre plote distribuições reais e faça ablação de ferramentas ociosas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-14.svg

```text
ScienceQA: KnowledgeRet(72%/81%) > TextDet(17%/30%)  |  TabMWP: ProgGen(71%/72%) > RowLookup(47%/26%)
```

### Figure 6-15 (p. 297, PDF 321) — Grafo de Transição de Ferramentas do Chameleon (Lu et al., 2023)
- **O que mostra:** Grafo direcionado de probabilidades de START -> text_detector (0,30), knowledge_retrieval (0,53), query_generator (0,11 -> bing_search 1,0 -> solution_generator 0,97), image_captioner (0,06), convergindo em solution_generator -> answer_generator -> END.
- **Como ler:** Siga as probabilidades da esquerda para a direita; identifique arestas 1,0 como `query_generator -> bing_search` ideais para fusão em ferramenta composta.
- **Insight:** Analisar probabilidades de transição revela pares recorrentes que podem ser fundidos em ferramentas compostas mais rápidas e confiáveis.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-15.svg

```text
START -> {text_det(0.30), know_ret(0.53), query_gen(0.11)->bing(1.0), img_cap(0.06)} -> sol_gen -> ans_gen -> END
```

### Figure 6-16 (p. 302, PDF 326) — Hierarquia de Memória e Informação de um Agente
- **O que mostra:** Arquitetura de memória em 3 níveis alimentando o Modelo: topo Memória de Longo Prazo (RAG/DB -> Retriever; menos frequente, persistente e deletável), esquerda Curto Prazo (Contexto) e base Conhecimento Interno (Pesos de treino).
- **Como ler:** Leia verticalmente pelo eixo de frequência à esquerda, da Memória de Longo Prazo deletável até o Conhecimento Interno perene.
- **Insight:** Alinhe a camada de armazenamento à frequência de uso e mutabilidade — mantendo dados pessoais ou mutáveis na memória externa deletável, não nos pesos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-16.svg

```text
[External Memory (LTM) -> Retriever] -> (Model) <- [Context (STM)]   &   [Training Data (Internal Weights)] -> (Model)
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Especificações Model Context Protocol (MCP) 2025-11-25 e 2026-07-28: Padrão Universal Cliente-Servidor Substitui Wrappers Customizados N×M (2026-07-28)
- **Fonte primária:** https://modelcontextprotocol.io/specification/2025-11-25 (Model Context Protocol Maintainers & Open Specification Community · Model Context Protocol Official Specification & GitHub Release 2026-07-28)
- **O que mudou:** Entre 2025 e 2026 (especificações 2025-03-26, 2025-06-18, 2025-11-25 e release 2026-07-28), o Model Context Protocol (MCP) tornou-se o padrão inter-provedores para conectar aplicações de foundation models a ferramentas externas, bancos e templates de prompt — adicionando transporte Streamable HTTP, autorização OAuth 2.1, elicitação e saídas estruturadas de ferramentas.
- **Relação com o Cap. 5:** Atualiza os Capítulos 6 e 10: concretiza diretamente a previsão de Chip Huyen de ecossistemas unificados e 'tool gateways' ao lado de model gateways (Cap. 10, p. 460), eliminando adaptadores sob medida por framework enquanto torna ainda mais críticas as defesas contra injeção indireta de prompt e escopo mínimo de permissões em servidores MCP de terceiros.
- **Ação prática:** Exponha capacidades internas de leitura/escrita por trás de servidores MCP auditados com escopo OAuth e portões explícitos de aprovação para escritas, em vez de manter adaptadores próprios para cada provedor de modelo.
