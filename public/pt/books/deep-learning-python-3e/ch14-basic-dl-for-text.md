# DLWP3 Capítulo 14: Deep learning básico para texto

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 471–517 (PDF 476–522)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch14-basic-dl-for-text
- **Verificação:** 10/10 (2026-12-31) · Ledger 57/61 extracted

> **Resumo direto:** Modelos de deep learning não 'compreendem' linguagem como humanos — eles mapeiam strings brutas em padrões estatísticos sobre tokens inteiros. Antes de partir para modelos sequenciais complexos, projete o pipeline de tokenização (Padronização -> Quebra -> Indexação, com subpalavras via Byte-Pair Encoding eliminando tokens `[UNK]` fora do vocabulário sem explodir o comprimento da sequência) e crie baselines rápidos de bag-of-words: em 20.000 reviews do IMDb, uma regressão logística bigrama de apenas 30.001 parâmetros atinge 90,12% de acurácia de teste em menos de um minuto na CPU, vencendo tanto uma LSTM Bidirecional one-hot de 15,4M parâmetros (84,81%) quanto uma Embedding + Bi-LSTM de 2,0M treinada do zero (84,44%). Camadas `Embedding` densas com `mask_zero=True` substituem entradas esparsas de 18 milhões de floats por geometria semântica compacta, e o pré-treino não supervisionado CBOW em reviews sem rótulo rompe o overfitting em datasets pequenos — elevando a Bi-LSTM para 89,14% e preparando o terreno para Transformers contextuais.

## §14.1–14.2 · Da PLN Baseada em Regras à Tokenização Moderna: Padronização, Quebra, Indexação e BPE do Zero (pp. 471–487)

> **Ideia simples:** Línguas naturais evoluíram pelo uso antes de existir qualquer gramática formal, razão pela qual regras linguísticas escritas à mão fracassaram por décadas e o reconhecimento estatístico de padrões dominou. Todo sistema de deep learning para texto começa transformando strings em IDs inteiros em três etapas — **Padronização**, **Quebra (Tokenização)** e **Indexação de Vocabulário** — e LLMs modernos adotam quase universalmente **subpalavras via Byte-Pair Encoding (BPE)** porque unem sequências curtas a zero tokens `[UNK]` fora do vocabulário.

Sec. 14.1 — Línguas Naturais vs. Linguagens de Máquina e a Trajetória da PLN (pp. 471–473): Diferente de linguagens de programação (onde regras vêm antes do uso), línguas naturais evoluíram primeiro pelo uso humano caótico, com gramáticas formalizadas só depois. A PLN dos anos 1950 tentou codificar regras linguísticas à mão: a famosa **demonstração Georgetown-IBM de 1954 (russo-inglês)** usou apenas **6 regras gramaticais** e uma **tabela de ~200 palavras** para traduzir **60 frases escolhidas a dedo**, gerando manchetes prometendo tradução automática em 5 anos — até que um relatório do governo dos EUA cortou verbas diante do impasse real. No fim dos anos 1980, ML estatístico substituiu regras manuais (árvores de decisão -> regressão logística); o pioneiro de voz **Frederick Jelinek** cunhou a frase célebre: *'Toda vez que demito um linguista, o desempenho do reconhecedor de fala sobe.'* Nos anos 2010, redes recorrentes (**LSTMs**) trouxeram modelagem ponta a ponta, mas sofriam com dependências longas e computação sequencial difícil de paralelizar. O **Transformer** do Google resolveu a paralelização e a escala, abrindo caminho para LLMs estilo ChatGPT. Alerta essencial (p. 473): deep learning moderno **não** 'entende' texto como humanos; ele extrai e recombina estrutura estatística de dados textuais.

Sec. 14.2 — Pipeline de Pré-processamento em Três Etapas (pp. 474–477, Fig. 14.1): Redes neurais só aceitam tensores numéricos, nunca strings brutas. A conversão segue três etapas: (1) **Padronização** — remover variações ruidosas que o modelo desperdiçaria capacidade reaprendendo (minúsculas, pontuação, normalização Unicode). Historicamente aplicava-se **stemming** (`'correndo' -> 'corr'`) ou **lematização**, mas **LLMs modernos de grande escala mantêm a padronização bem leve** (quase nula!) porque maiúsculas, pontuação, tempo verbal e plural carregam significado real. (2) **Quebra (Tokenização)** — dividir o texto em unidades (caracteres, palavras, N-gramas ou subpalavras). (3) **Indexação** — mapear cada token único de um **vocabulário** finito para um ID inteiro (`0` reservado para padding `[PAD]`, `1` frequentemente para `[UNK]` fora do vocabulário).

Sec. 14.2.1 — Tokenização de Caractere vs. Palavra em *Moby Dick* (pp. 477–481, Listings 14.1–14.4): Chollet implementa ambos do zero em Python puro e compara na frase inicial de *Moby Dick* (`'Call me Ishmael. Some years ago--never mind how long precisely.'`): (a) **Caractere (`CharTokenizer`, Listings 14.1–14.2):** vocabulário minúsculo de **64 tokens** cobrindo o livro inteiro com **zero `[UNK]`**, mas estica a frase para **63 tokens**, forçando o modelo a aprender ortografia do zero em sequências longuíssimas. (b) **Palavra (`WordTokenizer`, Listings 14.3–14.4):** usa regex (isolando pontuação); compacta a frase em apenas **13 tokens**, muito mais densos semanticamente, **mas** o livro tem **~17.000 palavras únicas** — limitar a `max_size=2.000` transforma palavras raras como `'Ishmael'` ou `'precisely'` em **`[UNK]`**, apagando informação!

Sec. 14.2.2 — Tokenização de Subpalavras via Byte-Pair Encoding (BPE) e Como Escolher (pp. 481–487, Listings 14.5–14.8): Criado originalmente como **algoritmo de compressão de dados por Phillip Gage em 1994** (e adotado por GPT/ChatGPT), o **Byte-Pair Encoding (BPE)** une o melhor dos dois mundos. Algoritmo (`Listings 14.5–14.8`): (1) inicializa o vocabulário com todos os caracteres (ou bytes) base mais um marcador de fronteira de palavra; (2) quebra cada palavra do corpus nos símbolos atuais e conta a frequência de todos os pares adjacentes; (3) **funde de forma gulosa o par mais frequente** num novo token de subpalavra, adiciona ao vocabulário e reescreve as palavras do corpus; (4) repete até atingir `max_size` (`2.000` no Listing 14.7, ~1 min em CPU). Resultado em *Moby Dick*: palavras comuns viram tokens inteiros enquanto palavras raras (`'ishmael'`, `'precisely'`) se decompõem em pedaços conhecidos — codificando a abertura em **16 tokens** com **ZERO `[UNK]` no romance inteiro**! **Regra Prática de Escolha (p. 487):** (1) Com **modelo pré-treinado**, use OBRIGATORIAMENTE o **mesmo tokenizador** do pré-treino (trocar embaralha todos os IDs!). (2) Treinando **do zero**, **subpalavras** vence quase sempre — exceto nichos onde **caractere** cabe melhor (correção ortográfica) ou **palavra** ajuda (interpretabilidade simples em bag-of-words).

Limites de Escala de ASCII/Unicode e Vocabulários por Palavra (pp. 475, 481): Por que não indexar caracteres diretamente via códigos ASCII/Unicode (`ord('A') -> 65`, `ord('z') -> 122`)? Porque isso escala muito mal entre idiomas — **há mais de um milhão de caracteres na especificação Unicode** (p. 475), tornando muito mais robusto construir um **vocabulário** apenas dos tokens presentes nos dados de treino. Por outro lado, em corpora modernos com **trilhões de palavras**, um vocabulário por palavra explode para **centenas de milhões de termos**; limitar demais o tamanho joga texto demais em `'[UNK]'`, descartando informação valiosa (p. 481).

Analogia de Compressão Sem Perdas do BPE e Fusão Ordenada por Rank na Listagem 14.8 (pp. 481, 484–486): A tokenização por subpalavras reaproveita o **byte-pair encoding (BPE)**, um algoritmo de **compressão sem perdas** dos anos 1990 (Phillip Gage, 1994), equilibrando dois objetivos: **comprimento curto da sequência de tokens** e **vocabulário pequeno** (menos bytes por token). No treino do vocabulário (Listagem 14.7), `compute_sub_word_vocabulary()` salva tanto `vocab` quanto o dicionário `merges` mapeando cada par aprendido `'first second'` para sua **ordem de rank** (fusões mais frequentes e aprendidas primeiro têm menor rank). Na **inferência** (`SubWordTokenizer`, Listagem 14.8, pp. 485–486), `split()` separa o texto em palavras (`re.findall(r'[\w]+|[.,!?;]', inputs)`), separa todos os caracteres por espaço (`' '.join(re.findall(r'.', word))`) e chama `bpe_merge(word)`: em um loop `while True`, extrai todos os pares adjacentes sobrepostos (`overlapped=True`), escolhe a fusão de **menor rank (mais frequente / aprendida primeiro)** com `best = min(pairs, key=lambda pair: self.merges.get(pair, 1e9))`, para se `best not in self.merges`, substitui `first second` por `firstsecond` e repete até não restarem fusões válidas.

### Princípio: Trate Tokenização como Compressão + Engenharia de Vocabulário, Nunca como Detalhe Secundário
- **Regra:** Sempre preserve exatamente o tokenizador original de um modelo pré-treinado; ao treinar do zero, adote BPE de subpalavras com padronização leve para manter sequências curtas sem criar pontos cegos `[UNK]`.
- **Por que vale:** A tokenização define diretamente tanto o comprimento da sequência que o modelo precisa processar quanto quais distinções (maiúsculas, morfologia, termos raros) sobrevivem até o tensor de entrada.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet traça a história da PLN (demo Georgetown-IBM de 1954 com 6 regras/200 palavras/60 frases, citação de Frederick Jelinek, LSTMs nos anos 2010, Transformers e alerta de reconhecimento de padrões no ChatGPT); define Padronização -> Quebra -> Indexação (Fig. 14.1); explica por que LLMs modernos evitam stemming/lematização pesados; implementa `CharTokenizer`, `WordTokenizer` e o BPE `SubWordTokenizer` de Phillip Gage (1994) do zero em *Moby Dick* (`64` vocab / `63` tokens / `0 UNK` vs. `2.000` vocab / `13` tokens / `UNK` raro vs. `2.000` vocab / `16` tokens / `0 UNK`); e enuncia a regra de escolha para modelos pré-treinados vs. do zero (pp. 471–487, Listings 14.1–14.8).
- Nas pp. 475, 481 e 484–486, Chollet e Watson destacam explicitamente que o Unicode tem mais de um milhão de caracteres (inviabilizando `ord()`), datasets de trilhões de palavras explodem vocabulários por palavra para centenas de milhões de termos, o BPE é um algoritmo de compressão sem perdas dos anos 1990 equilibrando comprimento de sequência e tamanho do vocabulário, e a Listagem 14.8 (`SubWordTokenizer.bpe_merge`) aplica fusões em ordem estrita de rank (`min(pairs, key=lambda pair: self.merges.get(pair, 1e9))`).

**Inferência:**
- Errata da MEAP V03 detectada na inspeção visual do Listing 14.5 (pág. impressa 482, PDF 487): o laço de inicialização escreve `for word, count in counts:` em vez de `for word, count in counts.items():` — rodar literalmente gera `ValueError: too many values to unpack` sem `.items()`. Além disso, tokenizadores BPE de produção (SentencePiece, tiktoken, KerasHub) rodam em C++/Rust sobre bytes UTF-8 para que até emojis ou alfabetos inéditos nunca produzam `[UNK]`.

*O exemplo trabalhado sintetiza os Listings 14.5–14.8 já com a correção de `.items()` para execução limpa.*

### Exemplo Prático (Criado): Laço de Fusão Byte-Pair Encoding (BPE) do Zero em *Moby Dick* (Listings 14.5–14.8)
- **Cenário:** Você precisa de um vocabulário de 2.000 tokens para *Moby Dick* (~17.000 palavras únicas) mantendo sequências curtas como no nível de palavra sem transformar `'Ishmael'` ou `'precisely'` em `[UNK]`.
- **Implementação:** Conte palavras com marcador de fronteira, quebre cada palavra nos caracteres iniciais, encontre e funda iterativamente o par adjacente mais frequente ponderado pelas contagens até `len(vocab) == 2000` e aplique as fusões aprendidas na codificação.

```text
from collections import Counter

def compute_sub_word_vocabulary(corpus_words, max_size=2000):
    counts = Counter(corpus_words)
    vocab = ["[UNK]"] + sorted({ch for w in counts for ch in w})
    # Note: MEAP V03 Listing 14.5 omits .items(); include .items() to run
    splits = {word: list(word) for word in counts}
    merges = []
    while len(vocab) < max_size:
        pair_counts = Counter()
        for word, count in counts.items():
            toks = splits[word]
            for i in range(len(toks) - 1):
                pair_counts[(toks[i], toks[i + 1])] += count
        if not pair_counts:
            break
        best_pair, _ = pair_counts.most_common(1)[0]
        merged = best_pair[0] + best_pair[1]
        vocab.append(merged)
        merges.append(best_pair)
        # Rewrite every word containing best_pair
        for word, toks in splits.items():
            out, i = [], 0
            while i < len(toks):
                if i < len(toks) - 1 and (toks[i], toks[i + 1]) == best_pair:
                    out.append(merged); i += 2
                else:
                    out.append(toks[i]); i += 1
            splits[word] = out
    return vocab, merges
```

- **Resultado:** Na abertura de *Moby Dick*: Caractere (`vocab=64`, `63` tokens, `0 UNK`) vs. Palavra (`vocab=2.000`, `13` tokens, raras viram `[UNK]`) vs. BPE (`vocab=2.000`, `16` tokens, **0 `[UNK]` no livro inteiro**).

### Como Aplicar
1. Primeiro verifique se há um modelo pré-treinado (RoBERTa, Gemma, Llama) — se sim, carregue o tokenizador pareado exato do KerasHub/Hugging Face e pule criação de vocabulário.
2. Se treinar do zero, inspecione artefatos do domínio (tags HTML como `<br />`, encodings quebrados) e remova só ruído real — preserve maiúsculas/pontuação se o sentido importar.
3. Escolha a granularidade: BPE de subpalavras para PLN/geração geral, nível de palavra para baselines lineares bag-of-words rápidos, nível de caractere para correção ortográfica/morfologia.
4. Reserve índice `0` para `[PAD]` e reserve `[UNK]` (se não for nível de byte), validando ida e volta `decode(encode(amostra))` em casos de borda.
- **Onde usar:** Todo pipeline de PLN, código, busca ou texto multimodal antes de alimentar strings numa camada de embedding ou linear.
- **Quando NÃO usar:** Nunca invente um tokenizador próprio para um Transformer já pré-treinado, e nunca rode treino de BPE em Python puro sobre corpora de gigabytes (use implementações C++ como SentencePiece/KerasHub).
- **Verificação:** Meça a taxa de `[UNK]` no conjunto de validação (alvo `0%` para BPE, `<2%` para modelos de palavras) e inspecione strings decodificadas de ida e volta para confirmar espaços e pontuação intactos.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Trocar o tokenizador de um modelo pré-treinado — o ID `412` aponta para palavras totalmente distintas em dois vocabulários, virando ruído aleatório nos pesos pré-treinados.
- [Erro comum] Aplicar stemming/lematização agressivos antes de um modelo sequencial profundo ou LLM — apagando tempo verbal, nuances de negação e registro.
- [Erro comum] Esquecer marcadores de fronteira de palavra no BPE, impedindo que `decode()` distinga subpalavras da mesma palavra de palavras separadas.

### Links
- [undefined] **undefined/undefined**: O Capítulo 15 aplica exatamente estes tokenizadores de caractere, palavra e subpalavras pré-treinadas do RoBERTa em modelos de linguagem, tradução e fine-tuning de Transformers.
- [undefined] **undefined/undefined**: Conecta-se diretamente à análise de Chip Huyen sobre fertilidade de tokenizadores, custo por janela de contexto e ineficiências multilíngues de BPE em LLMs de produção.

- **Termos de busca:** NLP history, Georgetown IBM 1954, Frederick Jelinek linguist, text preprocessing pipeline, standardization splitting indexing, stemming lemmatization, CharTokenizer, WordTokenizer, Byte-Pair Encoding BPE, Phillip Gage 1994, SubWordTokenizer, Moby Dick tokenizer benchmark, UNK out of vocabulary, PAD token, história PLN, tokenização subpalavras, padronização texto

---

## §14.3–14.5 · Conjuntos vs. Sequências: Baselines Bag-of-Words Unigrama (88,39%) e Bigrama (90,12%) no IMDb Bruto + Pipelines `tf.data` na CPU (pp. 487–499)

> **Ideia simples:** Há duas formas fundamentalmente distintas de modelar texto: tratar um documento como **conjunto não ordenado de palavras (bag-of-words / N-gramas)** ou como **sequência ordenada**. Construa sempre o baseline rápido de conjunto primeiro — nos reviews brutos do IMDb (`20 mil` treino / `5 mil` validação / `25 mil` teste), uma regressão logística unigrama de camada única (`20.001` parâmetros) atinge **88,39%** de acurácia de teste em menos de um minuto na CPU, e incluir bigramas (`ngrams=2`, `30.001` parâmetros) sobe o placar para **90,12%**!

Sec. 14.3 — Dois Paradigmas: Conjuntos vs. Sequências e Carga do IMDb Bruto (pp. 487–491, Listings 14.9–14.12): Diferente do `keras.datasets.imdb` já pré-tokenizado do Cap. 4, o Cap. 14 baixa a árvore de arquivos brutos `aclImdb_v1.tar.gz` (`train/pos`, `train/neg`, `test/pos`, `test/neg` e `train/unsup/` sem rótulos). Para classificação supervisionada, **apague `train/unsup/` primeiro** (Listing 14.9) para que `text_dataset_from_directory` não trate `unsup` como 3ª classe! Mova **20%** do treino (`5.000` arquivos com `random.Random(1337)`) para `val/` -> **`20.000` treino, `5.000` validação, `25.000` teste** (`batch_size=32`, Listings 14.11–14.12). Os reviews brutos contêm artefatos HTML como `<br /><br />`.

Sec. 14.4 e 14.4.1 — Modelo Bag-of-Words Unigrama (pp. 491–496, Fig. 14.2, Listings 14.13–14.16): A representação **bag-of-words** descarta completamente a ordem das palavras, convertendo cada documento num vetor multi-hot binário indicando quais tokens do vocabulário aparecem. Configuração: `TextVectorization(max_tokens=20_000, split='whitespace', output_mode='multi_hot')` adaptado APENAS em `train_ds.map(lambda x, y: x)` (zero vazamento da validação!). O modelo (Listing 14.14) é literalmente **regressão logística** — `Input((20000,)) -> Dense(1, activation='sigmoid')`, apenas **`20.001` parâmetros (`78,13 KB`)**, compilado com `optimizer='adam'`, `loss='binary_crossentropy'`, `metrics=['accuracy']`, treinado com `EarlyStopping(monitor='val_loss', restore_best_weights=True, patience=2)`. Resultado (Fig. 14.2, Listing 14.16): para na época 9 com platô limpo de validação ~`0,89` sem overfitting grave (baixa capacidade linear), atingindo **`88,39%` (`0,88388`) de acurácia de teste** em menos de 1 minuto na CPU!

Quadro — *Pré-processando Texto com Eficiência* (p. 496): Por que rodar `TextVectorization` dentro de `dataset.map(..., num_parallel_calls=8)` ANTES de `model.fit()` em vez de colocá-lo como primeira camada do modelo? Porque tokenização de strings **só executa na CPU**, nunca na GPU/TPU! Executá-la de forma assíncrona num pipeline paralelo `tf.data` alimenta lotes rápido o bastante para a GPU ser o gargalo (100% ocupada), sem ociosidade esperando strings. Nota importante multi-backend (p. 496): **`tf.data` funciona com QUALQUER backend do Keras 3** — Chollet destaca que as saídas deste capítulo foram geradas rodando Keras no **backend JAX**! (Para inferência em produção recebendo string bruta, você pode acoplar depois a mesma camada `TextVectorization` já adaptada na entrada do modelo treinado.)

Sec. 14.5 — Bigramas e o Limite Exponencial dos N-Gramas (pp. 496–499, Listings 14.17–14.19): Unigramas perdem ordem local (`'not good'` vs. `'good'`, `'United States'` vs. `'United'` + `'States'`). **N-gramas** capturam janelas curtas de ordem mantendo a simplicidade de conjunto! Apenas trocando para `TextVectorization(max_tokens=30_000, ngrams=2, output_mode='multi_hot')` (unigramas + pares adjacentes) e ajustando a mesma regressão logística de 1 camada (`30.001` parâmetros, `117,19 KB`), a acurácia no IMDb salta de `88,39%` para **`90,12%` (`0,90116`)** — superando todos os modelos recorrentes treinados do zero no capítulo! Por que não usar 4-gramas ou 5-gramas? **Explosão combinatória**: o número de N-gramas possíveis cresce exponencialmente como `|V|^N`, criando vocabulários gigantescos e esparsos onde quase todo N-grama longo ocorre uma única vez ou nunca.

Taxonomia Tripla de Ordem de Palavras (Sec. 14.3, p. 488) e Competição por Frequência entre Unigramas e Bigramas (Sec. 14.5, p. 497): Explicitamente, a Sec. 14.3 contrapõe três abordagens para ordem das palavras: (1) **modelos baseados em conjuntos (bag-of-words)** que descartam a ordem, (2) **modelos sequenciais (RNNs / convnets 1D)** que processam tokens em ordem estrita e (3) **modelos híbridos (Transformers)** cuja atenção é agnóstica à ordem, porém enriquecida com codificação posicional. Ao incluir bigramas (`ngrams=2`, `max_tokens=30_000`, Listagem 14.17, p. 497), há duas opções: vocabulário só de bigramas ou permitir que **unigramas e bigramas compitam por frequência pelas mesmas 30.000 vagas do vocabulário** (padrão do `TextVectorization`) — por exemplo, `'United States'` entra antes de um unigrama mais raro como `'ventriloquism'` se aparecer com mais frequência no texto de treino.

### Princípio: Sempre Teste um Baseline Linear Bag-of-Words Bigrama Antes de Modelos Sequenciais
- **Regra:** Em qualquer classificação de texto, adapte `TextVectorization(ngrams=2, output_mode='multi_hot')` estritamente no treino, pré-processe assincronamente na CPU via `tf.data.map()` e treine primeiro um baseline linear de 1 camada.
- **Por que vale:** Para classificação de tópico/sentimento em datasets moderados (~20 mil exemplos), a presença lexical local carrega quase todo o sinal; um modelo linear bigrama de 30 mil parâmetros treina em segundos, resiste a overfitting e frequentemente vence RNNs complexas feitas do zero.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet contrasta modelagem por conjunto vs. sequência; carrega o `aclImdb` bruto (`20 mil` treino / `5 mil` val / `25 mil` teste após remover `train/unsup`); treina unigrama `TextVectorization(max_tokens=20_000, split='whitespace', output_mode='multi_hot')` + `Dense(1, sigmoid)` (`20.001` parâmetros, `78,13 KB`, `88,39%` teste, Fig. 14.2); explica tokenização presa à CPU e `tf.data` multi-backend (citando saídas geradas em JAX); e evolui para `max_tokens=30_000, ngrams=2` (`30.001` parâmetros, `90,12%` teste), explicando a explosão combinatória de 4-gramas (pp. 487–499, Listings 14.9–14.19).
- Na p. 497, Chollet e Watson explicam que `TextVectorization(max_tokens=30_000, ngrams=2)` faz unigramas e bigramas competirem por frequência pelas mesmas vagas do vocabulário (ilustrando `'United States'` superando `'ventriloquism'`).

**Inferência:**
- Note o uso consistente de `EarlyStopping(monitor='val_loss', restore_best_weights=True, patience=2)` e `optimizer='adam'` em todos os experimentos do IMDb no Cap. 14 (atualização da 3ª edição em relação ao `rmsprop` + `ModelCheckpoint` da 2ª edição). Como `Dense(1)` sobre features binárias tem função de perda logística convexa, converge de modo previsível sem ajuste delicado — servindo como baseline diagnóstico ideal no fluxo universal do Cap. 6.

*O exemplo trabalhado reproduz diretamente os Listings 14.14, 14.17 e 14.18 das págs. PDF 498–503.*

### Exemplo Prático (Criado): Regressão Logística Bigrama no IMDb com 30.001 Parâmetros (`90,12%` no Teste, Listings 14.14, 14.17–14.19)
- **Cenário:** Estabelecer um benchmark rápido, sem vazamento e amigável à GPU em 20.000 reviews brutos do IMDb antes de investir computação em arquiteturas recorrentes ou Transformers.
- **Implementação:** Adapte uma camada `TextVectorization` bigrama apenas no texto de `train_ds`, vetorize treino/validação/teste assincronamente via `tf.data.map(..., num_parallel_calls=8)` e treine uma camada linear sigmoide de 1 unidade com Adam e `EarlyStopping`.

```text
import keras
from keras import layers

max_tokens = 30_000
text_vectorization = layers.TextVectorization(
    max_tokens=max_tokens,
    split="whitespace",
    ngrams=2,
    output_mode="multi_hot",
)
train_ds_no_labels = train_ds.map(lambda x, y: x)
text_vectorization.adapt(train_ds_no_labels)

bigram_train_ds = train_ds.map(lambda x, y: (text_vectorization(x), y), num_parallel_calls=8)
bigram_val_ds   = val_ds.map(lambda x, y: (text_vectorization(x), y), num_parallel_calls=8)
bigram_test_ds  = test_ds.map(lambda x, y: (text_vectorization(x), y), num_parallel_calls=8)

inputs = keras.Input(shape=(max_tokens,))
outputs = layers.Dense(1, activation="sigmoid")(inputs)
model = keras.Model(inputs, outputs)
model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])

model.fit(
    bigram_train_ds,
    validation_data=bigram_val_ds,
    epochs=20,
    callbacks=[keras.callbacks.EarlyStopping(monitor="val_loss", restore_best_weights=True, patience=2)],
)
# Test accuracy: 0.90116 (90.12%) with only 30,001 params (117.19 KB)!
```

- **Resultado:** Unigrama (`max_tokens=20_000`) alcança `88,39%` no teste (`20.001` parâmetros); Bigrama (`max_tokens=30_000`, `ngrams=2`) alcança **`90,12%`** no teste (`30.001` parâmetros) em <1 minuto na CPU.

### Como Aplicar
1. Remova subdiretórios sem rótulo ou auxiliares (como `train/unsup/`) antes de chamar `text_dataset_from_directory()`.
2. Separe a validação de forma determinística do treino ANTES de chamar `text_vectorization.adapt(somente_texto_treino)`.
3. Aplique `text_vectorization` dentro de `tf.data.Dataset.map(..., num_parallel_calls=8)` para sobrepor operações de string na CPU ao treino na GPU/TPU.
4. Rode unigrama (`ngrams=None`) e depois bigrama (`ngrams=2`) com `Dense(1, sigmoid)` + `EarlyStopping(restore_best_weights=True)` para travar um baseline sólido.
- **Onde usar:** Classificação de texto, filtros de spam/toxicidade, roteamento de chamados e benchmarking inicial — especialmente com datasets rotulados pequenos a médios (1 mil–50 mil exemplos).
- **Quando NÃO usar:** Tarefas em que sintaxe exata, ordem de longo alcance ou saída generativa são o sinal central (tradução, QA, geração de código, resumo, ironia sutil entre orações).
- **Verificação:** Verifique `len(train_ds.class_names) == 2` (`['neg', 'pos']`), confirme alta utilização da GPU (sem gargalo de tokenização em CPU) e valide que o bigrama supera o unigrama na validação antes de partir para modelos sequenciais.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Deixar `train/unsup/` no diretório ao chamar `text_dataset_from_directory()` — criando silenciosamente um problema quebrado de 3 classes com loss binária.
- [Erro comum] Adaptar `TextVectorization` sobre `treino + validação + teste` juntos — vazando frequências do vocabulário de teste.
- [Erro comum] Colocar `TextVectorization` dentro do laço de treino na GPU durante várias épocas, travando aceleradores caros em operações síncronas de string na CPU.

### Links
- [undefined] **undefined/undefined**: Reforça a regra do Capítulo 5 de ajustar o pré-processamento estritamente nos dados de treino e comparar com baselines simples de baixa capacidade para diagnosticar overfitting.
- [undefined] **undefined/undefined**: Implementa o fluxo universal de ML do Capítulo 6: verificar limpeza dos diretórios, estabelecer baseline linear rápido e escalar complexidade só quando justificado.

- **Termos de busca:** sets vs sequences, bag of words, multi_hot, TextVectorization, aclImdb, train unsup delete, unigram 88.39, bigram ngrams=2 90.12, combinatorial explosion 4-grams, preprocessing text efficiently, CPU tokenization, tf.data JAX backend, conjuntos vs sequências, regressão logística texto

---

## §14.6 · Modelos Sequenciais, Explosão One-Hot vs. Word Embeddings Densos, `mask_zero=True` e Por que Aumentação de Texto É Difícil (pp. 499–510)

> **Ideia simples:** Alimentar uma sequência de 600 tokens em vetores one-hot de 30.000 dimensões numa LSTM Bidirecional gera **18 milhões de floats por review** e **15,4 milhões de parâmetros**, treinando muito devagar para alcançar apenas **84,81%**. Trocar one-hot por uma camada densa aprendida **`Embedding(30_000, 64, mask_zero=True)`** reduz o tamanho e custo em quase **10×** (`1,99M` parâmetros) e ensina a LSTM a ignorar zeros de `[PAD]` no fim — mas treinar embeddings do zero em só 20.000 reviews ainda sofre overfitting (`84,44%`), e aumentação ingênua de texto trocando palavras corrompe o sentido.

Sec. 14.6 e 14.6.1 — Padding de Sequências e o Gargalo da Bi-LSTM One-Hot (pp. 499–503, Listings 14.20–14.24): Para paralelizar cálculos de lote com eficiência em uma GPU, **todas as entradas de um lote precisam formar um tensor retangular (comprimento uniforme)** (p. 499), embora reviews reais variem muito em tamanho; por isso truncamos reviews longos e preenchemos os curtos com `'[PAD]'` no índice `0` via `TextVectorization(max_tokens=30_000, output_mode='int', output_sequence_length=600)` (Listing 14.20). Por que `600`? Porque um **review médio do IMDb tem `233` palavras** e apenas **`5%` passam de `600`** — truncando caudas longas e preenchendo reviews curtos à direita com **`0` (`[PAD]`)**. Primeira tentativa ingênua: criar uma camada customizada `OneHotEncoding(depth=30_000)` (Listing 14.21, p. 501) implementada manualmente com `keras.ops`: achatar as entradas (`flat_inputs = ops.reshape(ops.cast(inputs, 'int'), [-1])`), criar a matriz identidade de vetores one-hot (`one_hot_vectors = ops.eye(self.depth)`), coletar os vetores dos tokens (`outputs = ops.take(one_hot_vectors, flat_inputs, axis=0)`) e restaurar o formato `ops.shape(inputs) + (self.depth,)` (gerando `(32, 600, 30000)` — atenção: a Listagem 14.21 usa `ops.eye` + `ops.take`, e NÃO `ops.one_hot`!) ligada a `Bidirectional(LSTM(64)) -> Dropout(0.5) -> Dense(1, sigmoid)` (Listing 14.22). Catástrofe de custo: cada único review vira `(600, 30000)` = **18.000.000 de floats** (99,997% zeros!), a Bi-LSTM explode para **`15.393.409` parâmetros (`58,72 MB`)**, treina a passo de tartaruga mesmo em GPU e só atinge **`84,81%` (`0,84811`)** no teste — abaixo do unigrama linear (`88,39%`)! (Chollet também inclui uma referência antecipada ao Capítulo 15 na p. 501: embora modelos sequenciais bidirecionais funcionem bem em classificação, a geração de texto exigirá modelos unidirecionais nos quais o estado de cada token depende apenas dos tokens anteriores.)

Sec. 14.6.2 — Entendendo Word Embeddings Densos e Geometria Semântica (pp. 503–506, Figs. 14.3–14.4): Vetores one-hot são **binários, esparsos, de altíssima dimensão (`30.000-D`), fixos e ortogonais** (`'movie'` é matematicamente tão distante de `'film'` quanto de `'tractor'`). **Word embeddings** são **densos, de ponto flutuante, baixa dimensão (`64` a `1.024-D`) e aprendidos dos dados** (Fig. 14.3). Num bom espaço de embeddings, **distância geométrica** (cosseno ou L2) reflete proximidade semântica E **direções vetoriais** codificam relações consistentes (Fig. 14.4): somar o mesmo vetor `'doméstico -> selvagem'` leva `Dog -> Wolf` e `Cat -> Tiger`, enquanto `'canino -> felino'` leva `Dog -> Cat` e `Wolf -> Tiger`. Analogias reais incluem `'king' + vetor_feminino ≈ 'queen'` e `'king' + vetor_plural ≈ 'kings'`. Insight central (p. 506): **não existe um único espaço 'perfeito' universal** — o espaço ideal para sentimento em filmes difere do ideal para contratos jurídicos ou tradução.

Sec. 14.6.3 — A Camada `Embedding` do Keras e `mask_zero=True` (pp. 506–509, Fig. 14.5, Listings 14.25–14.26): Conceitualmente, `layers.Embedding(input_dim=30_000, output_dim=64, mask_zero=True)` é um **dicionário diferenciável** apoiado numa matriz de pesos `(input_dim, output_dim)` (Fig. 14.5): converte inteiros `(lote, seq_len)` em floats `(lote, seq_len, 64)` e atualiza linhas por backpropagation padrão. O modelo encolhe quase **10×**, de `15,39M` para **`1.986.177` parâmetros (`7,58 MB`)**, treinando muito mais rápido. Por que **`mask_zero=True`** é indispensável? Um review curto de 4 palavras (`'This movie was awful'`) recebe **596 zeros de `[PAD]` no fim**! Sem máscara, a LSTM gasta 596 passos processando padding, lavando sua memória de `'awful'` antes de emitir o estado final! Com `mask_zero=True`, `Embedding` gera automaticamente a máscara booleana `NotEqual(input, 0)` e o Keras a propaga para camadas compatíveis (`Bidirectional(LSTM)`), instruindo a RNN a **ignorar os passos mascarados** e retornar o estado do último token real. Mesmo assim, treinando do zero nos 20 mil reviews, o modelo atinge só **`84,44%` (`0,84436`)** no teste — batendo **>99% no treino em ~5 épocas**! Motivo: **overfitting por poucos dados** — `20.000` reviews não bastam para aprender um espaço rico de 30.000 palavras e dinâmica recorrente a partir do zero. Além desse atalho de mascaramento implícito (`mask_zero=True`), o Keras suporta **mascaramento explícito ou customizado**: a camada **`LSTM` aceita um argumento opcional `mask` na chamada** (`lstm_layer(inputs, mask=custom_mask)`, p. 508) sempre que você precisar escolher explicitamente quais posições mascarar.

Quadro — *Aumentação de Dados em Texto* (pp. 509–510): Em visão computacional (Cap. 8), giros, recortes e espelhamentos combatem overfitting porque preservam a classe. Por que aumentação ingênua de texto (trocar, apagar, inserir palavras ou substituir por sinônimos de dicionário) falha tanto? Porque **linguagem natural é discreta e frágil** — apagar ou trocar uma única palavra (`'não'` ou um modificador sutil) inverte o sentimento ou quebra a gramática! Chollet aponta que **usar LLMs generativos para produzir paráfrases ou dados sintéticos realistas** é a abordagem moderna realmente eficaz. Regra prática direta do quadro (p. 510): **geralmente é muito melhor buscar/coletar mais exemplos de texto do que investir tempo em técnicas ingênuas de aumentação de texto.**

### Princípio: Substitua Entradas One-Hot Esparsas por Embeddings Densos Mascarados — e Vigie o Overfitting em Dados Pequenos
- **Regra:** Mapeie sempre sequências de inteiros via `Embedding(input_dim, output_dim, mask_zero=True)` em vez de one-hot, e sempre que a acurácia de treino disparar acima de 99% com validação atrás do bag-of-words, recorra a pré-treino não supervisionado em vez de uma RNN maior do zero.
- **Por que vale:** Embeddings comprimem indicadores ortogonais de 30.000-D em coordenadas densas aprendíveis (~10× menos parâmetros) enquanto `mask_zero=True` impede que o padding apague o estado da RNN — mas aprender semântica do zero exige muito mais texto do que 20 mil exemplos rotulados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet define `output_sequence_length=600` (citando média de `233` palavras no IMDb, só `5%` > `600`, `[PAD]` no índice `0`); constrói `OneHotEncoding(30_000)` + `Bidirectional(LSTM(64))` + `Dropout(0.5)` (`15.393.409` parâmetros, `58,72 MB`, `18M` floats/review, `84,81%` teste); contrasta vetores one-hot esparsos fixos vs. embeddings densos aprendidos (Fig. 14.3) e aritmética semântica 2D (`Dog/Wolf/Cat/Tiger`, `king->queen`, Fig. 14.4); explica `Embedding` como tabela de busca (Fig. 14.5) e `mask_zero=True` (propagação de máscara `NotEqual(0)`, `1.986.177` parâmetros, `7,58 MB`, `84,44%` teste, overfitting >99% treino); e explica por que aumentação ingênua de texto quebra o sentido enquanto dados sintéticos com LLMs emergem (pp. 499–510, Listings 14.20–14.26).
- Verificado nas pp. 499, 501, 508 e 510: o paralelismo em lote na GPU exige tensores retangulares (comprimento uniforme); a Listagem 14.21 constrói `OneHotEncoding` com `ops.reshape` -> `ops.eye(self.depth)` -> `ops.take(..., axis=0)` -> `ops.reshape` (não `ops.one_hot`); `LSTM` aceita argumento opcional `mask` na chamada para mascaramento explícito/customizado (p. 508); e o quadro de aumentação de texto aconselha explicitamente buscar mais exemplos de texto em vez de gastar tempo com aumentação (p. 510).

**Inferência:**
- Duas peculiaridades editoriais da MEAP V03 detectadas na inspeção visual: (1) Nas págs. impressas 504–506 (PDF 509–511), o texto corrido referencia as Figuras `14.2`, `14.3` e `14.4` deslocadas em -1 em relação às legendas reais `14.3`, `14.4` e `14.5`. (2) Na pág. impressa 508 (PDF 513), o `model.summary()` exibe conexões (`input_layer_6`, `bidirectional_2`, `dropout_2`) diferentes dos nomes listados (`input_layer_3`, `bidirectional_1`, `dropout_1`) por contadores de reexecução do notebook. Além disso, no Keras 3, `mask_zero=True` propaga automaticamente para RNNs e `GlobalAveragePooling1D`, mas camadas customizadas precisam declarar `self.supports_masking = True` ou aceitar o argumento `mask` em `call()`.

*O exemplo trabalhado reproduz diretamente os Listings 14.20 e 14.25–14.26 das págs. PDF 505, 512–514.*

### Exemplo Prático (Criado): Bi-LSTM Sequencial com Padding e `Embedding(30_000, 64, mask_zero=True)` (Listings 14.20, 14.25–14.26)
- **Cenário:** Substituir a Bi-LSTM one-hot de 15,4M parâmetros por um embedding denso aprendido que ignora zeros `[PAD]` no fim da sequência.
- **Implementação:** Codifique reviews em comprimento fixo 600 (`output_mode='int'`), passe os IDs inteiros por `Embedding(max_tokens, 64, mask_zero=True)` -> `Bidirectional(LSTM(64))` -> `Dropout(0.5)` -> `Dense(1, sigmoid)`.

```text
max_length = 600
max_tokens = 30_000
text_vectorization = layers.TextVectorization(
    max_tokens=max_tokens,
    split="whitespace",
    output_mode="int",
    output_sequence_length=max_length,
)
text_vectorization.adapt(train_ds.map(lambda x, y: x))

inputs = keras.Input(shape=(max_length,), dtype="int32")
x = layers.Embedding(input_dim=max_tokens, output_dim=64, mask_zero=True)(inputs)
x = layers.Bidirectional(layers.LSTM(64))(x)
x = layers.Dropout(0.5)(x)
outputs = layers.Dense(1, activation="sigmoid")(x)
model = keras.Model(inputs, outputs)
model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
# Total params: 1,986,177 (7.58 MB) — ~10x smaller than one-hot Bi-LSTM!
# Scratch test accuracy: 84.44% (overfits >99% train acc in 5 epochs).
```

- **Resultado:** Reduz o modelo de `15.393.409` parâmetros (`58,72 MB`) para `1.986.177` (`7,58 MB`) e acelera muito o treino, revelando o gargalo real: 20 mil reviews rotulados são poucos para aprender word embeddings do zero (`84,44%` vs. `90,12%` do bigrama).

### Como Aplicar
1. Mapeie percentis de comprimento das sequências (média, p95) antes de escolher `output_sequence_length` (IMDb: média `233`, p95 `~600`).
2. Confirme que o índice `0` está estritamente reservado para `[PAD]` no seu tokenizador/`TextVectorization`.
3. Passe `mask_zero=True` em `layers.Embedding` sempre que sequências tiverem padding à direita indo para RNNs ou pooling.
4. Compare a validação do modelo sequencial do zero contra o baseline bigrama — se o treino passar de 99% com validação atrás, migre para embeddings ou Transformers pré-treinados.
- **Onde usar:** Qualquer modelo sequencial neural recebendo IDs discretos de tokens (texto, fluxos categóricos de eventos, tokens de código, IDs de itens em recomendação).
- **Quando NÃO usar:** Nunca use `OneHotEncoding` em vocabulários grandes (`>1.000`) dentro de modelos sequenciais, e evite treinar matrizes grandes de embedding do zero em corpora rotulados pequenos sem pré-treino.
- **Verificação:** Inspecione `model.summary()` para confirmar parâmetros iguais a `vocab * embed_dim + rnn_params`, e teste que adicionar zeros `0` extras ao fim de uma entrada curta produz exatamente a mesma saída da LSTM com `mask_zero=True`.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Esquecer `mask_zero=True` em entradas com padding para RNNs — forçando a célula recorrente a atravessar centenas de `[PAD]` e apagar a representação da frase real.
- [Erro comum] Usar one-hot num vocabulário sequencial de 30.000 palavras (`(600, 30000)` = 18M floats por amostra!), esgotando memória e vazão da GPU.
- [Erro comum] Copiar perturbações aleatórias estilo imagem (apagar palavras/trocar sinônimos) cegamente em texto de sentimento ou jurídico onde uma palavra inverte o rótulo.

### Links
- [undefined] **undefined/undefined**: Aplica a arquitetura LSTM Bidirecional do Capítulo 13 a texto, onde tanto contexto passado quanto futuro da frase carregam sinal real (diferente da previsão do clima de Jena).
- [undefined] **undefined/undefined**: Contrasta as aumentações geométricas de imagem do Capítulo 8 (que preservam rótulo) com a linguagem natural discreta, onde pequenas edições invertem facilmente a semântica.

- **Termos de busca:** sequence models text, output_sequence_length 600, average 233 words IMDb, OneHotEncoding 18 million floats, 15393409 params, Bidirectional LSTM 64, word embeddings, semantic vector arithmetic Dog Wolf Cat Tiger king queen, Keras Embedding layer, mask_zero True, NotEqual 0 mask, 1986177 params, augmenting text data synthetic LLM, embeddings densos, máscara padding

---

## §14.7–14.9 · Pré-treino Não Supervisionado com CBOW Word2Vec (Mikolov et al. 2013) e Transferência para Bi-LSTM (84,44% -> 89,14%) (pp. 510–517)

> **Ideia simples:** Quando texto rotulado é escasso, você pode aprender uma geometria rica de palavras a partir de **texto sem rótulo** via **pré-treino autossupervisionado / não supervisionado**. Chollet constrói o **Continuous Bag of Words (CBOW / Word2Vec)** do zero nos reviews rotulados + sem rótulo do IMDb (`train/pos`, `train/neg` e `train/unsup/`), treinando uma rede rasa para prever cada palavra central a partir de 8 palavras vizinhas (`context_size=4`, `window_size=9`). Copiar esses pesos pré-treinados para a Bi-LSTM (`lstm_embedding.embeddings.assign(cbow_embedding.embeddings)`) eleva a acurácia no teste de **84,44% para 89,14%** (+4,7 pontos, superando o baseline unigrama!) — inaugurando o paradigma de pré-treino de toda a PLN moderna.

Sec. 14.7 — Aprendizado Não Supervisionado de Representações e CBOW Word2Vec (pp. 510–514, Fig. 14.6, Listings 14.27–14.30): Por que a `Embedding + Bi-LSTM` do zero estacionou em `84,44%`? Porque `20.000` reviews rotulados não bastam para ensinar o sentido de `30.000` palavras. Solução: **pré-treinar a camada de embedding numa tarefa pretexto não supervisionada** usando **Continuous Bag of Words (CBOW) do Word2Vec** (Tomas Mikolov et al., 2013; Fig. 14.6). Intuição (*hipótese distribucional*): palavras que aparecem em contextos parecidos têm significados parecidos; prever a palavra central ausente a partir de uma janela não ordenada de vizinhas obriga a matriz de embeddings a agrupar sinônimos e conceitos afins! Dados (Listings 14.27–14.28): recarregue o IMDb **MANTENDO `train/unsup/`** (Chollet cita `25.000` sem rótulo + `25.000` rotulados = **`50.000` reviews totais**), remova o padding (`output_sequence_length=None` para nunca prever `[PAD]`!), desagrupe reviews e deslize uma janela `tf.data` de tamanho **`window_size = 9`** (`context_size = 4` à esquerda + `1` alvo central + `4` à direita, `shift=1`, `drop_remainder=True`). Separe cada janela de 9 tokens em `(8 tokens de contexto, 1 token central)` e aplique **`batch(1024).cache()`** — manter os lotes em cache na RAM deixa as épocas 2–4 **>3× mais rápidas**! Arquitetura (Listing 14.29): `Input((8,)) -> Embedding(30_000, 64) -> GlobalAveragePooling1D() -> Dense(30_000)` (**`3.870.000` parâmetros, `14,76 MB`**), compilado com `optimizer='adam'`, `loss='sparse_categorical_crossentropy'`, treinado por **4 épocas** (~`12%` de acurácia entre 30.000 palavras possíveis — sinal forte frente a `0,003%` ao acaso!).

Sec. 14.8 — Inicializando a Bi-LSTM com Embeddings CBOW Pré-treinados (pp. 514–516, Listings 14.31–14.34): Instancie uma nova `Embedding(30_000, 64, mask_zero=True) -> Bidirectional(LSTM(64)) -> Dropout(0.5) -> Dense(1, sigmoid)` (`Listing 14.31`), copie a tabela de pesos diretamente com **`lstm_embedding.embeddings.assign(cbow_embedding.embeddings)`** (`Listing 14.32`) mantendo-a treinável para ajuste fino ao sentimento do IMDb, e treine com Adam + `EarlyStopping(patience=2)` (`Listing 14.33`). Resultado (`Listing 14.34`): acurácia de teste salta de **`84,44%` -> `89,14%` (`0,89139`)** — ganho de **+4,70 pontos percentuais**, vencendo o unigrama (`88,39%`) e encostando no bigrama (`90,12%`)!

Sec. 14.9 — Limitações de Embeddings Estáticos e Ponte para o Capítulo 15 (pp. 516–517): Por que CBOW + Bi-LSTM ainda fica atrás de Transformers modernos (e ligeiramente abaixo do bigrama em `90,12%`)? Dois tetos estruturais: (1) **Embeddings estáticos fora de contexto**: o CBOW atribui UM único vetor fixo para `'banco'` seja `'banco da praça'` ou `'conta no banco'`; (2) **Pré-treino raso**: só a primeira tabela de busca foi pré-treinada — as camadas recorrentes continuaram iniciando aleatórias! No Capítulo 15, pré-treinar um **Transformer** inteiro (RoBERTa / modelos de linguagem) gera **representações contextuais** em todas as camadas, rompendo facilmente os 90%.

### Princípio: Destrave Dados Sem Rótulo com Pré-treino Autossupervisionado Antes de Escalar Profundidade
- **Regra:** Quando texto rotulado é escasso, pré-treine representações em texto sem rótulo do domínio (CBOW para embeddings estáticos ou modelos de linguagem inteiros no Cap. 15), remova o padding antes do janelamento, faça cache dos lotes e transfira pesos via `.embeddings.assign(...)`.
- **Por que vale:** Tarefas pretexto autossupervisionadas transformam texto bruto sem rótulo em milhões de alvos gratuitos, ensinando geometria semântica que impede modelos sequenciais de decorar datasets pequenos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta o CBOW Word2Vec de Mikolov et al. (2013, Fig. 14.6); mantém `train/unsup/` (`50.000` reviews conforme descrito na p. 510), remove padding (`output_sequence_length=None`), cria janelas deslizantes (`context_size=4`, `window_size=9`, `batch(1024).cache()` acelerando >3× após a época 1); treina `Embedding(30_000, 64) -> GlobalAveragePooling1D -> Dense(30_000)` (`3.870.000` parâmetros, `14,76 MB`, 4 épocas, ~`12%` acurácia); transfere com `lstm_embedding.embeddings.assign(cbow_embedding.embeddings)` elevando a Bi-LSTM de `84,44%` para `89,14%`; e resume a progressão do Cap. 14 (pp. 510–517, Listings 14.27–14.34).

**Inferência:**
- Duas erratas da MEAP V03 detectadas na inspeção visual: (1) **Bug crítico no Listing 14.29 (pág. impressa 513, PDF 518)**: a camada de saída do CBOW escreve `layers.Dense(max_tokens, activation='sigmoid')` junto com `loss='sparse_categorical_crossentropy'`! Para classificação mutuamente exclusiva de 30.000 classes, a ativação DEVE ser `'softmax'` (ou `from_logits=True` sem ativação) — usar `'sigmoid'` com `sparse_categorical_crossentropy` desnormaliza as probabilidades! (2) **Contagem do dataset (pág. impressa 510)**: Chollet afirma que `unsup/` soma 25.000 reviews dando 50.000 no total; no arquivo oficial `aclImdb_v1.tar.gz` de Stanford, `train/unsup/` tem na verdade 50.000 arquivos (somando 75.000 com `pos`+`neg`). Além disso, o Word2Vec original usava negative sampling/softmax hierárquica para escala em vocabulários enormes.

*O exemplo trabalhado reproduz os Listings 14.28–14.32 já com `activation='softmax'` corrigido (comentando o typo `sigmoid` da MEAP V03).*

### Exemplo Prático (Criado): Pré-treino Não Supervisionado CBOW e Transferência de Embedding para Bi-LSTM (`84,44% -> 89,14%`, Listings 14.28–14.34)
- **Cenário:** Aproveitar reviews sem rótulo do IMDb (`train/unsup/`) para aprender uma tabela de embeddings semânticos 64-D antes do ajuste fino supervisionado de sentimento.
- **Implementação:** Crie janelas deslizantes de 9 tokens (`context_size=4`), separe em 8 palavras de contexto prevendo a central, faça cache em lotes de 1024, treine o CBOW por 4 épocas e copie `cbow_embedding.embeddings` para a camada `Embedding` da Bi-LSTM.

```text
context_size = 4
window_size = 2 * context_size + 1  # 9 tokens -> 8 context + 1 center target

def window_data(token_ids):
    num_windows = tf.maximum(tf.size(token_ids) - window_size + 1, 0)
    windows = tf.range(window_size)[None, :] + tf.range(num_windows)[:, None]
    return tf.gather(token_ids, windows)

def split_label(window):
    left, label, right = tf.split(window, (context_size, 1, context_size))
    return tf.concat((left, right), axis=0), tf.squeeze(label)

cbow_ds = (
    unlabeled_int_ds.unbatch()
    .flat_map(lambda x: tf.data.Dataset.from_tensor_slices(window_data(x)))
    .map(split_label, num_parallel_calls=8)
    .batch(1024)
    .cache()  # >3x faster on epochs 2-4!
)

inputs = keras.Input(shape=(2 * context_size,))
cbow_embedding = layers.Embedding(input_dim=30_000, output_dim=64)
x = layers.GlobalAveragePooling1D()(cbow_embedding(inputs))
# Note: MEAP V03 Listing 14.29 prints activation="sigmoid"; use "softmax" for 30k-way CE!
outputs = layers.Dense(30_000, activation="softmax")(x)
cbow_model = keras.Model(inputs, outputs)
cbow_model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["sparse_categorical_accuracy"])
cbow_model.fit(cbow_ds, epochs=4)

# Transfer learned embeddings into the Bi-LSTM classifier (Listing 14.32):
lstm_embedding.embeddings.assign(cbow_embedding.embeddings)
# Fine-tuning Bi-LSTM now reaches 89.14% test accuracy (up from 84.44% scratch!)
```

- **Resultado:** O CBOW treina em 4 épocas (~12% de acurácia em 30 mil classes) com aceleração >3× via cache; transferir seus pesos eleva a Bi-LSTM no teste de `84,44%` para **`89,14%`** (+4,70%), vencendo unigramas (`88,39%`).

### Como Aplicar
1. Desative o padding fixo (`output_sequence_length=None`) antes de montar janelas deslizantes CBOW para que `[PAD]` nunca polua os alvos.
2. Use janelamento `tf.data` + lotes grandes (`1024`) + `.cache()` (se couber na RAM) para manter alta ocupação da GPU entre épocas.
3. Garanta que o vocabulário (`TextVectorization`) do pré-treino CBOW seja IDÊNTICO ao do classificador downstream.
4. Copie os pesos via `target_embedding.embeddings.assign(pretrained_embedding.embeddings)` e faça fine-tuning — ou prefira um Transformer inteiro pré-treinado (Capítulo 15) quando disponível.
- **Onde usar:** Ensino de aprendizado não supervisionado de representações, modelos leves de PLN em CPU/edge com corpus próprio do domínio, ou pré-treino de embeddings de itens/entidades (ex.: clickstream/product2vec).
- **Quando NÃO usar:** PLN moderno em domínio geral (inglês/multilíngue) onde um Transformer pré-treinado (RoBERTa, DeBERTa, Gemma — Caps. 15–16) entrega representações contextuais muito superiores de saída.
- **Verificação:** Verifique `cbow_embedding.embeddings.shape == lstm_embedding.embeddings.shape`, confira se os vizinhos mais próximos de palavras-chave (`'great'`, `'terrible'`) fazem sentido semântico antes da transferência e valide ganho real no teste sobre o modelo do zero.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Manter `output_sequence_length=600` ligado ao fatiar janelas CBOW — desperdiçando computação treinando o modelo para prever `[PAD]` a partir de `[PAD]`.
- [Erro comum] Usar `activation='sigmoid'` com `sparse_categorical_crossentropy` (typo do Listing 14.29 na MEAP V03) em vez de `'softmax'` ou `from_logits=True`.
- [Erro comum] Readaptar uma nova `TextVectorization` na tarefa final em vez de reusar o vocabulário exato do CBOW — embaralhando todos os índices de linha pré-treinados!

### Links
- [undefined] **undefined/undefined**: Motiva diretamente o Transformer RoBERTa pré-treinado do Capítulo 15, que supera a limitação de vetor único estático do CBOW com pré-treino contextual em toda a profundidade.
- [undefined] **undefined/undefined**: Conecta-se à visão fundamental de Chip Huyen do pré-treino autossupervisionado como motor que converte texto abundante sem rótulo em representações transferíveis.

- **Termos de busca:** CBOW, Continuous Bag of Words, Word2Vec, Mikolov 2013, unsupervised pretraining, self-supervised word embeddings, context_size 4 window_size 9, tf.data cache speedup, embeddings.assign, 89.14 percent IMDb, static vs contextual embeddings, pré-treino não supervisionado, transferência de embeddings

---

## Todas as 6 Figuras Inspecionadas (Redesenhos Originais)

### Figure 14.1 (p. 477, PDF 482) — Pipeline de Pré-processamento de Texto em 3 Etapas e Granularidades de Tokenização
- **O que mostra:** String bruta (`'The cat sat on the mat.'`) passando por Padronização, Quebra em tokens e Indexação numérica, ao lado do comparativo em *Moby Dick* entre Caractere (64 vocab / 63 tokens), Palavra (2.000 vocab / 13 tokens + `[UNK]`) e Subpalavra BPE (2.000 vocab / 16 tokens / 0 `[UNK]`).
- **Como ler:** Siga a coluna esquerda de cima para baixo pelas três etapas obrigatórias e compare os três cartões à direita para ver por que o BPE vence o compromisso entre comprimento da sequência e `[UNK]`.
- **Insight:** LLMs modernos mantêm a padronização leve e usam BPE de subpalavras para obter sequências curtas sem pontos cegos fora do vocabulário.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-01.svg

```text
Raw Text -> Standardization -> Splitting -> Token IDs
'The cat sat.' -> 'the cat sat' -> ['the','cat','sat'] -> [3, 26, 65]
Granularities (Moby Dick): Char (63 toks, 0 UNK) | Word (13 toks, UNK!) | BPE (16 toks, 0 UNK)
```

### Figure 14.2 (p. 495, PDF 500) — Classificador Linear Bag-of-Words no IMDb: Acurácia de Treino vs. Validação
- **O que mostra:** Curvas de 9 épocas da regressão logística unigrama de 20.001 parâmetros (`EarlyStopping(patience=2)`), mostrando acurácia de treino subindo a ~97,6% enquanto a validação estabiliza suavemente perto de ~89,2% (`88,39%` no teste; `90,12%` com bigramas).
- **Como ler:** Compare a curva vermelha tracejada de treino com o platô azul estável da validação — note que a validação estabiliza sem despencar.
- **Insight:** Um modelo linear simples sobre unigramas/bigramas multi-hot tem capacidade baixa demais para um overfitting catastrófico e já crava um baseline formidável de ~90% no IMDb.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-02.svg

```text
Acc | 0.98                    --- Train (~97.6%)
    | 0.92          -------/
    | 0.88 ======================== Val plateau (~89.2% | Test: 88.39% / Bigram 90.12%)
    +---------------------------------> Epochs (1..9)
```

### Figure 14.3 (p. 504, PDF 509) — Vetores de Palavras One-Hot vs. Word Embeddings Densos Aprendidos
- **O que mostra:** Contraste lado a lado entre colunas one-hot esparsas, binárias, ortogonais de 30.000-D (`15,39M` parâmetros, `18M` floats/review) e embeddings densos aprendidos de 64–1.024-D (`1,99M` parâmetros, ~10× menores e mais rápidos).
- **Como ler:** Compare o único pico vermelho em cada barra vazia alta à esquerda com a grade totalmente colorida de floats densos à direita.
- **Insight:** Embeddings densos empacotam muito mais informação semântica em ~500× menos dimensões por token do que one-hot.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-03.svg

```text
One-Hot (30,000-D, 99.997% zeros, hardcoded): [0,0,...,1,...,0] -> 15.39M params
Embedding (64-D, dense floats, learned):      [-0.21, 0.84, 0.12, ...] -> 1.99M params (~10x smaller)
```

### Figure 14.4 (p. 505, PDF 510) — Espaço 2D Ilustrativo de Word Embeddings e Aritmética Vetorial Semântica
- **O que mostra:** Quatro embeddings de animais (`Dog`, `Cat`, `Wolf`, `Tiger`) formando um paralelogramo em 2D onde vetores paralelos codificam `+wild` (`Dog -> Wolf`, `Cat -> Tiger`) e `+feline` (`Dog -> Cat`, `Wolf -> Tiger`), junto a analogias reais (`king -> queen`, `king -> kings`).
- **Como ler:** Siga as setas verdes verticais (`+wild`) e âmbar horizontais (`+feline`) para ver como deslocamentos vetoriais consistentes expressam relações conceituais e gramaticais.
- **Insight:** Num bom espaço de embeddings, tanto distâncias (similaridade) quanto direções (transformações relacionais) carregam significado estruturado — e a geometria ótima depende da tarefa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-04.svg

```text
  Wolf ----(+feline)----> Tiger
   ^                        ^
(+wild)                  (+wild)
   |                        |
  Dog  ----(+feline)---->  Cat
```

### Figure 14.5 (p. 506, PDF 511) — Camada `Embedding` do Keras: Dicionário Diferenciável e `mask_zero=True`
- **O que mostra:** Palavras mapeadas pelo tokenizador para índices de linha (destacando `'arrow'` -> linha `3`) na matriz de pesos `(input_dim, output_dim)`, mais um cartão explicando como `mask_zero=True` pula a linha `0 [PAD]` em LSTMs subsequentes.
- **Como ler:** Siga `'arrow'` pelo Tokenizador até a linha 3 destacada da matriz e leia o quadro verde à direita explicando como a máscara `NotEqual(0)` protege reviews curtos de 596 zeros `[PAD]`.
- **Insight:** A camada `Embedding` é uma tabela de busca treinável indexada por inteiros; ativar `mask_zero=True` é obrigatório sempre que sequências com padding alimentam camadas recorrentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-05.svg

```text
"arrow" -> Tokenizer -> ID 3 -> Matrix[3] = [-0.21, 0.84, 0.12, ...]
ID 0 ([PAD]) -> mask_zero=True -> NotEqual(0) mask -> LSTM skips trailing pads!
```

### Figure 14.6 (p. 511, PDF 516) — Pré-treino Não Supervisionado Continuous Bag of Words (CBOW) e Transferência no IMDb
- **O que mostra:** Janela deslizante (`'the quick [?] fox jumped'`) embutindo 4 palavras à esquerda + 4 à direita, tirando a média via `GlobalAveragePooling1D` e prevendo a palavra central (`'brown'`) via `Dense(30.000)`, junto aos resultados de transferência no IMDb (`84,44% -> 89,14%`).
- **Como ler:** Leia de cima para baixo à esquerda o passo direto raso do CBOW, e à direita os hiperparâmetros exatos do IMDb (`context_size=4`, `batch=1024 + .cache()`, `3,87M` parâmetros, 4 épocas) e o salto de `+4,7%` na transferência.
- **Insight:** Prever palavras ausentes a partir de contexto sem rótulo transforma texto bruto abundante numa tabela de embeddings pré-treinada capaz de romper o overfitting em datasets pequenos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-06.svg

```text
["the", "quick", ..., "fox", "jumped"] (8 context tokens)
   -> Embedding(30k, 64) -> GlobalAveragePooling1D -> Dense(30k) -> Target: "brown"
Transfer via embeddings.assign() -> Bi-LSTM IMDb test acc: 84.44% -> 89.14%!
```
