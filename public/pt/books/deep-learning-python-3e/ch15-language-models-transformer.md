# DLWP3 Capítulo 15: Modelos de linguagem e o Transformer

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 518–572 (PDF 523–577)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch15-language-models-transformer
- **Verificação:** 10/10 (2026-12-31) · Ledger 49/53 extracted

> **Resumo direto:** Classificar diretamente todas as frases possíveis de saída é combinatoriamente impossível (`20.000^4 = 160 quatrilhões` de sequências de 4 palavras), então modelos de linguagem fatoram a geração na previsão do próximo token `p(token|tokens passados)` rodada de forma autoregressiva na inferência. RNNs encoder-decoder falham em sequências longas porque espremem toda a frase de origem num único vetor de estado fixo e iteram passo a passo no tempo. O Transformer de Vaswani et al. substitui totalmente a recorrência por Atenção Multi-Cabeças de Produto Escalar Escalado (`sum(softmax(Q·K^T / sqrt(d)) * V)`), redes feed-forward ReLU de duas camadas, `LayerNormalization`, conexões residuais, máscara causal e `PositionalEmbedding` aprendido — treinando 3× mais rápido em paralelo com metade dos parâmetros enquanto vence a GRU na tradução (67% vs. 65%) e escala para o RoBERTa pré-treinado de 124M parâmetros (`93,66%` no IMDb em apenas 1 época). Conceitualmente, o Transformer é um banco de dados contínuo e interpolativo de programas vetoriais não lineares — o que explica tanto sua generalização impressionante quanto sua tendência a alucinar.

## §15.1 · Modelagem de Linguagem Autoregressiva `p(token|passado)`: Treino e Cirurgia de Inferência na GRU de Shakespeare (pp. 518–527)

> **Ideia simples:** É impossível classificar diretamente todas as frases possíveis (`20.000^4 = 160 quatrilhões` de combinações de 4 palavras; há menos átomos no universo do que frases de 20 palavras!). Em vez disso, um **modelo de linguagem** prevê a distribuição de probabilidade apenas do próximo token dados os anteriores, `p(token | tokens passados)`. Treinado em blocos deslocados de 100 caracteres de Shakespeare (`67` caracteres, GRU de `4,02M` parâmetros, ~70% de acurácia), gera falas novas num **laço de realimentação autoregressivo** que propaga explicitamente o estado interno da GRU passo a passo.

Sec. 15.1 — Por que Modelos de Linguagem Preveem Um Token por Vez (pp. 518–519): Classificação gera 1 ou N números, mas tradução, QA e geração exigem emitir strings de tamanho variável. Prever a sequência inteira como classe única é impossível (`20.000^4 = 160 quatrilhões` de combinações de 4 palavras; menos átomos no universo observável do que frases de 20 palavras). Fatorar o problema em `p(token | tokens passados)` reduz a saída ao tamanho `|V|` enquanto permite gerar textos arbitrários num laço.

Sec. 15.1.1 — Treinando uma GRU de Caracteres em Shakespeare (pp. 519–523, Listings 15.1–15.5): Baixa-se `shakespeare.txt` fatiando em blocos de `sequence_length = 100` onde `features = shakespeare[:-1]` e `labels = shakespeare[1:]` (deslocamento exato de +1 caractere! Listing 15.2). Usa-se `TextVectorization(standardize=None, split='character', output_sequence_length=100)` preservando maiúsculas, quebras de linha e pontuação (`vocabulary_size = 67`, Listing 15.3). Pipeline: `dataset.shuffle(10_000).batch(64).cache()`. Modelo (Listing 15.4): `Input((100,)) -> Embedding(67, 256) -> GRU(1024, return_sequences=True) -> Dropout(0.1) -> Dense(67, activation='softmax')`, somando **`4.024.131` parâmetros (`15,35 MB`)**. Cada lote de `64 × 100` realiza **`6.400` classificações individuais**; o Keras faz a média de `sparse_categorical_crossentropy` e `sparse_categorical_accuracy` primeiro ao longo da sequência e depois no lote. Compilado com `optimizer='adam'` por **20 épocas** -> atinge **~70%** de acurácia no próximo caractere!

Sec. 15.1.2 — Cirurgia de Inferência Autoregressiva e Por que Bidirecionalidade Trapaceia (pp. 524–527, Listings 15.6–15.8): No treino, `model` consome 100 tokens de vez com estado implícito; na geração, precisamos alimentar **1 token por vez** propagando `state` explicitamente. Solução (**cirurgia de modelo**, Listing 15.6): cria-se `generation_model` recebendo `(token_ids: (1,), state: (1024,))` com `GRU(1024, return_state=True)(x, initial_state=input_state)` retornando `(outputs, output_state)` e transfere-se os pesos via **`generation_model.set_weights(model.get_weights())`**! Protocolo (Listings 15.7–15.8): (1) **Preparar estado ('prime')** a partir de `zeros((1, 1024))` alimentando o prompt `'KING RICHARD III:'` caractere por caractere; (2) **Laço autoregressivo** (`max_length = 250`): seleciona `argmax` (guloso), anexa e realimenta junto com o novo `state`. **Lei crítica da causalidade (p. 527):** trocar `GRU` por `Bidirectional(GRU)` faz a acurácia de treino disparar **acima de 99% imediatamente** enquanto **destrói totalmente a geração** — o modelo trapaceia lendo o próximo token futuro! Note também que, diferente de classificadores (`model.predict()`), modelos de linguagem exigem um **laço de inferência substancial** inexistente no `model.fit()`.

### Princípio: Imponha Causalidade Estrita Esquerda-Direita no Treino e Propague Estado Explicitamente na Inferência
- **Regra:** Treine modelos de linguagem autoregressivos de forma estritamente causal (nunca bidirecional!) em sequências deslocadas em +1, e monte um grafo de inferência com passagem explícita de estado (ou KV-cache) via `set_weights()` para decodificar token a token.
- **Por que vale:** Qualquer fluxo reverso de informação vaza o rótulo exato `x[t+1]` para o passo `t`, produzindo falsa acurácia >99% no treino e colapso total na geração livre.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet demonstra a intratabilidade da classificação direta de sequências (`20.000^4 = 160 quatrilhões`; menos átomos no universo que sequências de 20 palavras); define `p(token|past tokens)`; treina `Embedding(67,256) -> GRU(1024) -> Dropout(0.1) -> Dense(67, softmax)` de 67 caracteres (`4.024.131` parâmetros, 6.400 rótulos/lote, ~70% em 20 épocas); faz cirurgia de inferência (`return_state=True`, `set_weights()`); prepara o estado em `'KING RICHARD III:'` e decodifica 250 caracteres; e explica por que `Bidirectional(GRU)` trapaceia (>99% treino, geração quebrada) (pp. 518–527, Listings 15.1–15.8).

**Inferência:**
- Note que o Listing 15.6 omite `Dropout(0.1)` ao montar `generation_model`, e mesmo assim `set_weights()` funciona perfeitamente porque `Dropout` tem 0 pesos! Além disso, a decodificação gulosa (`argmax`) funciona num teste curto de 250 caracteres, enquanto o Capítulo 16 introduz temperatura, Top-K e Top-P para evitar repetições em LLMs maiores.

*O exemplo trabalhado reproduz diretamente os Listings 15.4, 15.6 e 15.7–15.8 das págs. PDF 527–531.*

### Exemplo Prático (Criado): GRU de Caracteres em Shakespeare: Grafo de Treino vs. Cirurgia Autoregressiva com Estado (Listings 15.4, 15.6–15.8)
- **Cenário:** Treinar um modelo de linguagem por caractere de 4,02M parâmetros em `shakespeare.txt` (janelas de 100 caracteres) e convertê-lo num gerador passo a passo com estado inicializado por `'KING RICHARD III:'`.
- **Implementação:** Treine em pares deslocados de 100 caracteres (`x=s[:-1], y=s[1:]`), crie `generation_model` de 1 passo expondo `initial_state` e `output_state`, copie pesos via `set_weights()`, aqueça o estado com o prompt e rode `argmax` por 250 passos.

```text
# Inference surgery: 1-token input + explicit GRU state (Listing 15.6)
inputs = keras.Input(shape=(1,), dtype="int", name="token_ids")
input_state = keras.Input(shape=(hidden_dim,), name="state")
x = layers.Embedding(vocabulary_size, embedding_dim)(inputs)
x, output_state = layers.GRU(hidden_dim, return_state=True)(x, initial_state=input_state)
outputs = layers.Dense(vocabulary_size, activation="softmax")(x)
generation_model = keras.Model(inputs=(inputs, input_state), outputs=(outputs, output_state))
generation_model.set_weights(model.get_weights())  # Dropout has 0 weights!

# Prime state on prompt, then decode 250 chars autoregressively (Listings 15.7-15.8)
state = keras.ops.zeros(shape=(1, hidden_dim))
for token_id in [char_to_id[c] for c in "\nKING RICHARD III:\n"]:
    predictions, state = generation_model((keras.ops.expand_dims([token_id], axis=0), state))

generated_ids = []
for _ in range(250):
    next_char = int(np.array(keras.ops.argmax(predictions, axis=-1)[0]))
    generated_ids.append(next_char)
    predictions, state = generation_model((keras.ops.expand_dims([next_char], axis=0), state))
```

- **Resultado:** Após 20 épocas (~2 min), atinge ~70% de acurácia no próximo caractere e gera diálogo fluente estilo Shakespeare (`Stay, men! hear me speak. FRIAR LAURENCE: ...`).

### Como Aplicar
1. Formate o treino como `(tokens[:-1], tokens[1:])` para cada posição prever o token imediatamente seguinte.
2. Garanta zero vazamento do futuro: use RNNs estritamente unidirecionais ou máscaras causais (`use_causal_mask=True`).
3. Compile com `sparse_categorical_crossentropy` e `sparse_categorical_accuracy` sobre todo o vocabulário.
4. Na inferência, separe o priming do prompt da geração token a token e mantenha em cache o estado recorrente (ou KV-cache em Transformers) para evitar recomputar o prefixo inteiro.
- **Onde usar:** Qualquer gerador autoregressivo de texto, código, música ou fluxos de eventos.
- **Quando NÃO usar:** Tarefas puras de classificação ou busca onde encoders bidirecionais (como RoBERTa) leem toda a entrada de uma vez sem gerar tokens.
- **Verificação:** Verifique que a acurácia de treino NÃO salta instantaneamente para >99% na época 1 (sinal vermelho de vazamento do futuro!) e inspecione texto gerado em vários prompts.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Envolver a RNN de um modelo de linguagem em `Bidirectional(...)` — vazando o token alvo `t+1` para o passo `t` (falsa acurácia >99% e geração inútil).
- [Erro comum] Remover maiúsculas ou quebras de linha num LM de caracteres, destruindo a estrutura dos diálogos e pontuação.
- [Erro comum] Reprocessar todo o prefixo do zero a cada passo de decodificação sem propagar o estado da RNN (ou KV-cache), transformando O(N) em O(N²).

### Links
- [undefined] **undefined/undefined**: O Capítulo 16 escala exatamente este paradigma autoregressivo `p(token|passado)` de uma GRU de 4M em Shakespeare para mini-GPT no C4, KV-cache, amostragem e LLMs Gemma.
- [undefined] **undefined/undefined**: Conecta-se diretamente à explicação de Chip Huyen sobre modelagem autoregressiva de próximo token e por que a inferência é sequencial/limitada por memória frente ao treino paralelo.

- **Termos de busca:** language model, p(token|past tokens), 160 quadrillion 20000^4, Shakespeare GRU, sequence_length 100, vocabulary_size 67, 4024131 params, autoregressive inference surgery, return_state True, set_weights, prompt priming, Bidirectional GRU cheating 99 percent, modelo de linguagem autoregressivo, cirurgia inferência

---

## §15.2 · Tradução Sequência-para-Sequência (Inglês -> Espanhol) e o Gargalo das RNNs Encoder-Decoder (pp. 527–537)

> **Ideia simples:** Tradução não pode mapear palavra `N` na palavra `N` passo a passo (`'I will bring the bag to you'` -> `'Te traeré la bolsa'`, onde a PRIMEIRA palavra em espanhol `'Te'` vem da ÚLTIMA em inglês `'you'`!). O padrão **seq2seq** usa um **Encoder** para ler toda a frase de origem primeiro e um **Decoder** causal para gerar a tradução de `[start]` até `[end]`. Um Encoder GRU Bidirecional + Decoder GRU de `34,87M` parâmetros atinge **65%** de acurácia de próximo token na validação — mas esbarra em dois muros: espremer toda a frase num único vetor gargalo de 1024-D e esquecer sequências além de ~100 tokens.

Sec. 15.2 e 15.2.1 — Paradigma Seq2Seq e Preparo do `spa-eng.zip` (pp. 527–531, Fig. 15.1, Listings 15.9–15.10): Envolve-se cada frase em espanhol com `'[start] ' + spanish + ' [end]'`, embaralhando em **`70%` treino / `15%` val / `15%` teste**. Duas camadas `TextVectorization` (`vocab_size=15.000`, inglês `sequence_length=20`, espanhol `21` para fatiar entrada `spa[:, :-1]` e rótulo `spa[:, 1:]` ambos de tamanho `20`). Customização vital (Listing 15.9): preservar `[` e `]` em `custom_standardization` para diferenciar `'[start]'` da palavra `'start'`, e remover `'¿'` além da pontuação padrão (em produção, pontuação vira token próprio!). **Perda mascarada via `sample_weights` (Listing 15.10):** retorna `(features, labels, sample_weights=(labels != 0))` com `weighted_metrics=['accuracy']` para zeros de padding NÃO distorcerem loss nem acurácia!

Sec. 15.2.2 — Por que RNN 1-para-1 Falha e Construindo o Seq2Seq GRU (pp. 531–537, Fig. 15.2, Listings 15.11–15.13): Uma LSTM simples falha quando a ordem das palavras muda entre idiomas (`'I will bring the bag to you'` -> `'Te traeré la bolsa'`). Seq2Seq GRU (Listings 15.11–15.12): **Encoder** = `Embedding(15.000, 256, mask_zero=True) -> Bidirectional(GRU(1024), merge_mode='sum')` (bidirecional no encoder é excelente pois não prevemos tokens de origem; `merge_mode='sum'` mantém dimensão `1024` igual à do decoder!). **Decoder** = `Embedding(15.000, 256, mask_zero=True) -> GRU(1024, return_sequences=True)(x, initial_state=encoder_output) -> Dropout(0.5) -> Dense(15.000, activation='softmax')` (unidirecional para não vazar o futuro!). Total: **`34.869.912` parâmetros (`133,02 MB`)**. Treinado 15 épocas com Adam -> **`65%` de acurácia de validação**.

Alerta de Avaliação e Limites Fundamentais das RNNs (pp. 535–537): Acurácia de próximo token (`65%`) assume tokens `0..N` 100% corretos (teacher forcing), enquanto a inferência real (Listing 15.13) usa suas próprias previsões; sistemas reais adotam métricas como **BLEU**. Embora o **Google Tradutor de ~2017** usasse uma pilha de 7 LSTMs nesse estilo, RNNs seq2seq sofrem de **dois limites estruturais**: (1) **Gargalo do encoder**: comprimir a frase inteira num único vetor fixo limita o tamanho e complexidade das frases; (2) **Esquecimento progressivo**: ao chegar ao ~100º token, quase nada resta do início da sequência.

### Princípio: Leia a Origem Inteira Bidirecionalmente, Decodifique Causalmente e Mascare Padding na Perda e na Atenção
- **Regra:** Use encoder bidirecional para ler toda a origem antes de gerar o token 1, mantenha o decoder estritamente causal, passe `sample_weights = (labels != 0)` com `weighted_metrics` e nunca confie apenas em acurácia com teacher forcing para julgar tradução.
- **Por que vale:** Divergências de ordem de palavras exigem visão da frase inteira, enquanto padding sem máscara infla artificialmente a acurácia premiando previsões fáceis de zero.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta o padrão seq2seq encoder-decoder (Fig. 15.1); prepara `spa-eng` em `70/15/15` (`vocab_size=15.000`, `sequence_length=20`, padronização preservando `[`/`]` e removendo `¿`, `sample_weights = labels != 0`); usa `'I will bring the bag to you'` -> `'Te traeré la bolsa'` para mostrar por que RNN 1-para-1 falha; implementa Encoder `Bidirectional(GRU(1024), merge_mode='sum')` + Decoder GRU(1024) causal (`34.869.912` parâmetros, 65% val, Fig. 15.2); alerta sobre acurácia com teacher forcing vs. BLEU; cita o Google Tradutor de ~2017 com 7 LSTMs; e diagnostica o gargalo de vetor único e o esquecimento após ~100 tokens (pp. 527–537, Listings 15.9–15.13).

**Inferência:**
- Note uma diferença sutil entre o Listing 15.13 (decodificação RNN) e o Listing 15.19 (decodificação Transformer): no Listing 15.13, `spanish_tokenizer` retorna tamanho `21` e passa direto (funciona pois a GRU aceita `(None,)`), enquanto no Listing 15.19 é obrigatório fatiar `tokenized_target_sentence[:, :-1]` para tamanho `20` porque a tabela de `PositionalEmbedding` tem tamanho fixo `20`!

*O exemplo trabalhado reproduz diretamente os Listings 15.10–15.12 das págs. PDF 536–538.*

### Exemplo Prático (Criado): Dataset Seq2Seq Mascarado e GRU Encoder Bidirecional / Decoder Causal (Listings 15.10–15.12)
- **Cenário:** Traduzir frases de inglês para espanhol lidando com inversão sintática (`'you'` -> `'Te'`) e excluindo zeros de padding da loss e métricas.
- **Implementação:** Retorne `(features, labels, sample_weights = labels != 0)` do `tf.data`, codifique a origem com `Bidirectional(GRU(1024), merge_mode='sum')` e passe `encoder_output` como `initial_state` da GRU causal do decoder.

```text
# Dataset with pad-excluding sample_weights (Listing 15.10)
def format_dataset(eng, spa):
    eng = english_tokenizer(eng)
    spa = spanish_tokenizer(spa)  # length = sequence_length + 1 = 21
    features = {"english": eng, "spanish": spa[:, :-1]}
    labels = spa[:, 1:]
    sample_weights = labels != 0  # ignore [PAD] zeros in loss & weighted_metrics!
    return features, labels, sample_weights

# Seq2Seq RNN (Listings 15.11-15.12): 34,869,912 params -> 65% val accuracy
source = keras.Input(shape=(None,), dtype="int32", name="english")
x = layers.Embedding(15_000, 256, mask_zero=True)(source)
encoder_output = layers.Bidirectional(layers.GRU(1024), merge_mode="sum")(x)

target = keras.Input(shape=(None,), dtype="int32", name="spanish")
x = layers.Embedding(15_000, 256, mask_zero=True)(target)
x = layers.GRU(1024, return_sequences=True)(x, initial_state=encoder_output)
x = layers.Dropout(0.5)(x)
target_predictions = layers.Dense(15_000, activation="softmax")(x)
seq2seq_rnn = keras.Model([source, target], target_predictions)
seq2seq_rnn.compile(optimizer="adam", loss="sparse_categorical_crossentropy", weighted_metrics=["accuracy"])
```

- **Resultado:** Atinge `65%` de acurácia de validação em 15 épocas com boas traduções curtas (`'I think they're happy.' -> 'yo creo que son felices'`), mas degrada em frases longas pelo gargalo do vetor único.

### Como Aplicar
1. Envolva sequências alvo com tokens explícitos `[start]` e `[end]` protegendo colchetes na padronização customizada.
2. Defina o comprimento do tokenizador alvo como `sequence_length + 1` para `spa[:, :-1]` e `spa[:, 1:]` alinharem perfeitamente.
3. Passe `sample_weights = labels != 0` e compile com `weighted_metrics=['accuracy']`.
4. Avalie traduções geradas ponta a ponta com BLEU/inspeção humana e evolua de RNN seq2seq para Atenção/Transformers fora de exemplos didáticos.
- **Onde usar:** Compreender a motivação histórica da atenção e criar baselines pequenos de encoder-decoder.
- **Quando NÃO usar:** Tradução automática em produção, resumo ou seq2seq em documentos longos — use sempre Atenção/Transformers em vez do gargalo de vetor único de RNN.
- **Verificação:** Confirme `sample_weights` booleano com `weighted_metrics` (sem isso a acurácia infla nos zeros de padding!) e teste traduções que exigem inversão de ordem de palavras.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Esquecer de proteger `[` e `]` ao remover pontuação no `TextVectorization` — transformando `'[start]'` na palavra comum `'start'`.
- [Erro comum] Usar `metrics=['accuracy']` sem pesos em alvos com padding — fazendo um modelo quebrado parecer ter 80% de acurácia só prevendo zeros.
- [Erro comum] Tornar o decoder `Bidirectional` — permitindo que espie o token futuro `t+1`.

### Links
- [undefined] **undefined/undefined**: Combina a GRU Bidirecional (no encoder) e a GRU causal (no decoder) do Capítulo 13 num modelo de tradução encoder-decoder.
- [undefined] **undefined/undefined**: Conecta-se diretamente à análise de Chip Huyen sobre por que métricas de referência como BLEU e perplexidade com teacher forcing divergem da qualidade real percebida pelo usuário.

- **Termos de busca:** sequence-to-sequence, seq2seq, English Spanish translation spa-eng, start end tokens, custom_standardization, sample_weights weighted_metrics, Bidirectional GRU merge_mode sum, 34869912 params, BLEU score, teacher forcing vs inference, Google Translate 2017 7 LSTM, single vector bottleneck, tradução encoder decoder

---

## §15.3–15.8 · Atenção, Einsum, Multi-Cabeças Q/K/V, Encoder/Decoder do Transformer e `PositionalEmbedding` Aprendido (pp. 538–559)

> **Ideia simples:** Em vez de obrigar uma RNN a decorar um livro de 100.000 palavras de olhos fechados, a **Atenção** permite que cada token consulte diretamente qualquer outro token, pontue relevância via produto escalar escalado (`softmax(Q·K^T / sqrt(head_dim))`) e recupere uma soma ponderada de vetores Value em múltiplas **cabeças** paralelas. Combinando Atenção Multi-Cabeças + rede Feed-Forward ReLU de 2 camadas com **conexões residuais** e **`LayerNormalization`**, obtemos `TransformerEncoder` (bidirecional + máscara de padding) e `TransformerDecoder` (+ máscara causal + atenção cruzada). Pegadinha vital: atenção pura trata tokens como **conjunto** sem ordem (só **58%** na tradução!) — somar **`PositionalEmbedding`** aprendido salta a acurácia para **67%** com **metade dos parâmetros (`14,43M` vs. `34,87M`)** e **épocas 3× mais rápidas**!

Sec. 15.3 e Quadro — Intuição da Atenção e Notação Einsum (pp. 538–540, Fig. 15.3): *Attention Is All You Need* (Vaswani et al., 2017) provou que atenção sozinha — sem NENHUMA RNN — constrói modelos sequenciais superiores. Analogia: programar previsão do tempo consultando seletivamente o Cap. 13 deste livro aberto na mesa vs. uma RNN fechando o livro e tentando lembrar tudo de cor. **Einsum (`np.einsum` / `keras.ops.einsum` / `layers.EinsumDense`, pp. 539–540):** atribui uma letra por eixo; letras repetidas multiplicam; letras ausentes na saída são somadas (`ij->ji` transposta, `ij,jk->ik` matmul, `hij,jk->hik` matmul em lote, `i,i->` produto escalar).

Sec. 15.4 — Atenção Produto-Escalar Escalada e Multi-Cabeças Q/K/V (pp. 540–546, Figs. 15.4–15.7): Calcula-se todos os escores par-a-par de uma só vez com `einsum('btd,bsd->bts', target, source)` -> `softmax` -> soma ponderada `einsum('bts,bsd->btd', scores, source)` (Figs. 15.4–15.5). Adicionar projeções `Dense` aprendíveis (`W_Q, W_K, W_V, W_O`) traz a metáfora de busca (Fig. 15.6): **Query** (`'dogs on the beach'`), **Keys** (tags `Beach/Dog/Tree`), **Values** (fotos ranqueadas). Duas sacadas vitais de Vaswani et al.: (1) **Escalar por `1 / sqrt(head_dim)`** antes da softmax evita saturação dos gradientes em vetores longos; (2) **Atenção Multi-Cabeças** (Fig. 15.7) roda `num_heads` projeções paralelas para cada cabeça focar num aspecto distinto (sujeito, verbo, objeto, pontuação) sem diluir tudo numa média só, concatenando e projetando em `output_dense` (`layers.MultiHeadAttention(num_heads, key_dim)`).

Sec. 15.5 e 15.6 — `TransformerEncoder`, `TransformerDecoder`, `LayerNormalization` e Máscara Causal (pp. 546–552, Fig. 15.8, Listings 15.14–15.15): **Autoatenção (self-attention)** (`query=key=value=x`) contextualiza cada palavra pelas vizinhas (desambiguando `'station'` via `'train'`). Por que não empilhar só atenção? Porque atenção pura é recombinação linear — sem não-linearidade, 100 camadas colapsam numa única multiplicação matricial! A **rede Feed-Forward de 2 camadas** (`Dense(2048, relu) -> Dense(256)`) traz não-linearidade por token: **atenção troca informação ao longo da sequência; FFN transforma cada token individualmente**. Cada sub-bloco recebe **Residual (`x + residual`) + `LayerNormalization()`**. Por que `LayerNormalization` em vez de `BatchNormalization` (p. 549)? `BatchNormalization` mistura amostras no eixo do lote `(0,1,2)`, prejudicando sequências; `LayerNormalization` normaliza só em `axis=-1` de forma independente por token/sequência! A **máscara de padding** (`source_mask[:, None, :]`) zera atenção a `[PAD]`. O **`TransformerDecoder` (Listing 15.15)** tem **3 sub-blocos**: (1) **Autoatenção Mascarada** com **`use_causal_mask=True`** (matriz triangular inferior impedindo espiar o futuro!); (2) **Atenção Cruzada** (`Q=target, K/V=encoder_output`); (3) **Feed-Forward**.

Sec. 15.7 e 15.8 — A Revelação de 58% -> 67% e `PositionalEmbedding` Aprendido (pp. 552–559, Listings 15.16–15.19): Montando o Transformer (`hidden_dim=256`, `intermediate_dim=2048`, `num_heads=8`) temos **`14.428.824` parâmetros (`55,04 MB`)** — menos da METADE da GRU (`34,87M`)! Porém sem posição atinge apenas **`58%`** (7 pontos ABAIXO da GRU!). Motivo: **atenção pura é um operador de conjunto invariante à ordem** — embaralhar as palavras gera os mesmos produtos escalares! Em vez de senos/cossenos fixos de Vaswani et al., Chollet implementa o **`PositionalEmbedding` aprendido** (Listing 15.17): calcula `positions = ops.cumsum(ops.ones_like(inputs), axis=-1) - 1`, busca embeddings de posição e **soma** ao embedding de token. Retreinando por 30 épocas (Listing 15.18): salta de `58%` para **`67%`** (superando a GRU com METADE dos parâmetros!) E **cada época roda ~3× mais rápido** na GPU/TPU por eliminar o laço sequencial! Além disso, enquanto a RNN estagnou por volta da época 5, o Transformer continuou melhorando até a época 30.

### Princípio: Combine Atenção Multi-Cabeças Paralela com Não-Linearidade Feed-Forward, LayerNorm, Residuais e Embeddings Posicionais
- **Regra:** Sempre injete informação posicional na entrada do Transformer, pareie cada atenção com FFN de 2 camadas + Residual + `LayerNormalization`, passe máscaras de padding ao encoder/atenção cruzada e imponha `use_causal_mask=True` na autoatenção do decoder.
- **Por que vale:** Sem embeddings posicionais, atenção ignora ordem (58% vs. 67%); sem FFN, atenção empilhada é linear; sem `use_causal_mask`, o decoder trapaceia; e sem remover laços recorrentes, GPUs não paralelizam a sequência.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica atenção de Vaswani et al. (2017) pela analogia do livro aberto vs. fechado (Fig. 15.3) e notação Einsum (`keras.ops.einsum`, `EinsumDense`); deriva atenção por produto escalar (`btd,bsd->bts`, Figs. 15.4–15.5), analogia de busca Query/Key/Value (Fig. 15.6), escala `1/sqrt(head_dim)` e Atenção Multi-Cabeças (Fig. 15.7); constrói `TransformerEncoder` e `TransformerDecoder` (Listings 15.14–15.15, Fig. 15.8) contrastando `LayerNormalization` (`axis=-1`) vs. `BatchNormalization` (`axis=(0,1,2)`) e máscara causal triangular inferior (`use_causal_mask=True`); demonstra a queda para 58% sem posição (`14.428.824` parâmetros, Listing 15.16); implementa `PositionalEmbedding` aprendido (Listing 15.17); e atinge 67% em 30 épocas com 1/3 do tempo por época da GRU (Listings 15.18–15.19, pp. 538–559).

**Inferência:**
- Cinco pequenos detalhes editoriais da MEAP V03 detectados na inspeção visual: (1) pseudocódigo das pp. 544–545 projeta `query/key/value` mas ainda passa `target, source` ao `np.einsum` (e omite `:` no `for`); (2) p. 546 escreve `head_dim=...` mas o argumento real do Keras 3 é `key_dim` (correto nos Listings 15.14–15.15!); (3) pseudocódigo da p. 549 divide por `variance` em vez de `sqrt(variance + eps)`; (4) prosa da p. 551 grafa `use_casual_mask` (código Listing 15.15 usa corretamente `use_causal_mask=True`); (5) Listing 15.18 p. 557 usa `intermediate_dim = 2056` em vez de `2048`. Além disso, LLMs modernos (Llama, Gemma — Cap. 16) evoluíram de Post-Norm + posições absolutas para Pre-Norm (`RMSNorm`) + `RoPE` + `SwiGLU`.

*O exemplo trabalhado reproduz diretamente os Listings 15.14, 15.15 e 15.17 das págs. PDF 553, 555, 561.*

### Exemplo Prático (Criado): `TransformerDecoder` Completo em Keras 3 e `PositionalEmbedding` Aprendido (Listings 15.15 e 15.17)
- **Cenário:** Substituir o decoder GRU de 34,87M parâmetros por um decoder Transformer paralelo com máscara causal + embeddings posicionais aprendidos (`14,43M` parâmetros totais, épocas 3× mais rápidas, 67% na validação).
- **Implementação:** Some embeddings aprendidos de token e posição, rode autoatenção causal (`use_causal_mask=True`), rode atenção cruzada sobre `encoder_output` com máscara `source_mask[:, None, :]` e finalize com FFN ReLU de 2 camadas.

```text
from keras import layers, ops

class PositionalEmbedding(keras.Layer):
    def __init__(self, sequence_length, input_dim, output_dim):
        super().__init__()
        self.token_embeddings = layers.Embedding(input_dim, output_dim)
        self.position_embeddings = layers.Embedding(sequence_length, output_dim)
    def call(self, inputs):
        positions = ops.cumsum(ops.ones_like(inputs), axis=-1) - 1
        return self.token_embeddings(inputs) + self.position_embeddings(positions)

class TransformerDecoder(keras.Layer):
    def __init__(self, hidden_dim, intermediate_dim, num_heads):
        super().__init__()
        key_dim = hidden_dim // num_heads
        self.self_attention = layers.MultiHeadAttention(num_heads, key_dim)
        self.self_attention_layernorm = layers.LayerNormalization()
        self.cross_attention = layers.MultiHeadAttention(num_heads, key_dim)
        self.cross_attention_layernorm = layers.LayerNormalization()
        self.feed_forward_1 = layers.Dense(intermediate_dim, activation="relu")
        self.feed_forward_2 = layers.Dense(hidden_dim)
        self.feed_forward_layernorm = layers.LayerNormalization()
    def call(self, target, source, source_mask):
        residual = x = target
        x = self.self_attention(query=x, key=x, value=x, use_causal_mask=True)
        x = self.self_attention_layernorm(x + residual)
        residual = x
        x = self.cross_attention(query=x, key=source, value=source, attention_mask=source_mask[:, None, :])
        x = self.cross_attention_layernorm(x + residual)
        residual = x
        x = self.feed_forward_2(self.feed_forward_1(x))
        return self.feed_forward_layernorm(x + residual)
```

- **Resultado:** Sem `PositionalEmbedding`: `58%` val; com `PositionalEmbedding`: **`67%`** val em 30 épocas com **1/3 do tempo por época** e **<50% dos parâmetros** da GRU.

### Como Aplicar
1. Defina `key_dim = hidden_dim // num_heads` para a concatenação casar com `hidden_dim`, e dimensione `intermediate_dim` da FFN em `4×–8× hidden_dim` (`2048` para `256`).
2. Sempre some `PositionalEmbedding` (ou RoPE) antes do primeiro bloco de atenção.
3. Passe a máscara booleana `source_mask[:, None, :]` em `MultiHeadAttention(attention_mask=...)`.
4. Ative `use_causal_mask=True` em TODA autoatenção de decoder autoregressivo e treine por mais épocas que RNNs — Transformers continuam evoluindo bem além da época 5!
- **Onde usar:** Tradução seq2seq, modelagem de linguagem, classificação, fusão multimodal e qualquer problema sequencial de longo alcance em GPU/TPU.
- **Quando NÃO usar:** Sequências ultralongs (`>100 mil` tokens) onde autoatenção densa O(N²) estoura memória sem FlashAttention, janelas deslizantes ou alternativas de complexidade linear (Cap. 15 p. 559 destaca essa frente ativa de pesquisa!).
- **Verificação:** Verifique sensibilidade à permutação (embaralhar palavras DEVE mudar a saída após adicionar `PositionalEmbedding`!) e confirme `use_causal_mask=True` alterando o token futuro `t+1` e verificando que a saída no passo `t` fica idêntica.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Omitir embeddings posicionais — reduzindo o Transformer a um modelo sofisticado de conjunto (`58%` vs. `67%`).
- [Erro comum] Usar `BatchNormalization` em vez de `LayerNormalization` em blocos Transformer — corrompendo estatísticas entre sequências de tamanhos variados.
- [Erro comum] Esquecer `use_causal_mask=True` na autoatenção do decoder — deixando o token `t` espiar `t+1` no treino.

### Links
- [undefined] **undefined/undefined**: Transfere diretamente os blocos centrais de arquiteturas profundas do Capítulo 9 — conexões residuais e normalização — para cada sub-bloco do Transformer.
- [undefined] **undefined/undefined**: Conecta-se à explicação de Chip Huyen sobre por que a autoatenção O(N²) dita os limites de janela de contexto e o custo de memória do KV-cache no serving de LLMs.

- **Termos de busca:** Vaswani Attention Is All You Need 2017, einsum notation, keras.ops.einsum, EinsumDense, dot-product attention, Query Key Value QKV, scaled dot product sqrt(head_dim), MultiHeadAttention key_dim, self-attention, cross-attention, TransformerEncoder, TransformerDecoder, LayerNormalization vs BatchNormalization, use_causal_mask, PositionalEmbedding ops.cumsum, 58 percent to 67 percent, 14428824 params, 3x faster epochs, Transformer arquitetura, atenção multi-cabeças

---

## §15.9–15.12 · RoBERTa Pré-treinado via KerasHub (`93,66%` no IMDb em 1 Época!) e Por que Transformers Funcionam: Bancos de Programas Vetoriais (pp. 559–572)

> **Ideia simples:** Como Transformers paralelizam e prosperam em escala massiva, pré-treinar um encoder bidirecional via **Masked Language Modeling** (`p(token | tokens vizinhos)`, mascarando ~15% dos tokens com `[MASK]`) revolucionou a PLN. Carregar o **RoBERTa Base** de 124M parâmetros (`12` camadas encoder, pré-treinado em `160 GB` de texto da web por ~1 dia em `1.024 GPUs`) via `keras_hub`, empacotar os reviews do IMDb com `StartEndPacker` (`<s> ... </s> <pad>`), extrair o primeiro token `x[:, 0, :]` e fazer fine-tuning por **apenas UMA época** com `Adam(5e-5)` estoura o teto de 90,12% do Cap. 14 — atingindo **`93,66%`** no teste! Conceitualmente (Sec. 15.11), Transformers estendem o princípio Hebbiano do Word2Vec para um **banco de dados contínuo e interpolativo de programas vetoriais não lineares** — explicando tanto a generalização surpreendente quanto as alucinações.

Sec. 15.9.1 e 15.9.2 — BERT, Masked Language Modeling, RoBERTa e Backbones KerasHub (pp. 560–563, Listing 15.20): **BERT** (100M–300M parâmetros, 16 GB Wikipedia + 7.000 livros) empilha `TransformerEncoder`s bidirecionais pré-treinados via **Masked Language Modeling (MLM)**: substitui ~**15%** dos tokens por `[MASK]` e prevê **`p(token | tokens vizinhos)`** sem rótulos. **RoBERTa** (*Robustly Optimized BERT*) manteve a base mas escalou **10× os dados (`160 GB` da web**, ~1 dia em **1.024 GPUs**). Três requisitos obrigatórios para reusar qualquer modelo pré-treinado: (1) **tokenizador exato** (BPE subpalavras Unicode de 50.000 tokens), (2) **arquitetura exata**, (3) **pesos pré-treinados**. O `keras_hub` entrega os três em duas linhas: `Tokenizer.from_preset('roberta_base_en')` e `Backbone.from_preset('roberta_base_en')`! Um **Backbone** (como o cabo de uma chave de fenda que aceita pontas diferentes) mapeia IDs para `(lote, seq_len, 768)`: **`124.052.736` parâmetros (`473,22 MB`)**, `TokenAndPositionEmbedding` (`38,997M`) + **12 camadas `TransformerEncoder`** (`7.087.872` parâmetros cada).

Sec. 15.9.3 e Quadro (*De Onde Vêm os Dados de Pré-treino?*) (pp. 563–567, Listing 15.21): Recarregue o IMDb com `batch_size=16`. Reproduza o empacotamento exato do RoBERTa (`<s> tokens... </s> <pad>`) via **`keras_hub.layers.StartEndPacker(sequence_length=512, ..., return_padding_mask=True)`**. **Evolução dos Dados (pp. 566–567):** Transformer original (`4M` pares En-De) -> BERT (Wikipedia + `7.000` livros) -> GPT-2 (links de saída do Reddit) -> Llama da Meta (**15 trilhões de tokens** de fontes vagas — misturas de pré-treino viraram segredo comercial e moldam diretamente os vieses e forças do modelo!).

Sec. 15.10 — Fine-Tuning do RoBERTa no IMDb: `93,66%` em UMA Época! (pp. 567–568, Listings 15.22–15.23): Para condensar `(lote, 512, 768)` num único vetor por review, em vez de média/máximo grosseiros, usa-se o **primeiro token `x = x[:, 0, :]`** (`<s>`), pois a autoatenção bidirecional da última camada permite que a posição 0 faça **pooling contextual** de toda a frase! Acopla-se `Dropout(0.1) -> Dense(768, relu) -> Dropout(0.1) -> Dense(1, sigmoid)` (Listing 15.22), compila com taxa pequena **`Adam(5e-5)`** e treina por **1 única época** (Listing 15.23)! Resultado: **`93,66%` (`0,93664`, loss `0,1681`) no teste** — quebrando o teto de 90,12% do Cap. 14 (e RoBERTa Large de 300M passa de **95%**!).

Sec. 15.11 — *O Que Torna o Transformer Tão Eficaz?* (pp. 568–571, Síntese Teórica de Chollet): Liga o Word2Vec (Mikolov 2013, `V(king) - V(man) + V(woman) = V(queen)`) aos Transformers bilionários! Ambos convertem correlações de co-ocorrência em proximidade por cosseno — análogo ao **aprendizado Hebbiano** no cérebro (*'neurônios que disparam juntos se conectam'*). A atenção constrói espaços sucessivamente refinados com **duas propriedades-chave**: (1) **Continuidade semântica** (pequenos passos -> pequenas mudanças de sentido); (2) **Interpolação semântica** (pontos intermediários -> sentidos intermediários). Diferente do Word2Vec raso de 1 camada, Transformers profundos armazenam **milhões de 'programas vetoriais' não lineares** (ex.: `write_this_in_style_of_shakespeare(...)`). **Duas diferenças frente a um banco de dados comum (p. 570):** (1) é uma **curva contínua e interpolativa** — recupera muito mais do que foi inserido, gerando **tanto generalização quanto alucinações**; (2) guarda não só fatos, mas **principalmente programas vetoriais**. **Limite fundamental (p. 571):** percorrer um espaço interpolativo gera generalizações impressionantes, mas **não** sintetiza genuína inteligência inovadora de nível humano.

### Princípio: Faça Fine-Tuning de Backbones Pré-treinados com Empacotamento Exato e LR Baixa — e Trate Saídas como Interpolativas
- **Regra:** Carregue tokenizador + backbone casados via `keras_hub.models.*.from_preset()`, replique o empacotamento `StartEndPacker` do pré-treino, faça pooling em `x[:, 0, :]`, ajuste com LR baixa (`5e-5`) por 1–3 épocas e crie guardrails assumindo que alucinações interpolativas são intrínsecas.
- **Por que vale:** Preservar a tokenização do pré-treino e usar LR baixa protege os 124M+ pesos pré-treinados (destravando 93,66% em 1 época!), enquanto entender Transformers como bancos interpolativos esclarece por que alucinações exigem engenharia ativa.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica o MLM do BERT (`~15%` `[MASK]`, `p(token|tokens vizinhos)`, 16 GB Wikipedia + 7 mil livros) vs. RoBERTa (`160 GB` web, ~1 dia em 1.024 GPUs); carrega `roberta_base_en` via `keras_hub` (`124.052.736` parâmetros, 12 camadas encoder, vocabulário 50k); usa `StartEndPacker(sequence_length=512, return_padding_mask=True)` (`batch_size=16`); traça dados de pré-treino de 4M pares até 15 trilhões no Llama; usa `x[:, 0, :]` com `Adam(5e-5)` em 1 época -> **`93,66%`** (`0,93664`, >95% com Large 300M); e apresenta na Sec. 15.11 sua teoria ligando Word2Vec, aprendizado Hebbiano, continuidade/interpolação semântica, programas vetoriais não lineares, alucinações e os limites da interpolação (pp. 559–572, Listings 15.20–15.23).

**Inferência:**
- No Listing 15.21 (p. 565), `StartEndPacker` é instanciado dentro de `preprocess(text, label)` (traçado uma vez pelo `tf.data.map`), embora instanciá-lo fora de `preprocess` seja estilo mais limpo. Note também por que o fine-tuning com `Adam(5e-5)` funciona em apenas 1 época sem congelar o backbone: a taxa de aprendizado é 20× menor que o padrão `1e-3` do Adam, evitando esquecimento catastrófico das 12 camadas pré-treinadas!

*O exemplo trabalhado reproduz diretamente os Listings 15.20–15.23 das págs. PDF 566, 570–573.*

### Exemplo Prático (Criado): Fine-Tuning do `roberta_base_en` Pré-treinado com KerasHub no IMDb (`93,66%` em 1 Época, Listings 15.20–15.23)
- **Cenário:** Quebrar o teto de 90,12% do Capítulo 14 no IMDb fazendo fine-tuning de um encoder RoBERTa pré-treinado de 124M parâmetros com empacotamento exato `<s>...</s>`.
- **Implementação:** Carregue `Tokenizer` e `Backbone` via `from_preset('roberta_base_en')`, empacote em tamanho 512 com `StartEndPacker(return_padding_mask=True)`, pegue `x[:, 0, :]`, acople cabeça ReLU 768 + sigmoide e treine 1 época com `Adam(5e-5)`.

```text
import keras, keras_hub
from keras import layers

tokenizer = keras_hub.models.Tokenizer.from_preset("roberta_base_en")
backbone  = keras_hub.models.Backbone.from_preset("roberta_base_en")  # 124,052,736 params

packer = keras_hub.layers.StartEndPacker(
    sequence_length=512,
    start_value=tokenizer.start_token_id,
    end_value=tokenizer.end_token_id,
    pad_value=tokenizer.pad_token_id,
    return_padding_mask=True,
)
def preprocess(text, label):
    token_ids, padding_mask = packer(tokenizer(text))
    return {"token_ids": token_ids, "padding_mask": padding_mask}, label

inputs = backbone.input
x = backbone(inputs)[:, 0, :]  # contextual pooling via first <s> token!
x = layers.Dropout(0.1)(x)
x = layers.Dense(768, activation="relu")(x)
x = layers.Dropout(0.1)(x)
outputs = layers.Dense(1, activation="sigmoid")(x)
classifier = keras.Model(inputs, outputs)

classifier.compile(optimizer=keras.optimizers.Adam(5e-5), loss="binary_crossentropy", metrics=["accuracy"])
classifier.fit(train_ds.map(preprocess), validation_data=val_ds.map(preprocess), epochs=1)
# Test accuracy: 93.66% (0.93664, loss 0.1681) in ONE epoch!
```

- **Resultado:** Estoura o teto de 90,12% do Cap. 14 atingindo **`93,66%`** no teste em **1 época** (e >95% com RoBERTa Large 300M), trocando 4.000× mais parâmetros (`124M` vs. `30k`) por profunda compreensão contextual.

### Como Aplicar
1. Use `keras_hub.models.Tokenizer.from_preset()` e `Backbone.from_preset()` com exatamente o mesmo preset.
2. Reproduza o enquadramento do pré-treino (`StartEndPacker` com `return_padding_mask=True`) e reduza `batch_size` (`16`) para caber na VRAM.
3. Extraia o resumo contextual via `x[:, 0, :]` (`<s>`/`[CLS]`) e compile com taxa de aprendizado baixa (`2e-5` a `5e-5`).
4. Pese latência/custo vs. acurácia: se um bigrama de 30 mil parâmetros entrega 90,1% em 0,1 ms na CPU e o RoBERTa entrega 93,7% na GPU, valide se os +3,5% pagam o custo de inferência!
- **Onde usar:** Classificação de texto de alta precisão, NER, sentimento, reranking e extração semântica onde nuances contextuais importam e latência moderada de GPU é aceitável.
- **Quando NÃO usar:** Geração aberta de texto (RoBERTa é encoder bidirecional, NÃO decoder causal — use GPT/Gemma do Cap. 16!) ou endpoints de CPU de latência ultrabaixa onde um bigrama/modelo destilado basta.
- **Verificação:** Inspecione `next(iter(preprocessed_train_ds))` confirmando que `token_ids` inicia com `0` (`<s>`), termina com `2` (`</s>`), preenche com `1` (`<pad>`) e `padding_mask` é `False` nos pads.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Fazer fine-tuning de um Transformer pré-treinado de 124M com o padrão `1e-3` do Adam — destruindo os pesos pré-treinados logo nos primeiros lotes.
- [Erro comum] Pular `StartEndPacker` ou omitir `padding_mask`, deixando o RoBERTa atender sobre `<pad>` sem a fronteira `<s>` esperada.
- [Erro comum] Tratar um Transformer como motor simbólico infalível em vez de um banco de dados interpolativo contínuo de programas vetoriais sujeito a alucinações.

### Links
- [undefined] **undefined/undefined**: Conecta diretamente a teoria do 'banco de dados interpolativo contínuo' da Sec. 15.11 de volta à hipótese da variedade e aos limites de interpolação local do Capítulo 5.
- [undefined] **undefined/undefined**: Alinha-se diretamente ao *AI Engineering* de Chip Huyen sobre opacidade de dados de pré-treino, fine-tuning vs. baselines leves e por que alucinações nascem da interpolação probabilística.

- **Termos de busca:** BERT, RoBERTa, Masked Language Modeling MLM 15 percent MASK, 160GB web text 1024 GPUs, keras_hub from_preset roberta_base_en, 124052736 params 12 encoder layers, Backbone vs head, StartEndPacker 512 padding_mask, x[:, 0, :] pooling, Adam 5e-5, 93.66 percent IMDb 1 epoch, Llama 15 trillion tokens, why Transformers work, Hebbian learning, semantic continuity interpolation, vector programs, hallucinations, fine-tuning RoBERTa

---

## Todas as 8 Figuras Inspecionadas (Redesenhos Originais)

### Figure 15.1 (p. 528, PDF 533) — Aprendizado Sequência-para-Sequência: Treino vs. Inferência Autoregressiva
- **O que mostra:** Comparação entre a fase de treino Seq2Seq (teacher forcing prevendo a frase em espanhol deslocada em +1 em paralelo) e a inferência (iniciando em `[start]` e realimentando cada token até `[end]`).
- **Como ler:** Compare o painel azul superior de treino (alvo inteiro deslocado em +1) com o painel verde inferior de inferência (laço tracejado âmbar realimentando `'qué'` no Decoder).
- **Insight:** O treino roda com teacher forcing usando entradas reais, enquanto a inferência decodifica autoregressivamente um token por vez a partir das próprias previsões.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-01.svg

```text
TRAINING:  Source -> [Encoder] -> [Decoder + [start],qué,tiempo...] -> qué,tiempo,...,[end]
INFERENCE: Source -> [Encoder] -> [Decoder + [start]] -> 'qué' --(loop back)--> Decoder until [end]
```

### Figure 15.2 (p. 532, PDF 537) — Arquitetura de Gargalo em RNN Sequência-para-Sequência
- **O que mostra:** Um encoder `Bidirectional(GRU(1024))` comprimindo toda a frase de origem num ÚNICO vetor gargalo de 1024-D entregue como `initial_state` ao decoder causal `GRU(1024)`.
- **Como ler:** Siga o caminho vermelho do estado final do Encoder até o `initial_state` do Decoder — toda a informação da frase de origem precisa passar por esse único vetor fixo.
- **Insight:** Espremer a frase inteira num único vetor de estado cria um gargalo de informação que degrada rapidamente em frases longas ou complexas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-02.svg

```text
[Source] -> [Encoder Bi-GRU(1024)] ==(SINGLE 1024-D VECTOR)==> [Decoder Causal GRU(1024)] -> [Target]
```

### Figure 15.3 (p. 539, PDF 544) — O Conceito Geral de Atenção em Deep Learning
- **O que mostra:** Uma representação original passando pelo Mecanismo de Atenção para calcular escores contextuais (`0..1`), modulando a entrada numa Nova Representação focada.
- **Como ler:** Acompanhe a coluna esquerda (Original -> Mecanismo de Atenção -> Escores) e veja ambos os fluxos convergirem no painel focado à direita.
- **Insight:** A atenção permite amplificar partes contextualmente relevantes da entrada e silenciar o fundo diretamente, em vez de passar tudo por memória sequencial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-03.svg

```text
[Original Features] ----(blue)----> [New Focused Representation]
        |                                       ^
        v                                       |
[Attention Mech] -> [Scores 0..1] ---(amber)----+
```

### Figure 15.4 (p. 541, PDF 546) — Escores de Relevância por Produto Escalar do Alvo para os Tokens de Origem
- **O que mostra:** O verbo alvo `'traeré'` distribuindo pesos softmax sobre `'I will bring the bag to you'`, com setas fortes em `'I'`, `'will'` e `'bring'` e fracas no restante.
- **Como ler:** A espessura e opacidade das setas representam os pesos softmax que somam 1,0 nos 7 tokens de origem.
- **Insight:** Uma soma ponderada por softmax dos vetores de origem cria um atalho direto O(1) para qualquer palavra relevante, sem depender da distância.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-04.svg

```text
Target: "traeré"  ===> strong weights on ["I", "will", "bring"] | faint on ["the", "bag", "to", "you"]
```

### Figure 15.5 (p. 542, PDF 547) — Matriz 2D Completa de Escores de Atenção Sequência-para-Sequência
- **O que mostra:** Matriz mapa de calor `(target_len, source_len)` de `'Te traeré la bolsa [end]'` vs. `'I will bring the bag to you'`, destacando `'Te' -> 'you'` (`0,98`), `'traeré' -> 'I/will/bring'`, `'la' -> 'the'` e `'bolsa' -> 'bag'`.
- **Como ler:** Leia cada linha para um token em espanhol; células azul-brilhantes indicam quais colunas em inglês recebem maior peso na softmax daquela linha.
- **Insight:** Calcular `einsum('btd,bsd->bts', target, source)` alinha inversões de ordem (`'Te' <-> 'you'`) simultaneamente em toda a sequência na GPU.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-05.svg

```text
Rows(target) x Cols(source): 'Te'->'you'(0.98), 'traeré'->'I/will/bring', 'la'->'the', 'bolsa'->'bag'
```

### Figure 15.6 (p. 543, PDF 548) — Atenção como Recuperação Diferenciável em Banco de Dados (Query, Key, Value)
- **O que mostra:** Consulta `'dogs on the beach'` comparada com três conjuntos de Chaves (`[Beach, Tree, Boat] -> 0,5`, `[Beach, Dog, Tree] -> 1,0`, `[Dog] -> 0,5`) para ponderar os Valores (fotos).
- **Como ler:** Leia da esquerda para a direita: Query casa com Keys gerando pesos que combinam os Values correspondentes (`sum(score(Q, K) * V)`).
- **Insight:** Projeções aprendidas separadas `W_Q`, `W_K` e `W_V` permitem aprender o espaço de busca (Q/K) separadamente do espaço recuperado (V).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-06.svg

```text
Query('dogs on the beach') -> score vs Keys([Beach,Dog,Tree]=1.0) -> weighted sum of Values(Photos)
```

### Figure 15.7 (p. 545, PDF 550) — Atenção Multi-Cabeças: Especialização Paralela em Subespaços
- **O que mostra:** Duas cabeças distintas saindo de `'traeré'`: Cabeça 1 (dourada) focando a ação verbal (`'I'`, `'will'`, `'bring'`) enquanto a Cabeça 2 (vermelha) atende simultaneamente ao objeto (`'the'`, `'bag'`, `'to'`).
- **Como ler:** Siga os pontos dourado e vermelho sob `'traeré'` para ver como cabeças separadas extraem sinais sintáticos/semânticos complementares em partições distintas da saída.
- **Insight:** Atenção multi-cabeças evita diluir sinais distintos numa única soma softmax ao permitir que cabeças independentes se especializem em paralelo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-07.svg

```text
'traeré' -> Head 1 (gold): ['I','will','bring'] | Head 2 (red): ['the','bag','to'] -> concat -> output_dense
```

### Figure 15.8 (p. 552, PDF 557) — Blocos Arquiteturais `TransformerEncoder` e `TransformerDecoder`
- **O que mostra:** Diagrama completo do `TransformerEncoder` (Autoatenção Bidirecional -> FFN) enviando K/V ao `TransformerDecoder` (Autoatenção Causal Mascarada -> Atenção Cruzada -> FFN, todos com Residual + Add & LayerNorm).
- **Como ler:** Leia cada torre de baixo para cima, siga as setas verdes para conexões residuais e a ponte âmbar enviando a saída do Encoder como Keys e Values para a Atenção Cruzada do Decoder.
- **Insight:** Alternar Atenção (mistura pela sequência) com camadas Feed-Forward (não-linearidade por token), estabilizadas por Residuais + `LayerNormalization`, forma o bloco universal do Transformer.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-08.svg

```text
ENCODER (Nx): Input -> [Self-Attn -> Add&LN] -> [FFN -> Add&LN] --(K,V)--+
DECODER (Nx): Target -> [Causal Self-Attn -> Add&LN] -> [Cross-Attn <-+] -> [FFN -> Add&LN] -> Softmax
```
