# DLWP3 Capítulo 12: Detecção de objetos

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 415–433 (PDF 420–438)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch12-object-detection
- **Verificação:** 9/10 (2026-12-31) · Ledger 11/15 extracted

> **Resumo direto:** A detecção de objetos prevê simultaneamente a classe e as coordenadas da caixa delimitadora (bounding box) de cada objeto — viabilizando contagem, rastreamento em vídeo e recorte para classificadores/OCR com custo computacional e de rotulagem muito menor que a segmentação pixel a pixel. Detectores de estágio único (RetinaNet, SSD, YOLO) preveem caixas e classes juntos numa só passada com velocidade em tempo real; na prática, faz-se fine-tuning de um detector pré-treinado do KerasHub (`retinanet_resnet50_fpn_coco`) com conversão rigorosa de formatos de caixa (`rel_yxyx` -> `yxyx`), camadas de pré-processamento/augmentation sensíveis às caixas, perda dupla de regressão + classificação e avaliação por mean Average Precision (mAP).

## §12.1–12.1.2 · Por que Detecção Supera Segmentação para Caixas, R-CNNs em Dois Estágios vs. Detectores de Estágio Único (RetinaNet, SSD, YOLO) (pp. 415–417)

> **Ideia simples:** Embora máscaras de segmentação contenham estritamente bounding boxes, a detecção de objetos existe porque roda muito mais rápido e exige apenas retângulos baratos em vez de polígonos pixel a pixel — ideal para contagem, rastreamento quadro a quadro e recorte para OCR. As arquiteturas dividem-se em R-CNNs pesadas de dois estágios (propõem milhares de regiões e classificam cada recorte) e detectores rápidos de estágio único (RetinaNet, SSD, YOLO) que preveem caixas e classes juntos numa só passada.

Casos de Uso Centrais e Por que Detecção Existe ao Lado da Segmentação (pp. 415–416): A detecção desenha caixas delimitadoras rotuladas ao redor dos objetos, respondendo *o quê* há na imagem e *onde* está. Chollet destaca três usos principais: (1) **Contagem** de instâncias, (2) **Rastreamento (tracking)** de movimento em quadros de vídeo e (3) **Recorte (cropping)** para enviar um recorte em alta resolução a um classificador ou modelo de **OCR (Reconhecimento Óptico de Caracteres)**. Por que não usar sempre segmentação de instâncias e extrair o retângulo mínimo da máscara? Porque a segmentação é um superconjunto estrito da detecção — e essa informação extra cobra dois custos altos: (a) **custo computacional** (detectores rodam muito mais rápido) e (b) **custo de rotulagem** (máscaras pixel a pixel demoram muito mais para anotar do que caixas). Regra: prefira sempre detecção quando contornos por pixel não forem necessários.

Sec. 12.1.1 — Convnets Baseadas em Regiões em Dois Estágios (família R-CNN: Fast R-CNN, Faster R-CNN, Mask R-CNN, pp. 416–417): O Estágio 1 gera alguns milhares de caixas parcialmente sobrepostas chamadas **region proposals** em áreas com cara de objeto. Nas primeiras R-CNNs, esse estágio era uma **heurística** chamada **Selective Search** (Chollet define *heurística* em ML como 'um conjunto de regras codificadas manualmente inventadas por alguém', em oposição a modelos aprendidos ou derivados de teoria); em versões posteriores como **Faster R-CNN**, virou uma rede neural chamada **Region Proposal Network (RPN)**. O Estágio 2 roda uma convnet classificadora sobre cada proposta, descarta pontuações baixas e refina as caixas restantes para eliminar duplicatas e ajustar bordas. **Veredito prático de Chollet (p. 417):** classificar milhares de recortes por imagem torna a R-CNN cara demais para tempo real e sistemas embarcados — na prática você raramente precisa dela: com GPU parruda em servidor, geralmente vale mais usar segmentação como SAM; com restrição de recursos, use um detector de estágio único!

Sec. 12.1.2 — Detectores de Estágio Único (RetinaNet, SSD, YOLO, p. 417): Preveem coordenadas de bounding boxes e classes **conjuntamente em uma única passada da rede neural**. Principais famílias: **RetinaNet**, **Single Shot Multi-Box Detectors (SSD)** e **You Only Look Once (YOLO)** ('sim, como o meme, de propósito'). Detectores de estágio único — especialmente versões recentes do YOLO — oferecem velocidade e eficiência muito superiores com apenas uma pequena troca potencial de acurácia, tornando o YOLO provavelmente o detector em tempo real mais popular hoje (com nova versão quase todo ano, curiosamente criada por organizações diferentes). Implementar um detector do zero é avançado demais para um livro introdutório (Chollet referencia o tutorial de ~450 linhas da RetinaNet no Keras.io); na prática, faz-se fine-tuning de um modelo pré-treinado.

### Princípio: Escolha Detectores Pré-Treinados de Estágio Único para Caixas em Tempo Real e SAM para Máscaras em Servidor
- **Regra:** Use detecção de objetos sempre que precisar de contagem, rastreamento ou recorte para OCR sem contornos por pixel; prefira detectores de estágio único (RetinaNet, YOLO) sobre R-CNNs de dois estágios pela velocidade e faça fine-tuning de backbones pré-treinados em vez de codificar do zero.
- **Por que vale:** R-CNNs de dois estágios ficam espremidas dos dois lados: detectores de estágio único dominam borda e tempo real com baixa latência, enquanto modelos fundacionais como o SAM entregam máscaras estritamente mais ricas quando há GPUs potentes em servidor.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica contagem/rastreamento/recorte (OCR), prova por que detecção economiza cômputo e rotulagem frente à segmentação, contrasta R-CNN em dois estágios (heurística Selective Search vs. RPN do Faster R-CNN + classificador) com estágio único RetinaNet/SSD/YOLO, apresenta sua visão prática contra R-CNN na maioria dos apps e cita o tutorial de ~450 linhas da RetinaNet no Keras.io (pp. 415–417).

**Inferência:**
- Nota da MEAP V03: a p. 415 imprime '(see figure TODO)' e o typo 'calling "bounding boxes"'. Vale notar também que o artigo original da RetinaNet (2017) introduziu a Focal Loss justamente para resolver o desbalanceamento extremo entre âncoras de fundo e de objetos em grades densas de estágio único — permitindo à RetinaNet igualar a acurácia de R-CNNs de dois estágios!

*Exemplo original de seleção arquitetural comparando R-CNN, Estágio Único (RetinaNet/YOLO) e SAM sob 3 cenários reais de produção.*

### Exemplo Prático (Criado): Escolhendo entre Detecção de Estágio Único, R-CNN em Dois Estágios e SAM
- **Cenário:** Um time constrói um leitor de placas de pedágio rodando a 30 FPS num dispositivo embarcado Jetson: localizar cada carro e placa, recortar a placa e enviar ao OCR.
- **Implementação:** Máscaras pixel a pixel são desnecessárias (bastam retângulos de recorte) e 30 FPS em hardware embarcado descartam tanto SAM quanto R-CNN com milhares de propostas. Faça fine-tuning de um detector de estágio único pré-treinado (RetinaNet ou YOLO) em ~2.000 quadros rotulados com caixas — rotulagem ~10x mais barata e inferência dentro dos 33 ms/quadro.

```text
# Decision matrix:
# Need pixel masks + beefy server GPU?       -> SAM / Segmentation (Ch. 11)
# Need boxes (count/track/OCR) + real-time?  -> Single-stage (RetinaNet / YOLO)
# Need to write detector from scratch?       -> Almost never (use KerasHub presets)
```

- **Resultado:** O fine-tuning de estágio único atinge 30+ FPS na borda mantendo o custo de anotação mínimo.

### Como Aplicar
1. Confirme se caixas delimitadoras bastam (contagem, rastreamento, recorte para OCR/classificação) em vez de máscaras de pixel.
2. Descarte escrever um detector do zero a menos que esteja fazendo pesquisa dedicada — comece por um detector de estágio único pré-treinado no KerasHub.
3. Reserve R-CNNs de dois estágios apenas para pipelines legados ou casos extremos de objetos minúsculos onde estágio único falhar comprovadamente.
4. Orce a anotação por caixas (muito mais barata que polígonos) e defina como o código consumidor trata caixas sobrepostas.
- **Onde usar:** Percepção em carros autônomos (carros, pedestres, placas), contagem de prateleiras no varejo, localização de defeitos na fábrica (esteira de biscoitos do Cap. 6!), rastreamento em vídeo e recorte antes de OCR.
- **Quando NÃO usar:** Quando contornos exatos de pixel ou medições de área importam (volume de tumor médico, recorte de fundo de vídeo, garra robótica em formas irregulares) — use segmentação (Cap. 11).
- **Verificação:** Meça a latência ponta a ponta (ms/quadro) no hardware alvo de implantação e confirme que as caixas cobrem todas as classes necessárias antes de escalar a anotação.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Pagar pela rotulagem de máscaras pixel a pixel quando a aplicação só precisa contar objetos ou recortar regiões para OCR.
- [Erro comum] Implementar uma RetinaNet/YOLO do zero (~450+ linhas de âncoras e casamento de caixas) antes de fazer fine-tuning de um preset do KerasHub.

### Links
- [undefined] **undefined/undefined**: Compara diretamente a detecção por bounding boxes do Capítulo 12 com a segmentação por pixel do Capítulo 11 em velocidade e custo de anotação.
- [undefined] **undefined/undefined**: Implementa exatamente o enquadramento de detecção recomendado no exemplo da esteira de biscoitos do Capítulo 6 (detecção de objetos + classificação em hardware embarcado).

- **Termos de busca:** object detection, bounding boxes, R-CNN, Fast R-CNN, Faster R-CNN, Mask R-CNN, Selective Search heuristic, Region Proposal Network, single-stage detector, RetinaNet, SSD, YOLO, counting tracking cropping OCR, detecção de objetos, estágio único

---

## §12.1.3–12.2 · Fine-Tuning de RetinaNet Pré-Treinada no Pascal VOC: Formatos de Caixa, Augmentation Conjunta, Perda Dupla e mAP (pp. 417–433)

> **Ideia simples:** Fazer fine-tuning de uma RetinaNet pré-treinada (`retinanet_resnet50_fpn_coco`) no Pascal VOC envolve quatro passos limpos: (1) converter anotações XML num `tf.data.Dataset` agnóstico de backend, (2) converter caixas explicitamente de `rel_yxyx` para `yxyx` absoluto para que `Resizing`, `RandomFlip` e `MaxNumBoundingBoxes` do Keras transformem imagens e retângulos juntos, (3) ajustar a RetinaNet pré-treinada no COCO (minimizando `bbox_regression_loss + cls_logits_loss`) e (4) avaliar com **mean Average Precision (mAP)** e galerias visuais comparando `y_true` e `y_pred`.

Carregando o Pascal VOC e os Seis Formatos de Bounding Box (pp. 418–424, Fig. 12.1): Introduzido em 2005, o **Pascal VOC 2007** tem **20 classes de objetos** (`0: aeroplane` .. `19: tvmonitor`), com ~10.000 imagens de treino+validação e >23.000 objetos anotados (`VOCdevkit/VOC2007/{JPEGImages,Annotations,ImageSets/Main}`). `parse_annotation()` lê cada XML com `xml.etree.ElementTree`, ignora objetos marcados `difficult == 1` e normaliza `xmin, ymin, xmax, ymax` por `(width, height)` em `[ymin, xmin, ymax, xmax]` (**`rel_yxyx`**). `get_dataset()` envolve `process_example()` com `tf.py_function` + `tf.ensure_shape` + `.prefetch(tf.data.AUTOTUNE)` — funcionando em qualquer backend Keras! Como retângulos podem ser codificados de seis jeitos incompatíveis, Chollet documenta os seis formatos (p. 424): **absolutos em pixels** `yxyx` `(ymin, xmin, ymax, xmax)`, `xyxy` `(xmin, ymin, xmax, ymax)`, `xywh` `(xmin, ymin, width, height)`, e **relativos normalizados em `[0, 1]`** `rel_yxyx`, `rel_xyxy`, `rel_xywh`. Controle sempre (1) a ordem das coordenadas e (2) escala absoluta vs. relativa, convertendo explicitamente via `keras.utils.bounding_boxes.convert_format(rel_boxes, source='rel_yxyx', target='yxyx', height=h, width=w)`.

Pipeline Conjunto de Pré-Processamento e Augmentation de Imagens + Caixas (pp. 424–428, Fig. 12.2): Toda transformação espacial na imagem PRECISA transformar as caixas de forma idêntica — redimensionar/preencher desloca coordenadas e espelhar horizontalmente inverte as bordas esquerda/direita! As camadas espaciais do Keras 3 fazem isso automaticamente ao receber `bounding_box_format='yxyx'` e o dicionário `{'images': image, 'bounding_boxes': {'boxes': abs_boxes, 'labels': labels}}`: (1) `keras.layers.Resizing(640, 640, interpolation='bilinear', pad_to_aspect_ratio=True, bounding_box_format='yxyx')`, (2) `keras.layers.RandomFlip(mode='horizontal', bounding_box_format='yxyx')` e (3) `keras.layers.MaxNumBoundingBoxes(max_number=100, bounding_box_format='yxyx')` (limita e preenche cada amostra até 100 caixas para permitir `.batch(4, drop_remainder=True)`). A Fig. 12.2 comprova visualmente: a foto da sala recebe padding `640×640` E espelhamento horizontal, e todas as três caixas `chair` acompanham as cadeiras invertidas perfeitamente.

Fine-Tuning de RetinaNet no KerasHub e Perda Dupla (pp. 429–430): Carregue a RetinaNet (backbone ResNet50-FPN) pré-treinada no COCO (80 classes) com `keras_hub.models.ImageObjectDetector.from_preset('retinanet_resnet50_fpn_coco')`. Chollet mostra duas estratégias: (A) manter a cabeça de 80 saídas do COCO e adaptá-la no fine-tuning para as 20 classes do VOC (`0..19`), OU (B) substituir a cabeça final por uma nova camada não treinada de 20 classes combinando `Backbone.from_preset('retinanet_resnet50_fpn_coco')` e `RetinaNetObjectDetectorPreprocessor.from_preset(...)` dentro de `RetinaNetObjectDetector(backbone=backbone, num_classes=len(CLASSES), preprocessor=preprocessor)`. Antes do `model.fit(..., epochs=10)`, `prepare_for_training()` remapeia cada lote para `(x['images'], {'boxes': x['bounding_boxes']['boxes'], 'classes': x['bounding_boxes']['labels']})` e salva com `ModelCheckpoint('pascal_voc_detection.keras', save_best_only=True, monitor='val_loss')`. A perda total soma dois termos: **`bbox_regression_loss`** (regressão das coordenadas) + **`cls_logits_loss`** (classificação das classes).

Avaliação com mean Average Precision (mAP) e Inspeção Visual (pp. 430–433, Fig. 12.3): Chollet detalha o **mAP** em 5 etapas: (1) **IoU**: calcule interseção/união entre cada caixa prevista e cada caixa real; se `IoU > limiar` (ex.: `0,5`), há casamento; (2) **TP / FP / FN**: previsão casada = Verdadeiro Positivo (`TP`), previsão sem par = Falso Positivo (`FP`), caixa real sem previsão = Falso Negativo (`FN`); (3) **Precisão e Revocação**: `Precision = TP / (TP + FP)`, `Recall = TP / (TP + FN)`; (4) **Average Precision (AP)**: área sob a curva Precisão-Revocação de cada classe; (5) **mAP**: média dos APs entre todas as classes. Recarregar `pascal_voc_detection.keras` e plotar `y_true` (ciano) contra `y_pred` (amarelo) com `plot_bounding_box_gallery` (Fig. 12.3) confirma encaixes precisos em `car`, `bus`, `person` e `horse` enquanto expõe visualmente um falso positivo (estátua verde de vaca rotulada `horse`). A Sec. 12.2 resume detectores de dois vs. um estágio e fine-tuning no KerasHub.

Restaurando Formatos Estáticos Após `tf.py_function` (`get_dataset`, p. 421) e Inspeção Visual (`plot_bounding_box_gallery`, p. 431): Como `tf.py_function` executa código Python opaco fora do motor de inferência de formato do grafo TensorFlow, os tensores perdem metadados estáticos de shape (`<unknown>`). O segundo `.map(...)` em `get_dataset` restaura explicitamente os shapes via `tf.ensure_shape(image, [None, None, 3])`, `tf.ensure_shape(bbox, [None, 4])` e `tf.ensure_shape(label, [None])` para habilitar camadas Keras e batching. Na verificação visual de inferência (p. 431), recarregue com `model = keras.models.load_model('pascal_voc_detection.keras')`, extraia `images, gt_boxes = next(iter(eval_ds_prepared))`, execute `predictions = model.predict(images)` (retornando dicionário com chaves `'boxes'` e `'classes'`) e visualize com `plot_bounding_box_gallery(images, bounding_box_format=BBOX_FORMAT, y_true={'boxes': gt_boxes['boxes'], 'labels': gt_boxes['classes']}, y_pred={'boxes': predictions['boxes'], 'labels': predictions['classes']}, scale=8, class_mapping=CLASSES)`.

### Princípio: Imponha um Único Formato Explícito de Bounding Box Ponta a Ponta em Camadas Sensíveis a Caixas
- **Regra:** Converta coordenadas brutas para o formato exigido pelo detector uma única vez (`keras.utils.bounding_boxes.convert_format`), passe `bounding_box_format` para toda camada espacial (`Resizing`, `RandomFlip`, `MaxNumBoundingBoxes`) e plote visualmente `y_true` vs. `y_pred` junto ao mAP.
- **Por que vale:** Trocas silenciosas de ordem de coordenadas (`xyxy` vs. `yxyx`), confusão entre relativo e absoluto ou augmentation da imagem sem atualizar as caixas destroem a supervisão sem lançar exceção em tempo de execução.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet constrói o loader XML do Pascal VOC 2007 (20 classes, ~10k imagens trainval, >23k objetos, pulando `difficult`), define os 6 formatos de bounding box (`yxyx`, `xyxy`, `xywh`, `rel_yxyx`, `rel_xyxy`, `rel_xywh`), encadeia `convert_format` + `Resizing(640,640, pad_to_aspect_ratio=True)` + `RandomFlip('horizontal')` + `MaxNumBoundingBoxes(100)`, carrega `retinanet_resnet50_fpn_coco` (adaptação de 80 saídas vs. nova cabeça de 20 classes), treina 10 épocas com `bbox_regression_loss + cls_logits_loss`, define o mAP em 5 passos e plota a Fig. 12.3 (pp. 417–433, Figs. 12.1–12.3).

**Inferência:**
- Bugs sutis da MEAP V03 e cuidados de produção verificados nas págs. PDF 424–437: (1) A p. 422 chama `plot_bounding_box_gallery` antes de importá-lo na p. 426 (`from keras.visualization import plot_bounding_box_gallery`), e a p. 421 imprime `figure TODO`; (2) A p. 426 aplica `prepare_dataset()` — que inclui `RandomFlip` — TANTO em `train_ds` QUANTO em `eval_ds`! Em produção, desative augmentation aleatória e `shuffle_files` em `eval_ds` para validação determinística; (3) A p. 429 escreve `RetinaNetObjectDetector(...)` sem o prefixo `keras_hub.models.` e chama `model.fit()` no `model` de 80 saídas em vez de `model_with_new_layer` (embora o texto na p. 430 diga que a camada final não está treinada); (4) Atenção aos dois esquemas de dicionário: camadas de pré-processamento usam `{'images': ..., 'bounding_boxes': {'boxes': ..., 'labels': ...}}`, enquanto `RetinaNet.fit()` exige `(images, {'boxes': ..., 'classes': ...})` — trocando `'labels'` por `'classes'` em `prepare_for_training()`!

*Exemplo trabalhado reproduz o pipeline exato de pré-processamento e fine-tuning da RetinaNet no KerasHub de Chollet (com higiene de validação determinística anotada, verificado nas págs. PDF 430–436).*

### Exemplo Prático (Criado): Pré-Processamento Sensível a Caixas e Fine-Tuning da RetinaNet (`retinanet_resnet50_fpn_coco`) no Pascal VOC (pp. 425–431)
- **Cenário:** Converter registros `rel_yxyx` do Pascal VOC para lotes `640×640` em `yxyx` (limite de 100 caixas), fazer fine-tuning da RetinaNet pré-treinada no COCO com nova cabeça de 20 classes e inspecionar predições visualmente.
- **Implementação:** Converta `rel_yxyx` -> `yxyx` via `keras.utils.bounding_boxes.convert_format`, encadeie `Resizing(640, 640, pad_to_aspect_ratio=True)` + `RandomFlip('horizontal')` + `MaxNumBoundingBoxes(100)`, remapeie `'labels'` -> `'classes'` para `fit()` e instancie `RetinaNetObjectDetector` com backbone + preprocessor do COCO + `num_classes=20`.

```text
import keras, keras_hub, tensorflow as tf

BBOX_FORMAT = "yxyx"
resizing = keras.layers.Resizing(640, 640, interpolation="bilinear",
    pad_to_aspect_ratio=True, bounding_box_format=BBOX_FORMAT)
flip = keras.layers.RandomFlip(mode="horizontal", bounding_box_format=BBOX_FORMAT)
max_boxes = keras.layers.MaxNumBoundingBoxes(max_number=100, bounding_box_format=BBOX_FORMAT)

def parse_record(rec):
    img = rec["image"]
    h, w = tf.shape(img)[0], tf.shape(img)[1]
    abs_boxes = keras.utils.bounding_boxes.convert_format(
        rec["objects"]["bbox"], source="rel_yxyx", target=BBOX_FORMAT, height=h, width=w)
    return {"images": img, "bounding_boxes": {
        "boxes": abs_boxes, "labels": tf.cast(rec["objects"]["label"], tf.int32)}}

def to_fit_tuple(x):
    return (x["images"], {"boxes": x["bounding_boxes"]["boxes"],
                          "classes": x["bounding_boxes"]["labels"]})

backbone = keras_hub.models.Backbone.from_preset("retinanet_resnet50_fpn_coco")
preproc = keras_hub.models.RetinaNetObjectDetectorPreprocessor.from_preset("retinanet_resnet50_fpn_coco")
model = keras_hub.models.RetinaNetObjectDetector(backbone=backbone, num_classes=20, preprocessor=preproc)
# model.fit(train_ds_prepared, validation_data=eval_ds_prepared, epochs=10, callbacks=[checkpoint])
```

- **Resultado:** `bbox_regression_loss + cls_logits_loss` cai rapidamente graças ao backbone ResNet50-FPN pré-treinado; `plot_bounding_box_gallery` sobrepõe `y_true` vs. `y_pred` claramente nos lotes de avaliação.

### Como Aplicar
1. Audite o formato exato das caixas do seu dataset (`xyxy`, `yxyx`, `xywh` ou `rel_*`) e converta uma vez para o formato do detector (`yxyx` para RetinaNet).
2. Passe `bounding_box_format` em TODA camada espacial (`Resizing` com `pad_to_aspect_ratio=True`, `RandomFlip`, `MaxNumBoundingBoxes`) e plote antes/depois (como Fig. 12.2) ANTES de treinar.
3. Aplique augmentation aleatória APENAS no treino — mantenha validação/teste determinísticos sem flips nem shuffle.
4. Remapeie as chaves do alvo para o contrato do `fit()` (`{'boxes': ..., 'classes': ...}`) e salve o melhor checkpoint por `val_loss`.
5. Avalie tanto quantitativamente via mAP (em IoU 0,5 ou COCO 0,5:0,95) quanto qualitativamente com `plot_bounding_box_gallery(y_true=..., y_pred=...)`.
- **Onde usar:** Fine-tuning de detectores customizados em datasets pequenos a médios com caixas (1k–20k imagens) usando KerasHub em TensorFlow, PyTorch ou JAX.
- **Quando NÃO usar:** Não mantenha a cabeça de 80 classes do COCO intacta em produção quando seu domínio tiver outra contagem ou objetos fora do COCO — substitua a cabeça final com `num_classes=len(CLASSES)`.
- **Verificação:** Inspecione visualmente ao menos 4 amostras pré-processadas (confirmando que caixas espelhadas/preenchidas continuam ajustadas aos objetos) e verifique se `cls_logits_loss` e `bbox_regression_loss` caem ao longo das épocas.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Redimensionar ou espelhar imagens sem passar `bounding_box_format`, deixando as caixas em coordenadas obsoletas.
- [Erro comum] Confundir `xyxy` com `yxyx` (o XML do Pascal VOC traz `xmin, ymin, xmax, ymax`, enquanto a RetinaNet exige `yxyx`!), deslocando caixas para o fundo vazio.
- [Erro comum] Rodar flip horizontal aleatório em datasets de validação/teste dentro de uma função `prepare_dataset()` compartilhada.
- [Erro comum] Esquecer de renomear `'labels'` para `'classes'` no dicionário de alvos entregue ao `fit()` da RetinaNet.

### Links
- [undefined] **undefined/undefined**: Aplica o princípio de transfer learning e fine-tuning do Capítulo 8 à detecção de objetos reutilizando um backbone ResNet50-FPN pré-treinado no COCO.
- [undefined] **undefined/undefined**: Reaproveita a definição de IoU do Capítulo 11 (aplicada a retângulos em vez de máscaras de pixel) e o redimensionamento `pad_to_aspect_ratio=True`.

- **Termos de busca:** RetinaNet, retinanet_resnet50_fpn_coco, Pascal VOC 2007, bounding box formats, yxyx xyxy xywh rel_yxyx, convert_format, MaxNumBoundingBoxes, plot_bounding_box_gallery, bbox_regression_loss, cls_logits_loss, mean Average Precision mAP, IoU threshold 0.5, fine-tuning object detection

---

## Todas as 3 Figuras Inspecionadas (Redesenhos Originais)

### Figure 12.1 (p. 423, PDF 428) — Caixas delimitadoras no dataset Pascal VOC
- **O que mostra:** Imagem de hipismo com 4 caixas ground-truth sobrepostas (`horse`, `person`, `person` e `horse` ao fundo) ao lado dos 6 formatos padrão de coordenadas.
- **Como ler:** Veja à esquerda que uma imagem pode conter várias instâncias sobrepostas de várias classes e use a tabela à direita para mapear formatos relativos `[0,1]` (`rel_yxyx`) e absolutos (`yxyx`).
- **Insight:** Todo bug silencioso em detecção nasce de ambiguidade de formato — fixe sempre a ordem das coordenadas (`yxyx` vs `xyxy` vs `xywh`) e a escala absoluta vs. relativa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-12-01.svg

```text
VOC XML (xmin,ymin,xmax,ymax) -> rel_yxyx [ymin/H, xmin/W, ymax/H, xmax/W]
  --convert_format(h,w)--> yxyx absolute pixels for RetinaNet
```

### Figure 12.2 (p. 428, PDF 433) — Uma imagem do Pascal VOC antes (topo) e depois (base) do pré-processamento
- **O que mostra:** Foto de sala com 3 caixas `chair` passando por conversão (`rel_yxyx` -> `yxyx`), padding `640×640` preservando proporção, flip horizontal e limite `MaxNumBoundingBoxes(100)`.
- **Como ler:** Acompanhe a caixa de papelão migrando da direita para a esquerda e as 3 caixas `chair` espelhando da esquerda para a direita sem descolar das cadeiras entre as barras pretas.
- **Insight:** Passar `bounding_box_format` para `Resizing`, `RandomFlip` e `MaxNumBoundingBoxes` garante que pixels e coordenadas de caixa jamais saiam de sincronia.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-12-02.svg

```text
Raw rel_yxyx (chairs left) -> [convert -> Resizing 640 pad -> RandomFlip horiz -> MaxBoxes 100] -> Flipped 640x640 yxyx (chairs right)
```

### Figure 12.3 (p. 432, PDF 437) — Galeria de predições do modelo RetinaNet após fine-tuning
- **O que mostra:** Lote de 4 imagens de avaliação comparando caixas reais (ciano) e predições da RetinaNet (amarelo) em `car`, `bus`, `person` e `horse`, ao lado do cálculo de mAP em 5 passos.
- **Como ler:** Compare a sobreposição ciano vs. amarelo nos 4 quadros (acertos TP justos em carro, ônibus, pessoa, cavalo; FP visível na estátua de vaca prevista como `horse`) e siga os 5 passos do mAP à direita.
- **Insight:** Combine mAP quantitativo (`IoU -> TP/FP/FN -> Precisão/Revocação -> AP -> mAP`) com galerias visuais `y_true`/`y_pred` para ver se os erros são objetos perdidos (FN), classes trocadas (FP) ou caixas desalinhadas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-12-03.svg

```text
Box IoU > 0.5 -> TP/FP/FN -> Precision & Recall -> AP per class -> mAP (mean across 20 classes)
```
