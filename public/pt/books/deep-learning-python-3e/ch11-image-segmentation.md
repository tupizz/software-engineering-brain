# DLWP3 Capítulo 11: Segmentação de imagens

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 387–414 (PDF 392–419)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch11-image-segmentation
- **Verificação:** 9.5/10 (2026-12-31) · Ledger 21/24 extracted

> **Resumo direto:** A segmentação de imagens atribui uma classe a cada pixel (gerando uma máscara de segmentação), nos sabores semântico, de instância e panóptico. Você pode treinar um encoder-decoder compacto do zero — usando Conv2D com strides no lugar de MaxPooling2D para preservar coordenadas espaciais, Conv2DTranspose para reconstruir a resolução original e IoU para avaliar sobreposição — ou usar prompts em um modelo fundacional pré-treinado como o Segment Anything (SAM) da Meta via KerasHub, com pontos de frente/fundo ou caixas aproximadas, para segmentar objetos arbitrários zero-shot e acelerar a criação de datasets anotados.

## §11.1–11.2 · Os Três Pilares da Visão Computacional e Segmentação Semântica vs. de Instância vs. Panóptica (pp. 387–390)

> **Ideia simples:** Quase todo produto real de visão computacional se reduz a uma de três tarefas centrais: classificação de imagens (rótulos para a imagem inteira), segmentação de imagens (máscaras pixel a pixel) ou detecção de objetos (caixas delimitadoras + classes). Na segmentação, escolha semântica quando só importa a categoria por pixel, de instância quando objetos da mesma classe precisam ser separados ('gato 1' vs. 'gato 2') ou panóptica quando cada pixel precisa tanto da classe semântica quanto do ID da instância.

Sec. 11.1 — As Três Tarefas Essenciais de Visão Computacional (pp. 387–389, Fig. 11.1): Além de tarefas de nicho (pontuação de similaridade visual, detecção de pontos-chave faciais, estimativa de pose, malha 3D, estimativa de profundidade), quase toda visão computacional aplicada resume-se a três pilares: (1) **Classificação de imagens** — atribuir um rótulo exclusivo (multiclasse de rótulo único, ex.: Ciclismo vs. Corrida vs. Natação) ou vários rótulos simultâneos (multirrótulo, ex.: Bicicleta + Pessoa + Árvore; a busca por palavras no Google Fotos consulta um classificador multirrótulo com >20.000 classes treinado em milhões de imagens); (2) **Segmentação de imagens** — particionar a imagem em regiões com precisão de pixel atribuindo uma classe a cada pixel (ex.: fundos virtuais no Zoom ou Google Meet separando pessoa do fundo; edição de vídeo, direção autônoma separando estrada/carro/calçada, robótica e imagem médica); (3) **Detecção de objetos** — desenhar retângulos ('bounding boxes') ao redor dos objetos de interesse com a classe de cada um (ex.: carros autônomos monitorando carros, pedestres e placas; Fig. 11.1 destaca postes, pessoas e bicicletas).

Sec. 11.2 — Os Três Sabores da Segmentação de Imagens (pp. 389–390, Fig. 11.2): (1) **Segmentação semântica**: classifica cada pixel independentemente em uma categoria semântica (ex.: `background` vs. `cat`). Com quatro gatos dormindo em uma cesta (Fig. 11.2 esquerda), todos se fundem na mesma classe genérica `cat`. (2) **Segmentação de instâncias**: separa cada objeto individual, tratando `cat 1`, `cat 2`, `cat 3` e `cat 4` como máscaras distintas. (3) **Segmentação panóptica**: combina semântica e instância, dando a cada pixel TANTO um rótulo semântico (`cat`, `background`) quanto um identificador de instância (`cat 2`) — sendo o tipo mais informativo dos três (Fig. 11.2 direita).

### Princípio: Alinhe a Granularidade da Tarefa de Visão ao Contrato de Saída do Produto
- **Regra:** Nunca pague o custo de segmentação pixel a pixel quando rótulos globais (classificação) ou caixas delimitadoras (detecção) bastam — e dentro da segmentação, use semântica a menos que contar ou separar objetos encostados da mesma classe exija instância ou panóptica.
- **Por que vale:** O custo de anotação e o cômputo de inferência sobem abruptamente de rótulos globais -> caixas -> máscaras semânticas -> máscaras de instância/panópticas; escolher a representação mais leve que resolve o negócio maximiza o ROI dos dados e a velocidade em produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet define as 3 tarefas centrais de visão computacional (classificação rótulo único/multirrótulo citando Google Fotos com >20.000 classes, segmentação citando fundos do Zoom/Meet, detecção citando carros autônomos; Fig. 11.1, pp. 387–389) e diferencia segmentação semântica, de instâncias e panóptica (Fig. 11.2, pp. 389–390).

**Inferência:**
- Peculiaridades editoriais da MEAP V03 verificadas nas págs. PDF 393–395: (1) o texto nas pp. 388–390 ainda cita 'figure 9.1' e 'figure 9.2' (numeração da 2ª edição) para as Figs. 11.1 e 11.2; (2) a p. 389 tem os typos 'Alsmot' e 'objection detection'; (3) a p. 390 anuncia 'two different flavors' e enumera TRÊS itens (1. Semântica, 2. Instância, 3. Panóptica) porque a panóptica foi adicionada na 3ª edição!

*Exemplo original de decisão de tarefa ilustrando quando usar semântica vs. instância vs. panóptica em pipelines clínicos e industriais.*

### Exemplo Prático (Criado): Escolhendo entre Classificação, Detecção e os 3 Sabores de Segmentação
- **Cenário:** Uma câmera de armazém robótico observa uma caixa com pacotes sobrepostos numa esteira. Quatro times de produto pedem recursos diferentes do mesmo vídeo.
- **Implementação:** Mapeie cada pedido à representação mínima suficiente: (1) 'A caixa está vazia ou travada?' -> classificação binária/multiclasse; (2) 'Quantos pacotes há na caixa?' -> detecção de objetos (bounding boxes); (3) 'Quais pixels são esteira vs. papelão vs. vazamento?' -> segmentação semântica; (4) 'Pegue o pacote individual do topo com ventosa evitando a esteira' -> segmentação de instâncias ou panóptica (máscaras individuais + fundo).

```text
# Output tensor shapes for a single (200, 200, 3) RGB frame:
# 1. Single-label classification (K=3 states): (3,)            -> softmax
# 2. Multi-label classification (K=6 tags):    (6,)            -> sigmoid
# 3. Object detection (up to N=100 boxes):     boxes (N,4) + classes (N,)
# 4. Semantic segmentation (C=3 classes):      (200, 200, 3)   -> per-pixel softmax
# 5. Panoptic segmentation:                    semantic (200,200) + instance_id (200,200)
```

- **Resultado:** Apenas o time da ventosa robótica paga por máscaras de instância/panópticas; contagem e alerta de travamento vão a produção mais rápido e barato com detecção e classificação.

### Como Aplicar
1. Anote a ação exata do consumidor final (busca por tag, contagem, recorte pixelado ou garra robótica).
2. Verifique se classificação global ou detecção por caixas (Cap. 12) já resolvem antes de partir para segmentação.
3. Se contornos por pixel forem necessários, decida se objetos da mesma classe encostados precisam ser separados (semântica = não, instância = sim, panóptica = sim + fundo).
4. Orce a rotulagem desde o início: máscaras de pixel custam uma ordem de grandeza a mais que rótulos globais, salvo com bootstrap via SAM (Sec. 11.2.2).
- **Onde usar:** Fundos virtuais em videochamadas, delineamento médico de órgãos/tumores, mapeamento de faixa/estrada/calçada em veículos autônomos, uso do solo em satélites e edição de foto/vídeo.
- **Quando NÃO usar:** Quando você só precisa contar objetos, rastrear movimento grosseiro ou recortar uma região para OCR — use detecção de objetos (Cap. 12) para inferência muito mais rápida e anotações de caixa mais baratas.
- **Verificação:** Confirme que dois objetos sobrepostos da mesma classe em uma imagem de teste geram exatamente a granularidade esperada pelo código consumidor (classe única fundida vs. IDs de instância distintos).

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Treinar segmentação semântica quando o negócio precisa contar objetos sobrepostos — máscaras semânticas fundem pixels vizinhos da mesma classe em uma única região.
- [Erro comum] Usar segmentação por padrão em toda tarefa visual quando detecção por caixas (Cap. 12) entrega rotulagem 5–10x mais barata e FPS em tempo real muito maior.

### Links
- [undefined] **undefined/undefined**: Constrói diretamente sobre as convnets de classificação de imagens do Capítulo 8, estendendo predições globais para predições densas pixel a pixel.
- [undefined] **undefined/undefined**: O Capítulo 12 mostra explicitamente por que a segmentação é um superconjunto estrito da detecção de objetos e quando descer para bounding boxes por velocidade e custo de anotação.
- [undefined] **undefined/undefined**: Conecta-se à disciplina da Etapa 1 do Capítulo 6: traduzir metas de negócio na formulação de ML válida mais leve antes de coletar rótulos.

- **Termos de busca:** image segmentation, semantic segmentation, instance segmentation, panoptic segmentation, segmentation mask, computer vision tasks, classification vs segmentation vs detection, virtual background zoom, pixel-level classification, segmentação semântica, segmentação de instâncias, segmentação panóptica

---

## §11.2.1 · Treinando um Encoder-Decoder do Zero no Oxford-IIIT Pets: Conv2D com Stride, Conv2DTranspose e IoU (pp. 390–400)

> **Ideia simples:** Para prever uma máscara de segmentação pixel a pixel do zero, construa uma convnet encoder-decoder simétrica: primeiro comprima a imagem espacialmente usando camadas `Conv2D` com `strides=2` (NÃO `MaxPooling2D`, pois o pooling destrói a localização exata dos pixels), depois expanda de volta à resolução original com camadas `Conv2DTranspose` e uma `softmax` por pixel no final, avaliando com Intersection over Union (`keras.metrics.IoU`).

Dataset e Codificação de Máscaras Trimap — Oxford-IIIT Pets (pp. 390–394, Figs. 11.3–11.4): Contém `7.390` fotos de gatos e cães (`images/*.jpg`) pareadas 1 para 1 com máscaras trimap PNG em escala de cinza (`annotations/trimaps/*.png`, ignorando arquivos ocultos com `not fname.startswith('.')`). Cada pixel bruto assume três inteiros: `1` (frente/pet), `2` (fundo) e `3` (contorno). Como `sparse_categorical_crossentropy` exige rótulos base-zero `{0, 1, 2}`, subtraímos `1` (`img.astype('uint8') - 1`). Para visualização (`display_target`), `(target - 1) * 127` mapeia para `0` (escuro), `127` (cinza/verde-azulado) e `254` (quase branco/amarelo no viridis, Fig. 11.4). Como os arquivos vêm ordenados por raça, embaralhamos `input_img_paths` e `target_paths` com a **exata mesma semente (`random.Random(1337)`)** para manter imagem e máscara alinhadas! Redimensionamos tudo para `img_size = (200, 200)` em memória (`input_imgs` `float32` `(7390, 200, 200, 3)`, `targets` `uint8` `(7390, 200, 200, 1)`), reservando os últimos `1.000` exemplos para validação (`6.390` treino / `1.000` validação).

Arquitetura Encoder-Decoder Simétrica: Por que `Conv2D` com Stride Substitui `MaxPooling2D` + Como `Conv2DTranspose` Faz Upsampling (pp. 395–397): `get_model(img_size=(200, 200), num_classes=3)` inicia com `layers.Rescaling(1./255)` e aplica `padding='same'` em todas as camadas para evitar que cortes nas bordas distorçam dimensões espaciais. **Encoder (primeira metade):** 6 camadas `Conv2D` (pares de 64, 128 e 256 filtros 3×3) reduzindo a resolução 3 vezes por fator 2 usando `strides=2` a cada duas camadas (`200×200×3 -> 100×100×64 -> 50×50×128 -> 25×25×256`), comprimindo cada posição espacial para concentrar contexto amplo. **Por que strides em vez de `MaxPooling2D`?** Na classificação só importa *se* um padrão aparece; na segmentação importa exatamente *onde* ele está. Um max pool `2×2` devolve um único escalar por janela de 4 pixels sem registrar de qual das 4 posições veio, destruindo precisão espacial. Convoluções com stride preservam muito melhor a localização (regra geral que Chollet estende a modelos generativos de imagem). **Decoder (segunda metade):** 6 camadas `Conv2DTranspose` (`256, 256[s=2], 128, 128[s=2], 64, 64[s=2]`) funcionam como convoluções aprendíveis de upsampling, restaurando `(25, 25, 256)` para `(200, 200, 64)`, seguidas de `layers.Conv2D(3, 3, activation='softmax', padding='same')` gerando probabilidades por pixel `(None, 200, 200, 3)`. Total exato: **`2.880.643` parâmetros treináveis (`10,99 MB`, 0 não treináveis, p. 396)**.

Avaliando Máscaras com Intersection over Union (`IoU`) e Curvas de Treino (pp. 397–400, Figs. 11.5–11.6): Acurácia simples por pixel engana quando o fundo domina; por isso Chollet introduz **Intersection over Union (IoU)** = `(Área de Interseção entre máscara prevista e real) / (Área da União de ambas)` em `[0, 1]` (`1` = encaixe perfeito, `0` = erro total). No Keras 3, instancie `foreground_iou = keras.metrics.IoU(num_classes=3, target_class_ids=(0,), name='foreground_iou', sparse_y_true=True, sparse_y_pred=False)` — flags essenciais porque os alvos são inteiros esparsos (`0, 1, 2`) enquanto as saídas são vetores softmax densos! Compile com `optimizer='adam'` (atualização da 3ª edição!) e `loss='sparse_categorical_crossentropy'`, salve o melhor peso com `ModelCheckpoint('oxford_segmentation.keras', save_best_only=True)` e treine `epochs=50`, `batch_size=64`. A Fig. 11.5 mostra a perda de treino caindo suavemente (`~0,94 -> ~0,07`) enquanto a perda de validação atinge o mínimo (`~0,355` por volta das épocas 18–21) e passa a dar overfitting visível perto da época 25 (subindo a `~0,85` na época 50). Recarregar `oxford_segmentation.keras` e rodar `np.argmax(pred, axis=-1) * 127` em `val_input_imgs[4]` (Fig. 11.6) produz uma máscara limpa do cão com apenas pequenos artefatos geométricos no fundo.

Artefatos da Máscara Predita na Figura 11.6 (p. 400): Ao inspecionar a máscara gerada por `display_mask(mask)` (`np.argmax(pred, axis=-1) * 127`), Chollet atribui explicitamente **os pequenos artefatos na máscara predita a formas geométricas presentes no primeiro plano e no fundo** da foto, embora o modelo funcione bem no geral.

### Princípio: Substitua MaxPooling por Convoluções com Stride Sempre que a Localização Espacial Importar
- **Regra:** Em arquiteturas de predição densa (segmentação, decodificação generativa), faça downsampling com `Conv2D(..., strides=2, padding='same')`, upsampling com `Conv2DTranspose(..., strides=2, padding='same')` correspondente e meça sobreposição por classe com `keras.metrics.IoU`.
- **Por que vale:** `MaxPooling2D` descarta coordenadas dentro da janela para ganhar invariância à translação na classificação — exatamente o oposto do que a segmentação precisa para reconstruir contornos precisos de pixels.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet constrói o pipeline completo de segmentação semântica no Oxford-IIIT Pets (7.390 imagens, 1.000 val, RGB 200×200 + trimap de 3 classes deslocado 1,2,3 -> 0,1,2, shuffle pareado com seed 1337), projeta o encoder-decoder de 2.880.643 parâmetros com Conv2D com stride + Conv2DTranspose, explica por que strides superam MaxPooling2D quando localização importa, introduz IoU (`keras.metrics.IoU` com `sparse_y_true=True, sparse_y_pred=False`), treina 50 épocas com Adam + `ModelCheckpoint` e visualiza overfitting ~época 25 e artefatos de predição (pp. 390–400, Figs. 11.3–11.6).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 399–405: (1) Na p. 394, o código usa `img_size = (200, 200)`, mas a nota `#1` ainda diz '180x180' (o `model.summary()` na p. 396 confirma `(None, 200, 200, 3)`); (2) A nota `#5` da p. 394 tem o typo 'RBG values'; (3) A p. 397 cita 'modelos generativos do capítulo 12' (numeração da 2ª edição; na 3ª o Cap. 12 é Detecção de Objetos); (4) A p. 399 fala em 'melhor modelo segundo acurácia de validação', mas `ModelCheckpoint` monitora `val_loss` por padrão e a métrica usada é `foreground_iou`; (5) Adicionar conexões residuais/skip estilo U-Net entre etapas correspondentes do encoder e decoder (`100×100`, `50×50`) melhora ainda mais a nitidez dos contornos além deste encoder-decoder simples.

*Exemplo trabalhado reproduz fielmente o encoder-decoder da 3ª edição, `keras.metrics.IoU` e a compilação exata de Chollet (verificados nas págs. PDF 399–403).*

### Exemplo Prático (Criado): Modelo de Segmentação Semântica 3 Classes no Oxford-IIIT Pets e Foreground IoU (pp. 395–398)
- **Cenário:** Segmentar pet/frente (0), fundo (1) e contorno (2) em imagens RGB 200×200 usando 6.390 amostras de treino e 1.000 de validação do Oxford-IIIT Pets.
- **Implementação:** Construa 6 camadas `Conv2D` (com `strides=2` alternado) + 6 `Conv2DTranspose` + `softmax` final de 3 canais, monitore `foreground_iou` (`target_class_ids=(0,)`), compile com `adam` + `sparse_categorical_crossentropy` e salve o melhor checkpoint por `val_loss`.

```text
import keras
from keras import layers

def get_model(img_size=(200, 200), num_classes=3):
    inputs = keras.Input(shape=img_size + (3,))
    x = layers.Rescaling(1./255)(inputs)
    # Encoder: strided Conv2D downsampling (200 -> 100 -> 50 -> 25)
    x = layers.Conv2D(64, 3, strides=2, activation="relu", padding="same")(x)
    x = layers.Conv2D(64, 3, activation="relu", padding="same")(x)
    x = layers.Conv2D(128, 3, strides=2, activation="relu", padding="same")(x)
    x = layers.Conv2D(128, 3, activation="relu", padding="same")(x)
    x = layers.Conv2D(256, 3, strides=2, activation="relu", padding="same")(x)
    x = layers.Conv2D(256, 3, activation="relu", padding="same")(x)
    # Decoder: Conv2DTranspose upsampling (25 -> 50 -> 100 -> 200)
    x = layers.Conv2DTranspose(256, 3, activation="relu", padding="same")(x)
    x = layers.Conv2DTranspose(256, 3, activation="relu", padding="same", strides=2)(x)
    x = layers.Conv2DTranspose(128, 3, activation="relu", padding="same")(x)
    x = layers.Conv2DTranspose(128, 3, activation="relu", padding="same", strides=2)(x)
    x = layers.Conv2DTranspose(64, 3, activation="relu", padding="same")(x)
    x = layers.Conv2DTranspose(64, 3, activation="relu", padding="same", strides=2)(x)
    outputs = layers.Conv2D(num_classes, 3, activation="softmax", padding="same")(x)
    return keras.Model(inputs, outputs)

foreground_iou = keras.metrics.IoU(
    num_classes=3, target_class_ids=(0,), name="foreground_iou",
    sparse_y_true=True, sparse_y_pred=False,
)
model = get_model()
model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=[foreground_iou])
```

- **Resultado:** 2.880.643 parâmetros treináveis; `val_loss` atinge ~0,355 por volta das épocas 18–21 antes de sofrer overfitting após a época 25; recarregar `oxford_segmentation.keras` produz contornos nítidos dos pets.

### Como Aplicar
1. Ordene caminhos de imagens e máscaras de forma determinística, filtre arquivos ocultos e embaralhe AMBAS as listas com a exata mesma instância `random.Random(seed)`.
2. Carregue máscaras com `color_mode='grayscale'` e valide que os rótulos inteiros começam em `0` (`0..num_classes-1`).
3. Escolha uma resolução divisível por `2^k` (aqui `200 / 8 = 25`) compatível com `k` etapas de `strides=2` e `padding='same'`.
4. Configure `keras.metrics.IoU(..., sparse_y_true=True, sparse_y_pred=False)` para a(s) classe(s) de interesse em vez de confiar em acurácia bruta de pixels.
5. Anexe `ModelCheckpoint(..., save_best_only=True)` e inspecione visualmente as máscaras `np.argmax(pred, axis=-1)` em imagens de validação.
- **Onde usar:** Segmentação semântica de domínio específico (exames médicos, mapas de defeito industrial, satélites) quando você já possui alguns milhares de máscaras rotuladas e precisa de um modelo leve, rápido e autocontido.
- **Quando NÃO usar:** Quando você quase não tem máscaras rotuladas ou precisa de segmentação interativa de vocabulário aberto — use o Segment Anything pré-treinado (Sec. 11.2.2) em vez de treinar do zero.
- **Verificação:** Confirme `model.output_shape == (None, H, W, num_classes)`, plote um par aleatório `(input_imgs[k], targets[k])` após o shuffle para provar alinhamento e verifique se `foreground_iou` sobe enquanto `val_loss` cai.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Embaralhar `input_img_paths` e `target_paths` com sementes diferentes (ou embaralhar só uma lista) — desalinhando silenciosamente todos os pares imagem-máscara.
- [Erro comum] Esquecer de subtrair 1 dos PNGs trimap 1-indexados (`{1, 2, 3}`), causando erro de índice fora do intervalo `3` na `sparse_categorical_crossentropy` de 3 classes.
- [Erro comum] Usar `MaxPooling2D` no encoder de segmentação, destruindo precisão espacial dentro de cada janela sem necessidade.
- [Erro comum] Deixar `sparse_y_pred=True` no `keras.metrics.IoU` quando o modelo retorna probabilidades softmax densas.

### Links
- [undefined] **undefined/undefined**: Contrasta diretamente com as convnets de classificação do Capítulo 8 (que usam `MaxPooling2D` para invariância à translação) usando `Conv2D` com stride para preservar coordenadas espaciais.
- [undefined] **undefined/undefined**: As conexões residuais, BatchNormalization e convoluções separáveis do Capítulo 9 podem evoluir este encoder-decoder simples para uma arquitetura estilo U-Net/Xception.
- [undefined] **undefined/undefined**: A Fig. 11.5 exibe a divergência clássica de overfitting do Capítulo 5 perto da época 25, resolvida com `ModelCheckpoint(save_best_only=True)`.

- **Termos de busca:** Oxford-IIIT Pets, trimap mask, Conv2DTranspose, strided convolution vs MaxPooling2D, encoder-decoder segmentation, Intersection over Union, keras.metrics.IoU, sparse_y_true, sparse_y_pred, per-pixel softmax, máscara trimap, convolução com stride

---

## §11.2.2–11.3 · Segmentação Zero-Shot por Prompt com Segment Anything (SAM) no KerasHub: Prompts de Ponto e Caixa (pp. 401–414)

> **Ideia simples:** O Segment Anything Model (SAM), da Meta AI, foi pré-treinado em 11 milhões de imagens e mais de 1 bilhão de máscaras, entendendo contornos de praticamente qualquer objeto — sem lista fixa de classes e sem precisar de fine-tuning. Carregue `SAMImageSegmenter.from_preset('sam_huge_sa1b')` via KerasHub, redimensione com preenchimento para `1024×1024` sem distorcer a proporção, passe prompts de pontos (frente/fundo) ou uma caixa aproximada e receba 4 máscaras candidatas ranqueadas por qualidade (com previsões de IoU) prontas para uso direto ou anotação acelerada de datasets.

O que é o SAM e Presets no KerasHub (pp. 401–404, Fig. 11.7): Lançado pela Meta AI em abril de 2023, o SAM foi treinado em **11 milhões de imagens diversas e >1 bilhão de máscaras de objetos**. Diferentemente de segmentadores de conjunto fechado, o SAM é agnóstico de classe e **guiado por prompt**: basta dar uma pista espacial do objeto desejado, zero-shot, sem fine-tuning. Como o SAM exige entradas `1024×1024` e esticar imagens retangulares distorceria a geometria, Chollet usa `ops.image.resize(x, (1024, 1024), pad_to_aspect_ratio=True)` — escalando o maior lado para `1024` px e preenchendo o restante com zeros (gerando barras pretas no topo e na base de `fruits.jpg`, Fig. 11.7). No **KerasHub**, modelos pré-treinados seguem a API padrão `.from_preset()` (um preset combina configuração compatível da arquitetura + arquivo de pesos): `model = keras_hub.models.SAMImageSegmenter.from_preset('sam_huge_sa1b')`. Os utilitários visuais (`show_image`, `show_mask` com azul translúcido `RGBA(30/255, 144/255, 255/255, 0.6)`, `show_points` com estrelas verdes para `label==1` e vermelhas para `label==0`, e `show_box`) desenham sobre o mesmo eixo `ax` do Matplotlib.

Prompts de Ponto, 4 Máscaras Candidatas Ranqueadas e Ambiguidade (pp. 405–411, Figs. 11.8–11.11): Pontos recebem rótulos binários: `1` = frente/objeto a incluir, `0` = fundo a excluir; em casos ambíguos, combine vários pontos positivos e negativos para refinar a máscara. Passando um único ponto no pêssego `input_point = np.array([[580, 450]])`, `input_label = np.array([1])` (Fig. 11.8) para `model.predict({'images': ops.expand_dims(image, axis=0), 'points': ops.expand_dims(input_point, axis=0), 'labels': ops.expand_dims(input_label, axis=0)})`, o retorno traz `outputs['masks']` de formato **`(1, 4, 256, 256)`** (quatro máscaras candidatas de logits `256×256` ordenadas por qualidade decrescente) e `outputs['iou_pred']` (pontuações previstas de qualidade). `get_mask` escolhe `index=0`, adiciona eixo de canal `(256, 256, 1)`, redimensiona para `(1024, 1024, 1)` com `resize_and_pad` e aplica limiar `> 0.0` — isolando o pêssego com precisão (Fig. 11.9). Mover o ponto para `(300, 550)` na segunda banana isola apenas essa banana (`index=0`, Fig. 11.10), enquanto plotar as outras três candidatas (`outputs['masks'][0][1:]`, Fig. 11.11) mostra `Mask 1` = banana única e `Mask 2` / `Mask 3` = **ambas as bananas juntas** — revelando como o SAM resolve a ambiguidade natural de um único clique entre parte, objeto e grupo!

Prompts de Caixa, Bootstrap de Datasets e Resumo da Sec. 11.3 (pp. 411–414, Figs. 11.12–11.13): Você também pode passar uma caixa aproximada pelos cantos superior esquerdo e inferior direito — ex.: `input_box = np.array([[520, 180], [770, 420]])` ao redor da manga (Fig. 11.12). A caixa NÃO precisa ser milimétrica (invadir levemente os pêssegos vizinhos não atrapalha). Como o SAM espera formato `(batch, num_boxes, 2, 2)`, passe `'boxes': ops.expand_dims(input_box, axis=(0, 1))` — segmentando a manga com nitidez (Fig. 11.13). Chollet destaca um multiplicador enorme de engenharia (p. 414): **use o SAM para criar rapidamente grandes datasets anotados com máscaras de segmentação** (transformando cliques humanos baratos ou caixas de um detector em máscaras de alta precisão para treinar um modelo de produção muito menor e mais rápido). A Sec. 11.3 resume as duas abordagens — encoder-decoder `Conv2D`/`Conv2DTranspose` do zero vs. SAM pré-treinado no KerasHub (citando prompts de ponto, caixa, imagem e texto).

### Princípio: Use Modelos Fundacionais por Prompt (SAM) para Máscaras Zero-Shot e Bootstrap de Rótulos
- **Regra:** Antes de desenhar milhares de máscaras à mão, carregue `SAMImageSegmenter.from_preset('sam_huge_sa1b')`, preserve a proporção com `pad_to_aspect_ratio=True`, inspecione as 4 candidatas ranqueadas (`iou_pred`) em prompts ambíguos e destile as máscaras do SAM em um modelo compacto de produção quando baixa latência for necessária.
- **Por que vale:** O pré-treinamento do SAM em >1 bilhão de máscaras amortiza a percepção geral de contornos em praticamente qualquer domínio visual, reduzindo semanas de anotação manual de polígonos a cliques interativos ou caixas de detectores.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta o SAM da Meta AI (abril de 2023, 11M imagens, >1B máscaras), explica `pad_to_aspect_ratio=True` para entradas `1024×1024`, carrega `keras_hub.models.SAMImageSegmenter.from_preset('sam_huge_sa1b')`, fornece utilitários de visualização, demonstra prompts de ponto (`(580, 450)` pêssego, `(300, 550)` banana + as 4 máscaras `(1, 4, 256, 256)` e `iou_pred`) e prompts de caixa (`[[520, 180], [770, 420]]` manga com `axis=(0, 1)`), e recomenda o SAM para criar rapidamente grandes datasets anotados com máscaras (pp. 401–414, Figs. 11.7–11.13).

**Inferência:**
- Detalhes sutis de código/figuras da MEAP V03 verificados nas págs. PDF 409–418: (1) Na p. 407, `def get_mask(sam_outputs, index=0):` lê por descuido a variável global `outputs['masks'][0][index]` em vez do parâmetro `sam_outputs` — corrija para `sam_outputs['masks'][0][index]` em produção! (2) `show_box()` na p. 404 usa `edgecolor='green'`, mas as Figs. 11.12–11.13 impressas mostram uma caixa vermelha na manga. (3) As coordenadas `(x, y)` no SAM seguem a ordem `(largura, altura)` na tela preenchida `1024×1024` — não `(linha, coluna)` do NumPy! (4) O limiar `> 0.0` equivale a probabilidade `sigmoid(0,0) = 0,5`, pois o SAM retorna logits brutos. (5) `sam_huge_sa1b` é pesado (backbone ViT-H ~2,5 GB); para inferência em tempo real na borda, use o SAM offline para gerar máscaras e treine um segmentador aluno compacto.

*Exemplo trabalhado reproduz o pipeline exato de prompts de ponto e caixa do SAM no KerasHub de Chollet (com o bug do parâmetro `sam_outputs` corrigido, verificado nas págs. PDF 407–418).*

### Exemplo Prático (Criado): Prompts de Ponto e Caixa Zero-Shot com SAM no KerasHub (`sam_huge_sa1b`, pp. 402–413)
- **Cenário:** Segmentar um pêssego (prompt de ponto), uma banana (inspecionando as 4 máscaras candidatas multi-escala) e uma manga (prompt de caixa) em `fruits.jpg` sem nenhum treino.
- **Implementação:** Redimensione com preenchimento de zeros para `(1024, 1024)` preservando proporção, carregue `SAMImageSegmenter.from_preset('sam_huge_sa1b')`, chame `model.predict(...)` com `points`/`labels` ou `boxes` (`axis=(0, 1)`) com eixos de batch corretos, redimensione a máscara de logits `256×256` escolhida para `1024×1024` e aplique limiar `> 0.0`.

```text
import numpy as np
import keras, keras_hub
from keras import ops

image_size = (1024, 1024)
def resize_and_pad(x):
    return ops.image.resize(x, image_size, pad_to_aspect_ratio=True)

model = keras_hub.models.SAMImageSegmenter.from_preset("sam_huge_sa1b")
image = resize_and_pad(image_array)  # (1024, 1024, 3)

# 1) Point prompt on peach (1=foreground, 0=background)
outputs = model.predict({
    "images": ops.expand_dims(image, axis=0),
    "points": ops.expand_dims(np.array([[580, 450]]), axis=0),
    "labels": ops.expand_dims(np.array([1]), axis=0),
})
# outputs['masks'].shape == (1, 4, 256, 256); outputs['iou_pred'] ranks quality

def get_mask(sam_outputs, index=0):
    mask = np.expand_dims(sam_outputs["masks"][0][index], axis=-1)
    mask = resize_and_pad(mask)
    return ops.convert_to_numpy(mask) > 0.0

peach_mask = get_mask(outputs, index=0)

# 2) Box prompt around mango: top-left [520,180], bottom-right [770,420]
input_box = np.array([[520, 180], [770, 420]])
box_outputs = model.predict({
    "images": ops.expand_dims(image, axis=0),
    "boxes": ops.expand_dims(input_box, axis=(0, 1)),  # (1, 1, 2, 2)
})
mango_mask = get_mask(box_outputs, index=0)
```

- **Resultado:** Máscaras zero-shot nítidas para pêssego, banana (além das alternativas única vs. dupla em `masks[0][1:]`) e manga mesmo com a caixa tocando frutas vizinhas.

### Como Aplicar
1. Pré-processe imagens arbitrárias com `ops.image.resize(x, (1024, 1024), pad_to_aspect_ratio=True)` e informe coordenadas de ponto/caixa nesse espaço `(x, y)` de `1024×1024`.
2. Carregue `keras_hub.models.SAMImageSegmenter.from_preset('sam_huge_sa1b')` (ou um preset SAM menor se a VRAM for limitada).
3. Comece com prompt de caixa (quando um detector ou usuário marca um retângulo aproximado) ou pontos positivos (`1`) + negativos (`0`) para refinamento interativo.
4. Inspecione `outputs['iou_pred']` e as máscaras alternativas `outputs['masks'][0][1:]` sempre que um clique puder indicar parte, objeto único ou grupo.
5. Para produção em alto FPS, rode o SAM offline como fábrica de rótulos e treine um segmentador leve específico da tarefa sobre as máscaras geradas.
- **Onde usar:** Recortes interativos em foto/vídeo, segmentação de vocabulário aberto sem retreino, pipelines caixa-de-detector-para-máscara e anotação semiautomática de datasets (Cap. 6 Sec. 6.2.1).
- **Quando NÃO usar:** Inferência em tempo real em dispositivos móveis/embarcados (ViT-H é pesado demais) ou pipelines 100% autônomos sem fonte de prompt (a menos que acoplado a um detector de objetos ou modelo texto-região a montante).
- **Verificação:** Verifique se `boxes` tem forma 4D `(batch, num_boxes, 2, 2)`, desenhe a estrela/caixa sobre o canvas `1024×1024` preenchido antes de chamar `predict()` e confira `outputs['iou_pred']`.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Esticar fotos retangulares à força para `1024×1024` sem `pad_to_aspect_ratio=True`, deformando a geometria dos objetos e piorando as máscaras.
- [Erro comum] Passar tensor de caixa 2D/3D em vez de `(batch, num_boxes, 2, 2)` (`ops.expand_dims(input_box, axis=(0, 1))`), causando erro de dimensões.
- [Erro comum] Usar `masks[0][0]` cegamente em cliques ambíguos sem checar `outputs['iou_pred']` ou as candidatas `1..3`.
- [Erro comum] Implantar `sam_huge_sa1b` direto em dispositivo de borda quando o SAM deveria ser usado offline para gerar máscaras de treino para um modelo compacto.

### Links
- [undefined] **undefined/undefined**: Operacionaliza diretamente o conselho do Capítulo 6 de investir em ferramental produtivo de anotação: o SAM converte cliques ou caixas grosseiras em datasets de segmentação de alta precisão.
- [undefined] **undefined/undefined**: O detector RetinaNet do Capítulo 12 produz bounding boxes que alimentam direto a API de prompt de caixa do SAM para gerar máscaras de instância sem cliques manuais.
- [undefined] **undefined/undefined**: Ecoa o espectro de adaptação de modelos fundacionais de Chip Huyen em *AI Engineering*: prompting zero-shot primeiro (SAM) e destilação para um modelo menor especializado só quando latência/custo exigir.

- **Termos de busca:** Segment Anything, SAM, SAMImageSegmenter, sam_huge_sa1b, KerasHub, from_preset, pad_to_aspect_ratio, point prompt, box prompt, iou_pred, zero-shot segmentation, 11 million images 1 billion masks, prompt de ponto, prompt de caixa

---

## Todas as 13 Figuras Inspecionadas (Redesenhos Originais)

### Figure 11.1 (p. 389, PDF 394) — As três principais tarefas de visão computacional: classificação, segmentação e detecção
- **O que mostra:** Grade 2×2 aplicando classificação multiclasse de rótulo único, multirrótulo, segmentação por pixel e detecção por bounding boxes à mesma foto de ciclistas.
- **Como ler:** Compare a estrutura de saída nos quatro quadrantes: botões de rádio (1 classe exclusiva) -> caixas de seleção (N tags independentes) -> silhuetas coloridas (classe por pixel) -> retângulos rotulados (caixa + classe por objeto).
- **Insight:** A imagem de entrada é idêntica — o problema de negócio determina qual representação de saída (e custo de rotulagem) você deve treinar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-01.svg

```text
[Single-label: (o) Biking] | [Multi-label: [x] Bike [x] Person [x] Tree]
[Segmentation: pixel masks]| [Detection: boxes for lamp, person, bike]
```

### Figure 11.2 (p. 390, PDF 395) — Segmentação semântica vs. de instâncias vs. panóptica
- **O que mostra:** Comparação lado a lado de quatro gatos dormindo numa cesta: a segmentação semântica funde os quatro numa única máscara `cat`, enquanto instância/panóptica separa `cat 1`, `cat 2`, `cat 3`, `cat 4` além de `background`.
- **Como ler:** Observe se gatos encostados compartilham uma única cor (semântica) ou recebem cores/IDs únicos (instância) e se o fundo também preserva classe semântica (panóptica).
- **Insight:** A segmentação panóptica unifica semântica (fundo/estrada) e instância (objetos contáveis como gato 1..4) na representação pixel a pixel mais completa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-02.svg

```text
Semantic:  [background] + [cat (all 4 merged)]
Instance:  [cat 1] [cat 2] [cat 3] [cat 4]
Panoptic:  [stuff: background] + [cat #1..#4]
```

### Figure 11.3 (p. 392, PDF 397) — Uma imagem de exemplo (pipeline de entrada do Oxford-IIIT Pets)
- **O que mostra:** Amostra #9 (`input_img_paths[9]`, gato Abissínio JPG RGB) passando pelo embaralhamento pareado (`seed 1337`), redimensionamento `(200, 200)` e divisão 6.390/1.000 em memória.
- **Como ler:** Siga da esquerda para a direita do JPG ordenado por raça até o tensor float32 embaralhado `(7390, 200, 200, 3)` dividido em treino e validação.
- **Insight:** Embaralhar imagens e máscaras com a exata mesma semente quebra a ordenação por raça sem jamais dessincronizar os pares.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-03.svg

```text
images/*.jpg (sorted) -> Random(1337).shuffle + resize(200,200) -> Train 6,390 | Val 1,000
```

### Figure 11.4 (p. 393, PDF 398) — A máscara alvo correspondente (trimap de 3 classes)
- **O que mostra:** Trimap em escala de cinza da amostra #9 (`target_paths[9]`) mostrando valores brutos `{1, 2, 3}` convertidos em rótulos `{0, 1, 2}` e intensidades de visualização `{0, 127, 254}`.
- **Como ler:** Relacione as 3 regiões (interior roxo = frente 0, exterior verde-azulado = fundo 1, borda amarela = contorno 2) à tabela de conversão à direita.
- **Insight:** Subtrair 1 transforma PNGs 1-indexados em alvos inteiros base-zero diretamente compatíveis com softmax de 3 canais e `sparse_categorical_crossentropy`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-04.svg

```text
Raw {1:fg, 2:bg, 3:contour} --(-1)--> Train {0, 1, 2} --(*127)--> Display {0, 127, 254}
```

### Figure 11.5 (p. 399, PDF 404) — Curvas de perda de treino e validação
- **O que mostra:** Curvas de 50 épocas de perda de treino (`r--`) vs. validação (`b`) do modelo de segmentação do zero (2,88M parâmetros) no Oxford-IIIT Pets.
- **Como ler:** Observe onde a perda de validação azul para de cair (~0,355 entre épocas 18–21) e diverge para cima após a época 25 enquanto a perda de treino vermelha cai rumo a ~0,07.
- **Insight:** Como a perda de validação sobe de ~0,36 para ~0,85 na segunda metade, `ModelCheckpoint(save_best_only=True)` é essencial para recuperar o modelo antes do overfitting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-05.svg

```text
Loss | train: 0.94 -> 0.45 (ep10) -> 0.28 (ep20) -> 0.07 (ep50)
     | val:   0.84 -> 0.43 (ep10) -> 0.36 (ep18-21, BEST) -> 0.85 (ep50)
```

### Figure 11.6 (p. 400, PDF 405) — Uma imagem de teste e sua máscara de segmentação prevista
- **O que mostra:** Inferência ponta a ponta em `val_input_imgs[4]` (retrato de cão branco) pelo encoder Conv2D com stride + decoder Conv2DTranspose até a máscara argmax de 3 classes.
- **Como ler:** Compare a silhueta do cão à esquerda, a arquitetura simétrica 200->25->200 no centro e a máscara prevista com pequeno artefato à direita.
- **Insight:** Mesmo uma convnet enxuta de 2,88M parâmetros do zero sem skip connections captura frente e contorno com clareza quando convoluções com stride preservam a geometria espacial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-06.svg

```text
(1,200,200,3) -> [Conv2D s=2: 200->25] -> [Conv2DTranspose s=2: 25->200] -> argmax*127 mask
```

### Figure 11.7 (p. 402, PDF 407) — Nossa imagem de teste (tigela de frutas do SAM + resize_and_pad)
- **O que mostra:** Foto retangular de frutas (`fruits.jpg`: 2 bananas, 1 manga, 3 pêssegos) convertida por `ops.image.resize(..., (1024, 1024), pad_to_aspect_ratio=True)` em um canvas quadrado com padding zero.
- **Como ler:** Observe as barras pretas de preenchimento zero no topo e na base do canvas `1024×1024`, preservando a proporção real de cada fruta.
- **Insight:** Nunca estique imagens retangulares para caber num modelo fundacional quadrado; escale o maior lado e preencha o restante com zeros.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-07.svg

```text
Raw fruits.jpg (non-square) --[pad_to_aspect_ratio=True]--> [0-pad | image | 0-pad] (1024,1024,3)
```

### Figure 11.8 (p. 406, PDF 411) — Um ponto de prompt sobre um pêssego
- **O que mostra:** Estrela verde de prompt em `(580, 450)` com `label=1` (frente) sobre o canvas `1024×1024` de frutas junto ao contrato exato de dicionário do `model.predict` no KerasHub.
- **Como ler:** Confirme que a estrela cai no pêssego esquerdo da tigela e que `images`, `points` e `labels` recebem eixo de batch inicial via `ops.expand_dims(..., axis=0)`.
- **Insight:** Um único clique `(x, y)` com rótulo binário (`1` incluir / `0` excluir) basta para consultar o SAM zero-shot.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-08.svg

```text
inputs = {images:(1,1024,1024,3), points:(1,1,2)=[[[580,450]]], labels:(1,1)=[[1]]}
```

### Figure 11.9 (p. 408, PDF 413) — Pêssego segmentado
- **O que mostra:** Pipeline de decodificação das máscaras de logits `(1, 4, 256, 256)` do SAM (`index=0`, redimensionada para `1024×1024`, limiar `> 0.0`) até a máscara azul translúcida envolvendo o pêssego.
- **Como ler:** Siga os passos 1–4 à esquerda para ver como logits `256×256` viram uma sobreposição booleana em resolução total alinhada ao canvas à direita.
- **Insight:** O SAM devolve 4 máscaras ranqueadas mais `iou_pred`; aplicar limiar `> 0.0` nos logits extrai contornos nítidos sem nenhum fine-tuning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-09.svg

```text
outputs['masks'] (1,4,256,256) -> [0][0] -> resize_and_pad -> > 0.0 -> Blue peach mask
```

### Figure 11.10 (p. 410, PDF 415) — Banana segmentada
- **O que mostra:** Mover o único ponto de frente para `(300, 550)` na segunda banana à esquerda segmenta exatamente essa banana isolada (`index=0`).
- **Como ler:** Observe que nem os pesos nem a imagem mudaram — apenas a coordenada do prompt passou de `(580, 450)` para `(300, 550)`.
- **Insight:** O pré-treinamento do SAM em >1B de máscaras confere percepção geral de objetos para segmentar novos alvos sob demanda.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-10.svg

```text
Point (300, 550), label=1 -> SAM -> Mask index=0 isolates banana #2 cleanly
```

### Figure 11.11 (p. 411, PDF 416) — Máscaras alternativas de segmentação para o prompt da banana
- **O que mostra:** Exibição em três painéis das máscaras candidatas secundárias (`outputs['masks'][0][1:]`): Mask 1 seleciona só a banana direita, enquanto Mask 2 e Mask 3 agrupam AMBAS as bananas.
- **Como ler:** Compare Mask 1 (instância única) com Masks 2–3 (par semântico), todas geradas pelo exato mesmo clique em `(300, 550)`.
- **Insight:** Como um único clique é naturalmente ambíguo (parte vs. objeto vs. par), o SAM emite 4 máscaras candidatas multi-escala ranqueadas por `iou_pred`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-11.svg

```text
Point (300,550) -> [Mask 1: right banana] | [Mask 2: BOTH bananas] | [Mask 3: BOTH bananas]
```

### Figure 11.12 (p. 412, PDF 417) — Prompt de caixa ao redor da manga
- **O que mostra:** Caixa delimitadora aproximada definida pelos cantos superior esquerdo `[520, 180]` e inferior direito `[770, 420]` ao redor da manga amarela na tigela.
- **Como ler:** Note que a borda inferior da caixa invade levemente o topo dos pêssegos vizinhos — provando que prompts de caixa no SAM não exigem precisão milimétrica.
- **Insight:** Prompts de caixa eliminam a ambiguidade de escala de um clique, mantendo-se fáceis de desenhar manualmente ou gerar por um detector de objetos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-12.svg

```text
input_box = [[520, 180], [770, 420]] (w=250, h=240) around mango
```

### Figure 11.13 (p. 413, PDF 418) — Manga segmentada
- **O que mostra:** Inferência do SAM por prompt de caixa (`ops.expand_dims(input_box, axis=(0, 1))` gerando `(1, 1, 2, 2)`) produzindo uma máscara azul justa exatamente sobre a manga.
- **Como ler:** Confira a expansão 4D de `boxes` à esquerda e veja à direita como o SAM exclui os cantos dos pêssegos que entraram na caixa.
- **Insight:** Combinar caixas aproximadas com o SAM cria um motor rápido de anotação capaz de construir grandes datasets de treino com máscaras pixel a pixel.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-13.svg

```text
boxes (1,1,2,2) -> SAM.predict -> index=0 -> Crisp mango mask (peaches excluded)
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] SAM 2 (ICLR 2025 Menção Honrosa): Memória em Streaming Unifica Segmentação em Imagens e Vídeos em Tempo Real (2025-04-24)
- **Fonte primária:** https://arxiv.org/abs/2408.00714 (Nikhila Ravi, Valentin Gabeur, Yuan-Ting Hu, Ronghang Hu, Christoph Feichtenhofer et al. (Meta FAIR) · ICLR 2025 (Outstanding Paper Honorable Mention) · arXiv:2408.00714)
- **O que mudou:** Enquanto a Seção 11.2.2 cobre o Segment Anything original de abril de 2023 (`sam_huge_sa1b`, apenas imagens), o SAM 2 da Meta FAIR (aceito na ICLR 2025 com Menção Honrosa de Outstanding Paper) introduziu uma arquitetura com memória em streaming treinada no dataset SA-V que segmenta objetos arbitrários em imagens e vídeos em tempo real com menos prompts e inferência mais rápida que o SAM 1.
- **Relação com o Cap. 5:** Atualiza o fluxo de segmentação via prompts da Seção 11.2.2 do SAM 1 estático para rastreamento unificado de imagem e vídeo, confirmando o conselho prático de Chollet de usar modelos da família SAM para anotação rápida de datasets.
- **Ação prática:** Em novos pipelines de segmentação zero-shot ou anotação envolvendo vídeo ou múltiplas vistas, prefira o SAM 2 ao SAM 1 pela menor latência por quadro e consistência temporal.
