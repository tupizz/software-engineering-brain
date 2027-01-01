# AIE Chapter 6: RAG and Agents

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 253–306 (PDF 277–330)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch06-rag-and-agents
- **Verification:** 9/10 (2027-01-01) · Ledger 24/35 extracted

> **Plain-language summary:** Context construction for foundation models is the direct counterpart of feature engineering in classical ML—and RAG and Agents are its two dominant prompt-level patterns. RAG augments queries from external text, multimodal (CLIP), and tabular (Text-to-SQL) memory via term-based (BM25/inverted index), embedding-based (ANN vector search: HNSW/IVF+PQ/LSH/Annoy), or hybrid RRF retrievers optimized through overlapping/recursive chunking, reranking, query rewriting, and Anthropic's Contextual Retrieval. Agents generalize RAG into autonomous systems defined by Environment + Tools (knowledge augmentation, capability extension, write actions) + Planning (decoupled planning/validation/execution, function calling, sequential/parallel/if/loop control flows) + Reflection (ReAct, Reflexion), requiring explicit failure-mode evaluation (compound accuracy 0.95^10=60%, 0.95^100=0.6%) and a three-tier Memory hierarchy (Internal weights, Short-term context, Long-term external store).

## §6.1 · RAG Architecture & Retrieval Algorithms: Term-Based (BM25), Semantic Vector Search (ANN) & Hybrid RRF (pp. 253–267)

> **Plain idea:** RAG constructs query-specific context from external memory—serving as feature engineering for foundation models. Long context windows will not kill RAG because enterprise data grows forever and extra tokens hurt focus, cost, and latency. Production RAG combines fast lexical baselines (BM25/Elasticsearch) with semantic vector search (ANN indexes like HNSW/IVF+PQ) via hybrid Reciprocal Rank Fusion.

**Origins, Context Construction & Why Long Context Won't Kill RAG:** The retrieve-then-generate pattern debuted in **Chen et al. (2017, DrQA, Figure 6-1)**—retrieving 5 Wikipedia pages and feeding them to an LSTM *document reader* (answering `'How many of Warsaw's inhabitants spoke Polish in 1933?'` → **`833,500`**)—and **Lewis et al. (2020)** coined **Retrieval-Augmented Generation (RAG)** alongside Petroni et al. (2020), proving retrieval produces richer answers with fewer hallucinations (e.g., checking `'Can Acme's fancy-printer-A300 print 100pps?'` against its spec sheet). Context construction plays the exact role of **feature engineering** in classical ML. Even as context windows expand, RAG persists for two reasons: (1) enterprise data grows unboundedly ('context expands to fill the context limit', fn. 4), and (2) extra tokens degrade attention (Lost-in-the-Middle) while multiplying cost and latency. Practical threshold: **Anthropic (2024)** notes that for Claude models, if your entire knowledge base fits under **200,000 tokens (~500 pages)**, stuffing the full KB directly into the prompt (with prompt caching) can replace RAG cleanly.

**RAG Architecture & Term-Based (Lexical) Retrieval:** A RAG system pairs a **Retriever** (handling offline *indexing* + online *querying*) with a **Generator** (Figure 6-2)—in the original RAG paper, **Lewis et al. (2020) trained the retriever and generator jointly**; today they are typically trained separately with off-the-shelf components, though end-to-end finetuning still boosts accuracy (p. 256). Chip Huyen prefers **term-based vs. embedding-based** over *sparse vs. dense* because **SPLADE** (Formal et al., 2021) produces *sparse BERT embeddings* that behave like embedding retrievers despite sparsity. Naive keyword matching suffers **two structural flaws (pp. 258–259)**: (1) too many documents match a term to fit in context, motivating **Term Frequency (TF)** (rank docs mentioning the term most often), and (2) long queries mix informative terms (`vietnamese`, `recipes`) with uninformative glue words (`for`, `at`), motivating **Inverse Document Frequency (IDF)** (rarer terms across the corpus carry higher weight). Combining both yields **TF-IDF**: given query terms $t_1,\dots,t_q$, term frequency $f(t, D)$, total docs $N$, and doc count $C(t)$, $\text{IDF}(t) = \log\frac{N}{C(t)}$ (e.g., 5 of 10 docs → raw ratio $10/5=2$), and $\text{Score}(D, Q) = \sum_{i=1}^q \text{IDF}(t_i) \times f(t_i, D)$. **Elasticsearch/Lucene** (Shay Banon, 2010) powers fast lookups via an **inverted index** (Table 6-1 mapping terms like `banana`, `machine`, `learning` to doc count and `(doc_id, tf)` postings). **Okapi BM25** (Robertson et al., 1980s; variants BM25+, BM25F) improves TF-IDF by normalizing term frequency for document length—remaining a formidable baseline (Perplexity CEO Aravind Srinivas: *'Making a genuine improvement over BM25 or full-text search is hard'*). Mind tokenization (`'hot dog'` needs bigrams; lowercase, strip stop words via NLTK/spaCy/CoreNLP). Likewise, **raw n-gram overlap retrieval fails when documents are much longer than the query** (p. 260), because long documents are likely to contain most query n-grams, yielding similarly high overlap scores that fail to separate truly relevant docs from noisy ones.

**Embedding-Based (Semantic) Retrieval & ANN Vector Search:** Lexical search fails on ambiguity (`'transformer architecture'` matching electric devices or movies). Semantic retrieval embeds chunks into a **vector database** and embeds each incoming query with the **exact same embedding model** (Figure 6-3). Exact **kNN** scans every vector (too slow at scale), so production vector DBs use **Approximate Nearest Neighbor (ANN)** libraries (**FAISS**, Google **ScaNN**, Spotify **Annoy**, **Hnswlib**, Microsoft **SPTAG**, **FLANN**) built on five core algorithms: (1) **LSH** (Locality-Sensitive Hashing, Indyk & Motwani 1999 — fast buckets, low RAM, lower accuracy); (2) **HNSW** (Hierarchical Navigable Small World, Malkov & Yashunin 2016 — multi-layer graph, high accuracy & fast query, heavy build time & RAM); (3) **Product Quantization (PQ)** (Jégou et al. 2011 — compresses subvectors for fast distance); (4) **IVF** (Inverted File Index, Sivic & Zisserman 2003 — K-means clusters of ~100–10,000 vectors each; IVF+PQ powers FAISS); (5) **Annoy** (random binary split trees, Bernhardsson 2013).

**Trade-Offs, Evaluation & Hybrid Search (RRF):** Table 6-2 contrasts term-based (blazing fast, cheap, strong out-of-the-box, preserves exact error codes like `EADDRNOTAVAIL (99)`) vs. embedding-based (slower, costly—**vector DB spend often reaches 1/5 to 1/2 of model API bills**, plus daily re-embedding of 100M docs—but tunable via finetuning and handles natural semantic queries). Evaluate RAG at **3 levels**: (1) Retrieval (**Context Precision** = % retrieved relevant; **Context Recall** = % all relevant docs retrieved [hard in prod without labeling the whole DB]; ranking metrics **NDCG, MAP, MRR**; **BEIR** 14 benchmarks; **ANN-Benchmarks** 4 axes (p. 266): **Recall** (fraction of true nearest neighbors found), **QPS** (queries handled per second), **Build time** (time required to construct/rebuild the index when data changes), and **Index size** (memory/storage footprint determining scalability)); (2) Embeddings (**MTEB**); (3) End-to-end generation (Ch. 3–4). Production systems combine both via **Hybrid Search**: either *sequentially* (cheap BM25 candidate fetch → expensive vector/reranker pass) or *in parallel* using **Reciprocal Rank Fusion (RRF)** (Cormack et al., 2009): $\text{Score}(D) = \sum_{i=1}^n \frac{1}{k + r_i(D)}$, where $r_i(D)$ is rank in retriever $i$ and typical constant $k = 60$ (avoiding zero division and dampening low-rank tail noise).

### Principle: Start With BM25 as Your Baseline, Then Upgrade to Hybrid Search (BM25 + Semantic RRF) Evaluated Across Precision, Recall & Cost
- **Rule:** Benchmark fast BM25 lexical retrieval first (or direct long-context if KB <200K tokens); adopt hybrid BM25 + ANN vector search fused with RRF (k=60) when queries mix exact identifiers (error codes/SKUs) with semantic phrasing.
- **Rationale:** Pure embedding search obscures exact keywords like `EADDRNOTAVAIL (99)` and can consume 20–50% of LLM API budgets, whereas pure BM25 misses synonyms and paraphrases—hybrid RRF captures both cleanly.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Traces retrieve-then-generate to Chen et al. (2017, Figure 6-1, 5 Wikipedia pages, LSTM reader, Warsaw 833,500), RAG to Lewis et al. (2020) & Petroni et al. (2020), 'fancy-printer-A300', and cites Anthropic's 200K-token (~500-page) no-RAG heuristic (pp. 254–256).
- Explains SPLADE (Formal et al., 2021), TF-IDF formula, Elasticsearch inverted index (Table 6-1), Okapi BM25 & Aravind Srinivas quote, and semantic retrieval architecture (Figure 6-3) (pp. 257–261).
- Catalogs ANN libraries (FAISS, ScaNN, Annoy, Hnswlib, SPTAG, FLANN) and 5 algorithms (LSH, HNSW, PQ, IVF 100–10K/cluster, Annoy), compares lexical vs. semantic in Table 6-2 (noting vector DB costs = 1/5 to 1/2 of model API spend & `EADDRNOTAVAIL (99)`), defines Context Precision/Recall, NDCG/MAP/MRR, ANN-Benchmarks 4 axes, BEIR (14 benchmarks), and RRF formula with k=60 (pp. 262–267).

**What we infer:**
- Because computing Context Recall requires relevance annotations across the corpus, teams should maintain a 100–300 query offline golden retrieval benchmark (where full recall & NDCG are computable) while running Context Precision via AI judges on live production traffic.
- Using PostgreSQL `pgvector` or existing Elasticsearch hybrid search avoids introducing a brand-new standalone vector database until QPS or recall demands specialized ANN tuning.

*The Python RRF hybrid fusion helper below implements Cormack et al.'s exact `k=60` formula from p. 267.*

### Worked Example (Created): Hybrid BM25 + HNSW Vector Retrieval With Reciprocal Rank Fusion (k=60)
- **Scenario:** A DevOps troubleshooting assistant must answer both exact error-code queries (`EADDRNOTAVAIL (99)`) and conceptual questions (`why do containers drop connections under load?`).
- **Implementation:** Run BM25 and HNSW vector search in parallel for top-50 candidates each, fuse ranked lists via RRF (`k=60`), and verify both Context Recall@10 and MRR on a 150-query mixed error-code + conceptual benchmark.

```text
from collections import defaultdict
def rrf_fuse(ranked_lists: list[list[str]], k: int = 60) -> list[tuple[str, float]]:
    scores = defaultdict(float)
    for results in ranked_lists:
        for rank, doc_id in enumerate(results, start=1):
            scores[doc_id] += 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda x: x[1], reverse=True)
```

- **Outcome:** Exact error codes rank #1 via BM25 while conceptual paraphrases surface via HNSW embeddings, beating either standalone retriever on Recall@10 and MRR.

### How to Apply
1. Check corpus size first: if <200K tokens and rarely changing, benchmark direct long-context + prompt caching before building RAG.
2. Stand up a clean BM25 baseline and measure Recall@k, Precision@k, and NDCG on a 100+ query domain evaluation set.
3. Add semantic ANN search (matching HNSW vs. IVF+PQ/LSH to your RAM/QPS/build-time constraints) and fuse via RRF (k=60) whenever semantic queries outperform BM25.
- **Where to use:** Enterprise knowledge bases (>500 pages), dynamic/per-user private data, developer documentation search, and factual Q&A.
- **When NOT to use:** Do not build a complex distributed vector DB pipeline when the entire reference corpus fits comfortably inside <200K tokens with prompt caching.
- **Verification:** Retrieval is evaluated independently (Context Precision, offline Context Recall, NDCG/MRR) alongside end-to-end RAG faithfulness and vector-DB cost.

### Trade-Offs & Common Mistakes
- **HNSW vs. IVF+PQ vs. LSH for ANN vector indexing?** HNSW delivers highest recall and fastest query QPS at the expense of high RAM usage and slow index build times; IVF+PQ compresses vectors dramatically for massive corpora; LSH builds quickly with minimal memory but trades off recall and query speed.
- [Anti-pattern] Indexing chunks with one embedding model and accidentally querying with a different model or dimension.
- [Anti-pattern] Using pure dense vector search on technical logs or SKU catalogs without BM25, silently missing exact codes like `EADDRNOTAVAIL (99)`.

### Links
- [extends] **ai-engineering/evaluation-methodology**: Directly builds on Chapter 3's dense text embeddings (Table 3-2), cosine similarity, and MTEB benchmark.
- [complements] **ai-engineering/finetuning**: Chapter 7 directly compares when to solve knowledge/behavior gaps via RAG vs. Finetuning vs. combining both.

- **Search terms:** RAG DrQA Chen 2017 833500 Lewis 2020 Petroni 200K tokens Anthropic retriever generator SPLADE TF-IDF inverted index Table 6-1 Elasticsearch BM25 Aravind Srinivas vector database kNN ANN FAISS ScaNN Annoy HNSW LSH Product Quantization IVF Table 6-2 Context Precision Recall NDCG MAP MRR BEIR ANN-Benchmarks hybrid search RRF k=60

---

## §6.2 · Retrieval Optimization (Chunking, Reranking, Query Rewriting, Contextual Retrieval) & Multimodal / Tabular RAG (pp. 267–275)

> **Plain idea:** Four high-leverage tactics dramatically lift RAG accuracy without changing the LLM: smart overlapping/recursive chunking, recency or precision reranking, LLM query rewriting for multi-turn chats, and Contextual Retrieval (prepending 50–100 tokens of document context to every chunk). Beyond plain text, RAG extends seamlessly to images/video (via CLIP) and SQL tables (via Text-to-SQL).

**1. Chunking Strategy & The Chunk-Size Trade-Off:** Options span fixed-length splitting (2,048 chars, 512 words, 20 sentences, paragraphs), **recursive splitting** (sections → paragraphs → sentences to preserve coherent boundaries), specialized code/Q&A/Chinese splitters, and **token-based chunking** (aligned to the generator's tokenizer, though switching models with a new tokenizer forces full reindexing!). **Overlap** prevents severing meaning across boundaries—splitting `'I left my wife a note'` without overlap yields `'I left my wife'` and `'a note'`, destroying intent (e.g., 20-char overlap on 2,048-char chunks). Chunk size must never exceed either the embedding model's or generator's context limit. Fundamental trade-off: **halving chunk size** lets you pack **2× more diverse chunks** into context, BUT risks losing surrounding context (if topic X is only named in the first half) AND **doubles vector count, storage, indexing cost, and search space**.

**2. Reranking, 3. Query Rewriting & 4. Contextual Retrieval:** **Reranking** re-scores initial candidates from a cheap retriever using a stronger model (cross-encoder/kNN) or **time-decay recency weights** (crucial for news, emails, stock analysis)—noting that unlike web search, exact rank matters less in RAG context than inclusion and Lost-in-the-Middle edge placement. **Query Rewriting** (reformulation/normalization/expansion, Figure 6-4) uses an LLM to turn context-dependent multi-turn follow-ups (`'John Doe bought Fruity Fedora... / How about Emily Doe?'`) into standalone queries (`'When was the last time Emily Doe bought something from us?'`); pronoun/identity resolution (`'How about his wife?'`) requires a database lookup and explicit unsolvable handling rather than hallucinating a name. **Contextual Retrieval** enriches chunks before indexing via tags, extracted entities (preserving exact terms like `EADDRNOTAVAIL (99)`), hypothetical Q&A pairs (`'How to reset password?'` / `'I forgot my password'`), and **Anthropic's (2024) Contextual Retrieval pattern (Figure 6-5)**: run an LLM over `(<document>, <chunk>)` to prepend **50–100 tokens** situating the chunk within the whole document, then index the augmented chunk into BOTH a Vector DB and a TF-IDF/BM25 lexical index! When evaluating retrieval vendors, check **6 key factors (p. 272)**: supported mechanisms/hybrid search, supported embeddings/ANN algorithms, storage/QPS scalability, indexing speed & bulk add/delete, query latency, and volume-vs-query pricing (plus enterprise ACL/compliance/data-control plane separation).

**RAG Beyond Texts — Multimodal & Tabular (Text-to-SQL):** (a) **Multimodal RAG (Figure 6-6)** augments a multimodal LLM with both text chunks and images/video/audio (e.g., retrieving an image of the balloon house from Pixar's *Up* to answer `'What's the color of the house in Up?'`) either via text metadata/captions OR via joint multimodal embeddings like **CLIP** (embed both texts & images into one vector DB, embed the text query with CLIP, retrieve nearest text + image items). (b) **Tabular RAG / Text-to-SQL (Table 6-3 & Figure 6-7)** handles structured relational data (Kitty Vogue's `Sales` table: `Order ID, Timestamp, Product ID, Product, Unit price, Units, Total`). For `'How many units of Fruity Fedora were sold in the last 7 days?'`, the 3-step pipeline runs: (1) **Text-to-SQL** (semantic parsing from user query + table schemas—adding an intermediate table-selection step when schemas exceed context—using either the main LLM or a specialized Text-to-SQL model) → `SELECT SUM(units) AS total_units_sold FROM Sales WHERE product_name = 'Fruity Fedora' AND timestamp >= DATE_SUB(CURDATE(), INTERVAL 7 DAY);`, (2) **SQL Execution**, and (3) **Response Generation** grounded in the exact SQL result.

### Principle: Optimize Retrieval Inputs (Chunks, Rewritten Queries, Situated Context) Before Blaming the Generator LLM
- **Rule:** Use recursive overlapping chunks enriched with document-situating context (50–100 tokens) + entities, rewrite multi-turn follow-up queries into standalone form, rerank by relevance/recency, and route structured numeric questions to Text-to-SQL instead of text chunks.
- **Rationale:** Most 'RAG hallucinations' originate from broken retrieval—severed chunk boundaries, ambiguous follow-ups, missing document context, or trying to sum SQL tables via unstructured text search.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Details fixed, recursive, specialized, and token-based chunking (warning about tokenizer reindexing), 'I left my wife a note' overlap example, and halving chunk size 2× trade-offs (pp. 268–269).
- Explains precision & time-based reranking, LLM query rewriting ('John Doe / Emily Doe' Figure 6-4 & 'his wife' identity resolution), Contextual Retrieval metadata/Q&A/Anthropic 50–100 token prompt (Figure 6-5), and the 6-point retrieval vendor evaluation box (pp. 269–272).
- Covers Multimodal RAG via metadata or CLIP (Pixar Up house Figure 6-6) and Tabular RAG Text-to-SQL (Kitty Vogue Sales Table 6-3, SQL query, 3-step Figure 6-7, and table-selection pre-step) (pp. 273–275).

**What we infer:**
- Contextual Retrieval pairs naturally with prompt caching (Chapter 9): passing `<document>` once as a cached prefix while generating 50–100 token contexts for all 50 chunks of that document slashes contextual-indexing cost by >80%.
- In enterprise assistants serving both unstructured docs and relational KPIs, a lightweight intent router dispatching numeric/aggregation queries to Text-to-SQL and policy/how-to queries to Hybrid Contextual RAG outperforms stuffing tables as markdown text.

*The contextual-chunking + multi-turn rewrite pipeline below implements Section 6.2's Anthropic Contextual Retrieval and query-rewriting steps.*

### Worked Example (Created): Contextual Hybrid RAG + Text-to-SQL Router for an Ecommerce Support Copilot
- **Scenario:** A retail assistant answers both multi-turn policy questions ('What about returns on clearance hats?') and live order analytics ('How many Fruity Fedoras sold last week?').
- **Implementation:** Offline: recursively split policy PDFs (1,024 chars, 120-char overlap), prepend 60-token document-situating context + extracted SKU/policy codes, dual-index into Vector DB + BM25. Online: rewrite follow-up into standalone query → route numeric/table queries to read-only Text-to-SQL (`Sales`), policy queries to Hybrid RRF + cross-encoder reranker (top 50 → top 6).

```text
Offline: RecursiveSplit(1024, overlap=120) -> Prepend 60-tok Doc Context -> [VectorDB + BM25]
Online:  RewriteQuery(history, msg) -> Router:
           - Tabular/KPI -> SchemaSelect -> ReadOnly Text-to-SQL -> Execute -> Answer
           - Docs/Policy -> Hybrid RRF(k=60) -> Rerank(top-6) -> Grounded Answer
```

- **Outcome:** Eliminates pronoun retrieval misses, situates orphaned policy clauses cleanly, and delivers exact SQL aggregations instead of hallucinated sums.

### How to Apply
1. Start with recursive splitting + ~10% overlap (avoiding tokenizer-locked splits until model selection stabilizes) and experiment with chunk size against Recall@k.
2. Add LLM query rewriting for multi-turn chats and Anthropic-style 50–100 token Contextual Retrieval + metadata tags before dual-indexing.
3. Route structured numeric/aggregation queries to a read-only Text-to-SQL pipeline and multimodal lookups to CLIP-indexed joint retrieval.
- **Where to use:** Multi-turn enterprise RAG assistants, legal/medical PDF search, ecommerce catalogs with images + SQL sales tables.
- **When NOT to use:** Do not run Contextual Retrieval LLM calls on millions of ephemeral fast-changing logs without prompt caching or cost analysis—the indexing bill can explode.
- **Verification:** Chunk overlap preserves boundary semantics, multi-turn follow-ups rewrite cleanly without hallucinating missing entities, and SQL/image queries use dedicated tabular/multimodal paths.

### Trade-Offs & Common Mistakes
- **Smaller chunks (e.g., 256 words) vs. Larger chunks (e.g., 1,024 words)?** Smaller chunks fit more diverse passages into the LLM's context window and improve retrieval granularity, but fracture surrounding context and multiply vector count, storage, and search latency; larger chunks preserve local context cheaply but crowd out diversity and dilute embedding focus.
- [Anti-pattern] Passing raw multi-turn follow-ups like `'How about Emily Doe?'` directly into a vector retriever without query rewriting.
- [Anti-pattern] Converting large relational SQL sales tables into flat text chunks and expecting an LLM to accurately sum 7-day totals.

### Links
- [complements] **ai-engineering/inference-optimization**: Chapter 9's prompt caching directly makes Anthropic's Contextual Retrieval economical at document-corpus scale.
- [extends] **ai-engineering/prompt-engineering**: Applies Chapter 5's Lost-in-the-Middle insight directly to how reranked RAG documents are ordered inside context.

- **Search terms:** chunking strategy recursive overlap I left my wife a note tokenizer reindex chunk size reranking recency query rewriting John Doe Emily Doe Figure 6-4 identity resolution Contextual Retrieval Anthropic 50-100 tokens Figure 6-5 multimodal RAG Up CLIP Figure 6-6 tabular RAG Text-to-SQL Kitty Vogue Sales Table 6-3 Figure 6-7

---

## §6.3 · AI Agents: Environment, Tool Taxonomy, Compound-Error Math, Decoupled Planning, Function Calling & Control Flows (pp. 275–292)

> **Plain idea:** An AI agent perceives an environment and acts on it via tools, with the foundation model serving as planner. Because multi-step accuracy compounds ruthlessly (95% per step drops to 60% over 10 steps and 0.6% over 100 steps), reliable agents decouple planning from execution, validate plans before calling tools, use natural-language plans with lightweight translators to survive API renames, and support parallel/conditional/loop control flows.

**Agent Definition, SWE-agent & Compound-Error Math:** Following **Russell & Norvig (1995)**, an **agent** perceives its **environment** and acts upon it through **tools** (ChatGPT and RAG systems are already simple agents). Environment and tool inventory mutually constrain each other—illustrated by **SWE-agent (Yang et al., 2024, Figure 6-8)**, where GPT-4 interacts with a Computer (Terminal + Filesystem) through an **Agent-Computer Interface (ACI)** offering LM-friendly actions (`Navigate repo`, `Search files`, `View files`, `Edit lines`) and structured feedback. In Kitty Vogue's 8-step revenue projection trace (pp. 277–278), the agent iteratively plans, runs SQL for 5-year sales, realizes marketing campaign data is missing, runs a second SQL query, and projects revenue. Agents demand much stronger models for two reasons: (1) **Compound mistakes**—at **95% per-step accuracy**, accuracy drops to **`0.95^10 ≈ 60%`** over 10 steps and **`0.95^100 ≈ 0.6%`** over 100 steps! (2) **Higher stakes** when executing impactful real-world actions.

**Three Tool Categories:** (1) **Knowledge augmentation** (read-only context construction: retrievers, SQL, Slack/email, internal people search, web browsing/search/news/GitHub/X/Reddit APIs—prevents staleness, yet exposes agents to internet cesspools). (2) **Capability extension** (overcomes native LLM weaknesses cheaply: calculator for `199,999 / 292`, calendar, timezone/unit converters, translators, sandboxed **code interpreters**, and multimodal composition like ChatGPT invoking DALL-E, OCR, or ASR). **Chameleon (Lu et al., 2023)** proved a GPT-4 agent with 13 tools beat GPT-4 alone by **`+11.37%` on ScienceQA** and **`+17%` on TabMWP**! (3) **Write actions** (modifying DBs, sending emails, initiating bank transfers—unlocks end-to-end automation but demands strict security/authorization: *'just as you shouldn't give an intern authority to delete your production database'*).

**Decoupled Planning, Validation & Can LLMs Plan?:** Good plans pick efficient execution orders (filtering `$1B raised` *before* `no revenue` beats the reverse!). Coupling planning + execution in one prompt risks runaway 1,000-step API-burning loops—instead, **decouple Planning, Validation, and Execution (Figure 6-9)**: `Query -> Planner -> Generated Plan -> Evaluator (heuristics like valid-tool/max-steps or AI judge) -> Executor <-> Tools -> Evaluator -> Finish` (re-planning if invalid, optionally generating multiple plans in parallel, pairing with an intent classifier rejecting `IRRELEVANT` queries, and inserting humans at plan, validate, or execute stages). Theoretical debate: **Yann LeCun (2023)** and **Subbarao Kambhampati (2023)** argue autoregressive LLMs extract planning knowledge rather than generating guaranteed executable plans, while **Hao et al. (2023)** argue LLMs act as implicit world models predicting action outcomes, and LLMs can effectively backtrack by revising or restarting trajectories; **FM vs. RL Planners (p. 286):** In an **RL agent**, the planner is trained by an RL algorithm—requiring substantial time and compute resources—whereas in an **FM agent**, the foundation model itself is the planner and can be improved via **prompting or finetuning** with far less time and fewer resources (though in the long run, FM and RL planners will likely merge).

**Function Calling, Granularity & Four Control Flows:** Modern APIs support **function calling** (Figure 6-10: declare Python functions `lbs_to_kg`/`ft_to_meters` + JSON `FunctionDeclaration` schemas + `tool_choice`: `required` | `none` | `auto`). Crucial caveat: APIs can enforce valid function names, **NOT correct parameter values**—always log and inspect every parameter emitted (`{"lbs": 40}`)! **Planning Granularity Trade-Off**: detailed plans (exact function names) are hard to generate and brittle whenever `get_time()` is renamed to `get_current_time()` (breaking prompts and finetuned planners); high-level **natural-language plans** stay resilient to API renames and leverage LLM strengths, paired with a simpler **translator** (*program generator* in Chameleon) or **hierarchical planning** (year → quarter → month). Finally, real tasks need four **Control Flows (Figure 6-11)**: (1) **Sequential** (Text-to-SQL → Execute SQL), (2) **Parallel** (top 100 products → fetch all 100 prices simultaneously to slash latency), (3) **If statement** (analyze earnings → buy or sell shares), and (4) **For loop** (trace viral reposts until reaching origin)—always check which non-sequential control flows an agent framework supports.

### Principle: Decouple Planning From Execution, Bound Step Depth Against Compound Errors, and Inspect Every Tool Argument
- **Rule:** Validate plans with deterministic heuristics (valid tools, max step cap, human gate for write actions) before execution, keep step chains short or parallelized to fight 0.95^N decay, and log/verify every emitted function-call parameter.
- **Rationale:** Compound error math turns 95% per-step accuracy into 60% at 10 steps and 0.6% at 100 steps, and function-calling APIs never guarantee semantically correct parameter values.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Quotes Russell & Norvig (1995), diagrams SWE-agent ACI (Yang et al., 2024, Figure 6-8), walks through Kitty Vogue 8-step projection, and calculates compound error math (95%^10 = 60%, 95%^100 = 0.6%) (pp. 275–278).
- Classifies tools into knowledge augmentation, capability extension (calculator 199,999/292, Chameleon +11.37% ScienceQA & +17% TabMWP), and write actions (intern deleting prod DB analogy) (pp. 278–281).
- Illustrates $1B/no-revenue filter order, decoupled Planner→Evaluator→Executor loop (Figure 6-9), IRRELEVANT intent filtering, LeCun/Kambhampati vs. Hao et al. (2023) planning debate, and FM vs. RL planners (pp. 281–286).
- Shows Kitty Vogue plan prompt, function calling pseudocode (`lbs_to_kg`/`ft_to_meters`, `required`/`none`/`auto`, Figure 6-10), natural-language planning vs. function renames (`get_time`→`get_current_time`), hierarchical planning, and 4 control flows (Figure 6-11) (pp. 286–292).

**What we infer:**
- Designing an Agent-Computer Interface (ACI) specifically for LLMs—like SWE-agent's paginated file viewer and instant linter feedback—often improves agent accuracy more than upgrading the underlying LLM.
- Capping autonomous plans at <=8–10 steps with parallel fan-out for read-only lookups keeps compound success probability high and prevents runaway token bills.

*The plan-validator middleware below implements Figure 6-9's decoupled heuristic + human-approval gate before tool execution.*

### Worked Example (Created): Decoupled Plan Validator With Step Cap, Parallel Fan-Out & Write Gate
- **Scenario:** An operations agent researches supplier prices across 10 catalogs and drafts a purchase-order update in the ERP database.
- **Implementation:** Step 1: Planner outputs natural-language steps (`max_steps <= 8`). Step 2: Heuristic Evaluator checks every mapped tool exists, fans out the 10 read-only catalog lookups in parallel, and pauses for explicit human approval before executing any `write` tool (`update_erp_po`).

```text
def validate_plan(plan, allowed_tools, write_tools, max_steps=8):
    if len(plan) > max_steps: return False, 'Exceeds step cap (compound-error guard)'
    for step in plan:
        if step.tool not in allowed_tools: return False, f'Invalid tool: {step.tool}'
        if step.tool in write_tools and not step.human_approved: return False, 'Needs human sign-off'
    return True, 'OK'
```

- **Outcome:** Prevents infinite loops, slashes read latency via parallel execution, and guarantees zero unauthorized ERP mutations.

### How to Apply
1. Separate read-only knowledge/capability tools from write-action tools and gate every write tool with deterministic authorization or human approval.
2. Decouple planning, validation, and execution (Figure 6-9), enforcing max-step caps and valid-tool checks before any tool fires.
3. Favor parallel execution for independent read calls, log every tool parameter for inspection, and use natural-language plans + lightweight translation if your tool APIs evolve frequently.
- **Where to use:** Multi-step coding assistants, automated research/analytics workflows, and tool-orchestrated enterprise copilots.
- **When NOT to use:** Do not deploy an unconstrained autonomous loop when a deterministic 2-step DAG or simple RAG pipeline solves the task faster, cheaper, and with higher reliability.
- **Verification:** Plans are validated before execution, step limits are enforced, all emitted tool parameters are logged/audited, and write tools require explicit approval.

### Trade-Offs & Common Mistakes
- **Direct exact-function planning vs. Natural-language planning + translator?** Exact-function planning eliminates the translation step and lowers latency for stable APIs, but breaks prompts and finetuned planners on every rename; natural-language planning survives API churn and reduces hallucination at the cost of a lightweight translator step.
- [Anti-pattern] Coupling planning and execution in one unchecked loop with no step cap—letting a confused agent burn API credits for 100+ steps.
- [Anti-pattern] Assuming provider function-calling APIs validate parameter semantics (they only guarantee schema/name conformance, not that `lbs=100` should have been `120`).

### Links
- [extends] **ai-engineering/prompt-engineering**: Directly requires Chapter 5's Instruction Hierarchy, VM sandboxing, and human approval gates whenever agents gain write or code-execution tools.
- [prerequisite] **ai-engineering/ai-architecture-user-feedback**: Chapter 10 Step 5 wires agentic feedback loops and write actions cleanly into the full production AI platform architecture.

- **Search terms:** agents Russell Norvig environment tools SWE-agent ACI Yang 2024 Figure 6-8 compound mistakes 95% 60% 0.6% knowledge augmentation capability extension Chameleon 11.37% 17% write actions decoupled planning Figure 6-9 LeCun Kambhampati Hao world model RL planner function calling required none auto Figure 6-10 lbs_to_kg planning granularity hierarchical control flows sequential parallel if for loop Figure 6-11

---

## §6.4 · Agent Reflection (ReAct & Reflexion), Tool Ablations/Transitions & Agent Failure-Mode Evaluation (pp. 292–300)

> **Plain idea:** Reflection is not strictly required for an agent to run, but it is essential for an agent to succeed—via interleaved ReAct loops or multi-trial Reflexion. Meanwhile, giving an agent more tools is NOT always better: prune unused/error-prone tools via ablations, merge frequent tool transitions, and systematically evaluate planning failures, tool failures, and efficiency.

**Reflection & Error Correction (ReAct & Reflexion):** Reflection pays off at **four checkpoints**: (1) after receiving the user query (feasibility), (2) after initial plan generation, (3) after each execution step, and (4) after full plan completion. It can use self-critique prompts or a dedicated scorer/evaluator (echoing RL's actor-critic, Konda & Tsitsiklis 1999). Two landmark patterns dominate: (a) **ReAct (Yao et al., 2022, Figure 6-12)** interleaves `Thought -> Act -> Observation` until `Finish[...]`: on HotpotQA (`'Aside from the Apple Remote, what other device controls its target program?'`), `Search[Front Row]` fails, the agent reflects on `Obs 2`'s suggestion `'Front Row (software)'`, refines to `Act 3: Search[Front Row (software)]`, and succeeds with `Finish[keyboard function keys]`. (b) **Reflexion (Shinn et al., 2023, Figure 6-13)** separates an **Evaluator** from a verbal **Self-Reflection** module across trials (*trajectories*): in ALFWorld decision-making it catches a `stoveburner 1` hallucination and switches to `stoveburner 2`; in coding (`match_parens`) self-generated unit tests fail, reflection diagnoses that counting `(` == `)` ignores ordering (`')('`), and the next trajectory passes all tests! Trade-off: both ReAct and Reflexion add substantial output-token latency/cost AND rely on long few-shot format prompts that shrink context space.

**Tool Selection, Ablation, Transition Trees & Skill Creation:** Tool inventories vary wildly across research (**Toolformer** Schick et al. 2023: 5 tools on GPT-J; **Chameleon** Lu et al. 2023: 13 tools; **Gorilla** Patil et al. 2023: 1,645 APIs), yet more tools bloat tool descriptions and confuse planners. Apply four empirical practices: (1) compare toolsets side-by-side, (2) run **ablation studies** (drop any tool whose removal causes zero accuracy drop), (3) identify and swap tools the model repeatedly misuses, and (4) plot **tool-call distributions (Figure 6-14, Chameleon)**: tasks demand different tools (`ScienceQA` relies heavily on `knowledge_retrieval` 72–81% vs. `TabMWP` on `program_generator` 71–72%) AND models exhibit different preferences (`GPT-4` calls a broader toolset—`knowledge_retrieval` 81%, `text_detector` 30%, `bing_search` 11%—while `ChatGPT` calls `image_captioner` 10% vs. 6% and `row_lookup` 47% vs. 26%). Check framework tool focus too (**AutoGPT** social APIs vs. **Composio** enterprise Google/GitHub/Slack). Next frontier—**Tool Composition & Creation**: **Chameleon's Tool Transition Tree (Figure 6-15)** tracks $P(\text{tool } Y \mid \text{tool } X)$ (`query_generator -> bing_search` = **`1.0`**, `knowledge_retrieval -> solution_generator` = **`1.0`**), revealing pairs to merge into composite tools; **Voyager (Wang et al., 2023)** stores verified code programs in an evolving **skill library** retrieved for future tasks.

**Agent Failure Modes & Evaluation Framework:** Beyond standard LLM evals (Ch. 3–4) and public agent suites (**Berkeley Function Calling Leaderboard**, **AgentOps**, **TravelPlanner**), evaluate **three agent-specific failure classes**: (1) **Planning Failures**—subdivided into *Tool-use failures* (**invalid tool** e.g. calling unavailable `bing_search`; **valid tool + invalid params** e.g. 2 args to `lbs_to_kg`; **valid tool + incorrect param values** e.g. `100` instead of `120`), *Goal/constraint failures* (booking Ho Chi Minh City instead of Hanoi, exceeding `$5,000` budget, missing a grant deadline), and *Reflection errors* (assigning only 40 of 50 people to 30 rooms yet insisting the task is done). Measure across $K$ generated plans on a `(task, tool_inventory)` benchmark using **6 explicit metrics (p. 299)**: `% valid plans`, `avg plans to get 1 valid plan`, `% valid tool calls`, `invalid tool rate`, `invalid param schema rate`, and `incorrect param value rate`. (2) **Tool Failures**—correct tool invoked, wrong output (bad captioner or SQL), natural-language-to-command **translator bugs**, or **missing domain tools** (detect by shadowing domain experts!). Always print every tool call + raw output. (3) **Efficiency**—average steps/task, cost/task, and per-action latency vs. a baseline (noting AI vs. human operational asymmetry: browsing 100 pages simultaneously is trivial for AI yet slow for humans).

### Principle: Prune Tool Inventories via Ablations, Add Reflection Loops, and Score All Six Planning-Failure Metrics Explicitly
- **Rule:** Run tool-ablation and transition analyses to keep your tool inventory lean and ergonomic, insert ReAct/Reflexion feedback loops for self-correction, and log separate rates for invalid tools, invalid schemas, wrong argument values, tool-output errors, and step efficiency.
- **Rationale:** Bloated tool lists degrade selection accuracy, merging 1.0-transition tool pairs eliminates redundant steps (reducing compound error), and separating planning vs. tool vs. reflection failures pinpoints exact root causes.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Defines 4 reflection checkpoints, actor-critic analogy, ReAct Thought/Act/Obs loop (Yao et al., 2022, Figure 6-12 HotpotQA Front Row), and Reflexion Evaluator + Self-Reflection (Shinn et al., 2023, Figure 6-13 ALFWorld & match_parens) with token/latency trade-offs (pp. 292–295).
- Contrasts Toolformer (5), Chameleon (13), and Gorilla (1,645), recommends ablations & usage plotting (Figure 6-14 ScienceQA/TabMWP ChatGPT vs. GPT-4), notes AutoGPT vs. Composio, presents Chameleon Tool Transition Tree (Figure 6-15), and describes Voyager's skill library (Wang et al., 2023) (pp. 295–297).
- Cites Berkeley Function Calling Leaderboard, AgentOps, TravelPlanner; breaks agent evaluation into Planning failures (3 tool-use sub-errors, goal/constraint/deadline, reflection 40/50 hotel rooms, 6 quantitative metrics), Tool failures (wrong output, translator, missing tools), and Efficiency (steps, cost, latency, AI vs. human 100-page asymmetry) (pp. 298–300).

**What we infer:**
- Inspecting your own production tool-transition matrix after 1,000 agent runs is one of the highest-ROI optimizations: every pair with P(Y|X) > 0.90 can be fused into a single deterministic composite tool, cutting an entire LLM round-trip and raising compound reliability.
- Distinguishing 'valid tool + incorrect argument value' from 'tool returned wrong output' via structured trace logging prevents teams from wasting weeks rewriting prompts when a broken external API is the actual culprit.

*The 6-metric agent-eval harness below directly implements Section 6.4's p. 299 planning-failure metrics and ablation audit.*

### Worked Example (Created): Six-Metric Agent Planning Audit & Tool-Transition Consolidation
- **Scenario:** A travel-booking agent with 18 tools exhibits a 28% task failure rate and high latency across 500 evaluation itineraries.
- **Implementation:** Compute all 6 planning metrics on the 500 tasks, run leave-one-out tool ablations (dropping 6 zero-impact tools), merge `search_airport_code -> fetch_flights` (`P=0.98` transition) into one `search_flights_by_city` tool, and add a deterministic Reflexion budget-check verifier (`total_cost <= user_budget`).

```text
6 Planning Metrics: valid_plan%, avg_plans_to_valid, valid_call%, invalid_tool%, bad_schema%, wrong_arg_val%
Tool Audit:         Ablate 18 -> 12 tools | Merge P(fetch_flights | airport_code)=0.98 into 1 composite tool
Reflexion Gate:     Verify constraints (city == Hanoi, cost <= $5,000, assigned == 50/50) before Finish!
```

- **Outcome:** Cuts average steps per task by 30%, eliminates wrong-parameter schema noise from redundant tools, and catches silent budget/count reflection hallucinations.

### How to Apply
1. Add ReAct/Reflexion self-correction with deterministic verifiers (unit tests, budget/count checks) wherever task outcomes are checkable.
2. Log every tool call + parameter + raw output, plot usage distributions and transition probabilities, ablate unused tools, and fuse P>0.90 pairs.
3. Track all 6 planning-failure rates, per-tool output accuracy, and efficiency (steps, cost, latency) on a dedicated `(task, tool_inventory)` eval suite.
- **Where to use:** Multi-turn tool-calling agents, autonomous coding/research agents, and production agent observability.
- **When NOT to use:** Do not add multi-trial Reflexion loops to latency-critical real-time UX (<2s SLA) without capping retry budgets.
- **Verification:** All 6 planning metrics, per-tool accuracy, and step/cost efficiency are tracked in CI, and unused tools have been pruned via ablation.

### Trade-Offs & Common Mistakes
- **Large general tool inventory (e.g., 50+ tools) vs. Curated minimal composite inventory (5–15 tools)?** Large inventories maximize theoretical reach (Gorilla 1,645 APIs) but inflate prompt tokens, increase invalid-tool/bad-parameter errors, and confuse smaller planners; curated composite inventories cut steps and error rates dramatically at the cost of periodic domain curation.
- [Anti-pattern] Dumping 40 raw microservices as agent tools without ablation testing or inspecting which tools the model actually misuses.
- [Anti-pattern] Trusting an agent's self-reported 'Task complete!' without deterministic constraint verification (the 40/50 hotel-room reflection failure).

### Links
- [extends] **ai-engineering/evaluate-ai-systems**: Extends Chapter 4's component-level and task-based evaluation pipeline specifically to multi-step agent trajectories and tool calls.
- [complements] **ai-engineering/prompt-engineering**: Combines Chapter 5's Chain-of-Thought and self-critique prompts with external tool observations in ReAct and Reflexion.

- **Search terms:** reflection error correction ReAct Yao 2022 HotpotQA Front Row Figure 6-12 Reflexion Shinn 2023 trajectory Figure 6-13 match_parens stoveburner tool selection Toolformer Chameleon Gorilla ablation tool transition tree Figure 6-15 Voyager skill library agent failure modes Berkeley Function Calling AgentOps TravelPlanner 6 planning metrics tool failures efficiency

---

## §6.5 · Agent Memory Systems: Three-Tier Information Hierarchy & Overflow Management (FIFO, Summarization, Reflection) (pp. 300–306)

> **Plain idea:** AI systems mirror human memory across three tiers—Internal knowledge (trained weights), Short-term memory (fast, bounded context window), and Long-term memory (persistent, deletable external RAG/DB). Effective memory systems manage session overflow, personalize across sessions, boost consistency, and preserve structured data—replacing naive FIFO eviction (which drops early goals!) with summarization, entity tracking, and reflection-based merge/replace updates.

**Three-Tier Memory Hierarchy (Figure 6-16):** Place facts according to **usage frequency and mutability**: (1) **Internal knowledge** (model weights from training/finetuning — always available across every query, like breathing, but cannot be edited or deleted without retraining/finetuning); (2) **Short-term memory** (the prompt context window — fast to attend to, scoped to the current task/session, strictly bounded in capacity); (3) **Long-term memory** (external RAG/databases — persists across sessions, scales cheaply, and supports **exact deletion** for privacy/updates without touching weights!).

**Four High-Value Benefits of Dedicated Memory Systems:** (1) **Manage in-session information overflow**—multi-step agents accumulate tool outputs exceeding context limits and spill excess state to LTM; (2) **Persist state & personalization across sessions**—an AI coach or book recommender remembering you loved *The Three-Body Problem*; (3) **Boost subjective consistency**—referencing prior ratings (e.g., grading a joke 1–5) keeps future judgments calibrated; (4) **Maintain data structural integrity**—text context is inherently unstructured (feeding a table line-by-line offers no structural guarantee), whereas external memory lets an agent store sales leads in an Excel sheet or action sequences in a strict queue.

**Memory Management (Budgeting, Eviction & Reflection-Driven Updates):** A memory system performs **memory retrieval** (RAG) and **memory management** (`add` / `delete` / `update`). Because every query prompt blends short-term memory + retrieved long-term memory, you must explicitly **partition the context budget** (e.g., reserve **30%** for retrieved LTM → cap STM at **70%** before spilling overflow to LTM). Three STM eviction/compression strategies trade simplicity against fidelity: (1) **FIFO (First In, First Out)**—drop oldest turns/tokens (OpenAI/LangChain last-N-messages). Easy to implement, yet **fatally flawed** whenever early turns define the user's core goal or constraints (footnote 15 notes the inverse when early turns are mere pleasantries; LFU/usage-based eviction is hard because knowing which context token the model actually used is non-trivial); (2) **Summarization + Named-Entity Tracking**—compress redundant prose; **Bae et al. (2022)** went further by training a sentence-level classifier comparing original memory vs. summary to keep key details the summary dropped; (3) **Reflection-Based Memory Management (Liu et al., 2023)**—after each action, prompt the agent to reflect on new facts and explicitly decide whether to **Insert**, **Merge**, or **Replace** contradicting outdated entries (resolving contradictions via recency or an AI judge depending on use case).

### Principle: Partition Context Budgets Explicitly and Replace Naive FIFO With Entity-Preserving Summarization or Reflection Updates
- **Rule:** Place evergreen facts in weights, active state in a budgeted short-term context slice (e.g., 70% STM / 30% LTM), and mutable/deletable/structured state in external long-term memory—using pinning, summarization+entities, or reflection (insert/merge/replace) rather than blind FIFO truncation.
- **Rationale:** Blind FIFO silently evicts the initial task specification and user constraints during long sessions, while external structured memory guarantees deletion compliance and schema integrity.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Defines the 3-tier memory hierarchy (Internal knowledge, Short-term context, Long-term external memory; Figure 6-16, pp. 301–302).
- Details 4 memory benefits: session overflow, cross-session persistence (The Three-Body Problem example), consistency (1–5 joke ratings), and structural integrity (Excel leads / action queue) (pp. 302–303).
- Explains context budget partitioning (30% LTM / 70% STM), FIFO limitations (losing early purpose, fn. 15–16), summarization + named entities, Bae et al. (2022) classifier-merged summary, and Liu et al. (2023) reflection insert/merge/replace contradiction handling (pp. 303–304).

**What we infer:**
- Under GDPR/LGPD 'right to be forgotten', personal user facts MUST live exclusively in external long-term memory—never fine-tuned into internal model weights—so deletion is an instant database DELETE rather than an impossible model unlearning problem.
- Always pin the initial task specification and active user constraints outside the FIFO rolling window so long debugging or coaching threads never drift off-goal.

*The budgeted reflection-memory manager below operationalizes Section 6.5's 70/30 context split and Liu et al.'s insert/merge/replace lifecycle.*

### Worked Example (Created): 70/30 Budgeted Context + Reflection Memory Manager (Insert / Merge / Replace)
- **Scenario:** A long-running personal career-coaching assistant spans 60+ sessions where users change jobs, salaries, and goals over months.
- **Implementation:** Reserve 30% of context tokens for retrieved Long-Term Memory (structured profile JSON + episodic vectors) and 70% for Short-Term Memory (pinned session goal + rolling summary + last 8 turns). After each turn, run a reflection step that emits `INSERT`, `MERGE`, or `REPLACE` ops against LTM (e.g., replacing old role `'Senior Dev'` with `'Staff Engineer'` on contradiction) and supports instant GDPR/LGPD deletion.

```text
Context Budget = Pinned Goal (10%) + Retrieved LTM (30%) + STM Rolling Summary & Recent Turns (60%)
Post-Turn Reflection -> Memory Op:
  - New fact        -> INSERT(ltm)
  - Refinement      -> MERGE(ltm, existing_id)
  - Contradiction   -> REPLACE(ltm, old_id, new_fact, timestamp)  # zero stale conflict!
```

- **Outcome:** Prevents FIFO amnesia on long threads, resolves contradicting user updates cleanly, and guarantees instant user-data deletion without retraining.

### How to Apply
1. Assign every fact category to the right memory tier: static universal knowledge (weights), active session turns (STM), and persistent/deletable/structured user state (LTM).
2. Partition the prompt context budget explicitly (e.g., 70% STM / 30% LTM) and pin core session goals outside rolling eviction.
3. Upgrade naive FIFO truncation to summarization + named-entity tracking or reflection-driven INSERT/MERGE/REPLACE updates with a clear contradiction policy.
- **Where to use:** Long-running conversational coaches, personalized assistants, multi-turn debugging/research agents, and compliance-sensitive user apps.
- **When NOT to use:** Do not add cross-session long-term memory to stateless single-shot classification or extraction APIs where session persistence adds privacy liability with zero benefit.
- **Verification:** Context budget caps STM vs. LTM explicitly, session goals survive >30 turns without FIFO loss, and personal user memories live exclusively in deletable external LTM.

### Trade-Offs & Common Mistakes
- **FIFO truncation vs. Summarization + Entities vs. Reflection-based LTM (Insert/Merge/Replace)?** FIFO costs zero extra LLM calls but drops crucial early instructions; summarization+entities preserves narrative continuity cheaply yet can still omit edge facts unless paired with a selector (Bae et al. 2022); reflection-based LTM handles contradictions and long-term personalization best at the cost of an extra post-turn LLM call.
- [Anti-pattern] Using blind FIFO truncation on long multi-turn chats, silently erasing the user's original constraints after turn 10.
- [Anti-pattern] Fine-tuning user-specific personal records into model weights instead of storing them in deletable external long-term memory.

### Links
- [prerequisite] **ai-engineering/finetuning**: Directly sets up Chapter 7's decision boundary between modifying internal model weights (finetuning) vs. keeping mutable facts in external RAG/memory.
- [complements] **ai-engineering/ai-architecture-user-feedback**: Connects cross-session memory persistence with Chapter 10's production caching and user-feedback learning loops.

- **Search terms:** memory hierarchy internal knowledge short-term memory context window long-term memory external RAG Figure 6-16 overflow persistence Three-Body Problem consistency structural integrity Excel queue memory management 30% 70% FIFO Bae 2022 summarization named entities Liu 2023 reflection insert merge replace contradiction

---

## All 16 Inspected Figures (Original Redraws)

### Figure 6-1 (p. 254, PDF 278) — Origins of RAG: Retrieve-Then-Generate (DrQA, Chen et al., 2017)
- **What it shows:** Traces Chen et al.'s original open-domain QA system: Query ('How many of Warsaw's inhabitants spoke Polish in 1933?') -> Document Retriever fetches Top-5 Wikipedia pages -> Bi-LSTM Document Reader extracts exact span '833,500'.
- **How to read:** Follow left-to-right from Open-Domain Query + Wikipedia Corpus -> Top-5 pages -> Bi-LSTM Document Reader -> 833,500.
- **Key insight:** Retrieval-augmented QA predates modern transformers—pairing a fast retriever with a neural reader immediately unlocked open-domain factuality.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-1.svg

```text
Query('Warsaw 1933 Polish') + Wikipedia -> Retriever(Top-5) -> LSTM Document Reader -> 833,500
```

### Figure 6-2 (p. 256, PDF 280) — Basic RAG System Architecture
- **What it shows:** Core two-component RAG loop: User Prompt routes to both (1) Retriever (which queries External Memory—docs, tables, chat history—to fetch relevant context) and (2) Generative Model (which combines Prompt + Retrieved Context to emit a grounded response).
- **How to read:** Follow the gold User Prompt splitting into Retriever and Generator, then the green Grounded Response looping back to User.
- **Key insight:** RAG turns static models into dynamic context-aware systems by decoupling external knowledge storage from parametric weights.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-2.svg

```text
User Prompt -> [1. Retriever <- External Memory] -> Context -> [2. Generative Model (+ Prompt)] -> Grounded Response
```

### Figure 6-3 (p. 261, PDF 285) — Embedding-Based (Semantic) Retrieval Architecture
- **What it shows:** Separates Offline Indexing (External Memory -> Splitter -> Embedding Model -> Vector Database with ANN index) from Online Inference (User Query -> same Embedding Model -> Query Embedding -> Top-k Retriever against VectorDB -> Context -> Generative Model -> Response).
- **How to read:** Distinguish dashed offline indexing arrows inside the yellow box from solid online inference arrows at the bottom.
- **Key insight:** Query and indexed chunks MUST share the exact same embedding model so cosine/ANN distances align in one semantic geometry.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-3.svg

```text
Offline: Docs -> Splitter -> EmbModel -> VectorDB | Online: Query -> EmbModel -> Retriever(VectorDB) -> LLM -> Response
```

### Figure 6-4 (p. 270, PDF 294) — Conversational Query Rewriting With an LLM
- **What it shows:** Demonstrates rewriting the ambiguous multi-turn follow-up 'How about Emily Doe?' (after asking when John Doe last bought a Fruity Fedora) into the standalone retrieval query 'When was the last time Emily Doe bought something from us?'.
- **How to read:** Read the multi-turn history at top highlighting the red ambiguous query, then trace down to the green self-contained rewritten query.
- **Key insight:** Never send raw conversational follow-ups to a retriever—rewrite them into self-contained queries (and use DB lookups for identity resolution).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-4.svg

```text
History(John Doe bought...) + 'How about Emily Doe?' -> Rewriter LLM -> 'When was the last time Emily Doe bought...?'
```

### Figure 6-5 (p. 272, PDF 296) — Anthropic Contextual Retrieval: Situating Chunks Before Dual Indexing
- **What it shows:** Shows Corpus -> Raw Chunks 1..X -> Context Generator LLM taking (<document>, <chunk>) to prepend 50–100 situating tokens -> Augmented Chunks (`Context i + Chunk i`) indexed into BOTH Embedding Model -> Vector Database AND TF-IDF/BM25 -> Lexical Index for Hybrid Search.
- **How to read:** Follow left-to-right from Corpus -> Raw Chunks -> amber LLM -> green Augmented Chunks -> forked Vector + Lexical indexes.
- **Key insight:** Prepending short whole-document context repairs orphaned chunks and lifts both semantic and BM25 retrieval simultaneously.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-5.svg

```text
Corpus -> Chunks -> LLM(+50-100 tok doc context) -> [Context+Chunk] -> (Vector DB + BM25 Index) -> Hybrid Search
```

### Figure 6-6 (p. 273, PDF 297) — Multimodal RAG: Retrieving Text & Images Together
- **What it shows:** Shows Text Database and Image Database feeding a Multimodal Retriever (shared CLIP space) on 'What color is the house in Up?', returning both a text passage and balloon-house image to a Multimodal LLM.
- **How to read:** Follow both top database branches converging into the Retriever and supplying text + vision tokens to the green Multimodal LLM.
- **Key insight:** Joint multimodal embeddings (CLIP) unify text and visual retrieval under one vector-search query.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-6.svg

```text
[Text DB + Image DB] -> Multimodal Retriever (CLIP) -> [Text Chunk + Up House Image] -> Multimodal LLM -> Response
```

### Figure 6-7 (p. 275, PDF 299) — Tabular RAG: Text-to-SQL Context Augmentation (Kitty Vogue Sales)
- **What it shows:** Three-step tabular workflow on Kitty Vogue's `Sales` table for 'How many units of Fruity Fedora sold in last 7 days?': (1) Text-to-SQL semantic parsing -> (2) SQL Execution against relational table -> exact SQL result -> (3) Generative Model synthesizes final user reply.
- **How to read:** Trace the user question into the dashed SQL pipeline fed by the top `Sales` table, then down via exact SQL Result to the Generative Model.
- **Key insight:** Structured aggregations belong in SQL execution, not unstructured text chunks—yielding exact numeric answers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-7.svg

```text
User Q + Sales Table -> [1. Text-to-SQL -> 2. SQL Execution] -> Exact SQL Result -> 3. LLM -> Grounded Response
```

### Figure 6-8 (p. 277, PDF 301) — Coding Agent Architecture: SWE-agent (Yang et al., 2024)
- **What it shows:** Depicts SWE-agent connecting GPT-4 LM Agent <-> Agent-Computer Interface (ACI: LM-friendly commands Navigate repo / Search files / View files / Edit lines + structured feedback) <-> Computer Environment (Terminal + Filesystem sklearn/examples/README.rst).
- **How to read:** Follow commands flowing left-to-right (blue/gold) from LM Agent through ACI to Computer, and structured feedback returning right-to-left (red/green).
- **Key insight:** Designing an ergonomic Agent-Computer Interface tailored to LLMs is as critical to agent performance as the base model itself.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-8.svg

```text
[LM Agent] <==(ACI: Navigate/Search/View/Edit + Feedback)==> [Computer: Terminal + Filesystem]
```

### Figure 6-9 (p. 283, PDF 307) — Decoupling Planning, Validation & Execution
- **What it shows:** Multi-component agent architecture: Query -> 1. Planner (informed by available tool inventory) -> Generated Plan -> 2. Evaluator (re-plans on invalid/incomplete; passes valid plans to 3. Executor <-> External Tools -> Tool Outputs -> Evaluator -> Finish).
- **How to read:** Trace the bottom planning spine left-to-right, the red dashed re-plan feedback loop below, and the upper blue/green tool execution loop.
- **Key insight:** Separating plan generation from execution lets cheap deterministic or AI-judge evaluators block bad plans before any tool fires.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-9.svg

```text
Query -> Planner -> Plan -> Evaluator --(bad)-> Planner | --(valid)-> Executor <-> Tools -> Evaluator -> Finish
```

### Figure 6-10 (p. 289, PDF 313) — Function Calling Workflow: Declaring & Invoking Tools
- **What it shows:** Three-part pseudocode walkthrough: (1) Executable Python functions (`lbs_to_kg`, `ft_to_meters`), (2) `FunctionDeclaration` schemas (name, description, typed parameters), and (3) Chat completion call passing `tools=[...], tool_choice='auto'` emitting `ToolCall(name='lbs_to_kg', arguments='{"lbs": 40}')`.
- **How to read:** Read the three code blocks top-to-bottom paired with their corresponding engineering callouts on the right.
- **Key insight:** Function calling guarantees schema-valid tool names, never semantically correct argument values—always inspect emitted parameters.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-10.svg

```text
[1. Python Funcs] + [2. FunctionDeclaration Schemas] + [3. tools=[...], tool_choice='auto'] -> ToolCall(lbs=40)
```

### Figure 6-11 (p. 292, PDF 316) — Four Agent Execution Control Flows (Sequential, Parallel, If, For Loop)
- **What it shows:** Four quadrant blueprints: (1) Sequential (Text-to-SQL -> Execute SQL), (2) Parallel (fetch top 100 products -> fetch 100 prices concurrently), (3) If branch (analyze earnings -> Buy vs. Sell), and (4) For loop (follow reposts until reaching viral origin).
- **How to read:** Inspect each quadrant's control-flow arrows and concrete real-world example underneath.
- **Key insight:** Checking whether an agent framework supports non-sequential flows (especially parallel fan-out) directly determines real-world latency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-11.svg

```text
[1. Seq: A->B] | [2. Par: A->{B,C}] | [3. If: A->B or C] | [4. Loop: A->Check?->A]
```

### Figure 6-12 (p. 294, PDF 318) — ReAct Agent in Action (HotpotQA Multi-Hop Trace, Yao et al., 2022)
- **What it shows:** Four Thought/Act/Observation cycles answering the Apple Remote question: Search[Apple Remote] -> finds Front Row -> Search[Front Row] fails -> self-corrects to Search[Front Row (software)] -> Finish[keyboard function keys].
- **How to read:** Read top-to-bottom from HotpotQA prompt through Steps 1–3 to the green self-corrected Finish bar.
- **Key insight:** Interleaving explicit reasoning with live tool observations lets agents recover dynamically from dead-end searches.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-12.svg

```text
T1/Act1[Apple Remote]->Front Row -> T2/Act2[Front Row]->NotFound -> T3/Act3[Front Row (software)] -> Finish[keyboard fn keys]
```

### Figure 6-13 (p. 295, PDF 319) — Reflexion: Dedicated Evaluator + Verbal Self-Reflection Across Trials (Shinn et al., 2023)
- **What it shows:** Five-row progression (Task -> Trajectory -> Evaluation -> Reflection -> Next Trial) side-by-side for (1) ALFWorld decision-making (`stoveburner 1` hallucination -> switches to `stoveburner 2`) and (2) Programming (`match_parens` unit-test failure -> reflects on missing order check -> passes all tests).
- **How to read:** Read left stage labels (a)–(e) top-to-bottom across both the Decision Making and Programming columns.
- **Key insight:** Explicit verbal reflection stored across trials lets agents learn from execution errors without updating model weights.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-13.svg

```text
(a)Task -> (b)Trajectory -> (c)Evaluator(Fail) -> (d)Verbal Reflection -> (e)Fixed Next Trajectory (Pass!)
```

### Figure 6-14 (p. 296, PDF 320) — Model & Task Tool-Use Distributions in Chameleon (Lu et al., 2023)
- **What it shows:** Grouped horizontal bars comparing % of generated programs calling each tool for Chameleon (ChatGPT, blue) vs. Chameleon (GPT-4, green) on ScienceQA (knowledge_retrieval 72% vs 81%, text_detector 17% vs 30%, image_captioner 10% vs 6%, query_gen 2% vs 11%, bing_search 3% vs 11%) and TabMWP (program_gen 71% vs 72%, row_lookup 47% vs 26%, knowledge_retrieval 16% vs 25%, column_lookup 4% vs 6%, table_verbalizer 3% vs 7%).
- **How to read:** Compare left (ScienceQA) vs. right (TabMWP) to see task dependence, and blue (ChatGPT) vs. green (GPT-4) bars within each tool to see model preferences.
- **Key insight:** Tool usage varies sharply by both task and underlying model—always plot real call distributions and ablate unused tools.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-14.svg

```text
ScienceQA: KnowledgeRet(72%/81%) > TextDet(17%/30%)  |  TabMWP: ProgGen(71%/72%) > RowLookup(47%/26%)
```

### Figure 6-15 (p. 297, PDF 321) — Chameleon Tool Transition Graph (Lu et al., 2023)
- **What it shows:** Directed probability graph from START -> text_detector (0.30), knowledge_retrieval (0.53), query_generator (0.11 -> bing_search 1.0 -> solution_generator 0.97), image_captioner (0.06 -> 0.79 knowledge_retrieval / 0.21 solution_generator), converging via solution_generator (1.0) -> answer_generator (1.0) -> END.
- **How to read:** Follow transition probabilities left-to-right; spot deterministic 1.0 edges like `query_generator -> bing_search` that are prime candidates to fuse into composite tools.
- **Key insight:** Analyzing tool-transition probabilities reveals frequently co-occurring pairs that can be consolidated into faster, less error-prone composite tools.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-15.svg

```text
START -> {text_det(0.30), know_ret(0.53), query_gen(0.11)->bing(1.0), img_cap(0.06)} -> sol_gen -> ans_gen -> END
```

### Figure 6-16 (p. 302, PDF 326) — Agent Memory & Information Hierarchy
- **What it shows:** Three-tier memory architecture feeding the Model: top Long-Term Memory (External Memory RAG/DB -> Retriever; less frequently used, persistent, deletable), left Short-Term Memory (Context Window; immediate task state), and bottom Internal Knowledge (Training Data/Weights; essential across all tasks).
- **How to read:** Read vertically along the left frequency axis from rarely-used/deletable Long-Term Memory down to evergreen Internal Knowledge.
- **Key insight:** Match each fact's storage tier to its access frequency and mutability—keeping personal or changing facts in deletable long-term memory, not weights.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-6-16.svg

```text
[External Memory (LTM) -> Retriever] -> (Model) <- [Context (STM)]   &   [Training Data (Internal Weights)] -> (Model)
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Model Context Protocol (MCP) Specifications 2025-11-25 & 2026-07-28: Universal Client-Server Standard Replaces N×M Custom Tool Wrappers (2026-07-28)
- **Primary source:** https://modelcontextprotocol.io/specification/2025-11-25 (Model Context Protocol Maintainers & Open Specification Community · Model Context Protocol Official Specification & GitHub Release 2026-07-28)
- **What changed:** Across 2025 and 2026 (specifications 2025-03-26, 2025-06-18, 2025-11-25, and release 2026-07-28), the Model Context Protocol (MCP) became the cross-vendor standard for connecting foundation-model applications to external tools, databases, and prompt templates—adding Streamable HTTP transport, OAuth 2.1 authorization, elicitation, and structured tool outputs across major agent hosts and gateways.
- **Relation to Ch. 5:** Updates Chapters 6 and 10: directly fulfills Chip Huyen's prediction of unified tool ecosystems and 'tool gateways' alongside model gateways (Ch. 10, p. 460), eliminating bespoke per-framework tool glue while making Chapter 5/6 indirect prompt-injection and least-privilege tool-scoping defenses even more critical across third-party MCP servers.
- **Engineering takeaway:** Expose internal read/write capabilities behind audited MCP servers with OAuth scoping and explicit write-action approval gates instead of maintaining bespoke function-calling adapters for every model provider.
