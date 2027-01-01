# DLWP3 Capítulo 16: Grandes modelos de linguagem generativos

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 573–620 (PDF 578–625)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch16-generative-llms
- **Verificação:** 9/10 (2026-12-31) · Ledger 44/50 extracted

> **Resumo direto:** Todo LLM de fronteira segue a mesma receita base: empilhar blocos Transformer decoder-only causais com pesos de embedding compartilhados e warmup de taxa de aprendizado, pré-treinar em texto massivo sem rótulo (trilhões de tokens) prevendo o próximo token, acelerar a inferência com compilação + cache de Chaves/Valores (KV-cache) e equilibrar repetição vs. coerência com temperatura e Top-K. Como o pré-treino consome milhões de dólares e megawatt-horas (1,3M kWh no Llama 2), engenheiros adaptam modelos pré-treinados como o Gemma 2B (`2,5B` parâmetros) via fine-tuning de instruções (Dolly-15k) viabilizado numa única GPU de 40 GB por **LoRA** (reduzindo parâmetros treináveis de `2,5B` para `542.720` e o estado Adam de `~30 GB` para dezenas de MB), alinham com RLHF em 3 etapas (SFT -> Reward Model -> PPO), estendem para visão via tokenização unificada (**PaliGemma**) e ancoram em dados novos/privados com **RAG** — reconhecendo limites estruturais persistentes: alucinações, sensibilidade a prompts, baixa eficiência amostral e a exaustão de texto humano público.

## §16.1–16.3 · História da IA Generativa (LSTM 1997 -> GPT-1/2/3) e Pré-treino de Mini-GPT Decoder-Only de 41M em ~1B Tokens do C4 (pp. 573–586)

> **Ideia simples:** IA generativa é melhor entendida como **inteligência aumentada** — um pincel que amostra de espaços latentes estatísticos enquanto humanos fornecem intenção e significado (Iannis Xenakis, 1963). Das LSTMs de 1997 e Alex Graves (2013) à escala implacável da OpenAI — **GPT-1 (117M / 1B tokens) -> GPT-2 (1,5B / 10B+, few-shot) -> GPT-3 (175B / 300B, zero-shot -> ChatGPT)** — a arquitetura na verdade ficou **mais simples**: elimina-se o Encoder e empilham-se apenas blocos **decoder-only** causais! Chollet pré-treina um mini-GPT de `41M` parâmetros e 8 camadas do zero em ~1B tokens do C4 usando SentencePiece, **embeddings de entrada/saída compartilhados** (`reverse=True`), **warmup linear de LR** (`0 -> 1e-4` em `1.000` passos) e **`from_logits=True`**.

Sec. 16.1 e 16.2 — Criatividade Aumentada e Linhagem da Geração Sequencial (pp. 574–578, Fig. 16.1): Marcos culturais (prêmio de Jason Allen com Midjourney em 2022; prêmio literário de Rie Kudan no Japão em 2024; Fig. 16.1) mostram a IA separando arte de execução técnica — ecoando **Iannis Xenakis (1963)** sobre o artista como piloto navegando constelações sonoras. **Linhagem (pp. 576–578):** **LSTM** (1997) -> **Douglas Eck** música com LSTM (2002; fundou **Magenta** em 2016) -> **Alex Graves** caligrafia (2013: *'Gerar dados sequenciais é o mais perto que computadores chegam de sonhar'*, inspiração de Chollet para o Keras!) -> OpenAI **GPT-1** (`117M` / `1B` tokens) -> **GPT-2** (`1,5B` / `>10B`, emergiu **few-shot**) -> **GPT-3** (`175B` / `300B`, emergiu **zero-shot** -> base do **ChatGPT** em 2022!). Falhas persistentes (p. 577): **alucinações** confiantes, **extrema sensibilidade ao texto do prompt** e incapacidade de adaptar-se a problemas realmente inéditos.

Sec. 16.3 — Dados C4 e Pipeline SentencePiece em C++ (pp. 578–580, Listings 16.1–16.3): Usa-se <1% do **C4** de 750 GB do Google (`mini-c4`, 5 shards, ~4 GB) com `keras_hub.tokenizers.SentencePieceTokenizer` (BPE em C++, vocabulário `32.000`). Fronteiras de documentos recebem `<|endoftext|>` e o fluxo é empacotado continuamente via `rebatch(256 + 1)` -> `(x[:-1], x[1:])`, `batch_size=128`, `.cache()` -> **`29.373` lotes** (~1 bilhão de tokens; `500` lotes para validação).

Sec. 16.3.1 — Aposta Decoder-Only e Compartilhamento de Pesos de Embedding (pp. 581–584, Listings 16.4–16.6): O GPT elimina o Encoder — tudo vira uma única sequência causal esquerda-direita, sacrificando codificação bidirecional da pergunta em troca de treinar em qualquer texto da internet sem pares rotulados. `TransformerDecoder` (Listing 16.4) remove cross-attention e adiciona `dropout=0.1` interno. **Weight Tying (`PositionalEmbedding(reverse=True)`, Listing 16.5):** multiplica o estado oculto por `ops.transpose(token_embeddings)` para reutilizar a mesma matriz gigante `(vocab_size, hidden_dim)` na entrada e na saída, economizando muita VRAM! Empilhando `8` camadas (`hidden_dim=512`, `intermediate_dim=2056`, `num_heads=8`) chegamos a **`41 milhões` de parâmetros**.

Sec. 16.3.2 e Quadro (*O Que É um Logit?*) (pp. 584–586, Fig. 16.2, Listings 16.7–16.8): Para evitar **gradientes explosivos** iniciais em Transformers empilhados, **`WarmupSchedule`** sobe a LR linearmente de `0` até `1e-4` em **`1.000` passos** (Fig. 16.2). Como a saída sem softmax produz **logits** (log-probabilidades não normalizadas — mais práticos para dividir por temperatura na decodificação!), compila-se com **`SparseCategoricalCrossentropy(from_logits=True)`**. Treinar **2 passadas** (~1B tokens em 16 épocas) leva **~2 horas numa A100** (ainda `50×` menos passos que o GPT-1!) -> **~35%** de acurácia de validação no próximo token.

Modo de Avaliação Supervisionada do GPT-1 (p. 577): Diferente do GPT-2 (few-shot) e do GPT-3 (zero-shot), **a capacidade generativa do GPT-1 foi sobretudo um subproduto do pré-treino — a OpenAI avaliou o GPT-1 fazendo fine-tuning supervisionado com uma camada densa extra para classificação**, exatamente como no fluxo do RoBERTa no Capítulo 15.

### Princípio: Simplifique o Pré-treino para Sequências Causais Decoder-Only, Compartilhe Embeddings e Sempre Aqueça a LR
- **Regra:** Empacote documentos sem rótulo continuamente com `<|endoftext|>`, compartilhe pesos dos embeddings de entrada/saída via matmul transposta (`from_logits=True`) e aqueça a LR linearmente nos primeiros ~1.000 passos para estabilizar gradientes.
- **Por que vale:** Pré-treino decoder-only escala para qualquer texto da web, weight tying corta pela metade a VRAM do vocabulário e warmup impede que explosões iniciais de gradiente descarrilhem blocos profundos de atenção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet enquadra IA generativa como inteligência aumentada (Midjourney/Jason Allen 2022, Rie Kudan 2024, Xenakis 1963, Fig. 16.1); traça geração sequencial de LSTM 1997 -> Douglas Eck 2002/Magenta -> Alex Graves 2013 -> GPT-1 (117M/1B) -> GPT-2 (1,5B/10B+, few-shot) -> GPT-3 (175B/300B, zero-shot -> ChatGPT 2022); pré-treina mini-GPT decoder-only de 41M e 8 camadas no `mini-c4` (`29.373` lotes ≈ 1B tokens, SentencePiece `32k`, `<|endoftext|>`) com `PositionalEmbedding(reverse=True)`, `WarmupSchedule` (`0 -> 1e-4` em `1.000` passos, Fig. 16.2) e `SparseCategoricalCrossentropy(from_logits=True)` (~2h em A100, ~35% val, pp. 573–586, Listings 16.1–16.8).

**Inferência:**
- Duas pequenas inconsistências da MEAP V03 detectadas visualmente: (1) o tópico da p. 576 diz 'Released in 2017' para o GPT-1, enquanto o parágrafo anterior e a referência [2] trazem o ano correto de 2018; (2) os comentários `#1..#4` no Listing 16.3 estão deslocados uma linha em relação às legendas `#1..#6` abaixo. Além disso, no pré-treino completo em produção, o warmup linear costuma ser seguido por decaimento cosseno até ~10% da LR de pico.

*O exemplo trabalhado reproduz diretamente os Listings 16.5–16.7 das págs. PDF 588–590.*

### Exemplo Prático (Criado): `PositionalEmbedding` com Pesos Compartilhados, Mini-GPT de 8 Camadas e `WarmupSchedule` Linear (Listings 16.5–16.7)
- **Cenário:** Montar um modelo GPT decoder-only causal de 41M parâmetros que evita duplicar a matriz `(32000, 512)` de embeddings e aquece a LR suavemente sem explodir gradientes.
- **Implementação:** Adicione matmul transposta `reverse=True` em `PositionalEmbedding`, empilhe 8 `TransformerDecoder` sem atenção cruzada, defina `WarmupSchedule(1e-4, 1_000)` e compile com `SparseCategoricalCrossentropy(from_logits=True)`.

```text
class PositionalEmbedding(keras.Layer):
    def __init__(self, sequence_length, input_dim, output_dim):
        super().__init__()
        self.token_embeddings = layers.Embedding(input_dim, output_dim)
        self.position_embeddings = layers.Embedding(sequence_length, output_dim)
    def call(self, inputs, reverse=False):
        if reverse:
            return ops.matmul(inputs, ops.transpose(self.token_embeddings.embeddings))
        positions = ops.cumsum(ops.ones_like(inputs), axis=-1) - 1
        return self.token_embeddings(inputs) + self.position_embeddings(positions)

class WarmupSchedule(keras.optimizers.schedules.LearningRateSchedule):
    def __init__(self, rate=1e-4, warmup_steps=1_000.0):
        self.rate, self.warmup_steps = rate, warmup_steps
    def __call__(self, step):
        return self.rate * ops.minimum(ops.cast(step, "float32") / self.warmup_steps, 1.0)

inputs = keras.Input(shape=(None,), dtype="int32", name="inputs")
embedding = PositionalEmbedding(256, tokenizer.vocabulary_size(), 512)
x = layers.LayerNormalization()(embedding(inputs))
for _ in range(8):
    x = TransformerDecoder(512, 2056, num_heads=8)(x)
outputs = embedding(x, reverse=True)  # raw logits!
mini_gpt = keras.Model(inputs, outputs)
mini_gpt.compile(optimizer=keras.optimizers.Adam(WarmupSchedule()), loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True), metrics=["accuracy"])
```

- **Resultado:** Treina de forma estável por 2 passadas (~1B tokens do C4, 16 épocas, ~2h em A100) até ~35% de acurácia de validação no próximo token, seguindo o mesmo projeto dos LLMs de fronteira.

### Como Aplicar
1. Use tokenização subpalavra em C++ (`SentencePieceTokenizer`) e insira `<|endoftext|>` entre documentos antes de `rebatch(seq_len + 1)`.
2. Compartilhe embeddings de entrada e saída (`reverse=True`) para cortar pela metade a memória do vocabulário.
3. Emita sempre logits puros e treine com `SparseCategoricalCrossentropy(from_logits=True)`.
4. Inicie todo pré-treino de Transformer multicamadas com warmup linear de LR (`500–2.000` passos) antes do pico.
- **Onde usar:** Pré-treino do zero de pequenos LMs causais de domínio específico ou compreensão exata dos internos de GPT/Gemma/Llama.
- **Quando NÃO usar:** Nunca pré-treine um LLM geral de inglês do zero para um produto — atingir escala moderna exige 100× mais parâmetros e 1.000× mais passos; parta de um modelo pré-treinado (Sec. 16.6)!
- **Verificação:** Plote `WarmupSchedule(step)` de 0 a 5.000 passos antes de rodar, garanta que os logits NÃO passem por softmax duas vezes e confirme queda monotônica de `val_loss`.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Passar probabilidades pós-softmax em `SparseCategoricalCrossentropy(from_logits=True)` — aplicando softmax duas vezes e arruinando os gradientes.
- [Erro comum] Pular warmup de LR em Transformers profundos — provocando loss NaN ou divergência nos primeiros 100 passos.
- [Erro comum] Duplicar uma matriz `Dense` de saída de 32k–256k em vez de compartilhar pesos com a matriz de embedding quando a VRAM é apertada.

### Links
- [undefined] **undefined/undefined**: Remove a atenção cruzada do `TransformerDecoder` do Capítulo 15 e adiciona weight-tying + warmup para transformar tradução em pré-treino aberto estilo GPT.
- [undefined] **undefined/undefined**: Alinha-se à narrativa de Chip Huyen em *AI Engineering* sobre por que o pré-treino decoder-only venceu arquiteturas encoder-decoder graças a dados universais sem rótulo.

- **Termos de busca:** generative modeling, augmented intelligence, Iannis Xenakis 1963, Jason Allen Midjourney, Rie Kudan, Douglas Eck Magenta 2002, Alex Graves dreaming 2013, GPT-1 GPT-2 GPT-3 few-shot zero-shot, C4 Colossal Clean Crawled Corpus, SentencePieceTokenizer 32000, endoftext, decoder-only Transformer, weight tying reverse embedding, 41 million params, WarmupSchedule 1000 steps 1e-4, from_logits True, mini-GPT pré-treino

---

## §16.4–16.5 · Decodificação Generativa Rápida (Compilação com Forma Fixa + KV-Cache 1.000×) e Estratégias de Amostragem (Gulosa, Temperatura, Top-K, Beam) (pp. 587–593)

> **Ideia simples:** Chamar `mini_gpt(...)` direto num laço Python leva **minutos** para 64 tokens porque JAX/TensorFlow rodam sem compilação — e mesmo `predict()` recompila a cada passo se o comprimento variar! Fazer padding fixo em `max_length` derruba a latência de **minutos para `0,487 s`**, e o **KV-Cache** (guardar os vetores imutáveis de Key e Value passados de cada camada para processar APENAS 1 novo token por passo) traz **acelerações de ~1.000×** em sequências longas. Já na escolha do token, **busca gulosa** entra em loops infinitos, **amostragem aleatória** vira bobagem — combinar **Temperatura (`preds / T`)** com corte **Top-K** zera a cauda ruidosa e quebra repetições!

Sec. 16.4 — Lentidão Eager, Compilação de Forma Fixa e KV-Cache (pp. 587–589, Listings 16.9–16.10, Quadro *Cached Generation*): Chamar `mini_gpt(...)` direto roda sem compilação (minutos para 64 tokens frente a `200.000 tok/s` no treino!). Usar `predict()` compila o grafo, **MAS** compiladores JAX/TF compilam por **forma estática** — mudar o comprimento (`5, 6, 7...`) recompila em TODO passo! Solução (Listing 16.10): preenche `tokens` até `max_length = 64` e lê `prediction[0, i - 1]` -> cai de **minutos para `0,487 segundos`**! **Por que KV-Cache É Essencial (pp. 588–589):** Num Transformer causal, **atenção é a ÚNICA camada que mistura posições** (FFN atua por token isolado) e, pela máscara causal, os vetores **Key e Value dos tokens passados NUNCA mudam**! Guardar `(K, V)` de todas as camadas equivale exatamente ao **estado oculto de uma RNN**, reduzindo cada passo de `max_length` tokens para **1 token** — ganho de **~1.000×** em sequências de milhares de tokens!

Sec. 16.5 — Estratégias de Amostragem e Matemática da Temperatura (pp. 589–593, Fig. 16.3): **Busca Gulosa (`argmax`)** repete padrões comuns (`'get a sense of what you are doing'`). Três controles (Fig. 16.3): (1) **Amostragem Aleatória (`keras.random.categorical(preds / T)`):** quebra loops, mas em `T=1,0` perde coerência; (2) **Temperatura (`T`):** divide logits por `T` antes da softmax — **`T` baixa (`0,2`)** concentra probabilidade (parece gulosa/repetitiva), **`T` alta (`2,0`)** achata tudo (gera lixo fora do inglês), **`T` moderada (`0,8`)** equilibra fluência; (3) **Top-K (`ops.top_k(preds / T, k=k)`):** diferença vital frente à temperatura! Temperatura baixa nunca zera a cauda, enquanto **Top-K elimina estritamente tudo fora dos `K` melhores candidatos** (combinável como `k=5, T=0.5`!). Cita também **Beam Search** (manter múltiplos feixes de sequências em paralelo).

### Princípio: Elimine Recompilações com Formas Fixas + KV-Cache e Combine Temperatura com Corte Top-K
- **Regra:** Nunca rode laços de decodificação de LLM sem compilação e com forma dinâmica em produção: fixe o formato/use engine com KV-cache e amostre combinando `Top-K` (ou Top-P) com temperatura moderada.
- **Por que vale:** A máscara causal torna os tensores K/V passados imutáveis (acelerando 1.000× via cache), enquanto o truncamento rígido (Top-K) corta alucinações de cauda que a temperatura sozinha nunca zera.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet diagnostica lentidão da geração não compilada (`minutos` vs. `200.000 tok/s` no treino); mostra `compiled_generate()` com padding fixo via `predict()` (`0,487 s`, Listings 16.9–16.10); explica KV-cache como equivalente do estado da RNN (até `1.000×` mais rápido, pp. 588–589); compara Busca Gulosa, Aleatória, Temperatura (`0,2 / 0,8 / 2,0`), Top-K (`ops.top_k`, combinado `k=5, T=0,5`, Fig. 16.3) e Beam Search; e destaca que a escala (`100×` parâmetros, `1.000×` passos) — não a receita — separa o mini-GPT do ChatGPT (pp. 587–593).

**Inferência:**
- Duas notas rápidas: (1) a prosa da p. 590 grafa `catagorical()` (o código logo abaixo usa corretamente `keras.random.categorical`); (2) o Cap. 16 cobre Gulosa, Aleatória, Temperatura, Top-K e Beam Search (o KerasHub também oferece Top-P / nucleus sampling, que corta por massa acumulada `p` em vez de `K` fixo).

*O exemplo trabalhado combina o Listing 16.10 com a função `top_k` das págs. PDF 593–597.*

### Exemplo Prático (Criado): Geração Compilada com Forma Fixa + Amostragem Combinada Top-K e Temperatura (Listing 16.10 + Sec. 16.5)
- **Cenário:** Gerar continuações coerentes e sem loops em <0,5 segundo sem disparar recompilações de grafo em JAX/TF.
- **Implementação:** Faça padding fixo em `max_length=64`, chame `mini_gpt.predict()`, divida logits por `temperature`, filtre os `k` maiores via `ops.top_k` e sorteie com `keras.random.categorical`.

```text
def top_k(preds, k=5, temperature=0.5):
    preds = preds / temperature
    top_preds, top_indices = ops.top_k(preds, k=k, sorted=False)
    choice = keras.random.categorical(top_preds[None, :], num_samples=1)[0]
    return ops.take_along_axis(top_indices, choice, axis=-1)

def compiled_generate(prompt, sample_fn, max_length=64):
    tokens = list(tokenizer(prompt))
    prompt_length = len(tokens)
    tokens = tokens + [0] * (max_length - prompt_length)  # static shape -> no recompile!
    for i in range(prompt_length, max_length):
        prediction = mini_gpt.predict(np.array([tokens]), verbose=0)[0, i - 1]
        tokens[i] = np.array(sample_fn(prediction)).item()
    return tokenizer.detokenize(tokens)
```

- **Resultado:** Reduz a latência de minutos para `0,487 s` (média de 10 execuções) e elimina repetições da busca gulosa sem degenerar em lixo de `T=2,0`.

### Como Aplicar
1. Para LLMs pré-treinados, use sempre `model.compile(sampler=...)` + `model.generate(...)` do KerasHub — já vem com compilação XLA e KV-cache integrados.
2. Se escrever laço próprio, fixe o formato com padding e faça cache dos tensores K/V entre passos.
3. Use busca gulosa (`T=0`) para código/extração/matemática determinística; use Top-K + temperatura moderada (`T=0,5–0,8`) para geração criativa/conversacional.
4. Inspecione logits antes/depois da temperatura se a saída ficar repetitiva ou desconexa.
- **Onde usar:** Todo pipeline de serving, benchmark ou geração de texto com LLMs autoregressivos.
- **Quando NÃO usar:** Nunca use laços `for` manuais sem compilação chamando `model(x)` diretamente em produção.
- **Verificação:** Meça 10 execuções com `timeit` (ignorando a 1ª de aquecimento) para confirmar ausência de recompilações no laço, e valide diversidade vs. coerência em `T in {0,2, 0,8, 2,0}`.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Chamar `model.predict()` com lista de tamanho crescente num laço — disparando recompilação XLA completa a cada palavra gerada!
- [Erro comum] Achar que temperatura baixa (`T=0,2`) proíbe tokens absurdos — ela só diminui a chance; combine com Top-K/Top-P para corte rígido.
- [Erro comum] Decodificar milhares de tokens sem KV-cache — pagando custo quadrático O(N²) em vez de atualizações lineares em cache.

### Links
- [undefined] **undefined/undefined**: Conecta-se diretamente aos capítulos de Chip Huyen sobre parâmetros de amostragem (temperatura, top-k, top-p) e otimização de KV-cache no serving de LLMs.

- **Termos de busca:** generative decoding, compiled_generate, 0.487s static shape compilation, XLA recompilation, KV caching cached generation 1000x speedup, greedy search repetition, random_sample keras.random.categorical, temperature 0.2 0.8 2.0, Top-K sampling ops.top_k, beam search, decodificação generativa, amostragem temperatura

---

## §16.6–16.9 · Gemma 2B Pré-treinado, 4 Evoluções do Transformer (Pre-Norm/MQA/FFN com Porta/RoPE), Fine-Tuning de Instruções com LoRA e RLHF em 3 Etapas (pp. 594–609)

> **Ideia simples:** Como pré-treinar um LLM consome energia colossal (**Llama 2** usou `~1,3 milhão de kWh`, o consumo diário de `~45.000` casas americanas!), parte-se de checkpoints pré-treinados como o **Gemma 2B** do Google (`2,5B` parâmetros, `3 trilhões` de tokens, vocabulário `256.000`) via `keras_hub.models.CausalLM.from_preset('gemma_2b_en')`. Um LLM base é apenas um autocompletar poderoso (`'How can I make brownies?'` responde com MAIS perguntas de fórum, e `'61st president'` alucina Barack Obama!). O **fine-tuning de instruções** no **Dolly-15k** da Databricks o transforma num assistente — mas fine-tuning completo estoura a memória (OOM) de uma **A100 de 40 GB** (`10 GB` pesos + `30 GB` gradientes/estado Adam!). O **LoRA (`enable_lora(rank=8)`)** congela todos os `2,5B` pesos e treina apenas **`542.720` pesos de posto baixo (`2,07 MB`)**, cortando a memória do Adam em **~1.000×**! Para ir além do teto humano de SFT, o **RLHF** adiciona um **Modelo de Recompensa** ranqueado por humanos e otimização via **PPO**.

Sec. 16.6 e Quadros (*Acesso aos Pesos Gemma* e *Como o Gemma Difere do Transformer Original?*) (pp. 594–599, Listing 16.11): Custo ambiental: o Llama 2 consumiu **1,3 milhão de kWh** (~45.000 casas/dia). Carrega-se o **Gemma 2B** (2024) após aceitar os termos no Kaggle (`kagglehub.login()`) com `keras_hub.models.CausalLM.from_preset('gemma_2b_en')` (**`2.506.172.416` parâmetros / `9,34 GB`**, vocabulário `256.000`, `~3T` tokens). Sem ajuste, Gemma é um autocompletar cru (pergunta de brownies gera mais perguntas; `'61st president'` alucina `<strong>Barack Obama</strong>`). **Quatro Evoluções do Gemma sobre o Transformer de 2017 (pp. 598–599):** (1) **Pre-Norm** (normaliza ANTES da atenção e FFN); (2) **Key/Value com 1 única cabeça (Multi-Query Attention)** (economiza memória sem perder qualidade); (3) **FFN com Porta (Gated Activation)** (multiplica projeção ativada por projeção linear como porta treinável); (4) **RoPE (Rotary Position Encoding)** (codifica distância **relativa** em Q e K, independente da posição absoluta na janela!). Ainda assim, a maior diferença para o mini-GPT continua sendo o **volume massivo de dados**.

Sec. 16.7 e 16.8 — Fine-Tuning de Instruções no Dolly-15k e Matemática de Memória do LoRA (pp. 599–608, Figs. 16.4–16.5, Listings 16.12–16.14): **Fine-tuning de instruções** treina com a mesma loss de próximo token em pares formatados do **Dolly-15k** (`sequence_length=512`, `batch=8`). **Por que o fine-tuning completo dá OOM numa A100 de 40 GB (pp. 601–602, Fig. 16.5):** `2,5B × 4 bytes = 10 GB` de pesos + **3 floats extras por parâmetro** no Adam (gradiente + momento + velocidade = `30 GB`) = **`40 GB`** ANTES mesmo das ativações do passo direto! **LoRA (*Low-Rank Adaptation*, Microsoft 2021, Fig. 16.4):** congela a matriz `2048×2048` (`4.194.304` parâmetros) e soma um gargalo de posto 8 `Alpha(2048,8) @ Beta(8,2048)` (**`32.768` parâmetros** — **128× menor**!). Em KerasHub: **`gemma_lm.backbone.enable_lora(rank=8)`** (Listing 16.13, aplicável também camada a camada em `query_dense`/`key_dense`). Resultado: parâmetros treináveis despencam de `2,5B` para **`542.720` (`2,07 MB`)**, reduzindo RAM de otimizador/gradientes de **~30 GB para dezenas de MB (~1.000× menos!)**. Em 1 época (`Adam(5e-5)`), atinge **~60%** de acurácia de próximo token e passa a seguir instruções de receita e responder o 44º presidente — mas o `'61st president'` AINDA alucina (`'Donald Trump'`)!

Sec. 16.9 — RLHF em Três Etapas (pp. 608–609, Fig. 16.6): SFT manual é caro e limitado pelo teto humano. O **RLHF (Ouyang et al., OpenAI 2022, Fig. 16.6)** otimiza preferências humanas em 3 etapas iterativas: (1) **SFT** em demonstrações humanas; (2) **Modelo de Recompensa (RM)**: humanos **ranqueiam** respostas candidatas (`D > C > A = B`, muito mais rápido que redigir!) treinando um Transformer menor que retorna um float escalar `r`; (3) **PPO (Proximal Policy Optimization)**: otimiza a política para maximizar `r` com restrição para não divergir demais do SFT. Esse ciclo transformou o **GPT-3** no **ChatGPT**. *(Nota sobre Sec. 16.9.1: na MEAP V03, a p. 609 / PDF 614 traz apenas o subtítulo '16.9.1 Reinforcement Learning with Chain of Thought Reasoning' sem corpo escrito.)*

`padding_mask` e `sample_weight` no Preprocessor do Gemma (p. 601) + Rodadas Externas de RLHF (p. 609): Chamar `x, y, sample_weight = gemma_lm.preprocessor(batch)` com `sequence_length = 512` devolve `x = {'token_ids': (8, 512), 'padding_mask': (8, 512)}`, `y` deslocado em 1 token `(8, 512)` e **`sample_weight` `(8, 512)` que zera a função de perda nas posições de padding** para não distorcer gradientes. No RLHF (p. 609), o processo também itera em rodadas externas: após o PPO atualizar o LLM, geram-se novas respostas com a política atualizada, humanos ranqueiam essas novas saídas, o modelo de recompensa é retreinado e uma nova rodada de PPO é executada.

### Princípio: Adapte LLMs Pré-treinados com LoRA para Vencer o Muro de Memória do Otimizador e Alinhe Preferências com RLHF
- **Regra:** Ao fazer fine-tuning de LLMs bilionários com VRAM limitada, congele o backbone e ative `enable_lora(rank=8)` nas projeções de atenção para derrubar o estado do Adam em ~1.000×; use SFT para formato/tom, exemplos de abstenção para reduzir chutes e RLHF quando ranquear supera redigir.
- **Por que vale:** O Adam armazena 3 tensores float32 extras por peso treinável (3× a VRAM dos pesos), inviabilizando o treino completo em 1 GPU, enquanto a adaptação de comportamento vive num subespaço de posto baixo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet cita o consumo de 1,3M kWh do Llama 2 (~45 mil casas/dia); carrega `gemma_2b_en` (`2.506.172.416` parâmetros, `9,34 GB`, vocabulário `256k`, `3T` tokens); detalha as 4 atualizações do Gemma sobre Vaswani 2017 (Pre-Norm, K/V de 1 cabeça MQA, FFN com porta, RoPE); mostra autocompletar cru vs. alucinação de Barack Obama como 61º presidente; carrega `databricks-dolly-15k`; calcula o OOM na A100 (`10 GB` pesos + `30 GB` Adam = `40 GB`); deriva o LoRA (`4.194.304` vs. `32.768` em `rank=8`, Figs. 16.4–16.5) e ativa `gemma_lm.backbone.enable_lora(rank=8)` (`542.720` parâmetros treináveis / `2,07 MB`, ~60% em 1 época, ainda alucinando Donald Trump como 61º presidente); e explica o RLHF em 3 etapas da OpenAI (SFT -> Reward Model -> PPO, Fig. 16.6, pp. 594–609, Listings 16.11–16.14).

**Inferência:**
- Três achados da MEAP V03 verificados visualmente: (1) O Listing 16.12 (p. 600 / PDF 605) tem dois typos literais: `TEMPLATE = """"[instruction]` (4 aspas!) E `[reponse]` (sem `'s'`), enquanto a inferência na p. 607 usa `[response]`! Mantenha sempre o marcador idêntico entre treino e inferência! (2) A p. 609 (PDF 614) traz o subtítulo `16.9.1 Reinforcement Learning with Chain of Thought Reasoning` ainda vazio na MEAP V03 (registrado honestamente como `skipped` no `ledger.json`). (3) Após o treino, as matrizes `Alpha @ Beta` do LoRA podem ser somadas ao kernel congelado (`W + Alpha @ Beta`) gerando ZERO latência extra na inferência!

*O exemplo trabalhado reproduz os Listings 16.11–16.14 já com as aspas de `TEMPLATE` e `[response]` corrigidos.*

### Exemplo Prático (Criado): Fine-Tuning de Instruções com LoRA no Gemma 2B com Dolly-15k em GPU Única (Listings 16.11–16.14)
- **Cenário:** Transformar o autocompletar cru `gemma_2b_en` (2,5B parâmetros) num assistente seguidor de instruções sem estourar o OOM da A100 de 40 GB.
- **Implementação:** Carregue `CausalLM.from_preset('gemma_2b_en')`, defina `preprocessor.sequence_length = 512`, ative `backbone.enable_lora(rank=8)` (2,5B -> 542.720 treináveis) e treine 1 época no Dolly-15k com `Adam(5e-5)`.

```text
import keras, keras_hub

gemma_lm = keras_hub.models.CausalLM.from_preset("gemma_2b_en")  # 2.5B params (9.34 GB)
gemma_lm.preprocessor.sequence_length = 512

# Enable rank-8 LoRA on attention Query & Key projections (Listing 16.13)
gemma_lm.backbone.enable_lora(rank=8)
# Trainable params drop from 2,506,172,416 -> 542,720 (2.07 MB)!

gemma_lm.compile(
    loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True),
    optimizer=keras.optimizers.Adam(5e-5),
    weighted_metrics=[keras.metrics.SparseCategoricalAccuracy()],
)
gemma_lm.fit(train_ds, validation_data=val_ds, epochs=1)

# Prompt with exact training template (note: keep [response] spelling consistent!)
gemma_lm.generate("[instruction]\nHow can I make brownies?[end]\n[response]\n", max_length=512)
```

- **Resultado:** Cabe com folga na A100 de 40 GB (economizando ~30 GB de estado Adam), atinge ~60% de acurácia de próximo token em 1 época e segue instruções com clareza — embora alucinações factuais ainda exijam ancoragem (RAG).

### Como Aplicar
1. Calcule o orçamento de VRAM ANTES do `fit()`: `4 bytes × params` (pesos fp32) + `12 bytes × treináveis` (Adam: grad + m + v) + ativações.
2. Chame `model.backbone.enable_lora(rank=8)` (ou por camada) e confira no `model.summary()` a queda de ~1.000× nos parâmetros treináveis.
3. Valide consistência exata dos marcadores (`[instruction]`, `[response]`, `[end]`) entre treino e inferência.
4. Inclua exemplos de abstenção (`'Não sei'`) no SFT e adicione RLHF/DPO ou RAG quando precisão factual ou alinhamento importarem.
- **Onde usar:** Adaptação de domínio/estilo, seguimento estruturado de instruções e fine-tuning em GPU única de LLMs open-weight de 2B–70B.
- **Quando NÃO usar:** Não use fine-tuning com LoRA para injetar fatos que mudam rápido ou documentos privados em tempo real — use RAG (Sec. 16.10.2)!
- **Verificação:** Confirme no `summary()` que `Trainable params` é <0,1% do total (`542.720` no Gemma 2B) e teste TANTO perguntas válidas (`44th president`) quanto armadilhas impossíveis (`61st president`) para medir alucinação.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Tentar fine-tuning completo fp32 com Adam de modelo 2,5B+ em GPU de 40 GB sem LoRA — OOM garantido no passo 1.
- [Erro comum] Descasamento de marcadores entre treino (`[reponse]`) e inferência (`[response]`) — degradando o seguimento de instruções.
- [Erro comum] Assumir que fine-tuning de instruções ou RLHF eliminam alucinações factuais sem ancoragem externa (RAG).

### Links
- [undefined] **undefined/undefined**: Espelha diretamente os capítulos de *AI Engineering* de Chip Huyen sobre matemática de memória PEFT/LoRA, pós-treino SFT vs. RLHF e papéis complementares de prompting e fine-tuning.
- [undefined] **undefined/undefined**: LoRA é uma restrição estrutural direta de regularização (gargalo de posto baixo) impedindo que datasets pequenos como Dolly-15k façam overfitting nos 2,5B pesos pré-treinados.

- **Termos de busca:** Gemma 2B gemma_2b_en, 2.5 billion params 3 trillion tokens, Llama 2 1.3 million kWh 45000 homes, Pre-Norm, single-head KV MQA, gated FFN, RoPE Rotary Position Encoding, Databricks Dolly-15k, 40GB A100 OOM, LoRA Low-Rank Adaptation Hu 2021, enable_lora rank=8, 542720 trainable params 2.07MB, 30GB optimizer state, RLHF Ouyang 2022, Reward Model PPO, hallucination 61st president, LoRA memória GPU

---

## §16.10–16.12 · PaliGemma Multimodal (Imagens e Caixas como Tokens), RAG, Foundation Models e o Muro de Dados na Escala de LLMs (pp. 609–620)

> **Ideia simples:** O Transformer não é um modelo só de texto — é um **modelo universal de sequências**. O **PaliGemma 3B** (`2,92B` parâmetros) acopla um encoder visual de `400M` que converte qualquer imagem em **256 vetores (`(256, 2048)`)** concatenados antes dos tokens de texto, realizando legenda, VQA E detecção de objetos como simples texto (`<loc0280><loc0371><loc0380><loc0685> glasses`)! Para atacar as duas falhas fatais de LLMs como busca — **alucinações** e **data de corte** — o **RAG (Retrieval Augmented Generation)** consulta um banco vetorial (`Query -> Keys -> Values`, espelhando atenção!) e injeta contexto fresco ou privado direto no prompt. Olhando para o futuro (Fig. 16.9, 2018–2025), a escala migrou de modelos gigantescos (GPT-3 era subtreinado!) para **modelos compactos treinados em trilhões crescentes de tokens** — aproximando-se do **muro de exaustão do texto humano público**.

Sec. 16.10.1 — PaliGemma Multimodal: Imagens e Caixas como Sequências de Tokens (pp. 610–615, Figs. 16.7–16.8, Listing 16.15): O **PaliGemma** (`pali_gemma_3b_mix_448`, **`2.923.335.408` parâmetros / `10,89 GB`**, vocabulário `257.152`) acopla um encoder visual de **400M parâmetros** ao Gemma 2B, fatiando a imagem em **256 patches** embutidos em `(256, 2048)` — concatenados direto como 256 tokens especiais antes do texto! Ajustado em triplas `(imagem, prompt, resposta)` com loss calculada **APENAS nos tokens de resposta** (`response_mask`): legenda (`cap en`), VQA (`reading`) e **detecção de objetos** (`'detect glasses\n'` -> **`'<loc0280><loc0371><loc0380><loc0685> glasses'`**), quantizando `(y1, x1, y2, x2)` na grade `0..1024` e convertendo para pixels via `scale = image.shape[0] / 1024.` (Fig. 16.8)!

Sec. 16.10.2 e 16.10.3 — RAG e Foundation Models (pp. 616–617): LLMs puros falham como busca por **dois defeitos fatais**: (1) **alucinações interpoladas**; (2) **data de corte congelada**. O **RAG** usa o LLM como interface conversacional sobre um **banco vetorial** (documento = value, embedding = key, consulta = query — o mesmo princípio Q/K/V da atenção!), injetando trechos recuperados no prompt. **Três ganhos do RAG:** (1) supera a data de corte; (2) acessa **dados privados** sem retreinar; (3) **ancora a resposta**, reduzindo alucinações (ainda sem bala de prata!). **Foundation Models (Stanford HAI, 2021, p. 617):** modelos treinados em dados amplos via **autossupervisão em escala** (objetivo de reconstrução) e **adaptáveis a múltiplas tarefas** — unindo LLMs, VLMs e os modelos de difusão do Cap. 17.

Sec. 16.11 e 16.12 — Escala Ótima em Computação, Custo de Deploy e o Muro de Dados (pp. 617–620, Fig. 16.9): Com orçamento fixo de FLOPs, decide-se entre **mais parâmetros** ou **mais dados**. Pesquisas mostraram que o **GPT-3 (`175B` / `300B` tokens) foi subtreinado** — modelos menores com muito mais tokens performam melhor E custam muito menos em produção! Por isso, a **Fig. 16.9 (2018–2025)** mostra **parâmetros variados/estáveis** (`Gemma 7B/27B`, `Llama 2 70B`, `Llama 3 405B`) enquanto **tokens de pré-treino sobem exponencialmente** até `15T+`. **O Gargalo Estrutural do Futuro (p. 618):** LLMs são ordens de magnitude menos eficientes em dados do que humanos e a indústria está **esgotando o texto humano público de alta qualidade** — treinar em texto gerado por outros LLMs faz os modelos **'morderem a própria cauda'**, exigindo avanços fundamentais em aprendizado rápido com poucos dados!

### Princípio: Tokenize Qualquer Modalidade em Sequências, Ancore Fatos com RAG e Otimize para Eficiência de Dados e Deploy
- **Regra:** Estenda Transformers para imagens/caixas/áudio projetando patches ou números quantizados no fluxo compartilhado `hidden_dim`; use RAG sobre banco vetorial para fatos frescos ou privados; e prefira modelos menores bem treinados a gigantes subtreinados em produção.
- **Por que vale:** Interfaces sequenciais unificadas destravam generalidade multimodal sem cabeças sob medida, RAG vence a data de corte e dados privados sem retreinar e o custo de inferência domina o ROI real.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta o PaliGemma (`pali_gemma_3b_mix_448`, `2.923.335.408` parâmetros, encoder visual de `400M` -> `256` tokens `(2048-D)`, loss só na resposta, legenda/VQA/detecção `<loc0280><loc0371><loc0380><loc0685> glasses`, `scale = image.shape[0] / 1024.`, Figs. 16.7–16.8, Listing 16.15); define RAG via bancos vetoriais (conectando Q/K/V à atenção) resolvendo data de corte, dados privados e ancoragem; cita a definição de Foundation Model de Stanford HAI (Bommasani et al. 2021); e analisa escala 2018–2025 (GPT-3 subtreinado, parâmetros variados vs. tokens em disparo na Fig. 16.9, custo de deploy, eficiência amostral, esgotamento de texto humano e modelos 'mordendo a própria cauda', pp. 609–620).

**Inferência:**
- Dois detalhes da MEAP V03 detectados na inspeção visual das pp. 611–614 (PDF 616–619): (1) O Listing 16.15 imprime `'pali_gemma_3b_mix_448'` enquanto o `summary()` na p. 612 mostra `images (None, 224, 224, 3)` e a p. 613 cita `256` patches (`16×16` do preset `224`; o preset `448` gera `1.024` patches!); (2) a p. 614 multiplica tanto `y` quanto `x` por `image.shape[0] / 1024.`, o que só é exato porque a imagem de teste é quadrada (`H == W`) — para imagens retangulares, escale `y` por `H / 1024.` e `x` por `W / 1024.`! Além disso, a análise sobre GPT-3 subtreinado ecoa as leis de escala Chinchilla (2022) e 'morder a própria cauda' ecoa pesquisas de colapso de modelo (model collapse).

*O exemplo trabalhado reproduz o Listing 16.15 e o parser de caixas `<loc>` do PaliGemma (pp. 611–614), generalizado para qualquer proporção `(H, W)`.*

### Exemplo Prático (Criado): Legenda Multimodal, VQA e Detecção `<loc>` com PaliGemma 3B (Listing 16.15 e pp. 613–614)
- **Cenário:** Executar um único LLM multimodal KerasHub de 2,92B parâmetros para legendar uma imagem, responder perguntas sobre ela e converter tokens `<loc>` em caixa delimitadora para `'glasses'`.
- **Implementação:** Carregue `pali_gemma_3b_mix_448`, passe `{'images': image, 'prompts': ...}` para `.generate()`, extraia os 4 inteiros de `<loc0280><loc0371><loc0380><loc0685>` e reescale `(y1, x1, y2, x2)` de `[0, 1024]` para pixels.

```text
import re, keras_hub

pali_gemma_lm = keras_hub.models.CausalLM.from_preset("pali_gemma_3b_mix_448")

# 1. Captioning, VQA, and Zero-Head Object Detection via one unified sequence model!
print(pali_gemma_lm.generate({"images": image, "prompts": "cap en\n"}))
print(pali_gemma_lm.generate({"images": image, "prompts": "answer en what is the snake doing?\n"}))
resp = pali_gemma_lm.generate({"images": image, "prompts": "detect glasses\n"})
# Output: "<loc0280><loc0371><loc0380><loc0685> glasses"

# 2. Decode normalized 0..1024 (y1, x1, y2, x2) tokens to pixel box (handles non-square too!)
y1, x1, y2, x2 = [int(d) for d in re.findall(r"\d+", resp)[:4]]
H, W = image.shape[:2]
y1, y2 = y1 * H / 1024.0, y2 * H / 1024.0
x1, x2 = x1 * W / 1024.0, x2 * W / 1024.0
```

- **Resultado:** Um único modelo multimodal legenda a cobra na biblioteca, responde `'reading'` e localiza `'glasses'` com precisão sem cabeça especializada de detecção.

### Como Aplicar
1. Use RAG (busca em banco vetorial -> injeção de contexto no prompt) como PRIMEIRA escolha sempre que o app precisar de conhecimento atualizado, verificável ou privado.
2. Use modelos multimodais (como PaliGemma) quando quiser legenda/VQA/detecção aberta flexível sem manter vários modelos separados.
3. Ajuste o porte do modelo ao orçamento e latência de deploy: um modelo bem treinado de 7B–27B costuma superar gigantes no ROI em produção.
4. Audite misturas de treino contra ciclos de dados sintéticos gerados por IA ('morder a própria cauda') ao curar corpora.
- **Onde usar:** Assistentes de conhecimento corporativo (RAG), análise multimodal de imagens/documentos (PaliGemma) e dimensionamento arquitetural de produtos com LLM.
- **Quando NÃO usar:** Não substitua detectores determinísticos em tempo real (Cap. 12 RetinaNet/YOLO a 60 FPS em edge) por um VLM de 3B quando há restrição severa de latência/custo, e não assuma que RAG zera alucinações.
- **Verificação:** Na detecção PaliGemma, sobreponha a caixa em imagens não quadradas para checar a escala `(H, W)`; em RAG, avalie separadamente recall@K da busca E fidelidade ao contexto!

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Fazer fine-tuning repetido no LLM para ensinar notícias diárias ou dados privados de clientes em vez de usar um pipeline RAG.
- [Erro comum] Escalar caixas retangulares do PaliGemma usando `image.shape[0] / 1024.` nos dois eixos x e y — deslocando a caixa na horizontal.
- [Erro comum] Assumir que pré-treino infinito na web trará raciocínio humano magicamente, ignorando o muro de exaustão de texto humano.

### Links
- [undefined] **undefined/undefined**: Faz ponte direta para a cobertura profunda de produção de Chip Huyen sobre arquiteturas RAG, bancos vetoriais, compromisso fine-tuning vs. RAG e foundation models multimodais.
- [undefined] **undefined/undefined**: Contrasta o detector dedicado RetinaNet com anchor boxes / Focal Loss do Capítulo 12 com a formulação unificada de tokens `<loc>` do PaliGemma.

- **Termos de busca:** PaliGemma 3B pali_gemma_3b_mix_448, 2.92B params, 400M image encoder 256 patches 2048, cap en answer en detect glasses, loc0280 bounding box tokens 1024, Retrieval Augmented Generation RAG, vector database QKV, knowledge cutoff private data grounding, Stanford HAI foundation model Bommasani 2021, GPT-3 undertrained, scaling shift parameters vs tokens 2018-2025, data wall eating their own tail, modelo multimodal, banco vetorial

---

## Todas as 9 Figuras Inspecionadas (Redesenhos Originais)

### Figure 16.1 (p. 574, PDF 579) — Amostragem no Espaço Latente Generativo como Inteligência Aumentada
- **O que mostra:** Esquema conceitual do exemplo Midjourney de Chollet (`'paisagem sci-fi em forma de K vermelho'`): intenção humana guia a amostragem num espaço latente estatístico enquanto a interpretação humana dá significado.
- **Como ler:** Leia da esquerda para a direita nas três etapas para separar amostragem matemática mecânica (centro) de direção e interpretação humanas (pontas).
- **Insight:** A IA generativa separa intenção artística de execução técnica — atuando como inteligência aumentada, não substituta de criadores humanos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-01.svg

```text
[1. Human Prompt/Intent] -> [2. Sample Learned Latent Space] -> [3. Human Interpretation / Meaning]
```

### Figure 16.2 (p. 585, PDF 590) — Agenda Linear de Warmup da Taxa de Aprendizado (`0 -> 1e-4` em 1.000 Passos)
- **O que mostra:** Gráfico de `WarmupSchedule` subindo linearmente de `0,00000` até `0,00010` (`1e-4`) no passo `1.000` e estabilizando até `5.000`, junto às especificações do mini-GPT de 41M (~1B tokens C4, ~2h em A100, ~35% val).
- **Como ler:** Observe o marcador vertical tracejado no passo `1.000` separando a rampa inicial suave da taxa de pico.
- **Insight:** Atualizações iniciais pequenas evitam gradientes explosivos em 8+ camadas Transformer empilhadas no início frágil do treino.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-02.svg

```text
LR | 1e-4       +======================== (flat)
   |           /
   | 0.0   ---/---> 1000 steps (warmup)   5000 steps
```

### Figure 16.3 (p. 592, PDF 597) — Amostragem Gulosa, Top-K e Aleatória em Diferentes Temperaturas (`0,5 / 1,0 / 2,0`)
- **O que mostra:** Gráfico de barras agrupadas para `['that', 'to', 'is', 'and', 'on', 'for']` em `Temp=0,5` (aguda), `1,0` (base) e `2,0` (plana), com colchetes abaixo para `Greedy`, `Top-K (k=3)` e `Random` (todos os 32.000 tokens).
- **Como ler:** Compare os três tons de azul por token para o efeito da temperatura e os colchetes abaixo para ver o Top-K zerando a cauda.
- **Insight:** Temperatura reescala probabilidades suavemente sem proibir nenhum token, enquanto Top-K trunca rigidamente a cauda ruidosa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-03.svg

```text
P | [that: 0.83/0.56/0.35] [to: 0.11/0.21/0.22] [is] [and] [on] [for]
  | |--Greedy--|----------Top-K (k=3)----------|-------Random (32k)----->
```

### Figure 16.4 (p. 604, PDF 609) — Decomposição de Kernel por Adaptação de Posto Baixo (LoRA)
- **O que mostra:** Pesos pré-treinados congelados `(2048×2048 = 4.194.304)` em paralelo ao gargalo treinável `Alpha (2048×8) -> Beta (8×2048)` (`32.768` parâmetros, **128× menos**), somando `Outputs = frozen + update` e reduzindo o Gemma 2B de `2,5B` para `542.720` treináveis.
- **Como ler:** Siga Inputs dividindo-se à esquerda no bloco azul congelado e à direita pela ampulheta estreita de posto 8 (`Alpha -> Beta`) antes de somar.
- **Insight:** Adaptação downstream não exige expressividade de posto completo; congelar a base e aprender um ajuste de posto 8 preserva o pré-treino cortando parâmetros em >100×.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-04.svg

```text
Inputs -> [Frozen W (2048x2048, 4.19M)]  +  [Alpha(2048x8) -> Beta(8x2048), 32.8k] -> Outputs
```

### Figure 16.5 (p. 606, PDF 611) — Uso de Memória na GPU: Fine-Tuning Completo vs. LoRA
- **O que mostra:** Quebra visual em blocos da VRAM (`Total = parâmetros + gradientes + estado Adam (2×) + ativações`): treino normal estoura 40 GB (`~10 GB + 30 GB + ativações`), enquanto LoRA derruba gradientes + Adam para dezenas de MB.
- **Como ler:** Compare os blocos âmbar (gradientes) e vermelhos (estado Adam) entre Normal e LoRA — os pesos azuis continuam 10 GB, mas âmbar/vermelho caem ~1.000×.
- **Insight:** A VRAM do acelerador — não a vazão de FLOPs — é o gargalo principal do fine-tuning de LLMs, e pesos congelados consomem zero memória de gradiente ou otimizador.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-05.svg

```text
Normal: [Params 10G][Grads 10G][Adam m+v 20G][Act] -> >40GB OOM!
LoRA:   [Params 10G][g][a][Act]  (massive free VRAM headroom!)
```

### Figure 16.6 (p. 609, PDF 614) — Aprendizado por Reforço com Feedback Humano (RLHF) em 3 Etapas
- **O que mostra:** Fluxo RLHF de 3 colunas da OpenAI (Ouyang et al., 2022): Etapa 1 SFT em demonstrações humanas -> Etapa 2 ranqueamento humano (`D > C > A = B`) para treinar o Modelo de Recompensa escalar -> Etapa 3 atualizações iterativas de política via PPO.
- **Como ler:** Leia da esquerda para a direita nos três cartões (SFT azul -> RM âmbar -> laço PPO verde) para ver como preferências humanas não diferenciáveis viram gradientes.
- **Insight:** Ranquear respostas candidatas é muito mais barato que redigir do zero e treina um Modelo de Recompensa que permite ao PPO superar iterativamente o teto humano do SFT.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-06.svg

```text
Step 1: Human demos -> SFT | Step 2: Rank D>C>A=B -> Reward Model(r) | Step 3: Policy -> RM(r) -> Constrained PPO loop
```

### Figure 16.7 (p. 611, PDF 616) — Arquitetura Multimodal PaliGemma: Imagens como 256 Vetores de Tokens
- **O que mostra:** Um encoder visual de `400M` projetando a imagem de teste em `(256, 2048)` vetores concatenados antes dos tokens de texto no Transformer PaliGemma de `2,92B` para legenda, VQA e detecção.
- **Como ler:** Siga os fluxos superior (imagem -> 256 vetores) e inferior (texto -> L vetores) fundindo-se numa única sequência `[256 img | L texto]`.
- **Insight:** Como Transformers processam sequências arbitrárias, projetar patches de imagem em `hidden_dim` transforma um LLM de texto num modelo visão-linguagem geral.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-07.svg

```text
Image -> [400M Vision Enc -> (256,2048)] --+
                                           +-> [PaliGemma 3B Transformer] -> Caption / VQA / <loc> Box
Text  -> [Tokenizer 257k  -> (L,  2048)] --+
```

### Figure 16.8 (p. 615, PDF 620) — Reenquadrando Caixas Delimitadoras Numéricas como Tokens Especiais `<loc>`
- **O que mostra:** Como o PaliGemma responde `'detect glasses\n'` com `<loc0280><loc0371><loc0380><loc0685> glasses` — quatro coordenadas quantizadas `0..1024` `(y1, x1, y2, x2)` reescaladas para desenhar a caixa vermelha sobre os óculos.
- **Como ler:** Associe cada token `<locXXXX>` à direita com a borda correspondente `(topo y1, esquerda x1, base y2, direita x2)` da caixa vermelha na grade 1024×1024 à esquerda.
- **Insight:** Discretizar coordenadas contínuas em tokens do vocabulário permite a um LLM de próximo token fazer localização espacial sem cabeça regressora dedicada.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-08.svg

```text
"detect glasses\n" -> "<loc0280><loc0371><loc0380><loc0685> glasses" -> (y1,x1,y2,x2) * (H,W)/1024 -> Red Box!
```

### Figure 16.9 (p. 618, PDF 623) — Virada na Escala de LLMs (2018–2025): Parâmetros Variados vs. Explosão de Tokens
- **O que mostra:** Dois gráficos logarítmicos (`2018–2025`) de grandes LLMs de especificação aberta: contagem de parâmetros varia amplamente desde o GPT-3 (esquerda) enquanto tokens de pré-treino sobem exponencialmente até `15T+` (direita).
- **Como ler:** Contraste a nuvem dispersa pós-2020 à esquerda (modelos dimensionados para deploy como Gemma 7B/27B) com a diagonal ascendente firme à direita (tokens subindo >1.000×).
- **Insight:** O GPT-3 foi subtreinado para seus 175B; a escala moderna prioriza treinar modelos menores e viáveis em produção com trilhões de tokens a mais — aproximando o muro de dados humanos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-09.svg

```text
Left (Params 2018-2025): 0.1B -> 175B (GPT-3) -> varied 7B..405B (Gemma/Llama)
Right (Tokens 2018-2025): 1B -> 300B (GPT-3) -> 1.4T -> 6T -> 15T+ (exponential climb!)
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONTRADICTS] Thinking Machines Lab 'LoRA Without Regret' (Set 2025): LoRA Só na Atenção Perde Qualidade; Aplique Também em MLPs/MoE com LR ~10× Maior (2025-09-29)
- **Fonte primária:** https://thinkingmachines.ai/blog/lora/ (John Schulman & Thinking Machines Lab · Thinking Machines Lab — Connectionism Technical Blog)
- **O que mudou:** Na Seção 16.8 (pp. 603–605), Chollet e Watson seguem a convenção inicial de aplicar LoRA apenas às projeções de atenção (`query_dense` e `key_dense` via `enable_lora(rank=8)`). Experimentos controlados de John Schulman e Thinking Machines Lab (set 2025) mostraram que LoRA só na atenção fica sistematicamente atrás do Full Fine-Tuning — igualar FullFT sem perda exige (1) aplicar LoRA em **todas as camadas lineares, incluindo MLPs/FFNs e MoE**, (2) usar uma **taxa de aprendizado ~10× maior** que no FullFT e (3) evitar batches grandes demais. Surpreendentemente, em RL com Recompensas Verificáveis (RLVR/GRPO), até LoRA rank-1 iguala FullFT.
- **Relação com o Cap. 5:** Atualiza e contradiz parcialmente a receita de LoRA restrita à atenção na Seção 16.8: limitar LoRA a `query`/`key` deixa acurácia relevante na mesa frente a aplicar LoRA em todas as camadas lineares.
- **Ação prática:** Ao fazer fine-tuning de LLMs com LoRA em 2025–2026, aplique em TODAS as projeções lineares (atenção + MLP/MoE), eleve o learning rate ~10× frente ao full fine-tuning e considere LoRA de baixo rank primeiro em pós-treino RLVR/GRPO.
