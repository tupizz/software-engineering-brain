# AIE Capítulo 2: Entendendo Foundation Models

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 49–112 (PDF 73–136)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch02-understanding-foundation-models
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 39/54 extracted

> **Resumo direto:** Quatro pilares de design governam todo comportamento downstream de um foundation model: (1) Dados de Treinamento (o viés em inglês e web derruba acurácia multilíngue e inflaciona tokens em até 10×, enquanto domínios raros exigem modelos especializados), (2) Arquitetura e Escala (a atenção em Transformers separa a inferência em Prefill paralelo e Decode sequencial; Chinchilla equilibra parâmetros N e tokens D ≈ 20N sob tetos de dados e energia), (3) Pós-Treinamento (~2% da computação via SFT + RLHF/DPO transforma o 'Shoggoth' de completação em assistente útil) e (4) Amostragem (temperatura, top-k/top-p/min-p, computação em tempo de teste e saídas estruturadas — a alavanca mais subestimada — que explicam e controlam diretamente inconsistência e alucinações).

## §2.1 · Composição dos Dados de Treino, Desigualdade Multilíngue, Inflação de Tokens e Modelos Específicos de Domínio (pp. 49–57)

> **Ideia simples:** Um foundation model só consegue refletir o que viu no corpus de treino — majoritariamente raspagens web em inglês como Common Crawl e C4. Isso gera fortes quedas de acurácia, brechas de segurança e até 10× mais latência/custo em idiomas sub-representados, além de exigir modelos especializados para domínios científicos ou privados.

Como curar datasets de trilhões de tokens custa caríssimo, laboratórios seguem a lógica de 'usar o que temos, não o que queremos', apoiados no Common Crawl (2–3 bilhões de páginas/mês em 2022–2023) e no C4 do Google (Colossal Clean Crawled Corpus). Ambos carregam clickbait, desinformação, vieses e fontes de baixa confiabilidade (estudo do Washington Post cruzado com NewsGuard), e heurísticas como o filtro do GPT-2 (links do Reddit com >=3 votos positivos) limpam só parcialmente. Mais dados ruidosos não vencem automaticamente: Gunasekar et al. (2023) treinaram um modelo de código de 1,3B parâmetros em apenas 7B tokens de alta qualidade que superou modelos muito maiores.

O inglês domina 45,88% do Common Crawl — quase 8× o segundo idioma, russo (5,97%; Lai et al., 2023, Tabela 2-1 traz os 12 idiomas >=1%, incluindo português com 1,1505%). Já idiomas com grandes populações sofrem sub-representação extrema (Tabela 2-2: razão População Mundial / Common Crawl de 0,40 para inglês contra 231,56 em punjabi, 115,26 em suaíli, 105,38 em urdu, 65,57 canarês, 64,89 télugo, 61,51 guzerate, 58,10 marata e 36,56 bengali). Os impactos downstream são severos: (1) Acurácia — no MMLU 3-shot (14.000 questões em 57 áreas, Figura 2-1), o GPT-4 marca 85,5% em inglês contra 62,0% em télugo, 66,7% em marata e 71,4% em punjabi; em 6 problemas do Project Euler (Yennie Jun, Figura 2-2), acerta >3× mais em inglês que em armênio/farsi e 0/6 em birmanês e amárico. (2) Segurança — em abr/2023, a NewsGuard viu o ChatGPT-3.5 recusar 6/7 pedidos de desinformação em inglês, mas gerar textos falsos 7/7 vezes em chinês simplificado e tradicional. (3) Latência e Custo — no benchmark MASSIVE (52 idiomas), a mediana no GPT-4 é 7 tokens em inglês vs. 32 em hindi e 72 em birmanês (~10× mais lento e caro). Traduzir ida e volta para inglês perde nuances culturais/relacionais (como pronomes no vietnamita), impulsionando modelos regionais (ChatGLM, YAYI, CroissantLLM, PhoGPT, Jais).

A cobertura por domínio também é desigual: o levantamento do Washington Post no C4 (Figura 2-3) mostra Negócios e Indústria (16,0%), Tecnologia (15,0%), Notícias e Mídia (13,0%) e Artes e Entretenimento (11,0%) no topo, caindo até Direito e Governo (4,0%) — sem sequer mostrar os domínios ausentes. Por que existem muito menos análises de distribuição de domínios em datasets de visão do que em texto? Como explica Chip Huyen (p. 56 e n. 4), imagens são muito mais difíceis de categorizar automaticamente: em texto é possível usar **palavras-chave de domínio como heurísticas**, mas **não há heurísticas óbvias para imagens**, de modo que a maioria das análises de visão só relata **tamanhos de imagem, resoluções ou durações de vídeo**. Em visão, benchmarks revelam lacunas (Tabela 2-3: CLIP vs. Open CLIP ViT-B/32 vai de 79,3% vs. 59,4% em Stanford Cars a 17,8% vs. 14,8% em Country211). Modalidades científicas ou privadas — sequências de proteínas/DNA/RNA, raios-X, fMRI, plantas arquitetônicas — quase não existem na web pública, exigindo modelos de domínio como AlphaFold (~100 mil estruturas proteicas), NVIDIA BioNeMo e Google Med-PaLM2.

### Princípio: Audite a Cobertura de Dados de Treino Antes de Assumir Capacidade Generalista
- **Regra:** Meça acurácia, recusas de segurança e expansão real do tokenizador nos idiomas e modalidades exatos do seu domínio antes de escolher um foundation model generalista.
- **Por que vale:** O viés de raspagem web degrada silenciosamente idiomas de baixos recursos (até 10× mais custo em tokens e falhas de segurança) e não cobre dados científicos ou industriais proprietários.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cita Common Crawl (2–3 bilhões de páginas/mês), C4, auditoria Washington Post/NewsGuard, filtro do GPT-2 (>=3 votos no Reddit) e o modelo de 1,3B de Gunasekar et al. (2023) treinado em 7B tokens de código de alta qualidade (pp. 50–51).
- Apresenta tabelas de idiomas no Common Crawl (Tabela 2-1 top 12 >=1%; Tabela 2-2 razões de sub-representação de punjabi 231,56 a inglês 0,40), MMLU multilíngue do GPT-4 (Figura 2-1), Project Euler (Figura 2-2), desinformação em chinês vs. inglês (NewsGuard 7/7 vs. 1/7) e medianas no MASSIVE (EN 7, HI 32, MY 72 → 10× custo/latência) (pp. 51–55).
- Mostra distribuição de 11 domínios no C4 (Figura 2-3), CLIP vs. Open CLIP em 8 datasets (Tabela 2-3) e cita AlphaFold (~100 mil proteínas), NVIDIA BioNeMo e Google Med-PaLM2 (pp. 56–57).

**Inferência:**
- Mesmo para o português (1,15% do Common Crawl vs. 45,88% em inglês), times devem avaliar explicitamente guardrails de segurança em PT-BR, raciocínio e fertilidade do tokenizador em vez de assumir transferência 1:1 do inglês.
- Ao avaliar modelos regionais ou especializados (como PhoGPT, Jais ou Med-PaLM2), pese tanto a qualidade de domínio quanto a redução na inflação de tokens.

*A auditoria multilíngue de tokenização e segurança abaixo é um exemplo criado originalmente aplicando os achados MASSIVE e NewsGuard de Chip Huyen a um lançamento global.*

### Exemplo Prático (Criado): Auditoria Pré-Lançamento de Inflação de Tokens e Segurança Multilíngue
- **Cenário:** Um assistente fintech validado em inglês está expandindo para Brasil (PT-BR), Índia (hindi) e Mianmar (birmanês).
- **Implementação:** Execute uma fatia de teste de 200 consultas por idioma medindo (1) multiplicador mediano de tokens vs. inglês, (2) acurácia em matemática financeira e (3) taxa de recusa em prompts adversariais de conformidade.

```text
Audit Matrix (vs. English = 1.0x baseline):
- PT-BR:   ~1.25x tokens | check financial compliance refusals in PT-BR
- Hindi:   ~4.5x tokens (MASSIVE: 32 vs 7) -> adjust max_tokens & unit-cost budget
- Burmese: ~10x tokens  (MASSIVE: 72 vs 7) -> 0/6 Euler math risk -> evaluate regional/finetuned model
```

- **Resultado:** Evita estouros de 4–10× no custo unitário e revela regressões de segurança fora do inglês antes do lançamento externo.

### Como Aplicar
1. Meça a inflação exata do tokenizador (tokens por consulta) em cada idioma suportado.
2. Execute testes de acurácia de domínio e recusa de segurança nativamente em cada idioma — nunca confie apenas em benchmarks em inglês.
3. Quando os dados do domínio forem escassos na web pública (exames médicos, dados moleculares, CAD proprietário), avalie modelos específicos de domínio ou finetuning.
- **Onde usar:** Internacionalização de apps com LLM, seleção de modelos para verticais reguladas e previsão de economia unitária.
- **Quando NÃO usar:** Não construa um modelo específico de idioma do zero se um modelo multilíngue de fronteira já atinge seus limiares de acurácia, segurança e custo de tokens.
- **Verificação:** Relatórios de avaliação discriminam qualidade, taxa de recusa de segurança e custo de tokens separadamente por idioma e domínio.

### Trade-Offs e Erros Comuns
- **Traduzir ida e volta para inglês vs. modelo multilíngue nativo ou regional?** Traduzir para inglês aproveita o raciocínio superior em inglês com baixo custo inicial, mas adiciona latência, falha quando o tradutor sofre em idiomas raros e apaga semântica cultural/relacional (como pronomes do vietnamita).
- [Erro comum] Assumir que o alinhamento de segurança em inglês vale automaticamente em chinês ou outros idiomas (refutado pela diferença 6/7 vs. 0/7 da NewsGuard).
- [Erro comum] Assumir que todos os idiomas custam aproximadamente o mesmo por mensagem em APIs cobradas por token.

### Links
- [prerequisite] **ai-engineering/dataset-engineering**: O Capítulo 8 expande esta base de dados de treino em critérios práticos de qualidade, cobertura, deduplicação e curadoria de dados sintéticos.
- [complements] **deep-learning-python-3e/ch14-text-classification**: Complementa a mecânica de tokenização de subpalavras do DLWP3 quantificando suas disparidades reais de custo e acurácia multilíngue.

- **Termos de busca:** Common Crawl C4 NewsGuard Gunasekar 7B tokens multilingual low-resource Punjabi Telugu Burmese Hindi MASSIVE 10x token inflation Project Euler MMLU Chinese misinformation CLIP Open CLIP AlphaFold BioNeMo Med-PaLM2 vision dataset domain distribution heuristics keywords image sizes resolutions video lengths fn 4

---

## §2.2 · Arquitetura Transformer (Atenção, Prefill vs. Decode, Matrizes de Peso) e Alternativas Pós-Transformer (RWKV, Mamba, Jamba) (pp. 58–67)

> **Ideia simples:** Transformers substituíram modelos seq2seq baseados em RNN ao permitir que cada token de saída dê atenção direta a qualquer token anterior e processar toda a entrada em paralelo (Prefill), embora a geração continue sequencial um token por vez (Decode). Como o armazenamento de vetores K e V cresce com o contexto, Modelos de Espaço de Estados de tempo linear como Mamba e híbridos como Jamba emergem para sequências ultralongas.

Antes de Vaswani et al. (2017), o seq2seq (2014; adotado no Google Tradutor/GNMT em 2016 com atenção de Bahdanau et al.) usava encoders e decoders RNN (Figura 2-4). O seq2seq clássico sofria dois gargalos centrais (além de gradientes que desaparecem ou explodem em RNNs): (1) comprimir toda a entrada em um único estado oculto final (como responder sobre um livro lendo só a sinopse) e (2) processar entrada e saída de forma estritamente sequencial. Transformers eliminam RNNs por completo e dividem a inferência em duas fases distintas: Prefill (processar todos os tokens de entrada em paralelo para montar vetores K e V até o primeiro token de saída) e Decode (gerar um token por vez sequencialmente) — a dicotomia exata que fundamenta a otimização de inferência do Capítulo 9.

No núcleo do transformer está a atenção multi-cabeças com produto escalar escalonado (Figura 2-5): Query Q (estado atual buscando informação), Key K (índice de cada token anterior) e Value V (conteúdo aprendido de cada token anterior) são projetados por K = xW_K, V = xW_V, Q = xW_Q, calculando Attention(Q, K, V) = softmax(Q K^T / sqrt(d)) V. No Llama 2-7B (dimensão oculta d_model = 4.096; forma em lote N × T × 4.096), W_Q, W_K, W_V e a projeção de saída W_O têm dimensão 4.096 × 4.096, e 32 cabeças dividem os vetores em 32 × 128 (4.096 / 32 = 128). Armazenar K e V de cada token anterior explica por que expandir a janela de contexto pressiona a memória da GPU. Cada bloco transformer combina um módulo de Atenção (4 matrizes: Q, K, V, O) e um módulo MLP (duas camadas lineares FF1: d_model × d_ff e FF2: d_ff × d_model separadas por ativação simples e rápida como ReLU(x) = max(0, x) no GPT-2 ou GELU no GPT-3), precedidos por Embedding + Embedding Posicional (V × d_model e C × d_model) e seguidos pela camada de Saída/Unembedding (model head, d_model × V, Figura 2-6). A Tabela 2-4 traz as dimensões exatas de Llama 2 (7B/13B/70B: vocabulário 32K, contexto 4K) e Llama 3 (7B/70B/405B: vocabulário 128K, contexto 128K, até 126 blocos e d_model = 16.384, d_ff = 53.248) — destacando que ampliar contexto aumenta a memória em execução (KV cache), mas não muda o total de parâmetros.

Transformers mantêm dominância desde 2017 (contra seq2seq 2014–2018 e GANs 2014–2019), impulsionados por anos de otimização em TPUs/GPUs. Ainda assim, o custo quadrático da atenção impulsiona alternativas: RWKV (Peng et al., 2023) paralelizável em treino com contexto teoricamente ilimitado; e Modelos de Espaço de Estados (SSMs, Gu et al. 2021a) evoluindo por S4 (2021b) → H3 (Fu et al., 2022) → Mamba (Gu & Dao, 2023, inferência linear O(L) vs. quadrática O(L²), Mamba-3B equiparando-se a transformers com o dobro do tamanho até 1M tokens) → Jamba (Lieber et al., 2024, Figura 2-7: blocos híbridos de 8 camadas intercalando 7 camadas Mamba/Mamba-MoE e 1 de Atenção Transformer, 52B totais / 12B ativos cabendo em uma única GPU de 80 GB com contexto de 256K).

### Princípio: Leia Especificações Arquiteturais pela Física de Prefill, Decode e KV Cache
- **Regra:** Avalie arquiteturas pelo modo como suas camadas de atenção/SSM, dimensões ocultas e KV cache escalam com o tamanho do prompt e da saída — não apenas pela contagem de parâmetros.
- **Por que vale:** Contextos longos inflam a memória KV sem adicionar pesos, o decode sequencial limita a velocidade de saída e arquiteturas híbridas SSM-transformer (como Jamba) trocam atenção quadrática por eficiência linear em contextos longos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Contrasta gargalos do seq2seq RNN (estado oculto único, entrada sequencial, gradientes que desaparecem/explodem) com a atenção Transformer e lembra que Bahdanau et al. introduziram atenção 3 anos antes (pp. 58–60, Figura 2-4).
- Define Prefill (processamento paralelo de entrada criando K/V) vs. Decode (geração sequencial token a token) (p. 60).
- Apresenta projeções Q/K/V, multi-head (Llama 2-7B: 4.096 / 32 = 128), Attention(Q, K, V) = softmax(Q K^T / sqrt(d)) V, ativações ReLU/GELU, composição de pesos (Figura 2-6) e dimensões do Llama 2/3 (Tabela 2-4) (pp. 60–64).
- Mapeia alternativas pós-transformer: RWKV (2023), SSMs (2021a), S4 (2021b), H3 (2022), Mamba-3B (2023, escala linear até 1M tokens) e Jamba (2024, 52B total / 12B ativos MoE em 1×80GB GPU, contexto 256K, Figura 2-7) (pp. 65–67).

**Inferência:**
- Como prompts longos pressionam a VRAM do KV cache em transformers, arquiteturas híbridas SSM-atenção (classe Jamba) são especialmente atrativas para análise de documentos de 100K–256K em orçamento restrito de GPU única.
- Trocar a arquitetura base no futuro altera otimizações de inferência e comportamento de contexto, mas as práticas de alto nível da engenharia de IA (avaliações, RAG, loops de feedback) permanecem válidas.

*A decomposição de parâmetros e cabeças abaixo é um cálculo verificado aplicando as fórmulas de matrizes da Figura 2-6 de Chip Huyen ao Llama 2-7B (Tabela 2-4).*

### Exemplo Prático (Criado): Calculando Pesos de Bloco Transformer e Dimensões de Cabeças no Llama 2-7B
- **Cenário:** Um engenheiro inspeciona o Llama 2-7B (Tabela 2-4: 32 blocos, d_model=4.096, d_ff=11.008, V=32K, 32 cabeças) vs. Llama 3-70B (80 blocos, d_model=8.192, V=128K, ctx=128K) para entender por que o contexto de 128K explode a VRAM.
- **Implementação:** Aplique as dimensões exatas da Figura 2-6 para verificar tamanho por cabeça, pesos por bloco de atenção/MLP e por que o tamanho do contexto expande vetores K/V em execução e não pesos estáticos.

```text
Llama 2-7B (Table 2-4 & Fig 2-6):
  Head dim = d_model / heads = 4096 / 32 = 128
  Attention matrices (Q, K, V, O): 4 × (4096 × 4096) = 67.1M weights / block
  MLP matrices (FF1, FF2, +gate):  ~3 × (4096 × 11008) = 135.3M weights / block
  32 blocks × ~202.4M + Emb/Unemb (2 × 32K × 4096 = 262M) ≈ ~6.74B params
  Context 4K -> 128K: Parameter count unchanged, but stored K/V vectors per layer grow 32x!
```

- **Resultado:** Esclarece imediatamente por que servir contexto de 128K exige otimização de KV cache (Cap. 9) ou arquiteturas híbridas SSM-atenção como Jamba.

### Como Aplicar
1. Separe a latência de processamento de entrada (Prefill paralelo) da latência de geração de saída (Decode sequencial) ao dimensionar prompts e limites de tokens.
2. Inspecione tabelas de dimensões do modelo (blocos, d_model, d_ff, vocabulário, contexto) em vez de olhar apenas o total de parâmetros.
3. Considere modelos híbridos SSM-transformer (como Jamba) quando contextos ultralongos (128K–256K) precisarem caber em limites rígidos de memória de uma única GPU.
- **Onde usar:** Seleção de modelos auto-hospedados, dimensionamento de hardware para contexto longo e leitura de model cards.
- **Quando NÃO usar:** Não assuma que uma arquitetura com contexto teoricamente 'ilimitado' (como RWKV) mantém automaticamente precisão de busca no meio do texto sem avaliações empíricas.
- **Verificação:** Planos de capacidade de hardware orçam separadamente pesos estáticos do modelo e memória dinâmica de vetores K/V nos comprimentos esperados de sequência.

### Trade-Offs e Erros Comuns
- **Transformer Puro vs. Híbrido SSM-Transformer (Jamba) / SSM Puro (Mamba)?** Transformers puros têm kernels de hardware maduros e recuperação exata token-a-token, mas sofrem com atenção quadrática e grandes KV caches; Mamba escala linearmente O(L) com pouca memória, enquanto Jamba combina ambos (7 Mamba : 1 Atenção + MoE) atingindo 256K em uma única GPU de 80 GB.
- [Erro comum] Assumir que aumentar a janela de contexto de 4K para 128K aumenta o número de parâmetros — isso expande a VRAM do KV cache em execução, não os pesos estáticos.
- [Erro comum] Tratar 'contexto teoricamente ilimitado' em arquiteturas RNN/RWKV como sinônimo de boa recuperação prática em contextos longos.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Liga a implementação de atenção multi-cabeças em Keras do DLWP3 aos layouts de pesos do Llama 2/3 e aos híbridos pós-transformer SSM/Jamba.
- [prerequisite] **ai-engineering/inference-optimization**: O Capítulo 9 constrói diretamente sobre a divisão Prefill vs. Decode e o armazenamento de vetores KV definidos aqui.

- **Termos de busca:** seq2seq RNN transformer attention Vaswani Bahdanau Prefill Decode Q K V softmax sqrt d multi-head Llama 2 3 dimensions ReLU GELU unembedding RWKV SSM S4 H3 Mamba Jamba MoE 256K

---

## §2.3 · Tamanho de Modelo, Esparsidade MoE, Matemática de FLOPs, Leis de Escala Chinchilla, Transferência de Hiperparâmetros e Gargalos (pp. 67–77)

> **Ideia simples:** A escala real de um modelo repousa em três números — parâmetros (capacidade), tokens de treino (conhecimento absorvido) e FLOPs (custo computacional). Chinchilla provou que o treino ótimo em computação escala parâmetros e tokens igualmente (~20 tokens/parâmetro), embora times frequentemente sobtreinem modelos menores como o Llama para baratear a inferência, e a escala futura enfrenta dois tetos físicos: esgotamento do texto público humano e eletricidade.

Por que medir datasets de LLMs em **tokens** em vez de **número de amostras** (p. 69)? Porque uma única amostra textual pode ser uma frase curta, uma página da Wikipédia, um diálogo ou um livro inteiro — variando drasticamente em tamanho e valor — tornando a contagem de amostras enganosa; além disso, **o token é a unidade sobre a qual o modelo realmente opera** (em vez de palavras ou letras), indicando quanto o modelo pode potencialmente aprender (embora tokenizadores diferentes gerem contagens distintas para o mesmo corpus). Três números sinalizam escala: (1) Parâmetros (capacidade; 7B × 2 bytes em FP16 = >=14 GB de VRAM; receitas mais novas permitem ao Llama 3-8B superar o Llama 2-70B no MMLU), embora esparsidade e Mixture-of-Experts (MoE, Shazeer et al. 2017) separem parâmetros totais de ativos (um modelo 7B 90% esparso tem 700M não nulos; o Mixtral 8x7B tem 46,7B totais por pesos compartilhados — não 56B — com apenas 2/8 especialistas = 12,9B ativos por token, igualando a velocidade de um modelo denso de 12,9B); (2) Tokens de treino (distintos dos tokens do dataset se >1 época; Llama 1 = 1,4T, Llama 2 = 2T, Llama 3 = 15T; RedPajama-v2 = 30T tokens ≈ 450M livros ≈ 5.400× Wikipédia; Tabela 2-5 compara LaMDA 137B/168B, GPT-3 175B/300B, Jurassic 178B/300B, Gopher 280B/300B, MT-NLG 530B/270B e Chinchilla 70B/1,4T — sob os três objetivos de ouro: quantidade, qualidade e diversidade); e (3) FLOPs de computação (diferente de FLOP/s, taxa de pico da máquina; 1 FLOP/s-day = 86.400 FLOPs). O PaLM-2 usou 10²² FLOPs; o GPT-3-175B usou 3,14×10²³ FLOPs. Em 256 H100 NVL (60 TFLOP/s FP32 = 5,2×10¹⁸ FLOPs/dia), o treino ideal leva 236 dias (~7,8 meses); a 70% de utilização (50% ok, >70% ótimo) e US$ 2/H100/h, custa US$ 4.142.811,43.

Maior sempre vence? Em Escala Inversa, a Anthropic (Perez et al., 2022) observou que mais alinhamento podia ampliar opiniões políticas/religiosas ou autopreservação, e o Inverse Scaling Prize da NYU (99 submissões) concedeu 11 terceiros prêmios (memorização/priores fortes) e zero primeiros ou segundos prêmios. Para treino ótimo em computação, a lei Chinchilla da DeepMind (2022, 400 modelos de 70M a 16B em 5B–500B tokens, Figura 2-8) determinou D ≈ 20N: dobre tokens ao dobrar parâmetros. Ainda assim, famílias como Llama sobtreinam modelos menores de propósito (formalizado por Sardana et al., 2023) para baratear a inferência em produção. Embora o custo para desempenho fixo caia (93% no ImageNet caiu pela metade entre 2019–2021), reduzir o erro de 3% para 2% ou entropia cruzada de 3,4 para 2,8 nats exige ~10× mais dados/computação — embora pequenos ganhos na loss causem grandes saltos práticos. Como grandes treinos permitem só uma tentativa (quadro Parâmetro vs. Hiperparâmetro, p. 74), extrapolação de escala (Microsoft/OpenAI 2022 transferindo de 40M para 6,7B) tenta prever hiperparâmetros apesar de explosão combinatória (10 hiperparâmetros = 1.024 combinações) e habilidades emergentes (Wei et al., 2022).

Após crescer 3 ordens de grandeza entre 2018 e 2021 (GPT-1 117M → GPT-2 1,5B → GPT-3 175B), a escala enfrenta dois gargalos físicos: (1) Dados de Treino — Villalobos et al. (2024, Figura 2-9) projetam o esgotamento do estoque público de texto humano por volta de 2028; desaprender textos excluídos segue sem solução; a web já acumula saídas de IA (caso do Grok citando política da OpenAI e risco de degradação recursiva de Shumailov et al., 2023); e Longpre et al. (2024) mediram restrição em >28% das fontes críticas e 45% de todo o C4, tornando dados proprietários licenciados (Axel Springer, AP) vantagem estratégica. (2) Eletricidade — data centers consomem ~1–2% da energia global hoje, projetados para 4–20% até 2030 (Patel et al., 2024), limitando o crescimento a <=50× sem nova geração elétrica.

### Princípio: Otimize pela Economia Total do Ciclo de Vida (Sobtreinamento para Inferência + MoE Esparso), Não Só pela Loss Chinchilla
- **Regra:** Ao escolher modelos open-weights, inspecione parâmetros ativos (em MoE), volume de tokens de treino (modelos menores mais recentes sobtreinados superam gigantes antigos) e VRAM mínima em FP16 antes do tamanho nominal.
- **Por que vale:** O Llama 3-8B (15T tokens) supera o Llama 2-70B (2T tokens) por uma fração do custo de serving, e o Mixtral 8x7B executa na velocidade de 12,9B parâmetros ativos carregando capacidade de 46,7B.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Apresenta Llama 3-8B > Llama 2-70B no MMLU, mínimo de 14 GB em FP16 para 7B, números exatos do Mixtral 8x7B (46,7B total, 12,9B ativos), tokens de Llama 1/2/3 (1,4T/2T/15T), RedPajama-v2 (30T = 450M livros = 5.400× Wikipédia) e Tabela 2-5 (pp. 68–70).
- Distingue FLOPs vs. FLOP/s vs. FLOP/s-day (86.400 FLOPs) e faz a conta completa do treino do GPT-3-175B em 256 H100s a 70% de utilização = US$ 4.142.811,43 (pp. 70–71).
- Resume Escala Inversa (Perez et al. 2022; prêmio NYU 99 submissões, 11 terceiros prêmios, 0 primeiro/segundo), Chinchilla (~20 tokens/parâmetro, 400 modelos, Figura 2-8), Sardana et al. (2023) focado em inferência, 3,4→2,8 nats = 10× dados e Parâmetro vs. Hiperparâmetro + extrapolação de escala (pp. 71–75).
- Documenta os dois gargalos de escala: esgotamento de dados públicos (~2028, Figura 2-9, Villalobos et al. 2024; 28%/45% do C4 restritos, Longpre et al. 2024; contaminação web Grok/ChatGPT) e eletricidade (1–2% → 4–20% até 2030, Patel et al. 2024) (pp. 75–77).

**Inferência:**
- Em modelos MoE como o Mixtral 8x7B, o dimensionamento de VRAM ainda precisa comportar todos os 46,7B parâmetros totais (~93,4 GB em FP16), mesmo que a computação por token equivalha a um modelo denso de 12,9B — distinção crítica no orçamento de GPUs.
- À medida que a web pública sofre restrições de rastreamento (45% do C4), logs proprietários de uso corporativo e datasets curados de domínio valorizam-se ano a ano.

*A comparação denso vs. MoE abaixo aplica as regras exatas de parâmetros, parâmetros ativos e memória FP16 de Chip Huyen (p. 68) a uma escolha de hardware auto-hospedado.*

### Exemplo Prático (Criado): Comparando Modelos Densos Sobtreinados vs. MoE Esparsos em Auto-Hospedagem
- **Cenário:** Um time escolhe entre Llama 2-70B (2T tokens), Llama 3-8B (15T tokens) e Mixtral 8x7B (46,7B totais / 12,9B ativos) com orçamento de uma única GPU de 80 GB.
- **Implementação:** Calcule o piso de memória de pesos em FP16 (parâmetros × 2 bytes) e o custo computacional por token pelas regras de Chip Huyen antes de testar acurácia.

```text
Model           | Total Params | Active/Token | FP16 Weight Floor | Fits 1x80GB FP16?
Llama 2-70B     | 70.0B        | 70.0B        | ~140.0 GB         | No (needs >=2x80GB)
Mixtral 8x7B    | 46.7B        | 12.9B (2/8)  |  ~93.4 GB         | No FP16 (needs quant/2 GPUs)
Llama 3-8B      |  8.0B        |  8.0B        |  ~16.0 GB         | Yes! (beats Llama 2-70B on MMLU)
```

- **Resultado:** Identifica de imediato o Llama 3-8B como vencedor em FP16 numa única GPU e evita erro de falta de memória ao não confundir os 12,9B ativos do Mixtral com seus 46,7B em VRAM.

### Como Aplicar
1. Sempre verifique os três números de escala: parâmetros totais/ativos, contagem de tokens de treino e utilização de hardware.
2. Orce a VRAM da GPU pelos parâmetros totais (× bytes/parâmetro + KV cache), enquanto estima velocidade computacional pelos parâmetros ativos.
3. Considere o sobtreinamento para inferência: prefira modelos menores mais novos treinados em 10T–15T+ tokens a gigantes legados subtreinados.
- **Onde usar:** Seleção de modelos open-weights, orçamento de clusters de GPU e avaliação de anúncios de novos modelos.
- **Quando NÃO usar:** Não aplique a regra densa 20:1 de Chinchilla cegamente a modelos MoE esparsos, dados sintéticos ou modelos de alto tráfego em que FLOPs de inferência superam muito os de treino.
- **Verificação:** Estimativas de hardware separam explicitamente VRAM de parâmetros totais da computação de parâmetros ativos e nunca confundem FLOPs com FLOP/s.

### Trade-Offs e Erros Comuns
- **Treino ótimo em computação (Chinchilla) vs. sobtreinamento ótimo para inferência (Llama)?** Chinchilla minimiza a perda por FLOP de treino (D ≈ 20N), enquanto sobtreinar um modelo menor (ex.: 8B em 15T tokens) gasta mais computação inicial para entregar inferência drasticamente mais rápida e barata em milhões de requisições produtivas.
- [Erro comum] Confundir FLOPs (operações totais) com FLOP/s (taxa de pico do hardware), ou assumir 100% de utilização de GPU em vez de 50–70% realistas.
- [Erro comum] Dimensionar VRAM para Mixtral 8x7B usando os 12,9B parâmetros ativos em vez de todos os 46,7B pesos armazenados.

### Links
- [prerequisite] **ai-engineering/finetuning**: O Capítulo 7 estende este piso básico de pesos em FP16 para a matemática exata de memória de treino cobrindo gradientes, ativações, estados do Adam e quantização.
- [prerequisite] **ai-engineering/inference-optimization**: O Capítulo 9 parte de FLOP/s e utilização (MFU/MBU) para diagnosticar gargalos de serving limitados por computação vs. largura de banda de memória.

- **Termos de busca:** parameters MoE Mixtral 8x7B 46.7B 12.9B Llama 3 15T RedPajama 30T FLOPs FLOP/s-day 86400 H100 utilization $4.14M Inverse Scaling Chinchilla 20N Sardana scaling extrapolation hyperparameter transfer Villalobos 2028 Longpre 45% C4 electricity 2030 tokens vs samples sentence Wikipedia book unit model operates on p 69

---

## §2.4 · Alinhamento em Pós-Treinamento: Finetuning Supervisionado (SFT), RLHF, Modelo de Recompensa, DPO e Best-of-N (pp. 78–88)

> **Ideia simples:** O pré-treinamento cria um motor bruto de completação ('fala como uma página web', o Shoggoth indomado). O pós-treinamento usa apenas ~2% da computação total em duas etapas — Finetuning Supervisionado (clonagem de demonstrações de diálogo) e Finetuning de Preferência (RLHF ou DPO) — para alinhar respostas inteiras às expectativas humanas.

O pré-treinamento otimiza a predição em nível de token sobre texto web indiscriminado (~98% da computação no InstructGPT), deixando dois defeitos: (1) o modelo completa frases em vez de conversar (diante de 'Como fazer pizza', pode completar 'para uma família de seis?' em vez de dar a receita) e (2) pode gerar conteúdo tóxico, rude ou errado. O pós-treinamento (~2% da computação) desbloqueia capacidades latentes e muda a otimização do nível do token para a qualidade da resposta inteira em duas etapas (Figura 2-10, ilustrada pelo meme do Shoggoth com carinha sorridente na Figura 2-11; Chip Huyen evita o termo ambíguo 'instruction finetuning').

Etapa 1 — Finetuning Supervisionado (SFT / clonagem de comportamento) treina em pares curados de demonstração (prompt, resposta) cobrindo diversos tipos de pedido (a Figura 2-12 mostra as 10 categorias do InstructGPT: Geração 45,6%, Open QA 12,4%, Brainstorming 11,2%, Chat 8,4%, Reescrita 6,6%, Resumo 4,2%, Classificação 3,5%, Outros 3,5%, Closed QA 2,6% e Extração 1,9%; Tabela 2-6 traz 3 exemplos). Diferente de rotular imagens, demonstrações exigem anotadores qualificados: ~90% dos anotadores do InstructGPT tinham ensino superior e >1/3 mestrado, levando até 30 min/par (a US$ 10/par, 13.000 pares = US$ 130.000 antes de design/QA). Alternativas mais baratas trazem vieses: a LAION mobilizou 13.500 voluntários (10.000 conversas, 161.443 mensagens, 35 idiomas, 461.292 avaliações), mas 90% se identificaram como homens (Köpf et al., 2023), enquanto o Gopher da DeepMind filtrou diálogos web por heurística `[A]: [parágrafo] / [B]: [parágrafo]`.

Etapa 2 — Finetuning de Preferência alinha respostas em temas subjetivos e sensíveis onde humanos divergem (política, excesso de censura vs. dano). O RLHF (usado em GPT-3.5 e Llama 2) funciona em duas subetapas: (a) treinar um Modelo de Recompensa (RM) r_θ(x, y) que atribui pontuação escalar a partir de dados comparativos (x, y_w, y_l) (mais confiáveis que notas pontuais de 1–10; a Tabela 2-7 mostra um par HH-RLHF da Anthropic em que Chip Huyen prefere a resposta 'perdedora', evidenciando subjetividade). Comparar duas respostas leva 3–5 minutos com checagem factual (LMSYS, 2024) e custou US$ 3,50 ao Llama 2 contra US$ 25 para escrever respostas (Thomas Scialom). A interface do InstructGPT (Figura 2-13) coleta notas 1–7, marcações de segurança e rankings múltiplos (A > B > C gera 3 pares) com ~73% de concordância entre anotadores, minimizando -E_x[log(σ(r_θ(x, y_w) - r_θ(x, y_l)))]. (b) Otimizar o modelo SFT com PPO (OpenAI 2017) para maximizar a recompensa. Métodos mais recentes como DPO (Rafailov et al., 2023; adotado no Llama 3) dispensam o ciclo separado de RM+PPO por simplicidade, e o Claude usa RLAIF. Empresas como Stitch Fix e Grab pulam totalmente o RL — usando apenas o Modelo de Recompensa na inferência via Best-of-N.

### Princípio: Trate o Alinhamento como Camada Fina de Preferência (~2% da Computação) e Prefira Comparações Pareadas a Notas Pontuais
- **Regra:** Use dados de comparação pareada (A > B) para treinar modelos de recompensa ou pipelines DPO (e considere Best-of-N só com RM antes de PPO completo), lembrando que o pós-treinamento molda estilo/segurança sem apagar a base pré-treinada.
- **Por que vale:** Rankings pareados custam ~7× menos que redigir respostas completas (US$ 3,50 vs. US$ 25), evitam deriva de escala pontual e permitem que times menores capturem ganhos de alinhamento via DPO ou Best-of-N.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Contrasta pré-treinamento (98% computação, completação em nível de token) vs. pós-treinamento (2% computação, alinhamento da resposta inteira via SFT + RLHF/DPO/RLAIF; Figuras 2-10 e 2-11) (pp. 78–80).
- Detalha dados de demonstração SFT: 10 categorias do InstructGPT (Figura 2-12), 3 exemplos (Tabela 2-6), ~90% graduação / >1/3 mestrado, até 30 min e US$ 10/par (US$ 130 mil por 13 mil pares), viés de 90% homens na LAION e heurística de diálogo do Gopher (pp. 80–83).
- Explica RLHF (GPT-3.5, Llama 2) vs. DPO (Llama 3, Rafailov et al. 2023) vs. RLAIF (Claude), exemplo HH-RLHF (Tabela 2-7), 3–5 min de comparação na LMSYS, custo de US$ 3,50 vs. US$ 25 no Llama 2, interface do InstructGPT (Figura 2-13, 73% concordância, A>B>C → 3 pares), loss exata do RM `-E_x log(σ(r_θ(x, y_w) - r_θ(x, y_l)))`, PPO e Best-of-N só com RM na Stitch Fix e Grab (pp. 83–88).

**Inferência:**
- Como a concordância entre anotadores fica em torno de ~73% mesmo na equipe curada da OpenAI, times de aplicação precisam criar rubricas escritas claras e inspecionar divergências antes de tratar rótulos de preferência como verdade absoluta.
- Times sem infraestrutura de RL/PPO podem capturar grande parte do ganho de alinhamento usando DPO ou Best-of-N em tempo de inferência com um modelo de recompensa leve.

*O guia de escolha de alinhamento abaixo é um blueprint criado originalmente traduzindo as comparações de SFT, DPO, RLHF e Best-of-N (Stitch Fix/Grab) de Chip Huyen.*

### Exemplo Prático (Criado): Escolhendo Entre SFT, DPO, RLHF (PPO) e Best-of-N com Modelo de Recompensa
- **Cenário:** Um SaaS de atendimento quer que seu modelo open-weights siga a empatia da marca e políticas rígidas de reembolso com orçamento de anotação de US$ 15.000.
- **Implementação:** Invista ~US$ 5 mil em 500 demonstrações SFT de alta qualidade para firmar o formato de diálogo e ~US$ 10 mil em ~2.800 comparações pareadas (US$ 3,50 cada, ranqueando 3 respostas por prompt → 3× pares) para rodar DPO — ou treine um RM leve para Best-of-N sem a instabilidade do PPO.

```text
Step 1 (SFT, 500 pairs):     Clone exact refund-policy dialogue format
Step 2 (Rank 3 outputs):     A > B > C -> yields 3 comparison triples (x, y_w, y_l) per annotation
Step 3 (Align):              Option A: DPO (simple, Llama 3 style) | Option B: RM + Best-of-N (Stitch Fix/Grab, zero PPO)
```

- **Resultado:** Maximiza o rendimento de dados de preferência por dólar (~7× mais barato que redigir do zero) evitando a complexidade de PPO.

### Como Aplicar
1. Verifique se o modelo é apenas pré-treinado (completação) ou pós-treinado (SFT + preferência) antes de colocá-lo em fluxos conversacionais.
2. Colete rankings múltiplos de respostas (A > B > C → 3 pares) em vez de notas pontuais ruidosas de 1–10.
3. Audite o perfil demográfico dos anotadores e meça concordância entre rotuladores (buscando >=73%+) para detectar ambiguidade de rubrica ou viés cultural.
- **Onde usar:** Seleção de modelos abertos pós-treinados, planejamento de pipelines de alinhamento e design de interfaces de anotação humana.
- **Quando NÃO usar:** Dispense RLHF/PPO quando DPO, Best-of-N com RM ou guardrails de prompt/RAG já atendem aos seus requisitos de alinhamento com custo muito menor.
- **Verificação:** Todo pipeline próprio de alinhamento acompanha concordância entre anotadores e avalia tanto utilidade quanto variações indesejadas em recusas ou alucinações.

### Trade-Offs e Erros Comuns
- **RLHF (RM + PPO) vs. DPO vs. Best-of-N apenas com RM?** RLHF oferece maior flexibilidade de ajuste (creditado pelo Llama 2 por superar anotadores humanos em escrita), mas é complexo; DPO reduz drasticamente a complexidade (adotado no Llama 3); Best-of-N só com RM evita treino de RL ao custo de maior computação na inferência.
- [Erro comum] Colocar um modelo base apenas pré-treinado direto em um chat e estranhar por que ele gera novas perguntas em vez de responder.
- [Erro comum] Usar voluntários não representativos (ex.: 90% de um único perfil demográfico) esperando alinhamento imparcial de preferência humana global.

### Links
- [extends] **ai-engineering/evaluation-methodology**: O Capítulo 3 estende dados de comparação pareada e julgamento por modelo de recompensa diretamente para AI-as-a-Judge e avaliação comparativa Elo/Bradley-Terry.
- [prerequisite] **ai-engineering/dataset-engineering**: O Capítulo 8 detalha como sintetizar e curar datasets de SFT e preferência em escala sem explodir o orçamento de anotação humana.

- **Termos de busca:** post-training SFT behavior cloning demonstration data InstructGPT 98% 2% Shoggoth LAION 90% male Gopher preference finetuning RLHF PPO DPO Llama 3 RLAIF reward model comparison data HH-RLHF $3.50 $25 73% agreement sigmoid loss Stitch Fix Grab Best of N

---

## §2.5 · Estratégias de Amostragem (Temperatura, Top-k, Top-p, Min-p), Computação em Tempo de Teste e Saídas Estruturadas (pp. 88–104)

> **Ideia simples:** Amostragem — como um modelo escolhe tokens a partir do vetor de logits — é uma das alavancas mais subestimadas da engenharia de IA. Ajustar temperatura, top-k, top-p, condições de parada, computação em tempo de teste (Best-of-N, verificadores, autoconsistência) e restrições de saída estruturada (pós-processamento defensivo, mascaramento de logits ou cabeça classificadora) pode elevar drasticamente qualidade e confiabilidade de formato com pouco esforço.

Em cada passo, um modelo de linguagem produz um vetor de logits de tamanho |V| (números reais que podem ser negativos e não somam 1, Figura 2-15), convertidos em probabilidades via softmax: p_i = exp(x_i) / Σ_j exp(x_j) (Figura 2-14). A amostragem gulosa (argmax) funciona para classificação, mas gera texto repetitivo. Controles de amostragem moldam essa distribuição: (1) Temperatura divide os logits por T antes do softmax (x_i / T). Para logits [1, 2], T=1 dá [0,27, 0,73]; T=0,5 concentra em [0,12, 0,88]; T→0 converge para argmax (T=0 em APIs pula a divisão e usa argmax); T maior achata probabilidades aumentando criatividade com risco de incoerência (faixa típica 0–2; T=0,7 é padrão criativo comum, Figura 2-16). APIs expõem probabilidades em escala logarítmica (logprobs, Figura 2-17) para evitar underflow em vocabulários de 100K+ (OpenAI limita aos top 20; Anthropic oculta por segurança). (2) Top-k filtra os k maiores logits (k = 50–500) ANTES do softmax, cortando a computação de duas passagens no vocabulário inteiro. (3) Top-p (nucleus sampling, típico 0,9–0,95) soma probabilidades ordenadas até atingir p — na Figura 2-18 (yes 60%, maybe 31%, no 8%), top-p=0,90 retém {yes, maybe} (91%), enquanto top-p=0,99 inclui {no} (99%). (4) Min-p define probabilidade mínima por token. (5) Condições de parada (max_tokens ou stop tokens) controlam custo/latência, mas cortes precoces quebram chaves de fechamento em JSON.

Computação em Tempo de Teste escala recursos na inferência gerando múltiplas saídas completas por consulta (Best-of-N, beam search, temperaturas variadas; 2 saídas ≈ 2× custo, podendo reusar prefill). Métodos de seleção incluem: (a) Logprob médio — divide a soma negativa dos logprobs pelo comprimento para não favorecer saídas curtas (usado em `best_of` da OpenAI). (b) Modelos de recompensa / verificadores — Stitch Fix, Grab, Nextdoor (2023) e o verificador matemático da OpenAI (Cobbe et al., 2021), equivalente a aumentar o modelo em ~30× (100M + verificador ≈ 3B). A DeepMind (Snell et al., 2024) confirmou que escalar test-time compute pode superar escalar parâmetros. A OpenAI (2021, Figura 2-19) viu pico em N=400 (~39,6%) seguido de queda por enganar o verificador, enquanto 'Monkey Business' (Stanford, 2024) viu ganho log-linear até N=10.000. (c) Heurísticas e corrida paralela contra latência (a TIFIN dispara múltiplos CoTs em paralelo e retorna o primeiro válido). (d) Autoconsistência / voto majoritário (Wang et al., 2023; Gemini CoT@32) ou retentativas (3× resolveu OCR de rótulos com 50% de falha).

Saídas estruturadas são vitais para (1) parsing semântico (Text-to-SQL, Text-to-Regex com GPT-4o p. 100, classificação fechada) e (2) consumo por sistemas downstream e ferramentas de agentes (JSON/YAML). Ferramentas incluem guidance, outlines, instructor e llama.cpp (Figura 2-20 mostra `select` e `gen(regex='\d+')`); o modo JSON da OpenAI garante sintaxe válida, mas não conteúdo nem proteção contra truncamento. Chip Huyen organiza cinco camadas, de 'curativos' a 'tratamento intensivo': (1) Prompting (+ validação opcional por AI judge, dobrando chamadas); (2) Pós-processamento (corrigir erros recorrentes — o parser defensivo de YAML do LinkedIn elevou acertos de 90% para 99,99%, escolhendo YAML por consumir menos tokens de saída que JSON); (3) Test-Time Compute (gerar até passar na validação); (4) Amostragem Restrita (mascaramento de logits guiado por gramática antes do softmax, Figura 2-21 — garante sintaxe, mas exige gramática por formato e adiciona latência); e (5) Finetuning (mais geral, ou acoplar uma Cabeça Classificadora fixa / transferência baseada em features, Figura 2-22).

### Princípio: Ajuste Amostragem e Camadas Defensivas de Saída Estruturada Antes de Culpar o Modelo
- **Regra:** Alinhe temperatura/top-p ao determinismo da tarefa, combine pós-processamento defensivo barato (ou YAML) com amostragem restrita por gramática em esquemas críticos e use Best-of-N / autoconsistência onde verificar é barato.
- **Por que vale:** Controles baratos em tempo de geração (T=0, parsing defensivo de YAML de 90%→99,99%, 3× retentativas ou verificadores equivalentes a 30× mais parâmetros) entregam confiabilidade imediata sem retreinar.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Apresenta logits, softmax (`exp(x_i)/Σ exp(x_j)`), temperatura (`x_i/T`, logits [1,2] → T=1 [0,27, 0,73], T=0,5 [0,12, 0,88], T=0 argmax, T=0,7 criativo), proteção contra underflow em logprobs e limites de API (OpenAI 20, Anthropic 0), top-k (50–500), top-p (0,9–0,95, Figura 2-18), min-p e riscos de truncamento por parada precoce (pp. 88–95, Figuras 2-14 a 2-18).
- Detalha Test-Time Compute: Best-of-N, beam search, logprob médio (`best_of`), ganho de 30× com verificador (Cobbe et al., 2021: 100M ≈ 3B), Snell et al. (2024), pico da OpenAI em N=400 (Figura 2-19) vs. Stanford Monkey Business até 10.000, corrida paralela CoT na TIFIN, autoconsistência (Wang et al., 2023) e 3× retentativas em OCR (pp. 96–99).
- Mapeia 5 abordagens de saída estruturada: Prompting, Pós-processamento (parser YAML defensivo do LinkedIn 90%→99,99% e menos tokens que JSON), Test-Time Compute, Amostragem Restrita (guidance/outlines/instructor/llama.cpp, Figuras 2-20 e 2-21, latência de gramática) e Finetuning + Cabeça Classificadora (Figura 2-22) (pp. 99–104).

**Inferência:**
- Quando cobrança por tokens de saída ou latência de decode domina os custos, trocar saídas estruturadas de JSON para YAML (com parser defensivo) reduz tokens de saída e eleva a taxa de parsing válido.
- Sempre monitore `finish_reason == 'length'` junto ao modo JSON para que respostas truncadas disparem retentativa ou orçamento maior em vez de falhas silenciosas de parser.

*A escada de saída estruturada abaixo operacionaliza as cinco técnicas de saída estruturada de Chip Huyen (pp. 101–104) em um serviço produtivo de extração JSON / Text-to-SQL.*

### Exemplo Prático (Criado): Elevando Validade de Extração de 88% para 99,9%+ com Amostragem e Pós-Processamento
- **Cenário:** Um serviço de extração de faturas usando LLM com T=0,7 devolve JSON inválido em 12% das notas, quebrando a ingestão no ERP.
- **Implementação:** Reduza a temperatura para 0,0, ajuste max_tokens acima do P99 das faturas (evitando truncamento de chaves), adicione parser defensivo + validador de esquema (padrão LinkedIn) e ative amostragem restrita por gramática (outlines/JSON schema) ou 1 retentativa em caso inválido.

```text
Baseline (T=0.7, raw JSON):       88.0% valid
+ T=0.0 & safe max_tokens guard:  95.4% valid (zero mid-object truncation)
+ Defensive parser (strip fences/fix trailing comma): 99.4% valid
+ Grammar logit-masking (outlines) + schema check:    99.98% valid (0 ERP crashes)
```

- **Resultado:** Elimina falhas de parser no ERP downstream sem gastar meses fazendo finetuning de um modelo próprio.

### Como Aplicar
1. Defina T=0 (ou T <= 0,2) para extração, classificação e chamadas de ferramentas; reserve T ≈ 0,7 com top-p 0,9–0,95 para escrita criativa.
2. Verifique `finish_reason` contra parada precoce antes de culpar a sintaxe do modelo.
3. Aplique camadas baratas de saída estruturada primeiro (prompt claro + parser defensivo + YAML quando menos verboso) antes de adicionar latência de gramática ou finetuning.
4. Reserve Test-Time Compute (autoconsistência / Best-of-N com verificador) para tarefas de alto valor onde o custo extra de inferência se paga em acurácia.
- **Onde usar:** Toda integração de API de LLM, interface de chamadas de ferramentas de agentes, parser semântico e pipeline de matemática/raciocínio.
- **Quando NÃO usar:** Não amostre N=400+ respostas em apps sensíveis a latência — o custo e o risco de enganar o verificador explodem além de N moderado.
- **Verificação:** Parâmetros de amostragem (T, top_p, max_tokens, stop) ficam fixados explicitamente em código/configuração e saídas estruturadas passam por parser automatizado.

### Trade-Offs e Erros Comuns
- **Amostragem Top-k vs. Top-p (Nucleus)?** Top-k reduz a computação do softmax podando logits antes da exponenciação, mas fixa a quantidade de candidatos sem olhar o contexto; top-p encolhe ou expande dinamicamente o conjunto conforme a entropia do prompt, elevando a adequação contextual sem economizar FLOPs do softmax.
- **Amostragem restrita vs. Finetuning para saídas estruturadas?** Amostragem restrita garante conformidade sintática via mascaramento de logits sem retreinar, mas exige gramáticas por formato e adiciona latência; finetuning generaliza para qualquer esquema (e uma cabeça classificadora garante classes fechadas) com maior custo de dados e treino.
- [Erro comum] Confiar apenas no modo JSON da OpenAI achando que ele valida os campos do esquema ou protege contra truncamento por max_tokens.
- [Erro comum] Selecionar a melhor saída em Best-of-N usando soma bruta de logprobs sem normalizar pelo comprimento, enviesando sistematicamente para respostas curtas.

### Links
- [extends] **ai-engineering/prompt-engineering**: O Capítulo 5 aprofunda os controles de amostragem com instruções explícitas de formato e prompts chain-of-thought combinados com temperatura e test-time compute.
- [complements] **deep-learning-python-3e/ch16-text-generation**: Faz par direto com o código de amostragem por temperatura e top-k/top-p em Keras no Capítulo 16 do DLWP3.

- **Termos de busca:** sampling greedy logits softmax temperature 0.7 argmax logprobs underflow top-k top-p nucleus min-p stopping condition test time compute Best of N beam search average logprob Cobbe 30x verifier N=400 Monkey Business TIFIN self-consistency structured outputs guidance outlines instructor YAML LinkedIn 99.99% constrained sampling logit masking classifier head

---

## §2.6 · A Natureza Probabilística da IA: Inconsistência, Autodelírio / Alucinações em Bola de Neve e Descompasso de Conhecimento no SFT (pp. 105–112)

> **Ideia simples:** A amostragem probabilística é uma faca de dois gumes: alimenta a criatividade, mas torna inconsistência e alucinação intrínsecas ('as chances são baixas, mas nunca zero'). Alucinações nascem de dois mecanismos complementares — autodelírio/bola de neve na geração autorregressiva e descompasso de conhecimento quando o SFT força o modelo a imitar fatos que não possui.

Como foundation models amostram de distribuições que agregam opiniões humanas da web, qualquer afirmação com probabilidade não nula pode ser emitida — ótimo para criatividade, perigoso para software factual. Na auditoria de Chip Huyen em dez/2023 de 3 meses de chamados de suporte de uma empresa de IA, 20% (1/5) tratavam de inconsistência; em painel de jul/2023 com Drew Houston (CEO do Dropbox) e Harrison Chase (CEO da LangChain), todos concordaram que alucinação é o principal bloqueio corporativo. A inconsistência aparece em dois cenários: (1) Mesma entrada → saídas diferentes (Figura 2-23: mesmo prompt de correção no ChatGPT dá 3/5 e depois 5/5) — mitigada por cache e fixação de temperatura, top-p, top-k e `seed`, embora nem isso garanta 100% de determinismo entre hardwares/GPUs diferentes; e (2) Pequena mudança na entrada (como uma letra maiúscula) → saída radicalmente diferente — exige prompts robustos (Cap. 5) e memória/contexto (Cap. 6).

Alucinação — geração sem base factual, tristemente célebre na multa aplicada a um escritório de advocacia em jun/2023 por petição com precedentes inventados pelo ChatGPT — antecede os LLMs (Goyal et al. 2016; Lee 2018; Nie 2019; Zhou 2020) e não decorre só da aleatoriedade da amostragem. Chip Huyen sintetiza duas hipóteses complementares: (1) Autodelírio / Alucinações em Bola de Neve (causa na autossupervisão) — Ortega et al. (DeepMind, 2021) mostraram que modelos autorregressivos não diferenciam fatos fornecidos pelo usuário ('observações') de tokens que eles mesmos acabaram de gerar ('ações'). Quando o LLaVA-v1.5-7B escreve erroneamente 'O produto é uma garrafa de leite' sobre um frasco de xampu (Figura 2-24), trata esse token como fato e inventa 9 ingredientes lácteos. Zhang et al. (2023) chamaram isso de alucinação em bola de neve (Figura 2-25): após afirmar erroneamente que '9677 não é primo', o GPT-4 fabrica '9677 = 13 × 745' (que na verdade é 9685), mas numa sessão limpa responde corretamente 'Não' para '9677 é divisível por 13?'. Mitigações incluem RL separando observações de ações e sinais factuais/contrafactuais.

(2) Descompasso de Conhecimento Interno (causa na supervisão/SFT) — proposta por Leo Gao (OpenAI) e reforçada por John Schulman (cofundador da OpenAI, UC Berkeley abr/2023). Quando o SFT treina o modelo a imitar respostas de anotadores baseadas em conhecimentos que o modelo não tem nos pesos, ensina o modelo a confabular em vez de admitir desconhecimento. Partindo da hipótese de que LLMs parcialmente 'sabem o que sabem', Schulman propôs verificação por fontes recuperadas e funções de recompensa em RL que punam duramente invenções. Contudo, o efeito do alinhamento é sutil: embora RLHF possa reduzir alucinações, o paper do InstructGPT (Ouyang et al., 2022, Figura 2-26) mostrou empiricamente que RLHF + SFT (InstructGPT) teve MAIS alucinações na distribuição de API (0,172) do que SFT puro (0,078; GPT base 0,414), ainda que tenha melhorado TruthfulQA (0,413 vs. 0,206), RealToxicity (0,196 vs. 0,199) e Adequação como Assistente (0,902 vs. 0,880). Na aplicação, instruir 'Diga que não sabe se não tiver certeza', pedir concisão (menos tokens = menor chance de inventar) e ancorar em RAG (Cap. 6) reduzem alucinações.

### Princípio: Isole Contextos Limpos de Verificação para Quebrar Alucinações em Bola de Neve e Ancore Fatos Externamente
- **Regra:** Nunca peça ao modelo para verificar a própria afirmação dentro do mesmo turno contaminado (autodelírio em bola de neve); verifique afirmações críticas em uma passagem limpa separada ou contra fontes recuperadas, mantenha respostas concisas e fixe caches/seeds para repetibilidade.
- **Por que vale:** Modelos que fabricam '9677 = 13 × 745' no meio do turno detectam o mesmo erro facilmente em uma sessão limpa (Figura 2-25), e saídas mais curtas e ancoradas reduzem matematicamente a chance de deriva factual.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Relata que 1/5 (20%) de 3 meses de chamados de suporte em IA envolviam inconsistência e cita consenso do painel com Drew Houston e Harrison Chase de que alucinação é o principal bloqueio corporativo (p. 105 n. 37).
- Distingue dois cenários de inconsistência, mostra o ChatGPT dando 3/5 e 5/5 à mesma redação (Figura 2-23) e explica por que cache + T/top-p/top-k/seed ainda não garantem 100% de determinismo entre hardwares diferentes (pp. 106–107).
- Cita o escritório de advocacia multado em jun/2023 e artigos pré-LLM sobre alucinação (Goyal 2016, Lee 2018, Nie 2019, Zhou 2020) (p. 107).
- Detalha a Hipótese 1: Autodelírio (Ortega et al. DeepMind 2021; LLaVA-v1.5-7B xampu→leite Figura 2-24) e Alucinações em Bola de Neve (Zhang et al. 2023; 9677 = 13×745 vs. sessão limpa 'Não', Figura 2-25) (pp. 108–109).
- Detalha a Hipótese 2: Descompasso de conhecimento interno no SFT (Leo Gao, John Schulman abr/2023), números exatos da Figura 2-26 do InstructGPT (Alucinações: GPT 0,414, SFT 0,078, InstructGPT 0,172; TruthfulQA 0,413; RealToxicity 0,196; Adequação 0,902) e mitigações por concisão e permissão para dizer 'não sei' (pp. 109–111).

**Inferência:**
- Como diferenças de ponto flutuante entre hardwares quebram o determinismo estrito mesmo com T=0 + seed fixa, aplicações que exigem repetibilidade exata (ex.: pontuação jurídica/financeira) devem usar cache na aplicação em vez de confiar só na amostragem.
- Separar a geração de afirmações de uma verificação independente sem estado combate diretamente o mecanismo de autodelírio de Ortega/Zhang e antecipa o pipeline SAFE do Capítulo 4.

*O padrão anti-bola-de-neve em duas passagens abaixo é um fluxo criado originalmente aplicando o achado de sessão limpa da Figura 2-25 de Zhang et al. a um sistema de Q&A de conformidade.*

### Exemplo Prático (Criado): Quebrando Alucinações em Bola de Neve com Verificação em Contexto Limpo e Cache
- **Cenário:** Um assistente jurídico ocasionalmente inventa jurisprudências e depois defende essas citações falsas quando perguntado 'Tem certeza?' na mesma conversa.
- **Implementação:** Fixe T=0 + cache exato para repetibilidade, instrua respostas concisas apenas com fontes citadas e saída explícita 'Não sei', e verifique cada citação extraída em uma passagem limpa sem histórico contra os documentos recuperados.

```text
Pass 1 (Generate, T=0, concise + 'say I don't know'):  Draft answer + cited claim list
Pass 2 (Fresh Stateless Session — breaks snowballing): Verify each claim strictly against retrieved PDF chunks
Cache Layer (exact normalized prompt hash):            Guarantees 100% consistent repeat scores across GPUs
```

- **Resultado:** Impede que o modelo reforce seus próprios tokens errados e elimina variações desconcertantes de 3/5 vs. 5/5 em consultas repetidas.

### Como Aplicar
1. Faça cache de consultas idênticas na camada da aplicação sempre que repetibilidade estrita importar — não confie só em T=0 e `seed` em frotas heterogêneas de GPU.
2. Dê ao modelo uma saída explícita 'Não tenho certeza / não sei' e limite a verbosidade para reduzir oportunidades de fabricação.
3. Execute verificação factual em um contexto novo e independente (ou via recuperação externa/ferramentas) em vez de perguntar 'Tem certeza?' no mesmo turno.
- **Onde usar:** Aplicações críticas jurídicas, médicas, financeiras e de avaliação onde inconsistência ou invenção destroem a confiança do usuário.
- **Quando NÃO usar:** Não aplique cache agressivo nem trave T=0 em brainstorming criativo, ficção ou ideação de anúncios onde a diversidade probabilística é o valor central do produto.
- **Verificação:** A variância em consultas repetidas é controlada por cache/amostragem e afirmações factuais passam por verificação sem estado ou ancorada em fontes recuperadas.

### Trade-Offs e Erros Comuns
- **SFT puro vs. SFT + RLHF (InstructGPT) em alucinações vs. utilidade geral?** Como a Figura 2-26 comprova, o RLHF elevou bastante TruthfulQA (0,413 vs. 0,206) e adequação geral (0,902 vs. 0,880), mas aumentou alucinações na API (0,172 vs. 0,078) — mostrando que alinhamento otimiza objetivos concorrentes que precisam ser medidos separadamente.
- [Erro comum] Assumir que T=0 + seed fixa garantem 100% de determinismo em infraestruturas heterogêneas de GPU na nuvem.
- [Erro comum] Pedir ao modelo para checar a própria resposta no mesmo contexto de prompt, alimentando o autodelírio em bola de neve.

### Links
- [prerequisite] **ai-engineering/evaluate-ai-systems**: O Capítulo 4 transforma este entendimento das causas de alucinação em métodos concretos de detecção (SAFE, SelfCheckGPT, NLI, TruthfulQA).
- [extends] **ai-engineering/ai-architecture-user-feedback**: O Capítulo 10 implementa camadas de cache exato e semântico e guardrails de saída para conter a inconsistência probabilística em produção.

- **Termos de busca:** probabilistic deterministic inconsistency same input different outputs 3/5 5/5 seed hardware non-determinism hallucination law firm self-delusion Ortega DeepMind LLaVA shampoo milk snowballing Zhang 9677 prime 13x745 Leo Gao John Schulman SFT knowledge mismatch InstructGPT 0.078 0.172 TruthfulQA

---

## Todas as 26 Figuras Inspecionadas (Redesenhos Originais)

### Figure 2-1 (p. 53, PDF 77) — Acurácia MMLU 3-Shot do GPT-4 Entre Idiomas
- **O que mostra:** Comparação horizontal da acurácia MMLU 3-shot do GPT-4 entre idiomas (traduzidos via Azure AI Translator): inglês lidera com 85,5%, idiomas europeus ficam em 82–84%, idiomas do leste asiático/Oriente Médio em 77–80% e idiomas sul-asiáticos sub-representados caem para punjabi 71,4%, marata 66,7% e télugo 62,0% — frente a GPT-3.5 inglês (70,1%) e chute aleatório (25,0%).
- **Como ler:** Leia de cima para baixo do idioma mais representado (inglês, verde) ao menos representado (télugo, vermelho) e compare idiomas de baixos recursos com a linha de base roxa do GPT-3.5 em inglês.
- **Insight:** Os piores idiomas do GPT-4 no MMLU (télugo, marata, punjabi) espelham diretamente os idiomas mais sub-representados no Common Crawl (Tabela 2-2).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-1.svg

```text
GPT-4 MMLU: English 85.5% > Italian/Spanish ~84% > Mandarin/Arabic ~80% > Punjabi 71.4% > Marathi 66.7% > Telugu 62.0% (Random 25%)
```

### Figure 2-2 (p. 54, PDF 78) — Taxa de Acerto Matemático do GPT-4 Entre Idiomas (Project Euler)
- **O que mostra:** Barras horizontais empilhadas de % Acerto vs. % Falha em 16 idiomas em seis problemas do Project Euler (#205, #206, #357, #493, #500, #686; Yennie Jun): inglês lidera (~37%), seguido por árabe (~33%), espanhol/português/coreano/alemão/chinês tradicional (~30%), caindo até armênio (~13%), farsi (~10%) e 0% (0/6) em birmanês e amárico.
- **Como ler:** Compare o comprimento do segmento azul de acerto à esquerda entre idiomas; note a queda de >3× do inglês para armênio/farsi e falha total em birmanês e amárico.
- **Insight:** Mesmo raciocínio matemático independente de idioma degrada fortemente quando consultado em idiomas sub-representados por disparidades de pré-treino e tokenização.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-2.svg

```text
Euler Pass Rate: English ~37% > Arabic ~33% > ES/PT/KO/DE ~30% > Armenian ~13% > Farsi ~10% > Burmese 0% / Amharic 0%
```

### Figure 2-3 (p. 56, PDF 80) — Distribuição de Domínios no Dataset C4 (Washington Post, 2023)
- **O que mostra:** Exibe a participação exata das 11 principais categorias web no corpus C4 do Google: Negócios e Indústria (16,0%), Tecnologia (15,0%), Notícias e Mídia (13,0%), Artes e Entretenimento (11,0%), Ciência e Saúde (9,0%), Hobbies e Lazer (8,0%), Empregos e Educação (7,0%), Casa e Jardim (6,0%), Viagens (6,0%), Comunidade (5,0%) e Direito e Governo (4,0%).
- **Como ler:** Leia de cima para baixo por fatia de domínio e observe a ressalva inferior: o gráfico exibe apenas categorias web presentes, ocultando domínios especializados ausentes na web.
- **Insight:** Modelos generalistas brilham em tecnologia, negócios e mídia porque corpora web são densos nesses temas, enquanto modalidades privadas ou científicas exigem datasets específicos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-3.svg

```text
C4 Domains: Business 16% | Tech 15% | News 13% | Arts 11% | Sci/Health 9% | Hobbies 8% | Jobs 7% | Home 6% | Travel 6% | Community 5% | Law 4%
```

### Figure 2-4 (p. 59, PDF 83) — Arquitetura Seq2seq (RNN) vs. Transformer (Atenção)
- **O que mostra:** O painel superior mostra um encoder seq2seq baseado em RNN comprimindo 'How are you ?' sequencialmente em um único estado oculto final que gera '¿ Como estas ?'; o painel inferior mostra o Transformer processando todos os tokens de entrada em paralelo e permitindo que cada token de saída dê atenção direta aos tokens relevantes.
- **Como ler:** Compare o gargalo vermelho ('Final hidden state') no painel superior com a pilha paralela de entrada e as setas diretas de atenção no painel inferior.
- **Insight:** Transformers eliminam tanto o gargalo de compressão em um único estado oculto quanto o processamento sequencial da entrada — criando a divisão Prefill paralelo vs. Decode sequencial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-4.svg

```text
Seq2seq RNN:  How -> are -> you -> ? -> [1 Final Hidden State] -> ¿ -> Como -> estas -> ?
Transformer:  [How, are, you, ?] (parallel prefill) --(direct attention arrows)--> ¿, Como, estas, ?
```

### Figure 2-5 (p. 61, PDF 85) — Mecanismo de Atenção Transformer em Ação (Vaswani et al., 2017)
- **O que mostra:** O painel esquerdo traz a pilha de Atenção de Produto Escalar Escalonado de Vaswani et al. (MatMul Q·K^T → Scale ÷√d → Mask → SoftMax → MatMul ×V); o painel direito rastreia como o vetor Query Q_t faz produto escalar com as Keys anteriores (K_1..K_{t-1} de 'How are you ? ¿') para ponderar Values (V_1..V_{t-1}) e gerar 'Como'.
- **Como ler:** Leia a pilha vertical à esquerda de baixo para cima e acompanhe à direita dos tokens anteriores → matrizes K/V → produto Q_t·K → soma ponderada com V → próximo token previsto.
- **Insight:** Cada token anterior exige seu próprio vetor Key e Value armazenado — explicando por que contextos mais longos fazem a memória do KV cache crescer diretamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-5.svg

```text
Q, K -> MatMul(Q*K^T) -> Scale(/sqrt(d)) -> Mask -> SoftMax -> * V -> Output Projection -> Next token 'Como'
```

### Figure 2-6 (p. 64, PDF 88) — Composição de Pesos de um Modelo Transformer
- **O que mostra:** Visualiza todas as matrizes de parâmetros de um transformer: Entrada → Embedding (V × d_model) + Embedding Posicional (C × d_model) → N × Bloco Transformer [Atenção (Q, K, V, O cada d_model × d_model) + MLP (FF1 d_model × d_ff, FF2 d_ff × d_model)] → Camada de Saída/Unembedding (d_model × V).
- **Como ler:** Siga da esquerda para a direita da Entrada à Saída e consulte na legenda inferior as dimensões exatas de cada matriz pareadas à Tabela 2-4 do Llama 2/3.
- **Insight:** O tamanho do modelo é determinado por blocos N, dimensão oculta d_model, dimensão feedforward d_ff e vocabulário V — já o tamanho do contexto expande memória KV em execução, não parâmetros.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-6.svg

```text
Input -> [Emb V*d + Pos C*d] -> N x [Attn(Q,K,V,O: d*d) + MLP(FF1: d*d_ff, FF2: d_ff*d)] -> [Unemb d*V] -> Output
```

### Figure 2-7 (p. 67, PDF 91) — Camadas Transformer, Mamba (SSM) e Híbrido Jamba
- **O que mostra:** O painel esquerdo mostra um bloco Jamba de 8 camadas intercalando 7 camadas Mamba/Mamba-MoE com 1 camada de Atenção Transformer (52B totais / 12B ativos cabendo em 1 GPU de 80 GB com contexto de 256K); o painel direito detalha a estrutura interna RMSNorm + residual dos 4 tipos de camada.
- **Como ler:** Leia a pilha Jamba de baixo para cima para ver o ritmo 7:1 de Mamba para Atenção e camadas MoE alternadas, depois compare os 4 cartões de camada à direita.
- **Insight:** Arquiteturas híbridas combinam eficiência linear de SSMs em contexto longo com camadas esparsas de atenção para recuperação global exata e KV cache compacto.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-7.svg

```text
Jamba Block (8 layers, bottom->top): Mamba -> Mamba-MoE -> Mamba -> Mamba-MoE -> Transformer -> Mamba-MoE -> Mamba -> Mamba-MoE
```

### Figure 2-8 (p. 73, PDF 97) — Leis de Escala Ótimas em Computação — Chinchilla (DeepMind, 2022)
- **O que mostra:** Visualização em três painéis do estudo de 400 modelos da DeepMind: (1) curvas IsoFLOP em U da perda por número de parâmetros para orçamentos fixos de FLOPs, (2) parâmetros ótimos N* vs. FLOPs (destacando 63B) e (3) tokens ótimos D* vs. FLOPs (destacando 1,4T).
- **Como ler:** Localize o mínimo de cada curva em U no Painel 1 e observe nos Painéis 2 e 3 como N* e D* crescem em lei de potência na razão ~1:20.
- **Insight:** No pré-treinamento denso ótimo em computação, parâmetros e tokens devem escalar igualmente (~20 tokens por parâmetro), fazendo o Chinchilla 70B superar o Gopher 280B.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-8.svg

```text
[1. IsoFLOP Loss U-curves] | [2. Optimal N* vs FLOPs -> 63B] | [3. Optimal D* vs FLOPs -> 1.4T]  (Rule: D ≈ 20N)
```

### Figure 2-9 (p. 76, PDF 100) — Projeção de Tamanho de Datasets de Treino vs. Estoque Público de Dados (Villalobos et al., 2024)
- **O que mostra:** Projeção em escala logarítmica (10^11 a 10^15 tokens, 2020–2034) cruzando modelos históricos (GPT-3, PaLM, Falcon-180B, DBRX, Llama 3) e sua curva íngreme contra o estoque público humano de texto, atingindo utilização plena mediana por volta de 2028.
- **Como ler:** Acompanhe a curva azul de tamanho de datasets subindo até cruzar a faixa verde do estoque de dados humanos nos marcadores verticais de utilização plena (~2028).
- **Insight:** O texto público da internet é um gargalo finito de escala — tornando dados proprietários licenciados e engenharia criteriosa de dados sintéticos vantagens decisivas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-9.svg

```text
2020 GPT-3 (3e11) -> 2024 Llama 3 (1.5e13) -> ~2028 crosses public human text stock (~1e14-1e15 tokens)
```

### Figure 2-10 (p. 79, PDF 103) — Fluxo Completo de Treinamento (Pré-Treinamento, SFT e RLHF)
- **O que mostra:** Pipeline em três estágios da esquerda para a direita: (1) Dados web de baixa qualidade → Pré-treinamento autossupervisionado (~98% computação) → Modelo pré-treinado; (2) Demonstrações de alta qualidade → SFT → Modelo SFT de diálogo; (3) Caixa RLHF combinando Dados comparativos → Modelo de Recompensa + Prompts → RL (PPO) → Modelo final alinhado.
- **Como ler:** Leia da esquerda para a direita nas três colunas dado→modelo, observando como o modelo SFT alimenta tanto o Modelo de Recompensa quanto a otimização final por RL.
- **Insight:** Verificar quais etapas de pós-treinamento um modelo recebeu indica imediatamente se ele age como motor bruto de completação ou assistente alinhado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-10.svg

```text
[Internet Data -> Pretrain -> Base] -> [Demo Data -> SFT -> SFT Model] -> [Comparisons -> RM] + [Prompts -> PPO] -> [Final Model]
```

### Figure 2-11 (p. 80, PDF 104) — A Metáfora de Alinhamento do Shoggoth com Carinha Sorridente
- **O que mostra:** Representação concêntrica em três camadas do famoso meme do Shoggoth: vasto substrato indomado do pré-treinamento (98% da computação) envolvido pela camada conversacional de SFT e coberto por uma fina máscara 'sorridente' de RLHF/DPO.
- **Como ler:** Leia do contêiner tracejado externo de pré-treinamento para dentro até a fina camada verde de polimento RLHF.
- **Insight:** Como o pós-treinamento representa apenas um polimento fino de ~2% sobre pesos pré-treinados brutos, prompts adversariais ou casos extremos ainda podem expor comportamentos indomados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-11.svg

```text
[ Pre-training Substrate (98%) -> [ SFT Dialogue Layer -> [ RLHF/DPO Smiley Mask (~2%) ] ] ]
```

### Figure 2-12 (p. 81, PDF 105) — Distribuição dos Prompts de Demonstração SFT do InstructGPT
- **O que mostra:** Distribuição percentual exata das 10 categorias de tarefas usadas pela OpenAI no SFT do InstructGPT: Geração (45,6%), Open QA (12,4%), Brainstorming (11,2%), Chat (8,4%), Reescrita (6,6%), Resumo (4,2%), Classificação (3,5%), Outros (3,5%), Closed QA (2,6%) e Extração (1,9%).
- **Como ler:** Percorra de cima para baixo ordenado por fatia: Geração aberta responde sozinha por quase metade (45,6%) de todas as demonstrações SFT.
- **Insight:** A mistura de dados de SFT dita diretamente quais tipos de pedido o modelo pós-treinado executa bem de fábrica — se uma categoria (como extração com 1,9%) é escassa, será preciso prompt ou finetuning dedicado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-12.svg

```text
Generation 45.6% | Open QA 12.4% | Brainstorming 11.2% | Chat 8.4% | Rewrite 6.6% | Summ 4.2% | Classif 3.5% | Other 3.5% | Closed QA 2.6% | Extract 1.9%
```

### Figure 2-13 (p. 86, PDF 110) — Interface de Anotação de Dados Comparativos do InstructGPT
- **O que mostra:** Interface de anotação em duas partes: (a) nota 1–7 por saída e caixas binárias de segurança/qualidade e (b) ranking drag-and-drop de múltiplas saídas (Rank 1 melhor → Rank 5 pior) convertendo A > B > C em 3 pares de treino (A>B, A>C, B>C) com ~73% de concordância entre anotadores.
- **Como ler:** Inspecione o painel (a) para metadados diagnósticos registrados e o painel (b) para o sinal real de ranking consumido pela função objetivo do Modelo de Recompensa.
- **Insight:** Ranquear k saídas simultaneamente multiplica pares comparativos combinatoriamente (C(k,2)) custando ~US$ 3,50 por comparação contra US$ 25 para redigir respostas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-13.svg

```text
(a) Score 1..7 + Safety Yes/No flags (diagnostic) | (b) Rank A > B > C -> 3 RM pairs (A>B, A>C, B>C; ~73% agreement)
```

### Figure 2-14 (p. 89, PDF 113) — Distribuição de Probabilidades do Próximo Token sobre o Vocabulário
- **O que mostra:** Ilustra o modelo atribuindo probabilidade a cada token do vocabulário dado 'What's your favorite color?' — com 'green' em 50%, 'red' em 30%, 'the' em 0,2% e 'a' em 0,1%.
- **Como ler:** Siga o prompt à esquerda ramificando-se nos tokens do vocabulário à direita: greedy sempre escolhe 'green', enquanto amostragem probabilística sorteia 'green' 50% e 'red' 30% das vezes.
- **Insight:** Cada palavra gerada é um sorteio em uma distribuição sobre todo o vocabulário — explicando por que modelos autorregressivos variam entre execuções.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-14.svg

```text
"What's your favorite color?" -> {green: 50%, red: 30%, the: 0.2%, a: 0.1%, ...}
```

### Figure 2-15 (p. 90, PDF 114) — Vetor de Logits na Saída sobre o Vocabulário
- **O que mostra:** Mostra a rede neural mapeando uma entrada em um vetor de logits não normalizados alinhados 1-para-1 aos tokens do vocabulário: a (-0,5), green (0,7), house (-0,2), red (0,5), the (-1,2).
- **Como ler:** Observe valores negativos (-0,5, -1,2) e soma ≠ 1; logits maiores mapeiam monotonicamente para probabilidades maiores após o softmax.
- **Insight:** O acesso direto aos logits desbloqueia estratégias próprias de amostragem, viés de logit e decodificação restrita por gramática.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-15.svg

```text
Input -> [Neural Network] -> Logits: [a: -0.5 | green: 0.7 | house: -0.2 | red: 0.5 | the: -1.2]
```

### Figure 2-16 (p. 92, PDF 116) — Probabilidades Softmax vs. Temperatura para Logits [1, 2]
- **O que mostra:** Traça as curvas exatas softmax p_A(T) e p_B(T) para temperatura T ∈ (0, 5] com logits [1, 2]: T→0 dá B=100%/A=0%, T=0,5 dá B=88%/A=12%, T=1 dá B=73%/A=27% e T→5 achata ambas rumo a 50/50.
- **Como ler:** Compare a curva laranja (logit maior B=2) contra a curva azul (logit menor A=1) em T=0,5 e no marcador vertical padrão T=1.
- **Insight:** Reduzir a temperatura concentra massa no token principal para consistência; aumentar eleva tokens raros para criatividade com maior risco de incoerência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-16.svg

```text
Logits [1,2]: T->0 => [0%,100%] | T=0.5 => [12%,88%] | T=1 => [27%,73%] | T=5 => [45%,55%]
```

### Figure 2-17 (p. 93, PDF 117) — Pipeline de Cálculo de Logits, Probabilidades e Logprobs
- **O que mostra:** Fluxo linear: Entrada → Rede Neural → vetor de Logits → Softmax (÷ temperatura opcional) → vetor de Probabilidades → log() → vetor de Logprobs.
- **Como ler:** Siga as quatro transformações da esquerda para a direita e veja na barra inferior por que a escala log evita underflow numérico em vocabulários de 100K+.
- **Insight:** Logprobs impedem que probabilidades minúsculas zerem por arredondamento e transformam produtos de probabilidade de sequência em somas numericamente estáveis.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-17.svg

```text
Input -> [NN] -> [Logits] -> [Softmax (/T)] -> [Probabilities] -> [log] -> [Logprobs]
```

### Figure 2-18 (p. 95, PDF 119) — Exemplo de Corte de Probabilidade em Amostragem Top-p (Nucleus)
- **O que mostra:** Barras decrescentes de probabilidade — 'yes' (60%), 'maybe' (31%), 'no' (8%), 'the' (<1%) — com linhas de corte mostrando top-p=0,90 parando em {yes, maybe} (91% acumulado) e top-p=0,99 incluindo {yes, maybe, no} (99%).
- **Como ler:** Some os percentuais de cima para baixo até cruzar a linha verde tracejada de 90% ou a linha âmbar de 99%.
- **Insight:** Diferente do top-k fixo, o top-p adapta dinamicamente o conjunto de candidatos à certeza do prompt — estreito em perguntas sim/não, amplo em prompts criativos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-18.svg

```text
yes 60% + maybe 31% = 91% [--- top-p=0.90 cutoff ---] + no 8% = 99% [--- top-p=0.99 cutoff ---] + tail (<1%)
```

### Figure 2-19 (p. 98, PDF 122) — Computação em Tempo de Teste: Taxa de Resolução com Verificador vs. Amostras (OpenAI, 2021)
- **O que mostra:** Traça a taxa de resolução matemática (%) contra o número de amostras por problema em escala log₂ (25 → 3.200): a acurácia sobe de ~34,6% (N=25) até o pico de ~39,6% em N=400 e cai para ~37,2% em N=3.200 conforme amostras adversariais enganam o verificador.
- **Como ler:** Acompanhe a curva azul ascendente até o pico âmbar em N=400 e observe a queda vermelha após N=400.
- **Insight:** Best-of-N com verificador aprendido gera grandes ganhos até um teto, além do qual sobreamostrar encontra falsos positivos que enganam o verificador (e explode o custo).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-19.svg

```text
N: 25 (34.6%) -> 100 (38.3%) -> 400 (PEAK 39.6%) -> 1600 (38.3%) -> 3200 (37.2%, verifier hacking)
```

### Figure 2-20 (p. 101, PDF 125) — Geração de Saída Estruturada Restrita com guidance
- **O que mostra:** Mostra dois trechos reais em Python com `guidance`: (1) geração restrita a opções via `select(['red', 'blue', 'green'])` produzindo 'I like the color red' e (2) geração restrita a regex via `gen(regex='\d+')` resolvendo a questão das 10 menos 3 bolas com saída inteira garantida 'Answer: 7'.
- **Como ler:** Compare as linhas de código restrito no topo de cada cartão com as saídas garantidas em formato válido destacadas abaixo.
- **Insight:** Bibliotecas de geração restrita como guidance, outlines e instructor impõem opções exatas e sintaxe regex/esquema diretamente durante a decodificação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-20.svg

```text
1) lm = llama2 + 'I like the color ' + select(['red','blue','green']) -> 'I like the color red'
2) lm += 'Answer: ' + gen(regex='\d+') -> 'Answer: 7'
```

### Figure 2-21 (p. 103, PDF 127) — Amostragem Restrita via Mascaramento de Logits
- **O que mostra:** Pipeline mostrando Entrada → Modelo → Logits do Vocabulário Completo → Filtro (guiado por Restrições de gramática/esquema, ex.: '[red, green, blue]') → apenas Logits Válidos → Softmax → Probabilidades Válidas.
- **Como ler:** Siga da esquerda para a direita vendo como a caixa âmbar de Restrições injeta uma máscara na etapa Filter ANTES do Softmax.
- **Insight:** Mascarar logits inválidos antes do softmax torna violações sintáticas matematicamente impossíveis, ao custo de manter gramáticas e adicionar latência de verificação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-21.svg

```text
Input -> Model -> [Full Logits] -> [Filter <- Constraints] -> [Valid Logits] -> Softmax -> [Valid Probs]
```

### Figure 2-22 (p. 104, PDF 128) — Acoplando uma Cabeça Classificadora a um Modelo Base Pré-Treinado
- **O que mostra:** Arquitetura de transferência baseada em features: Entrada → Modelo Base Pré-Treinado → vetor de Embedding → Cabeça Classificadora → Logits de 3 classes ([Class 0], [Class 1], [Class 2]) → Softmax → Probabilidades por Classe.
- **Como ler:** Siga da esquerda para a direita notando que substituir a cabeça generativa de 100K tokens por uma cabeça linear de 3 classes restringe estruturalmente a saída ao conjunto fechado.
- **Insight:** Para classificação de conjunto fechado, uma cabeça classificadora com finetuning elimina erros de formato de geração permanentemente reaproveitando as representações do modelo base.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-22.svg

```text
Input -> [Pretrained Base] -> [Embedding] -> [Classifier Head] -> [3 Class Logits] -> [Softmax] -> [P(C0), P(C1), P(C2)]
```

### Figure 2-23 (p. 106, PDF 130) — Inconsistência Probabilística na Mesma Entrada (3/5 vs. 5/5)
- **O que mostra:** Mostra exatamente o mesmo prompt de correção de redação enviado duas vezes ao ChatGPT produzindo duas notas bem diferentes: 3/5 na primeira execução e 5/5 na segunda.
- **Como ler:** Leia o cartão de prompt idêntico à esquerda ramificando-se nos cartões 3/5 (vermelho) e 5/5 (verde) à direita e veja a barra de mitigação abaixo.
- **Insight:** Sem cache explícito e controles de amostragem determinística, modelos probabilísticos criam variância desconcertante de pontuação em entradas idênticas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-23.svg

```text
[Same Essay Grading Prompt] --(Run 1)--> [ 3 / 5 ]
                            --(Run 2)--> [ 5 / 5 ]
```

### Figure 2-24 (p. 108, PDF 132) — Autodelírio Autorregressivo no LLaVA-v1.5-7B
- **O que mostra:** Rastreia o LLaVA-v1.5-7B ao ser solicitado a ler ingredientes de um frasco branco de xampu: no Passo 1 ele gera erroneamente 'O produto é uma garrafa de leite' e no Passo 2 condiciona-se no próprio token falso fabricando 9 ingredientes lácteos.
- **Como ler:** Compare a entrada real (Frasco de Xampu) à esquerda com a cascata vermelha de autodelírio em dois passos à direita.
- **Insight:** Modelos autorregressivos tratam os próprios tokens gerados de forma idêntica à verdade fornecida pelo usuário — assim um único erro inicial vira uma fabricação completa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-24.svg

```text
[Shampoo Bottle Image] -> Step 1: "bottle of milk" (wrong token) -> Step 2: hallucinates 9 milk nutrients!
```

### Figure 2-25 (p. 109, PDF 133) — Alucinações em Bola de Neve na Primalidade de 9677 (Zhang et al., 2023)
- **O que mostra:** Contrasta a Sessão 1 ('9677 é primo?' → afirmação errada 'Não' → fatoração falsa '9677 = 13 × 745', que dá 9685) contra a Sessão 2 (contexto limpo '9677 é divisível por 13?' → GPT-4 responde imediatamente 'Não').
- **Como ler:** Compare o turno contaminado vermelho acima com o turno de verificação limpo em verde abaixo.
- **Insight:** Modelos inventam aritmética falsa para manter coerência com um token errado anterior no próprio contexto, mas detectam facilmente o erro quando consultados em sessão limpa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-25.svg

```text
Session 1: "Is 9677 prime?" -> "No, 9677 = 13 x 745" (FALSE snowball!)
Session 2: "Is 9677 divisible by 13?" -> "No" (TRUE — fresh context catches error!)
```

### Figure 2-26 (p. 110, PDF 134) — InstructGPT (SFT + RLHF) vs. SFT Puro em 4 Benchmarks (Ouyang et al., 2022)
- **O que mostra:** Comparação em quatro painéis entre GPT, SFT e InstructGPT (SFT+RLHF): RealToxicity (↓: 0,233 / 0,199 / 0,196), TruthfulQA (↑: 0,224 / 0,206 / 0,413), Alucinações em API (↓: 0,414 / 0,078 / 0,172 — destaque vermelho!) e Adequação como Assistente (↑: 0,811 / 0,880 / 0,902).
- **Como ler:** Observe a direção da seta em cada painel (↓ menor melhor vs. ↑ maior melhor) e note o painel vermelho de Alucinações onde SFT (0,078) superou InstructGPT (0,172).
- **Insight:** O RLHF melhorou TruthfulQA, toxicidade e preferência humana geral, mas aumentou empiricamente alucinações na API frente ao SFT puro — provando trade-offs multimétrica no alinhamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-26.svg

```text
RealToxicity(↓): 0.233->0.199->0.196 | TruthfulQA(↑): 0.224->0.206->0.413 | Halluc(↓): 0.414->0.078(SFT)->0.172(RLHF!) | Approp(↑): 0.811->0.880->0.902
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] DeepSeek-R1 (Jan 2025, arXiv:2501.12948): Aprendizado por Reforço com Recompensas Verificáveis Induz Autoverificação Emergente e Destilação de CoT Longo (2025-01-22)
- **Fonte primária:** https://arxiv.org/abs/2501.12948 (DeepSeek-AI (Daya Guo, Dejian Yang, Haowei Zhang et al.) · arXiv:2501.12948)
- **O que mudou:** O DeepSeek-R1 demonstrou que Aprendizado por Reforço com Recompensas Verificáveis (RLVR via Group Relative Policy Optimization, GRPO — checando corretude matemática/de código automaticamente sem modelo neural de recompensa) induz raciocínio longo emergente, backtracking e autoverificação (DeepSeek-R1-Zero), e que destilar esses traços em modelos densos compactos de 7B–32B supera largamente aplicar RL direto em modelos pequenos.
- **Relação com o Cap. 5:** Atualiza os Capítulos 2, 5, 7 e 8: expande a taxonomia SFT -> RLHF/DPO do Cap. 2 com RLVR/GRPO como terceiro pilar consolidado de pós-treino, confirma o alerta do Cap. 5 de que CoT longo infla latência/tokens (exigindo orçamento explícito de esforço de raciocínio) e valida a tese de destilação do Cap. 8 em escala de fronteira.
- **Ação prática:** Roteie tarefas complexas verificáveis de matemática/código/planejamento para modelos de raciocínio com teto explícito de tokens de pensamento (dispensando prompts redundantes de 'pense passo a passo' em modelos raciocinadores), mantendo modelos rápidos para extração e roteamento.
