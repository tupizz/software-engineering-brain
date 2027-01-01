# DLWP3 Capítulo 4: Primeiros passos com redes neurais: classificação e regressão

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 128–164 (PDF 133–169)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch04-classification-regression
- **Verificação:** 10/10 (2026-12-31) · Ledger 64/75 extracted

> **Resumo direto:** Três modelos canônicos sobre dados vetoriais cobrem a maioria dos fluxos supervisionados de ML: classificação binária (`Dense(1, sigmoid)` + `binary_crossentropy`), classificação multiclasse de rótulo único (`Dense(N, softmax)` + `categorical_crossentropy`/`sparse_categorical_crossentropy`, sem gargalos ocultos `< N`) e regressão escalar (normalização só no treino, alvos escalados, `Dense(1)` linear irrestrito + `mean_squared_error` / MAE + K-fold em dados pequenos).

## §4.1 · Glossário de Classificação/Regressão e Classificação Binária no IMDb (Multi-Hot, ReLU, Sigmoid) (pp. 129–137)

> **Ideia simples:** Antes de construir os primeiros modelos reais, domine o glossário preciso de ML (amostra, alvo, classe, rótulo, classificação binária/multiclasse/multirrótulo, regressão escalar/vetorial, minilote) e monte um classificador binário de texto: codifique em multi-hot as 10.000 palavras mais frequentes, empilhe duas camadas `Dense(16, relu)` com saída `Dense(1, sigmoid)` e compile com `adam` + `binary_crossentropy`.

O Capítulo 4 abre com um Glossário de 13 termos de Classificação e Regressão (pp. 129–130): amostra/entrada, predição/saída, alvo, erro/perda, classes, rótulo, ground-truth/anotações, classificação binária (2 categorias exclusivas), categórica/multiclasse (>2 categorias exclusivas), multirrótulo (vários rótulos por amostra, ex.: gato e cachorro), regressão escalar (valor contínuo único), regressão vetorial (vetor contínuo como coordenadas de bounding box) e minilote / mini-batch (tipicamente 8–128 amostras, geralmente potência de 2 para facilitar a alocação em GPU; durante o treino, um mini-batch é usado para calcular uma única atualização de gradiente descendente aplicada aos pesos do modelo, p. 130).

A Seção 4.1.1 apresenta o dataset IMDb: 50.000 críticas altamente polarizadas divididas igualmente em 25.000 de treino e 25.000 de teste (50% negativas `0`, 50% positivas `1`). `imdb.load_data(num_words=10000)` mantém apenas as 10.000 palavras mais frequentes (descartando raras entre 88.585 palavras únicas; índice máximo `9999`, Listagem 4.1). Decodificar de volta para texto (Listagem 4.2, p. 131) carrega `word_index = imdb.get_word_index()`, inverte o mapeamento com `reverse_word_index = dict([(value, key) for (key, value) in word_index.items()])` e monta `" ".join([reverse_word_index.get(i - 3, "?") for i in train_data[0]])` — subtraindo 3 porque `0`, `1` e `2` são reservados para padding, início de sequência e desconhecido.

A Seção 4.1.2 explica por que listas de inteiros de tamanhos variados não entram direto na rede: você (a) preenche (pad) até `(samples, max_length)` para uma camada `Embedding`, ou (b) aplica multi-hot encoding em vetores binários `(N, 10000)` (Listagem 4.3) e converte rótulos para `float32`. A Seção 4.1.3 monta a pilha de três camadas (`Dense(16, relu)` → `Dense(16, relu)` → `Dense(1, sigmoid)`, Listagem 4.4, Fig. 4.1): o primeiro argumento (`16` unidades) é a **dimensionalidade do espaço de representação** da camada (pp. 134–135): em `output = relu(dot(input, W) + b)`, a matriz de pesos `W` tem formato `(input_dimension, 16)`, projetando a entrada em um espaço de representação de 16 dimensões — intuitivamente, quanta liberdade você dá ao modelo para aprender representações internas; usar mais unidades permite aprender padrões mais complexos, mas torna o modelo **mais caro computacionalmente** E eleva o risco de aprender padrões indesejados (overfitting no treino que não generaliza para o teste); ReLU (Fig. 4.2) impede o colapso afim para que camadas empilhadas ampliem o espaço de hipóteses (alternativas: `prelu`, `elu`); sigmoid (Fig. 4.3) comprime saídas em probabilidades `(0, 1)`. `binary_crossentropy` (da Teoria da Informação, medindo distância entre distribuições de probabilidade) combinada a `adam` (Listagem 4.5) é a configuração canônica binária.

### Princípio: Alinhe a Camada de Saída e a Perda à Semântica Probabilística
- **Regra:** Para classificação binária sobre vetores, termine com `Dense(1, activation='sigmoid')` e compile com `binary_crossentropy` e `adam`.
- **Por que vale:** A entropia cruzada penaliza diretamente probabilidades erradas com alta confiança e combina com o gradiente da sigmoide, enquanto o MSE satura e converge mais devagar em saídas probabilísticas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Define os 13 termos do glossário incluindo multirrótulo vs. multiclasse e regressão escalar vs. vetorial (pp. 129–130).
- Carrega IMDb com `num_words=10000` (de 88.585 palavras únicas, download ~80 MB; índices reservados 0=padding, 1=início, 2=desconhecido, pp. 130–131).
- Aplica multi-hot encoding em sequências de tamanho variável para vetores `(N, 10000)` e constrói `Dense(16, relu)` -> `Dense(16, relu)` -> `Dense(1, sigmoid)` compilado com `adam` + `binary_crossentropy` (pp. 132–137).

**Inferência:**
- Multi-hot encoding descarta a ordem e a frequência das palavras (apenas presença, estilo bag-of-words), o que funciona muito bem em sentimento polarizado (~88%), mas não distingue 'não é ruim' de 'ruim, não bom' — limitação resolvida depois com modelos sequenciais/Transformers.
- Note que na 3ª edição Chollet atualizou o otimizador padrão ao longo do Capítulo 4 de `rmsprop` (2ª edição) para `adam`.

*O exemplo criado estende o multi-hot encoding para detecção de urgência em chamados de suporte onde a presença de termos-chave já separa incidentes críticos.*

### Exemplo Prático (Criado): Vetorização Multi-Hot no IMDb e Classificador Binário de 3 Camadas (Listagens 4.1–4.5)
- **Cenário:** 25.000 críticas do IMDb de tamanhos variados mapeadas aos 10.000 termos mais frequentes.
- **Implementação:** Converta cada sequência `[8, 5]` em um vetor 0/1 de 10.000 posições, converta alvos para `float32`, empilhe `Dense(16, relu) -> Dense(16, relu) -> Dense(1, sigmoid)` e compile com `adam` + `binary_crossentropy`.

```text
def multi_hot_encode(sequences, num_classes=10000):
    results = np.zeros((len(sequences), num_classes))
    for i, seq in enumerate(sequences):
        results[i][seq] = 1.
    return results

model = keras.Sequential([
    layers.Dense(16, activation='relu'),
    layers.Dense(16, activation='relu'),
    layers.Dense(1, activation='sigmoid')
])
model.compile(optimizer='adam', loss='binary_crossentropy', metrics=['accuracy'])
```

- **Resultado:** O modelo Dense recebe tensores uniformes `(batch, 10000)` e produz probabilidades em `(0, 1)` prontas para validação hold-out.

### Como Aplicar
1. Limite o vocabulário (`num_words=10000`) para descartar palavras raras e limitar memória.
2. Vetorize sequências de comprimento variável em tensores `float32` fixos via multi-hot (ou padding para `Embedding`).
3. Empilhe camadas ocultas `Dense(..., activation='relu')` e termine com `Dense(1, activation='sigmoid')`.
4. Compile com `optimizer='adam'` e `loss='binary_crossentropy'`.
- **Onde usar:** Baseline rápido e forte para classificação binária sobre sacos de tokens ou features binárias esparsas.
- **Quando NÃO usar:** Não use multi-hot encoding quando ordem das palavras, escopo de negação ou semântica longa dominarem o rótulo.
- **Verificação:** Confirme `x_train.shape == (25000, 10000)`, `y_train.dtype == float32` e perda inicial antes do treino próxima de `ln(2) ≈ 0,693`.

### Trade-Offs e Erros Comuns
- **Multi-hot bag-of-words vs. sequência com padding + Embedding** Multi-hot é ultrarrápido (2s/época em CPU) e simples de depurar, mas descarta ordem e frequência; embeddings sequenciais preservam ordem com maior custo computacional.
- **16 unidades ocultas vs. 64+ unidades ocultas** Mais unidades aumentam a liberdade de representação para padrões sutis, mas também aceleram a memorização de ruído no treino.
- [Erro comum] Esquecer o deslocamento de índice 3 ao decodificar sequências IMDb/Reuters no Keras (`0`=pad, `1`=início, `2`=desconhecido), gerando texto embaralhado.
- [Erro comum] Omitir ativações não lineares (ex.: `relu`) entre camadas `Dense`, colapsando toda a pilha em uma única transformação linear.

### Links
- [prerequisite] **deep-learning-python-3e/sec-2-8-geometric-interpretation**: O Capítulo 2 prova algebricamente por que empilhar camadas Dense lineares sem ReLU colapsa em uma única transformação afim.
- [extends] **deep-learning-python-3e/sec-4-2-4-5-imdb-validation-overfitting-retrain**: A Seção 4.2 valida exatamente este modelo IMDb em 10.000 amostras separadas e identifica overfitting após a época 4.

- **Termos de busca:** IMDb binary classification, multi-hot encoding, num_words=10000, offset by 3, Dense(16 relu), sigmoid, binary_crossentropy, adam, glossary binary multiclass multilabel scalar vector regression mini-batch

---

## §4.2–4.5 · Validação no IMDb, Detecção de Overfitting na Época 4, Retreino do Zero e Inferência (pp. 137–143)

> **Ideia simples:** Separe 10.000 críticas de treino para validação (nunca toque no conjunto de teste durante ajustes!), plote perda e acurácia de treino vs. validação em 20 épocas, veja o overfitting começar logo após a época 4, retreine um modelo novo sobre todas as 25.000 amostras de treino por exatamente 4 épocas e alcance ~88,3% no teste intocado.

A Seção 4.2 explica POR QUE você precisa de um conjunto de validação separado em vez de ajustar sobre o teste: cada decisão de hiperparâmetro (tamanho do modelo, número de épocas) vaza informação do conjunto de avaliação para o seu projeto, inflando as métricas — portanto o conjunto de teste deve permanecer totalmente intocado para a medição final imparcial. A Listagem 4.6 separa as primeiras 10.000 amostras (`x_val = x_train[:10000]`, `partial_x_train = x_train[10000:]`), e a Listagem 4.7 treina por 20 épocas (`batch_size=512`, <2 s/época em CPU). Chollet também apresenta `validation_split=0.2` como atalho direto em `fit()`.

Plotar as chaves de `history.history` (`accuracy`, `loss`, `val_accuracy`, `val_loss`, Listagens 4.8–4.9, Figs. 4.4–4.5) escancara o overfitting clássico: a perda de treino cai suavemente perto de 0 e a acurácia de treino bate ~100%, enquanto a perda de validação chega ao fundo na época 3–4 (~0,28) e sobe até ~0,58 na época 20 (acurácia de validação faz pico em ~88,8% e cai para ~86,5%).

A Listagem 4.10 retreina um modelo novo do zero sobre TODAS as 25.000 amostras de treino por `epochs=4`, obtendo perda de teste `0,293` e acurácia de teste `88,33%` (contra ~95% no estado da arte). A Seção 4.3 inspeciona `model.predict(x_test)` mostrando previsões muito confiantes (`0,99`, `0,028`) e outras incertas (`0,65`, `0,82`). A Seção 4.4 propõe experimentos de ablação (1 vs. 3 camadas, 32/64 unidades, `mean_squared_error`, `tanh` vs. `relu`), e a Seção 4.5 consolida as lições da classificação binária.

### Princípio: Detecte o Overfitting na Validação e Retreine do Zero até a Época Ótima
- **Regra:** Diagnostique overfitting sempre pelas curvas de validação — nunca pelas de treino — e retreine um modelo novo no conjunto de treino completo pelo número ótimo de épocas antes de uma única avaliação final no teste.
- **Por que vale:** Retreinar com 100% dos dados de treino recupera as 10.000 amostras antes reservadas à validação, mantendo o conjunto de teste totalmente livre de vazamento por ajuste.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Separa 10.000 amostras das 25.000 críticas de treino (`validation_data`, Listagem 4.6) e cita o atalho `validation_split=0.2` (p. 138).
- Mostra curvas de perda/acurácia de treino vs. validação (Figs. 4.4–4.5) com pico na época 4, define overfitting com precisão e retreina do zero por 4 épocas atingindo perda `0,293` / acurácia `88,33%` no teste (pp. 139–142).
- Demonstra probabilidades em `model.predict(x_test)` e propõe experimentos com número de camadas, unidades, perda MSE e ativação `tanh` (pp. 142–143).

**Inferência:**
- Cuidado com `validation_split=0.2` no Keras: o Keras fatia os ÚLTIMOS 20% do array ANTES de embaralhar! Se o dataset estiver ordenado por classe (como as nuvens empilhadas do Cap. 3), `validation_split` cria silenciosamente uma validação de uma única classe — embaralhe sempre antes.
- Perceba na Fig. 4.5 que a acurácia de validação faz pico bem cedo (épocas 2–4), enquanto a perda sobe monotonicamente após a época 4 — mostrando por que `val_loss` é um sensor mais sensível de excesso de confiança do que acurácia.

*O exemplo criado mostra como um filtro de spam usa faixas de probabilidade (`>0,85` bloqueio automático, `0,35–0,85` fila de revisão) em vez de um corte cego em `0,5`.*

### Exemplo Prático (Criado): Corrida Diagnóstica de 20 Épocas no IMDb e Retreino de 4 Épocas (Listagens 4.6–4.10)
- **Cenário:** A corrida inicial de 20 épocas sofre overfitting forte após a época 4 (`val_loss` dobra de 0,28 para 0,58).
- **Implementação:** Instancie um novo `keras.Sequential` do zero, compile igualmente, treine no `(x_train, y_train)` completo por `epochs=4` e chame `model.evaluate(x_test, y_test)` uma única vez.

```text
model = build_imdb_model()
model.fit(x_train, y_train, epochs=4, batch_size=512)
test_loss, test_acc = model.evaluate(x_test, y_test)
# [0.29299, 0.88328] (~88.3% accuracy)
```

- **Resultado:** Recupera o pico de generalização (`88,3%` de acurácia no teste) sem overfitting nem vazamento do teste.

### Como Aplicar
1. Divida o treino em `partial_train` e `val` (mantendo `test` lacrado).
2. Treine tempo suficiente (ex.: 20 épocas) para ver `val_loss` tocar o mínimo e subir.
3. Anote a época de menor `val_loss` (`epochs=4`).
4. Instancie um modelo novo, treine em 100% dos dados de treino por esse número de épocas e avalie uma única vez em `test`.
- **Onde usar:** Qualquer dataset grande o suficiente para uma divisão hold-out de baixa variância ao ajustar épocas e arquitetura básica.
- **Quando NÃO usar:** Não ajuste em datasets pequenos (<1.000 amostras) com um único hold-out — use validação cruzada K-fold (Seção 4.11).
- **Verificação:** Confirme que a perda de treino cai monotonicamente enquanto `val_loss` mostra um mínimo nítido (época 4) e que a acurácia de teste (`~88,3%`) bate com a validação na época 4.

### Trade-Offs e Erros Comuns
- **Retreinar no treino completo vs. manter modelo parcial com early stopping** Retreinar aproveita 100% dos dados rotulados (frequentemente +1–2% de acurácia), embora aumentar o volume desloque levemente a época ótima.
- [Erro comum] Chamar `model.fit()` de novo sobre o MESMO objeto de modelo já com overfitting em vez de criar uma instância nova.
- [Erro comum] Consultar `x_test` repetidamente para escolher épocas ou unidades ocultas, transformando o conjunto de teste em uma validação viciada.

### Links
- [extends] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: O Capítulo 5 (§5.2) formaliza o vazamento de informação por ajuste repetido na validação e expande hold-out para K-fold e K-fold iterada.

- **Termos de busca:** IMDb validation overfitting epoch 4, validation_split=0.2, history.history val_loss val_accuracy, retrain from scratch, 88.3% test accuracy, model.predict probabilities

---

## §4.6 · Classificação Multiclasse de Rótulo Único no Reuters (46 Tópicos): Softmax, Top-K, Perda Esparsa e Gargalos de Informação (pp. 143–154)

> **Ideia simples:** Para classificar despachos da Reuters em 46 tópicos mutuamente exclusivos, alargue camadas intermediárias para 64 unidades (evitando gargalo de informação abaixo de 46!), termine com `Dense(46, softmax)` + `categorical_crossentropy` (ou rótulos inteiros + `sparse_categorical_crossentropy`), monitore `TopKCategoricalAccuracy(k=3)`, supere o baseline aleatório desbalanceado de ~19% chegando a ~80% no teste e comprove como um gargalo de 4 unidades derruba a acurácia em ~8%.

A Seção 4.6 distingue classificação multiclasse de rótulo único (cada despacho pertence a exatamente 1 dos 46 tópicos) de multiclasse multirrótulo (vários tópicos por amostra). O dataset Reuters de 1986 tem 8.982 exemplos de treino e 2.246 de teste em 46 tópicos desbalanceados (cada um com >=10 amostras no treino, limitado a `num_words=10000`, Listagens 4.11–4.12). As entradas usam o mesmo multi-hot de 10.000 posições (Listagem 4.13); os rótulos usam codificação one-hot/categórica (`from keras.utils import to_categorical`; `y_train = to_categorical(train_labels)`, forma `(N, 46)`, Listagem 4.14, p. 146) com `categorical_crossentropy`, OU tensores inteiros brutos (`np.array(train_labels)`) com `sparse_categorical_crossentropy` (Seção 4.6.6 — matematicamente idêntica, apenas interface diferente).

Insight arquitetural crucial (Seções 4.6.3 e 4.6.7): em uma pilha `Sequential` de camadas `Dense`, cada camada enxerga apenas a saída da anterior — informação descartada nunca mais é recuperada! Como a saída separa 46 classes, 16 unidades ocultas formariam um gargalo de informação. Usar `Dense(64, relu)` → `Dense(64, relu)` → `Dense(46, softmax)` (Listagem 4.15) produz uma distribuição de probabilidade de 46 posições somando `1,0` (`np.argmax(predictions[0])` dá o tópico previsto, Seção 4.6.5). Como acurácia top-1 é grosseira em 46 classes, a Listagem 4.16 adiciona `keras.metrics.TopKCategoricalAccuracy(k=3, name='top_3_accuracy')`.

Separando 1.000 amostras para validação (Listagem 4.17) e treinando 20 épocas (`batch_size=512`, Listagem 4.18), as Figs. 4.6–4.8 mostram overfitting após a época 9 (`val_loss` mínimo ~0,88, acurácia top-1 ~82%, top-3 ~92%). Retreinar do zero por 9 épocas (Listagem 4.22) entrega perda `0,957` e acurácia de teste `~79,7%` (~80%) — bem acima do baseline aleatório empírico desbalanceado de `~18,7%` (~19%, p. 151). Encolher propositalmente a segunda camada oculta para 4 unidades (`Dense(64) -> Dense(4) -> Dense(46)`, Listagem 4.23) derruba a acurácia de validação para ~71% (queda absoluta de ~8%) porque comprimir informação suficiente para recuperar os hiperplanos separadores de 46 classes em apenas 4 dimensões descarta parte do sinal — ainda assim, fica muito acima do acaso (~19%) porque, como Chollet explica (p. 153), o modelo consegue espremer a maior parte da informação necessária nessas representações quadridimensionais, mas não toda ela.

### Princípio: Sem Gargalo de Informação Abaixo da Dimensionalidade de Saída
- **Regra:** Em um classificador `Sequential` de N classes terminado em `Dense(N, softmax)`, mantenha todas as camadas ocultas intermediárias ao menos tão largas quanto `N` (em geral `>= 1,5x–2x N`) para não esmagar a geometria que separa as classes.
- **Por que vale:** Informação perdida em uma camada oculta estreita demais não pode ser reconstruída pelas camadas seguintes (Desigualdade de Processamento de Dados).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Apresenta Reuters (8.982 treino / 2.246 teste, 46 tópicos desbalanceados) e contrasta `categorical_crossentropy` (one-hot) vs. `sparse_categorical_crossentropy` (rótulos inteiros) (pp. 144–152).
- Adiciona `TopKCategoricalAccuracy(k=3)` (Fig. 4.8), retreina por 9 épocas (~80% de acurácia no teste vs. ~19% no baseline aleatório desbalanceado) e comprova o gargalo de informação com `Dense(4)` (~71%, queda de 8%, Listagem 4.23, pp. 147–153).

**Inferência:**
- Três erratas da MEAP V03 detectadas nas pp. 150–152: (1) a legenda da Fig. 4.8 na p. 150 imprime 'Training and validation accuracy' embora o título do gráfico seja corretamente 'Training and validation top-3 accuracy'; (2) na p. 151 o trecho do baseline aleatório imprime `hits_array = np.array(test_labels)` omitindo `== np.array(test_labels_copy)` (a saída `0.18655...` vem da comparação!); (3) na p. 152 o texto cita 'listing 4.21' em vez da Listagem 4.16/4.22 para `categorical_crossentropy`.
- Perceba por que o baseline aleatório desbalanceado em 46 classes dá ~19% em vez de `1/46 = 2,2%`: quando uma classe dominante representa ~35–40% das amostras, embaralhar rótulos ainda coincide nessa classe `sum_c p_c^2 ≈ 0,19` das vezes!

*O exemplo criado aplica a checagem de gargalo a um classificador de 120 categorias de e-commerce, mantendo camadas ocultas em 256+ unidades e acompanhando sugestões top-3 para revisão humana.*

### Exemplo Prático (Criado): Classificador Reuters 46 Classes vs. Gargalo de Informação de 4 Unidades (Listagens 4.15–4.23)
- **Cenário:** 46 tópicos mutuamente exclusivos com frequências desbalanceadas (baseline aleatório ~19%).
- **Implementação:** Compare `Dense(64) -> Dense(64) -> Dense(46, softmax)` contra `Dense(64) -> Dense(4) -> Dense(46, softmax)` usando `categorical_crossentropy` e `TopKCategoricalAccuracy(k=3)`.

```text
top3 = keras.metrics.TopKCategoricalAccuracy(k=3, name='top_3_accuracy')
model = keras.Sequential([
    layers.Dense(64, activation='relu'),
    layers.Dense(64, activation='relu'),   # Dropping this to 4 cuts val_acc ~80% -> ~71%!
    layers.Dense(46, activation='softmax')
])
model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy', top3])
# Integer labels alternative: loss='sparse_categorical_crossentropy'
```

- **Resultado:** O modelo de 64 unidades alcança `~79,7%` top-1 (~92% top-3) na época 9; o gargalo de 4 unidades trava em `~71%` (queda de 8%).

### Como Aplicar
1. Calcule primeiro um baseline empírico aleatório/majoritário (especialmente com classes desbalanceadas).
2. Use `Dense(N, activation='softmax')` e mantenha todas as camadas ocultas intermediárias mais largas que `N`.
3. Combine rótulos one-hot com `categorical_crossentropy`, ou rótulos inteiros com `sparse_categorical_crossentropy`.
4. Monitore `TopKCategoricalAccuracy(k=3 ou 5)` junto da acurácia top-1 sempre que `N` for grande.
- **Onde usar:** Classificação multiclasse de rótulo único onde cada amostra pertence a exatamente uma de `N > 2` categorias.
- **Quando NÃO usar:** NÃO use `softmax` + `categorical_crossentropy` em classificação multirrótulo (quando uma amostra pode ter vários rótulos ao mesmo tempo — use `sigmoid` + `binary_crossentropy`, veja Tabela do Cap. 6 p. 220).
- **Verificação:** Confirme `np.allclose(preds.sum(axis=-1), 1.0)` nas saídas softmax e garanta que nenhuma camada oculta seja menor que `num_classes`.

### Trade-Offs e Erros Comuns
- **One-hot (`categorical_crossentropy`) vs. rótulos inteiros (`sparse_categorical_crossentropy`)** Gradientes matematicamente idênticos; sparse economiza memória massiva quando `N` é grande (ex.: vocabulários de 50.000 palavras), enquanto one-hot aceita rótulos suaves / label smoothing diretamente.
- [Erro comum] Inserir uma camada oculta estreita (ex.: 4 ou 16 unidades) antes de uma saída softmax de 46 classes, criando gargalo irreversível de informação.
- [Erro comum] Usar `categorical_crossentropy` com rótulos inteiros (ou `sparse_categorical_crossentropy` com vetores one-hot), gerando erros de formato/perda.

### Links
- [related] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: O baseline aleatório desbalanceado de ~19% do Reuters ilustra diretamente a regra do Capítulo 5 de que baselines de bom senso precisam refletir o desbalanceamento real em vez de `1/N`.

- **Termos de busca:** Reuters 46 topics, single-label multiclass, softmax, categorical_crossentropy, sparse_categorical_crossentropy, to_categorical, TopKCategoricalAccuracy top-3, information bottleneck Dense(4), imbalanced random baseline 19%

---

## §4.7–4.14 · Regressão Escalar no California Housing: Normalização Sem Vazamento, Escala de Alvos, Saída Linear e Validação K-Fold (pp. 154–164)

> **Ideia simples:** Para regressão escalar contínua em dados pequenos (California Housing small: 480 distritos de treino / 120 de teste, 8 features heterogêneas, alvos de US$ 60 mil a US$ 500 mil), normalize as features usando APENAS média/desvio do treino, escale os alvos dividindo por `100000`, use uma rede pequena de duas camadas terminando em `Dense(1)` linear com perda `mean_squared_error` e métrica `mean_absolute_error`, avalie com confiança usando validação cruzada 4-fold, descarte as 10 primeiras épocas no gráfico para enxergar o ponto ótimo em 120–140 épocas e retreine por 130 épocas (~US$ 31 mil de MAE no teste).

A Seção 4.7 define regressão (prever valores contínuos, alertando explicitamente para NÃO confundir regressão com regressão logística, que é um algoritmo de classificação!). A Seção 4.8 apresenta o dataset California Housing Price de 1990 (`california_housing.load_data(version='small')`, Listagem 4.24 — substituto do Boston Housing na 3ª edição): 600 distritos divididos em 480 de treino e 120 de teste (a versão grande tem 20.640 distritos), cada um com 8 features numéricas heterogêneas (longitude, latitude, idade mediana das casas, população média de `1425,5`, domicílios, renda mediana, total de cômodos e total de quartos) e alvos em dólares de `US$ 60.000` a `US$ 500.000`.

A Seção 4.9 impõe dois pré-processamentos essenciais: (1) normalização z-score por feature (`(x - mean) / std`, Listagem 4.25) calculando `mean` e `std` ESTRITAMENTE sobre `train_data` e reaplicando-os em `test_data` (jamais calcule qualquer estatística no conjunto de teste!), e (2) escala dos alvos (`y / 100000`, Listagem 4.26) trazendo-os para `[0,6, 5,0]` para que pesos pequenos inicializados aleatoriamente não precisem escalar centenas de milhares de dólares lentamente. A Seção 4.10 (p. 156, reforçada nas Seções 4.13–4.14, pp. 163–164) estabelece a regra explícita de capacidade para dados pequenos: quanto menos dados de treino você tem, pior será o overfitting, e usar um modelo pequeno (tipicamente apenas uma ou duas camadas intermediárias compactas) é uma das principais formas de mitigar overfitting severo. Por isso, a Seção 4.10 cria a fábrica `get_model()` (`Dense(64, relu)` → `Dense(64, relu)` → `Dense(1)` SEM ativação para saída linear irrestrita, Listagem 4.27), compilada com `adam`, `loss='mean_squared_error'` e `metrics=['mean_absolute_error']` (MAE de `0,5` = erro de `US$ 50.000`).

A Seção 4.11 explica por que uma única divisão de ~100 amostras gera variância enorme em 480 linhas e implementa validação cruzada 4-fold (Fig. 4.9, Listagem 4.28): em 50 épocas, os folds dão `[0,298, 0,349, 0,232, 0,305]` (enorme variação entre folds!), com média `0,296` (`US$ 29.600`). Estender para 200 épocas e tirar a média por época de `val_mean_absolute_error` (Listagens 4.29–4.30) gera a Fig. 4.10, cujo eixo y é esmagado pelo MAE `~1,03` da época 1. Descartar as 10 primeiras épocas (Listagem 4.32, Fig. 4.11) amplia a faixa `[0,28..0,41]` e revela o platô/overfitting após `120–140` épocas. Retreinar do zero nas 480 amostras por `130` épocas (`batch_size=16`, Listagem 4.33) atinge MAE de teste `0,31` (`~US$ 31.000`; amostra 0 prevê `2,834` ≈ `US$ 283.000`, Seção 4.12). As Seções 4.13–4.14 sintetizam os três fluxos do Capítulo 4.

### Princípio: Normalize Apenas no Treino, Use Saída Linear e Aplique K-Fold em Dados Pequenos
- **Regra:** Para regressão escalar em dados pequenos, calcule a escala das features estritamente nos folds de treino, traga alvos grandes para perto de ordem unitária, termine em `Dense(1)` linear irrestrito + MSE/MAE e faça a média das curvas K-fold (cortando as primeiras épocas para ler a convergência).
- **Por que vale:** Ajustar normalização no teste vaza a distribuição futura; restringir a ativação de saída trunca faixas válidas; e o K-fold suaviza o ruído da partição quando há poucos dados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Carrega `california_housing.load_data(version='small')` (480 treino / 120 teste, 8 features, alvos de US$ 60k–500k, pp. 154–155).
- Normaliza features apenas com média/desvio do treino (Listagem 4.25), divide alvos por `100000` (Listagem 4.26), usa `Dense(1)` linear + MSE + MAE (Listagem 4.27), roda 4-fold CV (média `0,296` em 50 ep; Figs. 4.9–4.11 mostram ponto ótimo em 120–140 ep) e retreina 130 épocas obtendo MAE de teste `0,31` (`~US$ 31.000`, pp. 156–163).

**Inferência:**
- Quatro erratas autênticas da MEAP V03 detectadas nas pp. 158–163: (1) p. 158 cita 'figure 4.8' para 3-fold CV (é a Fig. 4.9) e p. 160 cita 'figure 4.9' para o gráfico de MAE (é a Fig. 4.10); (2) p. 159 diz 'preços variam de US$ 10.000 a US$ 50.000' — frase remanescente do Boston Housing da 2ª edição (California Housing na p. 155 vai de US$ 60.000 a US$ 500.000); (3) p. 163 chama `model.predict(test_data)` em vez do `x_test` normalizado; (4) em código K-fold rigoroso de produção, `mean` e `std` devem ser recalculados dentro de cada fold apenas sobre `fold_x_train` para evitar qualquer vazamento na normalização.

*O exemplo criado aplica normalização dentro de cada fold e registro de MAE em K-fold para prever gasto mensal de nuvem em 400 contas corporativas.*

### Exemplo Prático (Criado): Validação 4-Fold no California Housing e Convergência de MAE Ampliada (Listagens 4.24–4.33)
- **Cenário:** Apenas 480 distritos de treino com 8 features heterogêneas (lat/lon, renda, cômodos na casa dos milhares) e alvos de US$ 60k–500k.
- **Implementação:** Normalize features por z-score só no treino, divida alvos por 100.000, rode 4-fold CV por 200 épocas, descarte épocas 0–9 para inspecionar a Fig. 4.11 e retreine 130 épocas nas 480 amostras.

```text
mean, std = train_data.mean(axis=0), train_data.std(axis=0)
x_train, x_test = (train_data - mean) / std, (test_data - mean) / std
y_train, y_test = train_targets / 100000, test_targets / 100000
# 4-fold CV -> crop first 10 epochs -> best around 120-140 epochs
model = get_model()
model.fit(x_train, y_train, epochs=130, batch_size=16, verbose=0)
test_mse, test_mae = model.evaluate(x_test, y_test)  # ~0.31 ($31k)
```

- **Resultado:** Elimina a variância de uma única divisão (`0,232–0,349` entre folds) e entrega MAE de teste confiável de `~US$ 31.000`.

### Como Aplicar
1. Normalize colunas numéricas heterogêneas usando apenas média e desvio padrão do treino.
2. Escale alvos contínuos grandes (ex.: `/100000`) para perto da ordem unitária e lembre de multiplicar as predições de volta.
3. Termine regressão escalar com `Dense(1)` linear (sem ativação), `loss='mean_squared_error'` e `metrics=['mean_absolute_error']`.
4. Use K-fold CV (`K=4` ou `5`) em datasets pequenos e remova as primeiras épocas ruidosas ao plotar a convergência.
- **Onde usar:** Tarefas tabulares pequenas a médias de regressão escalar com alvos contínuos abertos e features em unidades heterogêneas.
- **Quando NÃO usar:** Não use `accuracy` em regressão (não faz sentido em alvos contínuos) e não use K-fold aleatório em previsões financeiras/imobiliárias ordenadas no tempo.
- **Verificação:** Verifique `np.allclose(x_train.mean(axis=0), 0)` e `np.allclose(x_train.std(axis=0), 1)`, confirme a média dos scores entre folds e garanta que `predict()` receba `x_test` normalizado.

### Trade-Offs e Erros Comuns
- **Perda MSE vs. métrica MAE** MSE tem gradientes suaves em toda parte e penaliza fortemente outliers grandes, enquanto MAE é diretamente interpretável em dólares (`0,31` = `US$ 31.000`).
- [Erro comum] Calcular `mean` e `std` sobre `treino + teste` juntos, introduzindo vazamento de normalização do conjunto de teste.
- [Erro comum] Colocar ativação `sigmoid` ou `relu` na saída de regressão quando os alvos excedem `[0, 1]` ou podem ser negativos, ceifando predições válidas.

### Links
- [extends] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: O Capítulo 5 (§5.2) expande este protocolo 4-fold para K-fold iterada com embaralhamento e adiciona auditorias rigorosas contra vazamento.

- **Termos de busca:** California Housing version='small', 480 train 120 test, scalar regression, feature normalization train mean std, target scaling /100000, linear Dense(1), MSE MAE, 4-fold cross validation, crop first 10 epochs, logistic regression is classification

---

## Todas as 11 Figuras Inspecionadas (Redesenhos Originais)

### Fig. 4.1 (p. 134, PDF 139) — O modelo de três camadas
- **O que mostra:** Fluxo sequencial da entrada de texto vetorizada por `Dense(16)` -> `Dense(16)` -> `Dense(1)` até a probabilidade escalar de saída.
- **Como ler:** Leia de cima para baixo: duas camadas ReLU de 16 unidades comprimem 10.000 indicadores de palavras em um único escore sigmoide de sentimento.
- **Insight:** Duas camadas ocultas não lineares pequenas mais cabeça sigmoide formam o modelo canônico para classificação binária vetorial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-01.svg

```text
Input(10000) -> [Dense(16, relu) -> Dense(16, relu) -> Dense(1, sigmoid)] -> p in (0, 1)
```

### Fig. 4.2 (p. 135, PDF 140) — A função unidade linear retificada (ReLU)
- **O que mostra:** Gráfico de `relu(x) = max(0, x)` em `x em [-2, 1,5]`: plano em `0` para `x <= 0` e reta identidade de inclinação `1` para `x > 0`.
- **Como ler:** Toda pré-ativação negativa é zerada enquanto sinais positivos passam inalterados.
- **Insight:** ReLU é a não linearidade linear por partes mínima necessária para quebrar o colapso afim e destravar espaços de hipóteses profundos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-02.svg

```text
y=1.5 |           /
y=0.0 |_______/
      -2   0   1.5 (relu(x)=max(0,x))
```

### Fig. 4.3 (p. 136, PDF 141) — A função sigmoide
- **O que mostra:** Curva em S `1 / (1 + exp(-x))` em `x em [-4, 4]`, passando por `(0, 0,5)` e assintótica a `0` e `1`.
- **Como ler:** Entradas muito negativas aproximam-se de `0`, zero mapeia para `0,5` e entradas muito positivas aproximam-se de `1`.
- **Insight:** A sigmoide comprime logits afins ilimitados em `(0, 1)` para que a entropia cruzada binária interprete a saída como probabilidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-03.svg

```text
1.0 |         ____
0.5 |       /
0.0 |____/
     -4   0   4  (sigmoid)
```

### Fig. 4.4 (p. 140, PDF 145) — [IMDb] Perda de treino e validação
- **O que mostra:** Curvas de perda no IMDb em 20 épocas: perda de treino (vermelho tracejado) cai `0,56 -> ~0,002`; perda de validação (azul sólido) faz mínimo na época 3–4 (`~0,28`) e sobe até `~0,58`.
- **Como ler:** A curva em U nítida na linha azul após a época 4 é a assinatura clássica de overfitting.
- **Insight:** Continuar o SGD após o mínimo da validação zera a perda de treino enquanto degrada progressivamente a generalização real.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-04.svg

```text
Loss: Train 0.56 -> 0.002 | Val 0.43 -> 0.28 (ep 4 min) -> 0.58 (ep 20 overfit)
```

### Fig. 4.5 (p. 141, PDF 146) — [IMDb] Acurácia de treino e validação
- **O que mostra:** Curvas de acurácia no IMDb em 20 épocas: acurácia de treino sobe `0,76 -> ~1,00`; validação faz pico perto de `~0,888` nas épocas 2–4 e recua para `~0,865`.
- **Como ler:** Compare com a Fig. 4.4: a acurácia de validação cai de leve enquanto a perda dobra — indicando excesso de confiança crescente nos erros.
- **Insight:** Pare e retreine na época 4 para fixar o pico de ~88,3% de generalização antes que a memorização domine.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-05.svg

```text
Acc: Train 0.76 -> 1.00 | Val 0.86 -> 0.888 (ep 2-4) -> 0.865
```

### Fig. 4.6 (p. 148, PDF 153) — [Reuters] Perda de treino e validação
- **O que mostra:** Perda Reuters 46 classes em 20 épocas: treino cai `~3,3 -> ~0,11`; validação atinge mínimo na época 9 (`~0,88`) antes de subir a `~1,00`.
- **Como ler:** A tarefa de 46 classes exige mais épocas (~9 vs. 4 no IMDb) para atingir o mínimo de validação antes de divergir.
- **Insight:** A época ótima de parada depende da complexidade da tarefa e do volume de dados — leia-a sempre diretamente da perda de validação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-06.svg

```text
Reuters Loss: Train 3.3 -> 0.11 | Val 2.63 -> 0.88 (ep 9 min) -> 1.00
```

### Fig. 4.7 (p. 149, PDF 154) — [Reuters] Acurácia de treino e validação
- **O que mostra:** Acurácia top-1 Reuters em 20 épocas: treino sobe `0,40 -> ~0,96`; validação estabiliza em `~0,81–0,82` a partir da época 9.
- **Como ler:** A acurácia de validação para de melhorar de forma relevante após a época 9 enquanto o treino segue subindo — confirmando 9 épocas para o retreino.
- **Insight:** Combinar camadas `Dense(64)` com retreino de 9 épocas entrega ~80% de acurácia top-1 em 46 tópicos (~4x o baseline aleatório).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-07.svg

```text
Reuters Top-1: Train 0.40 -> 0.96 | Val 0.49 -> 0.82 (ep 9-12)
```

### Fig. 4.8 (p. 150, PDF 155) — [Reuters] Acurácia top-3 de treino e validação
- **O que mostra:** Acurácia top-3 Reuters em 20 épocas (`TopKCategoricalAccuracy(k=3)`): treino chega a `~1,00`, validação sobe de `~0,675` para `~0,92–0,93` até a época 9.
- **Como ler:** Mesmo quando o tópico nº 1 erra entre 46 assuntos próximos, o tópico verdadeiro está entre os 3 primeiros em mais de 92% dos casos.
- **Insight:** A acurácia top-k oferece um retrato muito mais nuançado da qualidade multiclasse do que o acerto/erro binário do top-1.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-08.svg

```text
Reuters Top-3: Train 0.55 -> 1.00 | Val 0.675 -> 0.925 (ep 9+)
```

### Fig. 4.9 (p. 158, PDF 163) — Validação cruzada 3-fold
- **O que mostra:** Dados divididos em 3 partições iguais ao longo de 3 folds: cada fold reserva uma partição distinta para validação enquanto treina nas outras 2, tirando a média final dos 3 scores.
- **Como ler:** Cada amostra serve de validação exatamente uma vez e de treino `K-1` vezes ao longo de `K` modelos instanciados do zero.
- **Insight:** A validação cruzada K-fold reduz drasticamente o ruído de variância da divisão quando o dataset é pequeno (como as 480 linhas do California Housing).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-09.svg

```text
Fold 1: [VAL][TRN][TRN] -> S1
Fold 2: [TRN][VAL][TRN] -> S2  => Final = mean(S1, S2, S3)
Fold 3: [TRN][TRN][VAL] -> S3
```

### Fig. 4.10 (p. 161, PDF 166) — MAE de validação por época
- **O que mostra:** MAE médio de validação 4-fold nas épocas 1–200 no California Housing: queda abrupta de `~1,03` (época 1) até `~0,30` na época 40, esmagando toda variação posterior em uma linha quase reta.
- **Como ler:** Erros enormes no início esticam tanto o eixo vertical que impedem localizar visualmente a época ótima entre 50 e 200.
- **Insight:** Nunca julgue convergência apenas em um gráfico de faixa inteira quando as épocas iniciais são muito mais altas — dê zoom após o aquecimento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-10.svg

```text
Val MAE (ep 1..200): 1.03 -> 0.41 (ep 10) -> 0.30 (ep 40) -> ~0.29 (ep 120-200)
```

### Fig. 4.11 (p. 162, PDF 167) — MAE de validação por época, excluindo os primeiros 10 pontos
- **O que mostra:** MAE de validação 4-fold ampliado nas épocas 10–200 (`y em [0,28, 0,41]`): cai de `~0,41` até um piso ruidoso em `~0,285–0,295` nas épocas `120–140`, oscilando levemente para cima depois.
- **Como ler:** Remover as épocas 1–10 devolve resolução visual na faixa `0,28–0,41`, permitindo identificar o ponto ótimo em `120–140` épocas.
- **Insight:** Boa higiene visual (cortar épocas iniciais que distorcem a escala) transforma logs ilegíveis em uma decisão concreta de retreino em `epochs=130`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-11.svg

```text
Zoomed Val MAE (ep 10..200): 0.41 -> 0.30 (ep 50) -> min ~0.287 (ep 120-140) -> ~0.295
```
