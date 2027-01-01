# DLWP3 Capítulo 8: Classificação de imagens

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 282–331 (PDF 287–336)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch08-image-classification
- **Verificação:** 9.5/10 (2026-12-31) · Ledger 60/71 extracted

> **Resumo direto:** Convnets atingem eficiência dramática de dados em visão porque kernels locais compartilhados exploram invariância à translação e hierarquias espaciais; em datasets pequenos realistas (2.000 imagens), você evolui de um baseline do zero (78,6%) passando por data augmentation paralelo em CPU + Dropout (83,9%) até extração de features pré-treinadas no ImageNet (98,1%–98,4%) e fine-tuning com LR baixo (98,6%) mantendo camadas BatchNormalization congeladas.

## §8.1 · Convnets, Convoluções Locais Invariantes à Translação, Padding, Strides e Max-Pooling (pp. 282–295)

> **Ideia simples:** Camadas densas aprendem padrões globais em todos os pixels, então um dígito deslocado alguns pixels parece totalmente novo. Camadas convolucionais deslizam pequenos kernels 3×3 compartilhados pela imagem para aprender padrões locais invariantes à translação que se empilham — graças ao downsampling do MaxPooling2D — em hierarquias espaciais de bordas até partes e objetos inteiros.

Contexto Histórico e Primeiro Benchmark de Convnet (pp. 282–285, Listings 8.1–8.4): A visão computacional impulsionou a ascensão do deep learning entre 2011 e 2015 — começando com Dan Ciresan vencendo ICDAR 2011 (caracteres chineses) e IJCNN 2011 (placas de trânsito alemãs), seguido pelo grupo de Hinton vencendo o ImageNet no outono de 2012, até se tornar dominante em 2016 após vencer ceticismo acadêmico. No MNIST (`(28, 28, 1)`), uma convnet pequena (`Conv2D(64, 3) -> MaxPooling2D(2) -> Conv2D(128, 3) -> MaxPooling2D(2) -> Conv2D(256, 3) -> GlobalAveragePooling2D -> Dense(10, softmax)`, `372.234` parâmetros = `1,42 MB`, `adam`, `sparse_categorical_crossentropy`, 5 épocas, batch 64) atinge `99,1%` de acurácia de teste vs. `97,8%` da rede densa do Cap. 2 — uma redução relativa de ~60% na taxa de erro!

Sec. 8.1.1 — Operação de Convolução, Feature Maps, Padding e Strides (pp. 285–292, Figs. 8.1–8.7): Diferente de `Dense` (padrões globais), `Conv2D` extrai janelas locais (`3×3` ou `5×5`, Fig. 8.1), garantindo duas propriedades decisivas: (1) invariância à translação (padrão aprendido num canto é reconhecido em qualquer lugar, trazendo altíssima eficiência de dados) e (2) hierarquias espaciais (Camada 1 aprende bordas/texturas, Camada 2 combina em partes como olhos/orelhas, camadas profundas reconhecem 'gato', Fig. 8.2). Convoluções operam em feature maps rank-3 `(altura, largura, canais)` onde cada fatia `output[:, :, n]` é o mapa de resposta 2D do filtro `n` (Fig. 8.3). Cada patch `(k, k, C_in)` passa por produto escalar com o kernel compartilhado gerando um vetor `(C_out,)` remontado espacialmente (Fig. 8.4). O tamanho espacial encolhe por efeitos de borda (`padding='valid'` padrão reduz `5×5` para `3×3`, Fig. 8.5; `padding='same'` adiciona +1 linha/coluna por lado em `3×3` ou +2 em `5×5`, Fig. 8.6) ou `strides > 1` (stride 2 reduz por 2×, Fig. 8.7).

Sec. 8.1.2 — Por que Max-Pooling Vence Sem-Pooling, Strides e Average-Pooling (pp. 292–295, Listing 8.5): `MaxPooling2D(pool_size=2)` corta altura e largura pela metade pegando o máximo em janelas `2×2` com stride 2. Remover o max-pooling (Listing 8.5: `28×28 -> 26×26 -> 24×24 -> 22×22`, mesmos `372.234` parâmetros!) falha por DOIS motivos: (1) as janelas `3×3` da terceira camada só enxergam `7×7` pixels da imagem original — campo receptivo pequeno demais para reconhecer um dígito inteiro; e (2) fazer a média espacial de um mapa enorme `22×22` no `GlobalAveragePooling2D` destrói informação comparado a um mapa compacto `3×3`. Max-pooling supera convoluções com stride e average-pooling na classificação porque feature maps codificam presença de padrões: extrair mapas densos sem stride e reter a ativação máxima evita perder ou diluir a presença do padrão.

### Princípio: Induza Hierarquias Espaciais com Kernels Locais + Downsampling Agressivo
- **Regra:** Alterne blocos `Conv2D(3×3)` sem stride com `MaxPooling2D(2)` para que altura/largura encolham até grades pequenas (`3×3`–`7×7`) enquanto a profundidade de canais cresce (`64 -> 128 -> 256`), conectando ao classificador com `GlobalAveragePooling2D()`.
- **Por que vale:** O downsampling progressivo expande o campo receptivo de cada filtro profundo até cobrir a imagem inteira enquanto converte pixels distribuídos no espaço em vetores semânticos compactos antes do pooling global.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet traça a ascensão das convnets entre 2011 e 2016 (Ciresan 2011, Hinton ImageNet 2012, adoção em massa 2016), constrói a convnet MNIST de 99,1% (`372.234` parâmetros, Listings 8.1–8.4), explica padrões locais, invariância à translação, hierarquias espaciais, mapas de resposta, efeitos de borda (`valid` vs. `same`), strides e max-pooling vs. ausência de pooling (Listing 8.5, campo receptivo `7×7` e perda no mapa `22×22`, pp. 282–295).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 293 e 295: (1) O texto da p. 288 diz que o exemplo começou com profundidade 32 e terminou em 64 (resquício da 2ª edição; o Listing 8.1 da 3ª edição usa `64 -> 128 -> 256` e `GlobalAveragePooling2D` em vez de `Flatten`). (2) A legenda da Fig. 8.3 na p. 288 traz um artefato HTML literal `HTML: class="small-image"`. (3) No fatiamento Python citado na p. 289, `input[i-1:i+1]` tem apenas 2 elementos (limite superior exclusivo) — o slice real 3×3 é `input[i-1:i+2, j-1:j+2, :]`.

*Exemplo trabalhado segue diretamente os Listings 8.1–8.4 (verificados nas págs. PDF 288–290).*

### Exemplo Prático (Criado): Pequena Convnet Funcional Atingindo 99,1% no MNIST (Listings 8.1–8.4)
- **Cenário:** Substituir o classificador denso plano do Capítulo 2 no MNIST (97,8%) por uma hierarquia convolucional de 3 estágios que respeita a geometria 2D da imagem.
- **Implementação:** Mantenha as entradas como tensores 3D `(28, 28, 1)`, alterne `Conv2D(3×3)` com `MaxPooling2D(2)`, colapse `(3, 3, 256)` via `GlobalAveragePooling2D()` e treine 5 épocas com `adam`.

```text
import keras
from keras import layers
from keras.datasets import mnist

inputs = keras.Input(shape=(28, 28, 1))
x = layers.Conv2D(filters=64, kernel_size=3, activation="relu")(inputs)   # (26, 26, 64) · 640 params
x = layers.MaxPooling2D(pool_size=2)(x)                                   # (13, 13, 64)
x = layers.Conv2D(filters=128, kernel_size=3, activation="relu")(x)       # (11, 11, 128) · 73,856 params
x = layers.MaxPooling2D(pool_size=2)(x)                                   # (5, 5, 128)
x = layers.Conv2D(filters=256, kernel_size=3, activation="relu")(x)       # (3, 3, 256) · 295,168 params
x = layers.GlobalAveragePooling2D()(x)                                    # (256,)
outputs = layers.Dense(10, activation="softmax")(x)                       # (10,) · 2,570 params
model = keras.Model(inputs=inputs, outputs=outputs)                       # Total: 372,234 params (1.42 MB)

(train_images, train_labels), (test_images, test_labels) = mnist.load_data()
train_images = train_images.reshape((60000, 28, 28, 1)).astype("float32") / 255
test_images = test_images.reshape((10000, 28, 28, 1)).astype("float32") / 255

model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.fit(train_images, train_labels, epochs=5, batch_size=64)
test_loss, test_acc = model.evaluate(test_images, test_labels)            # ~0.991
```

- **Resultado:** A acurácia de teste sobe de `97,8%` (Dense do Cap. 2) para `99,1%` — cortando os erros de classificação em cerca de `60%` relativos.

### Como Aplicar
1. Preserve os eixos espaciais `(H, W, C)` em vez de achatar imagens em vetores 1D.
2. Empilhe `Conv2D(filters, kernel_size=3, activation='relu')` seguido de `MaxPooling2D(pool_size=2)`.
3. Dobre a profundidade de canais conforme o espaço cai pela metade (`64 -> 128 -> 256`) até o mapa final ficar em torno de `3×3` a `7×7`.
4. Use `padding='same'` quando preservar dimensões espaciais entre camadas importar (especialmente em conexões residuais no Cap. 9).
5. Finalize com `GlobalAveragePooling2D()` + cabeça `Dense` adequada à tarefa.
- **Onde usar:** Qualquer sinal perceptual em grade 2D onde padrões locais se repetem no espaço: imagens naturais, exames médicos, espectrogramas, satélite e OCR.
- **Quando NÃO usar:** Dados tabulares com colunas sem ordem espacial (colunas vizinhas não têm relação geométrica — use árvores com gradient boosting ou MLPs).
- **Verificação:** Inspecione `model.summary()` para verificar se as dimensões espaciais encolhem suavemente (`28 -> 13 -> 5 -> 3`) e se os mapas finais são compactos (`<= 7×7`) antes de `GlobalAveragePooling2D()`.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Omitir camadas de downsampling (Listing 8.5), deixando campo receptivo minúsculo de `7×7` e destruindo sinal no `GlobalAveragePooling2D` sobre um mapa `22×22`.
- [Erro comum] Passar vetores achatados `(784,)` para `Conv2D` ou esquecer o eixo de canais (`(28, 28, 1)` para escala de cinza).
- [Erro comum] Empilhar `MaxPooling2D(2)` demais em imagens pequenas até a dimensão espacial zerar e travar na construção.

### Links
- [extends] **deep-learning-python-3e/ch02**: Substitui o classificador denso plano do MNIST do Capítulo 2 (97,8%) por uma convnet espacial (99,1%), mostrando como viés indutivo corta 60% do erro.
- [prerequisite] **deep-learning-python-3e/ch09**: Estabelece os fundamentos de Conv2D, padding, strides e MaxPooling que o Capítulo 9 evolui com conexões residuais, BatchNorm e SeparableConv2D.

- **Termos de busca:** convnet, Conv2D, MaxPooling2D, GlobalAveragePooling2D, translation invariance, spatial hierarchy, feature map, response map, border effects, padding valid same, strides, receptive field, MNIST 99.1%

---

## §8.2–8.3 · Caixa de Ferramentas para Poucos Dados em Visão, Dogs vs. Cats e Convnet de 5 Estágios do Zero (pp. 295–302)

> **Ideia simples:** Na indústria, a maioria das equipes de visão tem alguns milhares de imagens — não milhões. Chollet apresenta uma escada de três degraus para datasets pequenos (convnet do zero + augmentation -> extração de features pré-treinada -> fine-tuning) e monta um benchmark balanceado de 5.000 imagens de Dogs vs. Cats com uma convnet de 5 estágios iniciando em `layers.Rescaling(1./255)`.

Sec. 8.2–8.2.1 — Relevância para Poucos Dados e a Escada de Três Degraus (pp. 295–296): 'Amostras suficientes' depende do tamanho do modelo e da complexidade da tarefa — graças aos filtros locais invariantes à translação, uma convnet pequena e regularizada aprende do zero com centenas ou poucos milhares de imagens sem engenharia manual de features. Melhor ainda, features visuais profundas são altamente reaproveitáveis (transfer learning). Chollet percorre a escada em `2.000` imagens de treino (`1.000` val, `2.000` teste): (1) convnet do zero sem regularização (`~78,6%`), (2) do zero + data augmentation + dropout (`~83,9%`), (3) extração de features com Xception pré-treinada (`98,1%`–`98,4%`) e (4) fine-tuning (`98,6%`).

Sec. 8.2.2 — Baixando e Subamostrando Dogs vs. Cats (pp. 296–299, Fig. 8.8, Listing 8.6): A partir da competição Kaggle 2013 (`25.000` JPEGs coloridos de tamanhos variados, `12.500` por classe, `543 MB` zipados; vencedores de 2013 chegaram a `~95%` com todos os dados), o download no Colab usa `kagglehub.login()` + `kagglehub.competition_download('dogs-vs-cats')` e `zipfile`. O Listing 8.6 cria fatias disjuntas via `shutil.copyfile` em `dogs_vs_cats_small/{train,validation,test}/{cat,dog}`: índices `0..999` para treino (`2.000`), `1000..1499` para validação (`1.000`) e `1500..2499` para teste (`2.000`). Como as classes são 50/50 balanceadas, acurácia é métrica válida.

Sec. 8.3 — Escalando a Convnet para Imagens RGB 180×180 (pp. 299–302, Listings 8.7–8.8): Entradas maiores `(180, 180, 3)` exigem mais dois estágios `Conv2D + MaxPooling2D` para encolher o mapa espacial até `(7, 7, 512)` antes de `GlobalAveragePooling2D()` enquanto os canais aprofundam (`32 -> 64 -> 128 -> 256 -> 512`). O modelo abre com `layers.Rescaling(1./255)` dentro do grafo (normalizando `[0, 255]` para `[0, 1]`) e termina com `Dense(1, activation='sigmoid')`, somando `1.569.089` parâmetros treináveis (`5,99 MB`), compilado com `loss='binary_crossentropy'`, `optimizer='adam'`, `metrics=['accuracy']`.

### Princípio: Encolha o Espaço, Cresça os Canais, Embuta o Rescaling
- **Regra:** Ajuste a profundidade da convnet à resolução de entrada para o mapa final chegar perto de `7×7` antes do pooling global, dobre os filtros progressivamente (`32 -> 512`) e coloque `layers.Rescaling(1./255)` dentro do modelo para a inferência nunca esquecer a escala dos pixels.
- **Por que vale:** Embutir `Rescaling(1./255)` elimina divergência de pré-processamento entre treino e produção; casar os estágios de downsampling com a resolução garante que a última convolução tenha campo receptivo cobrindo toda a imagem.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta as 3 estratégias para poucos dados (do zero, extração de features, fine-tuning), mostra o download via `kagglehub` e divisão por diretórios com `shutil.copyfile` (Listing 8.6, Fig. 8.8) e define a convnet binária de 5 estágios `180×180×3` (`1.569.089` parâmetros, `5,99 MB`, Listings 8.7–8.8, pp. 295–302).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 305–307: (1) A nota da p. 300 diz que a profundidade sobe 'de 32 para 256' (resquício da 2ª edição), enquanto o Listing 8.7 e o `model.summary()` da p. 301 vão de `32 -> 64 -> 128 -> 256 -> 512` (`1.569.089` parâmetros). (2) O texto da p. 301 cita 'otimizador RMSprop', mas o Listing 8.8 na p. 302 compila com `optimizer='adam'`! (3) O texto da p. 299 menciona 'camada Flatten' embora o Listing 8.7 use `GlobalAveragePooling2D()`.

*Exemplo trabalhado segue diretamente os Listings 8.7–8.8 (verificados nas págs. PDF 305–307).*

### Exemplo Prático (Criado): Convnet de 5 Estágios do Zero para Dogs vs. Cats com `Rescaling` no Modelo (Listings 8.7–8.8)
- **Cenário:** Construir um classificador binário limpo para JPEGs RGB `180×180` treinado do zero com apenas 2.000 amostras.
- **Implementação:** Comece com `Rescaling(1./255)`, empilhe 5 `Conv2D(3×3)` (`32..512`) intercaladas por 4 `MaxPooling2D(2)`, agregue com `GlobalAveragePooling2D()` e feche com 1 unidade sigmoid.

```text
import keras
from keras import layers

inputs = keras.Input(shape=(180, 180, 3))
x = layers.Rescaling(1.0 / 255)(inputs)
for filters in (32, 64, 128, 256):
    x = layers.Conv2D(filters=filters, kernel_size=3, activation="relu")(x)
    x = layers.MaxPooling2D(pool_size=2)(x)
x = layers.Conv2D(filters=512, kernel_size=3, activation="relu")(x)   # (None, 7, 7, 512)
x = layers.GlobalAveragePooling2D()(x)                               # (None, 512)
outputs = layers.Dense(1, activation="sigmoid")(x)                   # 1,569,089 params (5.99 MB)
model = keras.Model(inputs=inputs, outputs=outputs)

model.compile(loss="binary_crossentropy", optimizer="adam", metrics=["accuracy"])
```

- **Resultado:** Produz exatamente a arquitetura de `1.569.089` parâmetros (`5,99 MB`) cujos mapas espaciais descem `180 -> 89 -> 43 -> 20 -> 9 -> 7` antes do pooling global.

### Como Aplicar
1. Separe imagens brutas em disco em subpastas estritamente disjuntas `train/`, `validation/` e `test/` por classe antes de montar o pipeline.
2. Escolha uma resolução uniforme (ex.: `180×180`) equilibrando detalhe e memória de GPU.
3. Coloque `layers.Rescaling(1./255)` logo após `keras.Input` ao treinar do zero com imagens `[0, 255]`.
4. Inclua estágios `Conv2D + MaxPooling2D(2)` suficientes para a última saída convolucional ficar em `5×5`–`9×9` antes de `GlobalAveragePooling2D()`.
- **Onde usar:** Estabelecer um baseline rápido do zero em datasets de imagem pequenos/médios (ou domínios específicos como raio-X/microscopia onde o ImageNet pode não alinhar direto).
- **Quando NÃO usar:** Sempre que existir um backbone visual pré-treinado compatível com seu domínio e você precisar de acurácia máxima rápido — avance para transfer learning (Sec. 8.6–8.8) logo após registrar o baseline.
- **Verificação:** Confirme zero sobreposição de arquivos entre `train/`, `validation/` e `test/` e verifique em `model.summary()` a forma `(None, 7, 7, 512)` com `1.569.089` parâmetros.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Esquecer `Rescaling(1./255)` e alimentar floats `[0, 255]` brutos em convnets com ReLU (causa ativações gigantes e convergência lenta ou instável).
- [Erro comum] Usar `Flatten()` em `(7, 7, 512)` com apenas 2.000 imagens de treino, criando um gargalo enorme de parâmetros logo antes do classificador.
- [Erro comum] Permitir imagens duplicadas ou quase duplicadas vazarem entre pastas `train/`, `validation/` e `test/`.

### Links
- [related] **deep-learning-python-3e/ch06**: Aplica diretamente a tabela de perdas/ativações da p. 220 do Capítulo 6 (`sigmoid` + `binary_crossentropy`) e a regra de acurácia balanceada em Dogs vs. Cats.
- [related] **ai-engineering/ch08**: Ecoa o princípio de higiene de dados de Chip Huyen: construir divisões determinísticas e livres de vazamento vem antes de qualquer ajuste de arquitetura.

- **Termos de busca:** small dataset convnet, Dogs vs Cats, kagglehub, dogs_vs_cats_small, Rescaling 1/255, 180x180, GlobalAveragePooling2D vs Flatten, 1569089 params

---

## §8.4 · Pipelines de Imagem com `image_dataset_from_directory`, `tf.data.Dataset` e Overfitting do Baseline (pp. 302–308)

> **Ideia simples:** JPEGs brutos em disco precisam ser lidos, decodificados em RGB, convertidos para float32, redimensionados para grade uniforme e agrupados de forma assíncrona para a GPU nunca ficar ociosa. `image_dataset_from_directory` devolve um `tf.data.Dataset` agnóstico de backend (funciona com TF, PyTorch ou JAX!) com `.map()` paralelo e `.prefetch()` — e parear `fit()` com `ModelCheckpoint(save_best_only=True)` permite recarregar o pico antes do overfitting (`78,6%` de teste) sem treinar novamente.

Sec. 8.4 — Pipeline Automatizado do Disco ao Tensor (pp. 302–303, Listing 8.9): Levar JPEGs até uma convnet envolve 5 passos: ler arquivos -> decodificar JPEG em RGB -> converter para float -> redimensionar para tamanho comum (`180×180`) -> empacotar em batches. `keras.utils.image_dataset_from_directory(dir, image_size=(180, 180), batch_size=batch_size)` automatiza tudo inferindo os rótulos alfabeticamente pelos nomes das subpastas (`cat/`, `dog/`) e devolvendo um `tf.data.Dataset` pronto para `fit()`.

Sec. 8.4.1 — `tf.data.Dataset` Agnóstico de Backend (pp. 303–305, Listings 8.10–8.14): Ponto importante: `tf.data.Dataset` funciona igualmente como carregador de dados em TODOS os backends do Keras 3 — TensorFlow, PyTorch e JAX! Ele entrega paralelização multi-core em CPU e prefetching assíncrono para GPU via API funcional: `from_tensor_slices()` (Listing 8.10), iteração (Listing 8.11), `.batch(32)` (Listing 8.12), `.shuffle(buffer_size)` (embaralha elementos dentro de um buffer de tamanho fixo de `buffer_size` elementos em memória, em vez de carregar e embaralhar o dataset inteiro de uma vez, p. 304), `.prefetch(buffer_size)` (pré-carrega um buffer de elementos na memória da GPU para melhor aproveitamento do hardware) e `.map(fn, num_parallel_calls=8)` (aplica uma função de transformação a cada elemento) (Listing 8.13).

Treinando o Baseline e Diagnosticando Overfitting (pp. 305–308, Listings 8.15–8.17, Fig. 8.9): Treinar a convnet de 5 estágios por 50 épocas com `ModelCheckpoint(filepath='convnet_from_scratch.keras', save_best_only=True, monitor='val_loss')` exibe overfitting clássico de poucos dados (Fig. 8.9): a acurácia de treino sobe linearmente até `~100%` (perda `-> 0,003`), enquanto a acurácia de validação estagna em `80%–82%` e a perda de validação atinge o mínimo (`~0,50` por volta das épocas 10–22) antes de disparar até `1,28`. Recarregar o melhor checkpoint salvo (`keras.models.load_model('convnet_from_scratch.keras')`, Listing 8.17) entrega `78,6%` de acurácia de teste (±1 p.p. entre seeds) sem precisar retreinar manualmente por menos épocas.

### Princípio: Faça Streaming e Prefetch Assíncrono; Salve o Mínimo de Validação no Checkpoint
- **Regra:** Monte pipelines do disco ao tensor com `image_dataset_from_directory` + `.map(num_parallel_calls=...)` / `.prefetch()` do `tf.data`, e pareie sempre treinos longos com `ModelCheckpoint(save_best_only=True, monitor='val_loss')` para avaliar o pico antes do overfitting.
- **Por que vale:** O streaming decodifica imagens nos núcleos da CPU enquanto a GPU calcula gradientes, evitando gargalos de I/O, e `save_best_only=True` captura automaticamente a época ótima de parada mesmo quando você treina além do overfitting para inspecionar as curvas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet detalha os 5 passos de pré-processamento JPEG-para-tensor, `image_dataset_from_directory` (Listing 8.9), métodos agnósticos de backend do `tf.data.Dataset` (`from_tensor_slices`, `.batch`, `.shuffle`, `.prefetch`, `.map(..., num_parallel_calls=8)`, Listings 8.10–8.14), treino de 50 épocas com `ModelCheckpoint(save_best_only=True)` (Listings 8.15–8.16, Fig. 8.9) e avaliação do melhor checkpoint (`78,6%`, Listing 8.17, pp. 302–308).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 307–313: (1) O Listing 8.9 (p. 303) define `batch_size = 64`, mas o texto das pp. 302 e 305 e a saída impressa no Listing 8.14 `(32, 180, 180, 3)` ainda mostram `32` (resquício da 2ª edição). (2) Na p. 308 o texto afirma que a perda de validação atinge o mínimo 'após apenas dez épocas', mas o gráfico real da Fig. 8.9 na p. 308 (PDF p. 313) atinge o vale (`~0,50`) por volta das épocas `20–22` antes de disparar para `1,28` na época 37.

*Exemplo trabalhado segue diretamente os Listings 8.9 e 8.15–8.17 (verificados nas págs. PDF 308–313).*

### Exemplo Prático (Criado): Pipeline de Imagens por Diretório + Treino Baseline com Melhor Checkpoint (Listings 8.9, 8.15, 8.17)
- **Cenário:** Carregar 5.000 JPEGs de Dogs vs. Cats do disco em batches `tf.data.Dataset`, treinar 50 épocas e avaliar o melhor checkpoint por `val_loss`.
- **Implementação:** Chame `image_dataset_from_directory` para cada split, treine com `ModelCheckpoint(save_best_only=True, monitor='val_loss')` e recarregue antes de chamar `.evaluate(test_dataset)`.

```text
import keras
from keras.utils import image_dataset_from_directory

batch_size, image_size = 64, (180, 180)
train_ds = image_dataset_from_directory(new_base_dir / "train", image_size=image_size, batch_size=batch_size)
val_ds   = image_dataset_from_directory(new_base_dir / "validation", image_size=image_size, batch_size=batch_size)
test_ds  = image_dataset_from_directory(new_base_dir / "test", image_size=image_size, batch_size=batch_size)

callbacks = [
    keras.callbacks.ModelCheckpoint(
        filepath="convnet_from_scratch.keras", save_best_only=True, monitor="val_loss"
    )
]
history = model.fit(train_ds, epochs=50, validation_data=val_ds, callbacks=callbacks)

# Reload the pre-overfitting peak checkpoint for test evaluation
best_model = keras.models.load_model("convnet_from_scratch.keras")
test_loss, test_acc = best_model.evaluate(test_ds)  # ~0.786
```

- **Resultado:** Estabelece um baseline limpo de `78,6%` do zero enquanto comprova pela Fig. 8.9 que o gargalo principal é overfitting — e não underfitting.

### Como Aplicar
1. Organize as imagens em pastas `split/nome_da_classe/*.jpg` para `image_dataset_from_directory` inferir rótulos sem erro.
2. Inspecione um batch emitido (`for x, y in train_ds.take(1): print(x.shape, y.shape)`) antes de chamar `fit()`.
3. Anexe `ModelCheckpoint(save_best_only=True, monitor='val_loss')` a todo treino para o overfitting tardio nunca estragar o modelo salvo.
4. Plote curvas de acurácia e perda (`train` vs. `val`) para enxergar exatamente quando a generalização atinge o pico.
- **Onde usar:** Qualquer dataset de classificação de imagens em disco — de 500 JPEGs locais até milhões de imagens — nos backends TensorFlow, PyTorch e JAX.
- **Quando NÃO usar:** Datasets minúsculos que já cabem folgados em RAM como um único array NumPy (como MNIST 60k `28×28`), onde arrays em memória são mais simples.
- **Verificação:** Verifique se `train_ds.class_names` bate com as classes esperadas, confirme o shape `(batch_size, 180, 180, 3)` e confirme se `best_model.evaluate(test_ds)` supera com folga o baseline aleatório de 50%.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Avaliar `model` na época 50 (em pleno overfitting!) em vez de recarregar `convnet_from_scratch.keras` salvo por `ModelCheckpoint(save_best_only=True)`.
- [Erro comum] Deixar `shuffle=True` em `test_dataset` quando precisar alinhar previsões um a um com nomes de arquivo ou matriz de confusão (`image_dataset_from_directory` tem `shuffle=True` por padrão!).
- [Erro comum] Esquecer `num_parallel_calls` no `.map()` e deixar a GPU faminta esperando decodificação JPEG em thread única.

### Links
- [related] **deep-learning-python-3e/ch07**: Aplica na prática o callback `ModelCheckpoint(save_best_only=True)` do Capítulo 7 para resgatar automaticamente o pico antes do overfitting.
- [related] **deep-learning-python-3e/ch05**: A Fig. 8.9 é uma demonstração prática em visão computacional da divergência entre otimização e generalização do Capítulo 5 em poucos dados.

- **Termos de busca:** image_dataset_from_directory, tf.data.Dataset, from_tensor_slices, num_parallel_calls, prefetch, ModelCheckpoint save_best_only, convnet_from_scratch.keras, 78.6%, Fig 8.9 overfitting

---

## §8.5 · Data Augmentation em `tf.data.map()` + `Dropout(0.25)` para Atrasar o Overfitting (pp. 309–314)

> **Ideia simples:** Data augmentation combate o overfitting em datasets pequenos aplicando transformações aleatórias que preservam o rótulo (`RandomFlip`, `RandomRotation`, `RandomZoom`) para o modelo nunca ver exatamente a mesma imagem duas vezes. Colocar o augmentation em `tf.data.map()` roda tudo assincronamente nos núcleos da CPU enquanto a GPU treina — e, como cópias aumentadas continuam intercorrelacionadas, combiná-lo com `Dropout(0.25)` e treinar pelo dobro de épocas (`100`) eleva a acurácia de teste de `78,6%` para `83,9%`.

Onde Colocar Camadas de Augmentation — Dentro do Modelo (GPU) vs. no Pipeline `tf.data` (CPU) (p. 309, Listing 8.18): Camadas Keras (`RandomFlip('horizontal')` = 50% de espelhamento horizontal, `RandomRotation(0.1)` = rotação aleatória em `[-10%, +10%]` de volta completa, ou seja `[-36°, +36°]`, `RandomZoom(0.2)` = zoom em `[-20%, +20%]`) podem ficar dentro do modelo (rodando na GPU antes do `Rescaling`) ou dentro de `train_dataset.map(data_augmentation, num_parallel_calls=8).prefetch(tf.data.AUTOTUNE)`. Chollet recomenda o pipeline `tf.data` na maioria dos casos porque paraleliza em múltiplos núcleos de CPU enquanto a GPU calcula gradientes! (Atenção: aplique augmentation APENAS no `train_dataset`, nunca em validação ou teste.)

Inspeção Visual Obrigatória (pp. 310–311, Listing 8.19, Fig. 8.10): Renderize sempre uma grade 3×3 de variações aumentadas de uma mesma imagem (`train_dataset.take(1)`) antes de treinar para garantir que as transformações continuam plausíveis e preservam o rótulo (por exemplo, não virar de ponta-cabeça fotos de cães/gatos nem girar `6`/`9` em 180°!).

Limite da Intercorrelação + `Dropout(0.25)` + Treino Mais Longo (pp. 311–314, Listings 8.20–8.22, Fig. 8.11): Data augmentation não cria informação nova — apenas remixa amostras existentes, mantendo correlação forte entre elas. Por isso Chollet adiciona `layers.Dropout(0.25)` logo antes de `Dense(1, activation='sigmoid')` e dobra o treino de `50` para `100` épocas (salvando `convnet_from_scratch_with_augmentation.keras`, reaproveitado nos Caps. 9/10!). Resultado: o overfitting atrasa das épocas `10–20` para `60–70`, a acurácia de validação passa de `85%` e o teste sobe `+5,3` pontos de `78,6%` para `83,9%`. Mais tuning do zero chegaria perto de `~90%`, mas superar esse teto com só 2.000 imagens exige modelo pré-treinado.

### Princípio: Faça Augmentation no Pipeline CPU, Verifique Visualmente, Combine com Dropout e Treine Mais
- **Regra:** Aplique transformações aleatórias válidas para o domínio de forma assíncrona em `train_dataset.map(..., num_parallel_calls=...)` + `.prefetch(AUTOTUNE)`, inspecione visualmente uma grade 3×3 primeiro, combine com `Dropout` e aumente as épocas porque modelos regularizados convergem mais devagar.
- **Por que vale:** Augmentation paralelo em CPU mantém a GPU saturada; inspeção visual pega distorções que destroem o rótulo antes de desperdiçar treino; unir remixagem de entrada (augmentation) com ruído nas representações (Dropout) atrasa a memorização em 3×–6×.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet compara augmentation na GPU dentro do modelo vs. na CPU via `tf.data.map()` (Listing 8.18), explica `RandomFlip('horizontal')`, `RandomRotation(0.1)` (`±36°`) e `RandomZoom(0.2)` (`±20%`), visualiza 9 variações (Listing 8.19, Fig. 8.10), explica o limite de intercorrelação, adiciona `Dropout(0.25)` e treina 100 épocas (Listings 8.20–8.22, Fig. 8.11), subindo o teste de `78,6%` para `83,9%` (pp. 309–314).

**Inferência:**
- Trade-off inferido em relação à 2ª edição: Note que Chollet atualizou sua recomendação da 2ª edição (onde augmentation ficava dentro do modelo) para a 3ª edição (preferindo `tf.data.map(..., num_parallel_calls=8).prefetch(tf.data.AUTOTUNE)` para sobrepor CPU e GPU, além de ajustar `Dropout` de `0.5` para `0.25` junto de `GlobalAveragePooling2D`). Observe também na Fig. 8.11 que `val_loss` dá picos pontuais altos (até `~0,89`) enquanto o piso cai até `~0,36` — tornando `ModelCheckpoint(save_best_only=True)` indispensável!

*Exemplo trabalhado segue diretamente os Listings 8.18–8.21 (verificados nas págs. PDF 314–317).*

### Exemplo Prático (Criado): Pipeline de Data Augmentation Paralelo em CPU + Convnet Regularizada com `Dropout(0.25)` (Listings 8.18, 8.20–8.21)
- **Cenário:** Mitigar overfitting em 2.000 imagens de treino de Dogs vs. Cats sem deixar a GPU ociosa.
- **Implementação:** Mapeie `RandomFlip`, `RandomRotation(0.1)` e `RandomZoom(0.2)` em `train_dataset` com `num_parallel_calls=8` + `.prefetch(AUTOTUNE)`, adicione `Dropout(0.25)` antes de `Dense(1)` e treine 100 épocas.

```text
import tensorflow as tf
from keras import layers

data_augmentation_layers = [
    layers.RandomFlip("horizontal"),   # 50% horizontal mirror
    layers.RandomRotation(0.1),        # [-36 deg, +36 deg]
    layers.RandomZoom(0.2),            # [-20%, +20%]
]

def data_augmentation(images, targets):
    for layer in data_augmentation_layers:
        images = layer(images)
    return images, targets

augmented_train_ds = (
    train_ds
    .map(data_augmentation, num_parallel_calls=8)
    .prefetch(tf.data.AUTOTUNE)
)

# Same 5-stage convnet + Dropout(0.25) before Dense(1, activation="sigmoid")
# Train for 100 epochs on augmented_train_ds, validating on CLEAN validation_dataset
# -> Overfitting delayed to epochs 60-70; best checkpoint test acc: 83.9%
```

- **Resultado:** Atrasa o overfitting das épocas `10–20` para `60–70` e melhora a acurácia de teste de `78,6%` para `83,9%` (`+5,3` pontos percentuais).

### Como Aplicar
1. Escolha APENAS transformações que preservem o rótulo no seu domínio (ex.: espelhamento horizontal serve para cães/gatos, NÃO para OCR ou setas de trânsito!).
2. Mapeie o augmentation APENAS no `train_dataset` com `num_parallel_calls` e `.prefetch(tf.data.AUTOTUNE)`.
3. Mostre uma grade 3×3 de imagens aumentadas (Listing 8.19) para conferir realismo de rotação e bordas.
4. Adicione `Dropout(0.25)` antes da cabeça densa e dobre o orçamento de épocas (`50 -> 100`).
5. Mantenha `validation_dataset` e `test_dataset` estritamente sem augmentation.
- **Onde usar:** Quase todo pipeline de visão computacional em datasets pequenos ou médios — e até em datasets grandes para aumentar robustez a ângulo, enquadramento e iluminação.
- **Quando NÃO usar:** Nunca aplique transformações que alterem o rótulo verdadeiro (espelhar `'b'` em `'d'`, inverter lateralidade em exames médicos quando esquerda/direita é o alvo ou zoom extremo que corta objetos pequenos).
- **Verificação:** Grade visual 3×3 mostra fotos realistas; a perda de treino cai de forma constante enquanto a acurácia de validação atinge pico bem maior (`>85%` vs. `~80%`) e mais tarde (`ép. 60–70` vs. `10–20`).

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Aplicar data augmentation por engano em `validation_dataset` ou `test_dataset`, sujando a métrica de avaliação.
- [Erro comum] Parar após só 30–50 épocas com augmentation forte e achar erroneamente que piorou (o modelo só precisa de mais épocas para convergir!).
- [Erro comum] Achar que augmentation cria dados verdadeiramente independentes e pular Dropout ou transfer learning.

### Links
- [extends] **deep-learning-python-3e/ch05**: Data augmentation expande a caixa de regularização do Capítulo 5 com priors geométricos específicos para manifolds visuais.
- [related] **deep-learning-python-3e/ch09**: O checkpoint `convnet_from_scratch_with_augmentation.keras` torna-se o baseline direto e alvo de visualização nos Capítulos 9 e 10.

- **Termos de busca:** data augmentation, RandomFlip, RandomRotation 0.1 36 degrees, RandomZoom 0.2, tf.data.map, prefetch AUTOTUNE, Dropout 0.25, intercorrelated inputs, 83.9%, Fig 8.10, Fig 8.11

---

## §8.6–8.7 · Transfer Learning com Xception Pré-Treinada: Extração Rápida vs. Base Congelada com Augmentation (pp. 315–326)

> **Ideia simples:** Em vez de aprender bordas e formas a partir de 2.000 fotos, reaproveite a base convolucional de um modelo pré-treinado nos 1,4 milhão de imagens do ImageNet (`keras.applications.Xception(weights='imagenet', include_top=False)`). Congele a base (`conv_base.trainable = False`) e troque a cabeça por um novo classificador binário — escolhendo extração rápida em uma passada para NumPy (roda em CPU, `98,1%`, sem augmentation) ou treino ponta a ponta congelado com data augmentation (exige GPU, `98,4%`).

Sec. 8.6–8.6.1 — Por que Reusar APENAS a Base Convolucional? (pp. 315–318, Fig. 8.12, Listing 8.23): Modelos pré-treinados em `keras.applications` (`Xception`, `ResNet`, `ConvNeXt`, `MobileNet`, `EfficientNet`) treinados no ImageNet (`1,4M` imagens, `1.000` classes) aprendem uma hierarquia espacial genérica do mundo visual. Use sempre `include_top=False` para descartar o classificador denso original por dois motivos: (1) representações da cabeça densa são presas às 1.000 classes originais, enquanto mapas convolucionais codificam conceitos genéricos reutilizáveis; e (2) camadas densas destroem informação de localização espacial dos objetos. Além disso, camadas convolucionais iniciais são mais genéricas (bordas/cores/texturas) e camadas mais altas são mais especializadas ('orelha de gato') — se o seu domínio for muito distante do ImageNet, extraia features de camadas mais rasas!

Método 1 — Extração Rápida Sem Augmentation (pp. 318–322, Listings 8.24–8.26, Fig. 8.13): Chame sempre o pré-processador exato da família (`keras.applications.xception.preprocess_input`, que ajusta a faixa de pixels esperada pela Xception — diferente de `1./255`!). Rode `conv_base.predict()` UMA única vez sobre `train/val/test` salvando tensores `(2000, 6, 6, 2048)` (Listing 8.24) e treine uma cabeça leve (`GlobalAveragePooling2D -> Dense(256, relu) -> Dropout(0.25) -> Dense(1, sigmoid)`) por 10 épocas (`<1 segundo/época` até em CPU!, Listing 8.25). Resultado: acurácia de teste salta para `98,1%` (ressalva: ImageNet já contém muitas raças de cães e gatos). Porém a Fig. 8.13 mostra overfitting logo no início por ausência de data augmentation.

Método 2 — Extração Ponta a Ponta Congelada COM Data Augmentation (pp. 323–326, Listings 8.27–8.29, Fig. 8.14): Para unir base pré-treinada e data augmentation, encadeie `Input -> preprocess_input -> conv_base -> GlobalAveragePooling2D -> Dense(256) -> Dropout(0.25) -> Dense(1, sigmoid)` após congelar `conv_base.trainable = False` (Listings 8.27–8.28). Congelar é OBRIGATÓRIO antes de treinar uma cabeça aleatória, pois gradientes gigantes iniciais destruiriam as representações pré-treinadas! Regra crítica do Keras: SEMPRE chame `model.compile()` DEPOIS de alterar `.trainable`, senão a mudança é ignorada. Como cada imagem aumentada percorre a Xception a cada época, exige GPU (inviável em CPU). Em 30 épocas, a Fig. 8.14 controla bem o overfitting e atinge `98,4%` no teste (Listing 8.29).

### Princípio: Congele Antes de Acoplar Cabeças Aleatórias; Use o Pré-Processador Exato
- **Regra:** Instancie sempre backbones pré-treinados com `include_top=False`, aplique o `preprocess_input` exato daquela família, defina `conv_base.trainable = False` ANTES de `compile()` e escolha extração em uma passada na CPU ou ponta a ponta com augmentation na GPU.
- **Por que vale:** Treinar uma base pré-treinada descongelada sob pesos Dense aleatórios injeta atualizações destrutivas de gradiente; escala de entrada errada (ex.: `[0,1]` em vez de `[-1,1]` da Xception) degrada os filtros pré-treinados em silêncio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica transfer learning do ImageNet, por que reaproveitar apenas a base convolucional (`include_top=False`, Fig. 8.12), o catálogo `keras.applications`, o `preprocess_input` obrigatório, a extração rápida em uma passada (`98,1%`, Listings 8.23–8.26, Fig. 8.13) e a extração congelada ponta a ponta com augmentation em GPU (`conv_base.trainable = False`, regra de recompilar, `98,4%`, Listings 8.27–8.29, Fig. 8.14, pp. 315–326).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 322–331: (1) O texto nas pp. 317 e 319 diz forma `(5, 5, 512)` (resquício da VGG16 da 2ª edição!), mas a saída real impressa na p. 319 é `(2000, 6, 6, 2048)` (saída real da Xception para `180×180×3`) e o Listing 8.25 usa corretamente `keras.Input(shape=(6, 6, 2048))`. (2) O Listing 8.28 (p. 323) imprime `26` pesos treináveis (VGG16 da 2ª ed.; Xception tem `154`!). (3) O trecho da p. 324 escreve `layers.Dense(256)(x)` sem `activation='relu'` (provavelmente omissão acidental em relação ao Listing 8.25). (4) A p. 324 cita `98,2%` e a p. 326 cita `98,4%`.

*Exemplo trabalhado segue os Listings 8.23, 8.27 e a arquitetura congelada ponta a ponta da p. 324 (com `activation='relu'` observado).*

### Exemplo Prático (Criado): Extração de Features com Xception Congelada e Data Augmentation (Listings 8.27–8.29)
- **Cenário:** Acoplar um novo classificador binário Dogs vs. Cats sobre a Xception pré-treinada congelada para que imagens aumentadas passem ponta a ponta sem corromper pesos pré-treinados.
- **Implementação:** Carregue `Xception(weights='imagenet', include_top=False)`, congele `conv_base.trainable = False`, coloque `preprocess_input` no grafo Funcional, compile DEPOIS de congelar e treine em `augmented_train_ds`.

```text
import keras
from keras import layers
from keras.applications.xception import preprocess_input

conv_base = keras.applications.Xception(weights="imagenet", include_top=False)
conv_base.trainable = False  # Must happen BEFORE compile()!

inputs = keras.Input(shape=(180, 180, 3))
x = preprocess_input(inputs)          # Scales [0, 255] -> [-1, 1] for Xception
x = conv_base(x, training=False)      # Keeps BatchNorm in inference mode too!
x = layers.GlobalAveragePooling2D()(x)
x = layers.Dense(256, activation="relu")(x)
x = layers.Dropout(0.25)(x)
outputs = layers.Dense(1, activation="sigmoid")(x)
model = keras.Model(inputs, outputs)

model.compile(loss="binary_crossentropy", optimizer="adam", metrics=["accuracy"])
# Fit 30 epochs on GPU with augmented_train_ds + ModelCheckpoint -> ~98.4% test accuracy
```

- **Resultado:** Salta a acurácia de teste de `83,9%` (do zero + augmentation) para `98,1%` (uma passada rápida em CPU) e `98,4%` (GPU congelada ponta a ponta com augmentation) com só 2.000 imagens de treino.

### Como Aplicar
1. Escolha um backbone pré-treinado em `keras.applications` (`Xception`, `ConvNeXt`, `EfficientNet`, `MobileNet`, `ResNet`) com `weights='imagenet', include_top=False`.
2. Combine sempre o backbone com a função `preprocess_input` correspondente.
3. Em CPU ou orçamento apertado: pré-calcule features uma vez com `conv_base.predict()` (Método 1).
4. Em GPU quando augmentation importa: congele `conv_base.trainable = False`, conecte a cabeça, compile DEPOIS de congelar e treine com imagens aumentadas (Método 2).
5. Se suas imagens forem muito diferentes do ImageNet (ex.: microscopia/radar), extraia de uma camada intermediária mais rasa em vez do último bloco.
- **Onde usar:** Quase qualquer tarefa real de classificação de imagem com dados pequenos ou médios — transfer learning é a técnica de maior retorno em visão computacional prática.
- **Quando NÃO usar:** Não rode o Método 2 (augmentation ponta a ponta congelado) em CPU — ele é ordens de grandeza mais lento que o Método 1 sem aceleração de GPU.
- **Verificação:** Verifique se `len(conv_base.trainable_weights) == 0` antes de compilar, confirme que só os 4 tensores da cabeça (`2 kernels Dense + 2 biases`) aparecem como treináveis em `model.summary()` e confirme validação acima de `97%` já nas épocas 1–2.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Alterar `conv_base.trainable = False` DEPOIS de chamar `model.compile()` sem recompilar (o congelamento é ignorado em silêncio!).
- [Erro comum] Usar `Rescaling(1./255)` em vez de `keras.applications.xception.preprocess_input` (a Xception espera `[-1, 1]`, não `[0, 1]`).
- [Erro comum] Esquecer `conv_base.trainable = False` na primeira fase e destruir pesos do ImageNet com gradientes de uma cabeça aleatória.
- [Erro comum] Alardear '98% de acurácia com 2.000 amostras' sem avisar que o pré-treino no ImageNet já expôs o backbone a cães e gatos.

### Links
- [related] **deep-learning-python-3e/ch07**: Apoia-se na composição da API Funcional do Capítulo 7 ao aninhar um `Model` congelado de `keras.applications` direto dentro de um novo grafo Funcional.
- [related] **ai-engineering/ch07**: Espelha o princípio de transfer learning de Chip Huyen em modelos fundacionais: esgote a adaptação barata com base congelada antes de atualizar os pesos do backbone.

- **Termos de busca:** transfer learning, pretrained model, ImageNet, Xception, include_top=False, preprocess_input, conv_base.trainable=False, fast feature extraction, 6x6x2048, 98.1%, 98.4%, Fig 8.12, Fig 8.13, Fig 8.14

---

## §8.8–8.9 · Protocolo de Fine-Tuning em 5 Passos, Descongelamento Parcial, LR Baixo (`1e-5`) e Trava de BatchNorm (pp. 326–331)

> **Ideia simples:** Depois que a cabeça classificadora já foi treinada sobre a base congelada, o fine-tuning descongela as camadas superiores (ou a base inteira, mantendo `BatchNormalization` congelada!) e treina tudo junto com taxa de aprendizado minúscula (`1e-5`) para adaptar suavemente as representações abstratas à sua tarefa — levando Dogs vs. Cats a `98,6%` no teste com apenas 10% dos dados originais do Kaggle.

Sec. 8.8 — A Sequência Estrita de 5 Passos do Fine-Tuning (pp. 326–327): Fine-tuning só é seguro DEPOIS que a cabeça classificadora já convergiu; descongelar com a cabeça ainda aleatória envia gradientes gigantes que apagam o conhecimento pré-treinado. Siga os 5 passos exatos: (1) Adicione sua cabeça sobre a base pré-treinada; (2) Congele a base; (3) Treine a parte adicionada; (4) Descongele a base (ou suas camadas superiores) — TRAVA CRÍTICA: NUNCA descongele camadas `BatchNormalization` (explicado no Cap. 9, pois atualizar média/variância móveis destrói a estabilidade!); e (5) Recompile com taxa de aprendizado muito baixa (`keras.optimizers.Adam(learning_rate=1e-5)`) e treine em conjunto.

Fine-Tuning Parcial — Por que Descongelar Só as 3–4 Camadas do Topo em Poucos Dados? (p. 327): Ao ajustar backbones grandes em datasets pequenos, descongelar apenas o topo (`conv_base.trainable = True; for layer in conv_base.layers[:-4]: layer.trainable = False`) costuma ser mais seguro por dois motivos: (1) camadas iniciais codificam features genéricas e reutilizáveis (bordas/texturas) com retorno rapidamente decrescente ao ajustar, enquanto o topo guarda conceitos especializados que realmente precisam se adaptar; e (2) descongelar milhões de parâmetros em apenas 2.000 amostras eleva muito o risco de overfitting.

Resultado do Fine-Tuning e Resumo do Cap. 8 (pp. 328–331, Listing 8.30, Fig. 8.15, Sec. 8.9): Recompilar com `Adam(learning_rate=1e-5)` e treinar 30 épocas em `augmented_train_dataset` produz queda suave da perda de validação (`0,052 -> 0,043`) e acurácia de validação chegando a `0,987` (Fig. 8.15), fechando em `98,6%` de acurácia no teste — nível de topo da competição Kaggle 2013 usando só 10% dos dados (`2.000` vs. `20.000`, com ajuda do pré-treino ImageNet). Resumo do Cap. 8 (Sec. 8.9): convnets aprendem hierarquias espaciais modulares; combate-se overfitting com data augmentation + dropout, depois extração de features pré-treinadas e, por fim, fine-tuning com LR baixo.

### Princípio: Treine a Cabeça Primeiro, Mantenha BatchNorm Congelada e Ajuste Suavemente (`1e-5`)
- **Regra:** Nunca faça fine-tuning antes de convergir a cabeça nova; ao descongelar as camadas superiores de `conv_base`, mantenha explicitamente toda camada `BatchNormalization` congelada (`trainable = False`), recompile com `lr=1e-5` e monitore `val_loss` com `ModelCheckpoint`.
- **Por que vale:** Uma cabeça já treinada produz gradientes pequenos e bem direcionados; usar `lr=1e-5` e manter `BatchNormalization` congelada garante que filtros abstratos pré-treinados se adaptem suavemente sem esquecimento catastrófico.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet especifica a sequência de 5 passos de fine-tuning, alerta explicitamente para não descongelar camadas `BatchNormalization`, explica o fine-tuning parcial das 3–4 camadas do topo (`conv_base.layers[:-4]`), treina 30 épocas com `Adam(learning_rate=1e-5)` atingindo `98,6%` no teste (Listing 8.30, Fig. 8.15) e resume o Capítulo 8 na Sec. 8.9 (pp. 326–331).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 332–333: (1) Na p. 327 o texto diz '15 milhões de parâmetros' (resquício da VGG16 ~14,7M da 2ª edição; a base da Xception tem ~20,8M) e ora fala em descongelar toda a base, ora fala em 'três camadas' na p. 328 — além de o Listing 8.30 omitir o laço explícito que mantém `BatchNormalization` congelada! Em produção, escreva sempre `if not isinstance(layer, layers.BatchNormalization): layer.trainable = True` antes de recompilar.

*Exemplo trabalhado combina o descongelamento parcial da Sec. 8.8, a trava de BatchNorm e o treino `Adam(1e-5)` do Listing 8.30.*

### Exemplo Prático (Criado): Fine-Tuning Parcial Seguro Mantendo `BatchNormalization` Congelada (Sec. 8.8 e Listing 8.30)
- **Cenário:** Descongelar as camadas superiores de um backbone Xception pré-treinado após a Fase 1 de extração de features sem quebrar as estatísticas de BatchNorm.
- **Implementação:** Ative `conv_base.trainable = True`, recongele camadas inferiores e TODA camada `BatchNormalization`, recompile com `Adam(learning_rate=1e-5)` e faça fine-tuning com `ModelCheckpoint`.

```text
import keras
from keras import layers

# Step 4: Unfreeze ONLY top layers, keeping ALL BatchNormalization layers frozen!
conv_base.trainable = True
for layer in conv_base.layers[:-10]:
    layer.trainable = False
for layer in conv_base.layers:
    if isinstance(layer, layers.BatchNormalization):
        layer.trainable = False

# Step 5: Recompile with VERY LOW learning rate (1e-5) so pretrained features adapt gently
model.compile(
    loss="binary_crossentropy",
    optimizer=keras.optimizers.Adam(learning_rate=1e-5),
    metrics=["accuracy"],
)
callbacks = [
    keras.callbacks.ModelCheckpoint(
        filepath="fine_tuning.keras", save_best_only=True, monitor="val_loss"
    )
]
history = model.fit(
    augmented_train_ds, epochs=30, validation_data=val_ds, callbacks=callbacks
)
best_ft = keras.models.load_model("fine_tuning.keras")
test_loss, test_acc = best_ft.evaluate(test_ds)  # ~0.986
```

- **Resultado:** A perda de validação desce suavemente (`0,052 -> 0,043`) e a acurácia de teste chega a `98,6%` — um salto total de `+20` pontos sobre o baseline de `78,6%` do zero.

### Como Aplicar
1. Conclua primeiro a extração de features congelada e confirme que a acurácia de validação estabilizou.
2. Descongele apenas o(s) bloco(s) superior(es) de `conv_base`, mantendo camadas genéricas inferiores congeladas em datasets pequenos.
3. Congele explicitamente todas as camadas `layers.BatchNormalization` (`layer.trainable = False`).
4. Recompile com taxa de aprendizado `10×–100×` menor que na Fase 1 (ex.: `1e-5`).
5. Treine com data augmentation e `ModelCheckpoint(save_best_only=True, monitor='val_loss')`, depois avalie o checkpoint salvo.
- **Onde usar:** Empurrar a acurácia de visão pré-treinada além da extração congelada — especialmente quando suas classes alvo diferem bastante das 1.000 categorias do ImageNet.
- **Quando NÃO usar:** Datasets minúsculos (<200 imagens) nos quais descongelar até poucos blocos do topo causa overfitting imediato — fique na extração congelada.
- **Verificação:** Confirme se `val_loss` cai suavemente abaixo do melhor `val_loss` da Fase 1 sem picos violentos (sinal de LR alto demais ou BatchNorm descongelada!).

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Fazer fine-tuning com a taxa padrão do Adam (`1e-3`) em vez de `1e-5`, apagando imediatamente os pesos pré-treinados.
- [Erro comum] Descongelar camadas `BatchNormalization` durante o fine-tuning (corrompe estatísticas móveis e faz `val_loss` explodir!).
- [Erro comum] Esquecer de chamar `model.compile()` depois de mudar `.trainable = True` (nada é realmente descongelado!).
- [Erro comum] Pular a Fase 1 (aquecimento da cabeça congelada) e fazer fine-tuning direto com cabeça aleatória.

### Links
- [prerequisite] **deep-learning-python-3e/ch09**: Prepara diretamente o mergulho do Capítulo 9 no porquê de manter `BatchNormalization` congelada no fine-tuning e como funcionam os blocos internos da Xception.
- [related] **ai-engineering/ch07**: Paralelo direto à orientação de fine-tuning de LLMs de Chip Huyen: taxas baixas e atualizações seletivas evitam esquecimento catastrófico de capacidades pré-treinadas.

- **Termos de busca:** fine-tuning, 5-step fine-tuning, partial fine-tuning, BatchNormalization frozen, learning_rate 1e-5, conv_base.layers[:-4], 98.6%, Fig 8.15, catastrophic forgetting

---

## Todas as 15 Figuras Inspecionadas (Redesenhos Originais)

### Fig. 8.1 (p. 286, PDF 291) — Convnets Quebram Imagens em Padrões Locais
- **O que mostra:** Um dígito manuscrito decomposto em patches locais 3×3 (traço diagonal, junção horizontal, haste vertical) em vez de correlações globais de pixels.
- **Como ler:** Acompanhe cada janela colorida 3×3 na grade de pixels de entrada até o cartão ampliado à direita.
- **Insight:** Aprender patches locais 2D torna convnets invariantes à translação e muito mais eficientes em dados que camadas Dense.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-01.svg

```text
[Input 28x28x1] --(3x3 windows)--> [Diagonal stroke] / [Horizontal junction] / [Vertical stem]
```

### Fig. 8.2 (p. 287, PDF 292) — Hierarquia Espacial de Módulos Visuais ('gato')
- **O que mostra:** Hierarquia visual de baixo para cima: pixels brutos -> bordas/curvas elementares na Camada 1 -> partes intermediárias (olho, nariz, orelha) -> conceito de alto nível 'gato'.
- **Como ler:** Leia de baixo para cima dos pixels brutos passando por camadas sucessivas de composição visual cada vez mais abstrata.
- **Insight:** Convnets funcionam porque o próprio mundo visual é fundamentalmente invariante à translação e espacialmente hierárquico.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-02.svg

```text
Raw Pixels -> [Edges / Curves] -> [Eye | Nose | Ear] -> ['cat']
```

### Fig. 8.3 (p. 288, PDF 293) — Conceito de Mapa de Resposta de Filtro
- **O que mostra:** Deslizar um único filtro diagonal 3×3 sobre um dígito '0' produz um mapa de resposta 2D cujas células brilhantes marcam onde o padrão aparece forte.
- **Como ler:** Leia da esquerda para a direita: Entrada Original * Filtro 3×3 Único -> Mapa de Resposta 2D (uma fatia output[:, :, n]).
- **Insight:** Cada canal em um feature map de convnet é um mapa espacial 2D que mede a presença de um padrão de filtro aprendido.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-03.svg

```text
[Input '0'] * [3x3 Diagonal Filter] -> [2D Response Map (bright where diagonal matches)]
```

### Fig. 8.4 (p. 290, PDF 295) — Como a Convolução 2D Funciona de Ponta a Ponta
- **O que mostra:** Fluxo de tensores em quatro etapas: mapa de entrada rank-3 (H, W, C_in) -> patches 3×3×C_in -> produto escalar com kernel compartilhado em vetores 1D (C_out,) -> mapa de saída (H', W', C_out).
- **Como ler:** Siga as etapas 1 a 4 da esquerda para a direita; note que os mesmos pesos do kernel transformam todo patch espacial.
- **Insight:** O compartilhamento de pesos em todos os patches espaciais mantém poucos parâmetros preservando a correspondência espacial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-04.svg

```text
(H, W, C_in) -> [3x3xC_in patches] -> (* shared kernel) -> [(C_out,) vectors] -> (H', W', C_out)
```

### Fig. 8.5 (p. 291, PDF 296) — Efeitos de Borda: Locais Válidos 3×3 em Entrada 5×5
- **O que mostra:** Sem padding (padding='valid'), apenas as 9 células internas de uma entrada 5×5 podem centralizar uma janela 3×3, reduzindo a saída para 3×3 (28×28 -> 26×26).
- **Como ler:** Os pontos azuis à esquerda marcam os 9 centros válidos correspondentes aos 9 patches 3×3 extraídos à direita.
- **Insight:** Convoluções 'valid' padrão encolhem as dimensões espaciais em (kernel_size - 1) a cada camada.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-05.svg

```text
[5x5 input: 9 inner centers] --(valid 3x3)--> [3x3 output]
```

### Fig. 8.6 (p. 291, PDF 296) — Zero-Padding (padding='same') Preserva Tamanho Espacial
- **O que mostra:** Adicionar uma borda de 1 célula de zeros ao redor de uma entrada 5×5 cria uma grade 7×7 para que todas as 25 células originais sejam centros 3×3 válidos -> saída 5×5.
- **Como ler:** Células X amarelas representam o padding adicionado (+1 por lado em 3×3; +2 por lado em 5×5), liberando a saída verde 5×5 à direita.
- **Insight:** Use padding='same' sempre que quiser que convoluções preservem largura e altura exatas (essencial em conexões residuais).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-06.svg

```text
[7x7 padded (5x5 + 1-tile X border)] --(same 3x3)--> [5x5 output (25 centers)]
```

### Fig. 8.7 (p. 292, PDF 297) — Convoluções com Stride: Patches 3×3 com Stride 2×2
- **O que mostra:** Com strides=2 sobre uma entrada 5×5 válida, apenas 4 centros numerados (1, 2, 3, 4) espaçados de 2 em 2 são amostrados, reduzindo direto para 2×2.
- **Como ler:** Compare os 4 centros âmbar na grade 5×5 à esquerda (pulando linha/coluna 2) aos 4 patches extraídos formando saída 2×2.
- **Insight:** Convoluções com stride reduzem em 2×, mas convnets de classificação costumam preferir Conv2D sem stride + MaxPooling2D(2) para não pular posições.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-07.svg

```text
[5x5 input: centers 1,2,3,4 at stride 2] --> [2x2 output]
```

### Fig. 8.8 (p. 297, PDF 302) — Configuração do Benchmark de Poucos Dados Dogs vs. Cats
- **O que mostra:** JPEGs Kaggle de resoluções variadas (25.000 no total) pré-processados via image_dataset_from_directory (180×180 RGB, Rescaling 1./255) em splits balanceados treino (2.000), validação (1.000) e teste (2.000).
- **Como ler:** Leia da esquerda para a direita dos JPEGs brutos heterogêneos pelo pipeline de pré-processamento até os três splits balanceados disjuntos.
- **Insight:** Treinar com só 2.000 amostras balanceadas espelha cenários reais de visão na indústria onde overfitting é o desafio central.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-08.svg

```text
[25k raw JPEGs] -> [Decode/Resize 180x180/Rescale] -> [Train 2k | Val 1k | Test 2k]
```

### Fig. 8.9 (p. 307, PDF 312) — Convnet do Zero Sem Augmentation: Overfitting Clássico
- **O que mostra:** Acurácia (esquerda) e perda (direita) de treino vs. validação em 50 épocas da convnet sem regularização: treino chega a 100% enquanto validação trava em ~82% e val_loss atinge ~0,50 (~ép. 20) antes de disparar até 1,28.
- **Como ler:** Tracejado vermelho = treino, azul sólido = validação. Observe a abertura crescente após as épocas 15–20 e o teste de 78,6% no melhor checkpoint.
- **Insight:** Com apenas 2.000 imagens sem augmentation, uma convnet de 1,57M parâmetros memoriza rápido o treino em vez de generalizar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-09.svg

```text
Acc: train -> 1.00, val -> ~0.82 (test 78.6%) | Loss: train -> 0.00, val min ~0.50 then spikes to 1.28
```

### Fig. 8.10 (p. 311, PDF 316) — Data Augmentation Aleatório: 9 Variações de Uma Imagem
- **O que mostra:** Grade 3×3 de transformações geométricas aleatórias (RandomFlip horizontal 50%, RandomRotation 0.1 / ±36°, RandomZoom 0.2 / ±20%) aplicadas assincronamente em tf.data.map().
- **Como ler:** Inspecione os 9 quadros à esquerda mostrando variações distintas de orientação/zoom/espelho ao lado das regras do pipeline CPU à direita.
- **Insight:** Augmentation garante que o modelo nunca veja a mesma imagem duas vezes, mas as entradas seguem intercorrelacionadas — exigindo Dropout também.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-10.svg

```text
[1 original image] --(Flip 50% + Rot ±36° + Zoom ±20%)--> [9 distinct training views]
```

### Fig. 8.11 (p. 313, PDF 318) — Convnet do Zero + Data Augmentation + Dropout(0.25)
- **O que mostra:** Curvas de 100 épocas com augmentation no pipeline CPU e Dropout(0.25): overfitting adiado para épocas 60–70, acurácia de validação >85% e teste em 83,9%.
- **Como ler:** Compare com a Fig. 8.9: as curvas de treino e validação ficam coladas até a época ~50 e atingem piso menor de val_loss (~0,36).
- **Insight:** Augmentation + Dropout atrasa o overfitting em 3×–6× e soma +5,3 pontos no teste, mas passar de ~90% com 2.000 fotos exige transfer learning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-11.svg

```text
Acc: train -> 0.95, val -> 0.86 (test 83.9%) | Loss: best val ~0.36 around ep 72
```

### Fig. 8.12 (p. 316, PDF 321) — Transfer Learning: Trocando o Classificador sobre Base Pré-Treinada
- **O que mostra:** Fluxo visual em três passos: pegue a Xception pré-treinada no ImageNet -> remova o classificador Dense de 1.000 classes (include_top=False) -> acople nova cabeça binária aleatória sobre a base congelada.
- **Como ler:** Leia da esquerda para a direita nas três pilhas, da entrada embaixo passando pela base convolucional até o classificador no topo.
- **Insight:** Bases convolucionais codificam features visuais genéricas e espaciais reutilizáveis; classificadores Dense no topo ficam presos às classes da tarefa original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-12.svg

```text
[Conv Base + 1k Head] -> [Drop 1k Head] -> [Frozen Conv Base + New 2-Class Head]
```

### Fig. 8.13 (p. 321, PDF 326) — Extração Rápida de Features com Xception (Sem Augmentation)
- **O que mostra:** Curvas de 10 épocas treinando uma cabeça leve sobre features (6, 6, 2048) pré-calculadas da Xception: teste salta para 98,1%, mas val_loss diverge desde a época 1.
- **Como ler:** Repare na escala estreita do eixo Y (acurácia 0,96–1,00, perda 0,00–0,14): treino chega a 1,00 enquanto validação fica em ~0,985 / 0,08–0,13.
- **Insight:** Extração em uma passada entrega ganhos enormes de transfer learning em segundos na CPU, ao custo de não poder usar data augmentation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-13.svg

```text
Acc: train -> 1.00, val -> 0.985 (test 98.1%) | Loss: train -> 0.00, val ~0.08-0.13
```

### Fig. 8.14 (p. 325, PDF 330) — Xception Congelada Ponta a Ponta + Data Augmentation
- **O que mostra:** Rodada de 30 épocas em GPU unindo data augmentation e Xception congelada: acurácias de treino e validação andam coladas (~0,98–0,989) e val_loss fica estável (~0,047–0,058), atingindo 98,4% no teste.
- **Como ler:** Compare com a Fig. 8.13: o overfitting fica sob controle nas 30 épocas porque cada época recebe novas imagens aumentadas.
- **Insight:** Extração congelada ponta a ponta troca computação de GPU por treino regularizado com augmentation que prepara a Fase 2 de fine-tuning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-14.svg

```text
Acc: train & val tightly coupled ~0.98-0.989 (test 98.4%) | Loss: val steady ~0.047-0.058
```

### Fig. 8.15 (p. 329, PDF 334) — Fine-Tuning da Xception com Taxa de Aprendizado Baixa (1e-5)
- **O que mostra:** Curvas de 30 épocas de fine-tuning com Adam(1e-5): acurácia de validação sobe suavemente de 0,982 para 0,987 e val_loss cai de 0,052 para 0,043, fechando em 98,6% no teste.
- **Como ler:** Repare no eixo Y ultrafino (perda 0,014–0,054): a queda suave de val_loss confirma que 1e-5 adaptou as features suavemente sem atualizações destrutivas.
- **Insight:** Fine-tuning suave com LR baixo extrai a margem final de acurácia, atingindo 98,6% com apenas 10% do dataset original do Kaggle.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-15.svg

```text
Acc: val 0.982 -> 0.987 (test 98.6%) | Loss: smooth val decline 0.052 -> 0.043
```
