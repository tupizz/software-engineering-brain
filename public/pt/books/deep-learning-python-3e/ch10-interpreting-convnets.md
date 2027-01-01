# DLWP3 Capítulo 10: Interpretando o que as convnets aprendem

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 354–386 (PDF 359–391)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch10-interpreting-convnets
- **Verificação:** 9.5/10 (2026-12-31) · Ledger 42/44 extracted

> **Resumo direto:** Convnets são visualmente transparentes, não caixas-pretas: grades de ativações intermediárias revelam um pipeline de destilação de informação com esparsidade crescente; subida de gradiente na entrada em TF, PyTorch e JAX expõe um banco de filtros estilo Fourier de bordas até motivos naturais; e o Grad-CAM pondera o último mapa convolucional pelos gradientes da classe vencedora para responder tanto por que a decisão disparou quanto onde está o objeto.

## §10.1 · Abrindo a 'Caixa-Preta': Visualizando Ativações Intermediárias, Esparsidade Crescente e Destilação de Informação (pp. 354–363)

> **Ideia simples:** Convnets NÃO são caixas-pretas impenetráveis — como seus mapas internos representam conceitos visuais, você pode plotar cada canal de cada camada intermediária para uma imagem de teste. Observar essas grades em profundidade revela que uma convnet é um pipeline de destilação de informação: camadas iniciais funcionam como detectores de bordas preservando a aparência bruta, enquanto camadas profundas ficam cada vez mais abstratas, focadas na classe e esparsas — exatamente como a memória visual humana.

Por que Interpretabilidade Importa e as Três Técnicas Centrais (pp. 354–355): Entender *por que* um classificador chamou um caminhão de 'geladeira' é vital para depuração e áreas críticas com humanos no ciclo como imagem médica. Convnets oferecem três técnicas acessíveis: (1) Ativações intermediárias (como as camadas decompõem uma entrada), (2) Visualização de filtros por subida de gradiente na entrada (qual padrão cada filtro busca) e (3) Mapas de calor de ativação de classe / Grad-CAM (quais regiões espaciais causaram a decisão).

Extrator Multi-Saída de Ativações em uma Imagem de Gato Inédita (pp. 355–361, Listings 10.1–10.6, Figs. 10.1–10.3): Carregue `convnet_from_scratch_with_augmentation.keras` do Cap. 8, prepare uma foto inédita de gato (`load_img(..., target_size=(180, 180))` -> `img_to_array` -> `np.expand_dims(..., axis=0)` gerando `(1, 180, 180, 3)`, Listings 10.1–10.2) e crie um modelo Funcional multi-saída `activation_model = keras.Model(inputs=model.input, outputs=layer_outputs)` devolvendo os 9 tensores `Conv2D` e `MaxPooling2D` de uma vez (Listings 10.3–10.4). Como cada mapa de features 3D intermediário tem largura, altura e profundidade (canais) em que **cada canal codifica características relativamente independentes**, a maneira correta de visualizá-lo é **plotar independentemente o conteúdo de cada canal como uma imagem 2D** (p. 355). Plotar um único canal (`first_layer_activation[0, :, :, 5]`, 6º canal de `(1, 178, 178, 32)`, Listing 10.5, Fig. 10.2) mostra um detector de bordas diagonais (os índices exatos variam entre rodadas!). Plotar todos os canais das 9 camadas numa grade padronizada (`images_per_row=16`, canais zerados preservados, Listing 10.6, Fig. 10.3) revela três leis universais:

Três Leis Universais e a Analogia da Bicicleta de Memória (pp. 361–363, Fig. 10.4): (1) A Camada 1 age como coleção de detectores de bordas preservando quase todo detalhe visual; (2) Camadas mais profundas ficam progressivamente mais abstratas e menos legíveis visualmente — descartando aparência e amplificando informação da classe ('orelha de gato', 'olho de gato'); e (3) A esparsidade cresce com a profundidade — na Camada 1 quase todos os filtros disparam, enquanto em camadas profundas muitos canais ficam em branco (o padrão daquele filtro não aparece na imagem). Assim, a convnet é um pipeline de destilação de informação análogo à percepção humana — motivo pelo qual humanos reconhecem bicicletas na hora mas erram ao desenhá-las de memória (Fig. 10.4).

### Princípio: Inspecione Mapas Multi-Saída para Auditar a Destilação de Informação
- **Regra:** Envolva qualquer convnet Funcional em um `activation_model` multi-saída capturando cada camada `Conv2D`/`MaxPooling2D` e inspecione suas grades de canais para confirmar progressão saudável de bordas-para-partes e detectar camadas mortas (todas zeradas).
- **Por que vale:** Grades de ativações intermediárias expõem ReLUs mortas, erro de escala na entrada e colapso espacial muito antes de a acurácia global indicar *onde* na pilha a representação falhou.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta a interpretabilidade de convnets, constrói o `activation_model` de 9 saídas sobre a convnet aumentada do Cap. 8 (Listings 10.1–10.6, Figs. 10.1–10.3), documenta as 3 leis das ativações intermediárias (bordas iniciais, abstração crescente, esparsidade crescente), define redes profundas como pipelines de destilação de informação e as compara a desenhos de bicicleta de memória (Fig. 10.4, pp. 354–363).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 359–368: (1) A p. 354 diz 'cobriremos quatro técnicas' e lista apenas 3! (2) A p. 355 imprime um `TODO` provisório sob `model.summary(line_length=80)`. (3) O Listing 10.5 chama-se 'quinto canal' mas indexa `[:, :, :, 5]` (6º canal em base zero, como diz a legenda da Fig. 10.2!). (4) Referências textuais (`10.12`, `9.13`, `10.14`, `9.15`) são resquícios da 2ª edição para `Figs. 10.1–10.4`. (5) No Listing 10.6, dividir por `channel_image.std()` pode dividir por zero em mapas constantes não nulos — some `+ 1e-5` em produção!

*Exemplo trabalhado segue diretamente os Listings 10.1 e 10.3–10.5 (verificados nas págs. PDF 361–363).*

### Exemplo Prático (Criado): Extrator Funcional de 9 Saídas e Visualização de Canal (Listings 10.1, 10.3–10.5)
- **Cenário:** Inspecionar como cada camada `Conv2D` e `MaxPooling2D` de uma convnet treinada de Dogs vs. Cats decompõe uma foto inédita de gato.
- **Implementação:** Pré-processe a imagem em `(1, 180, 180, 3)`, envolva `model.input -> [layer.output ...]` em `activation_model`, chame `.predict(img_tensor)` e visualize o canal 5 da camada 0.

```text
import keras, numpy as np, matplotlib.pyplot as plt
from keras import layers

# Listing 10.1: Single-image batch tensor (1, 180, 180, 3)
def get_img_array(img_path, target_size=(180, 180)):
    img = keras.utils.load_img(img_path, target_size=target_size)
    return np.expand_dims(keras.utils.img_to_array(img), axis=0)

# Listing 10.3-10.4: 1-input -> 9-output activation extractor
layer_outputs = [l.output for l in model.layers if isinstance(l, (layers.Conv2D, layers.MaxPooling2D))]
layer_names   = [l.name   for l in model.layers if isinstance(l, (layers.Conv2D, layers.MaxPooling2D))]
activation_model = keras.Model(inputs=model.input, outputs=layer_outputs)

activations = activation_model.predict(get_img_array(img_path))  # list of 9 NumPy arrays
first_layer_activation = activations[0]                          # (1, 178, 178, 32)
plt.matshow(first_layer_activation[0, :, :, 5], cmap="viridis")  # 6th channel edge detector
```

- **Resultado:** Retorna todos os 9 mapas intermediários em um único forward pass, visualizando detectores de borda na Camada 1 e esparsidade crescente até `conv2d_4 (7×7×512)`.

### Como Aplicar
1. Construa o modelo com a API Funcional para os nós `layer.output` ficarem acessíveis (Cap. 7 Sec. 7.2.2).
2. Pré-processe uma imagem inédita em batch rank-4 `(1, H, W, C)` com o mesmo pré-processamento do treino.
3. Monte `activation_model = keras.Model(inputs=model.input, outputs=layer_outputs)` e rode `.predict()`.
4. Normalize canais não nulos (`(x - mean) / (std + 1e-5) * 64 + 128`, recortado `[0, 255]`) e exiba as grades por camada com `cmap='viridis'`.
- **Onde usar:** Depurar convnets recém-treinadas do zero, diagnosticar camadas ReLU mortas (todos os canais zerados) e auditar como a hierarquia visual evolui em profundidade.
- **Quando NÃO usar:** Explicar *por que* uma probabilidade de classe específica venceu (use Grad-CAM na Sec. 10.7 para localização atribuível à classe!).
- **Verificação:** A Camada 1 exibe mapas nítidos de bordas/cores em quase todos os canais; camadas médias/profundas exibem ativações cada vez mais esparsas e localizadas, sem camadas inteiras mortas.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Esquecer `np.expand_dims(array, axis=0)` e travar por falta do eixo de batch `(180, 180, 3)` vs. `(1, 180, 180, 3)`.
- [Erro comum] Esperar que o canal `5` seja exatamente o mesmo detector diagonal após retreinar com outra seed aleatória.
- [Erro comum] Dividir por zero (`std == 0`) ao normalizar canais constantes ou zerados sem checar `channel_image.sum() != 0` e somar `+ 1e-5`.

### Links
- [prerequisite] **deep-learning-python-3e/ch07**: Depende diretamente da introspecção multi-saída da API Funcional do Capítulo 7 (`layer.output`) para capturar os 9 tensores intermediários.
- [related] **deep-learning-python-3e/ch08**: Inspeciona visualmente exatamente o modelo `convnet_from_scratch_with_augmentation.keras` treinado no Capítulo 8 Sec. 8.5.

- **Termos de busca:** intermediate activations, activation_model, multi-output model, viridis, diagonal edge detector, sparsity increases with depth, information distillation pipeline, bicycle from memory, Fig 10.1, Fig 10.2, Fig 10.3, Fig 10.4

---

## §10.2–10.5 · Subida de Gradiente no Espaço de Entrada em TF, PyTorch e JAX + `model.predict(x)` vs. `model(x)` (pp. 363–369)

> **Ideia simples:** Para enxergar o padrão visual exato ao qual um filtro responde ao máximo, congele os pesos e rode subida de gradiente estocástica nos próprios pixels da imagem de entrada! Como diferenciar em relação à entrada exige autograd do backend, você DEVE chamar `feature_extractor(image)` (diferenciável!) em vez de `.predict(image)`, recortar 2 pixels de borda contra artefatos e normalizar gradientes pela norma L2 (`ops.normalize(grads)`) em TensorFlow, PyTorch ou JAX.

Sec. 10.2 — Extrator de Features e Função de Perda sem Artefatos de Borda (pp. 363–366, Listings 10.7–10.10): Carregue `Xception(weights='imagenet', include_top=False)` (Listing 10.7), liste os nomes de camadas `Conv2D`/`SeparableConv2D` (`block3_sepconv1`, `block6_sepconv1`, etc., Listing 10.8) e crie `feature_extractor = keras.Model(inputs=model.input, outputs=model.get_layer(layer_name).output)` (Listing 10.9). Defina `compute_loss(image, filter_index)` como `ops.mean(activation[:, 2:-2, 2:-2, filter_index])` — descartando 2 pixels nas bordas para evitar artefatos. Normalize os gradientes via `grads = ops.normalize(grads)` (norma L2) para manter passos suaves e consistentes!

Diferença Crítica — `model.predict(x)` vs. `model(x)` (p. 365): Ambos executam o modelo em `x`, mas servem a fins opostos: `model.predict(x)` faz batching e devolve NumPy (escala para arrays enormes, **NÃO é diferenciável**!); `model(x)` roda em memória sobre tensores do backend (não divide arrays gigantes, **É diferenciável**!). Regra: use sempre `predict()` para inferência, EXCETO dentro de loops de gradiente (TF, PyTorch, JAX), onde você DEVE chamar `model(x)`.

Sec. 10.3–10.5 — Subida de Gradiente na Entrada nos 3 Backends (pp. 366–369, Listing 10.11):
• TensorFlow (Sec. 10.3, Listing 10.11): Use `@tf.function`, abra `with tf.GradientTape() as tape:`, chame `tape.watch(image)` (OBRIGATÓRIO porque `image` é Tensor comum, não `tf.Variable`!), calcule `grads = ops.normalize(tape.gradient(loss, image))` e atualize `image += learning_rate * grads`.
• PyTorch (Sec. 10.4): Crie tensor folha diferenciável `image = image.clone().detach().requires_grad_(True)`, rode `loss.backward()`, pegue `grads = ops.normalize(image.grad)` e faça `image = image + learning_rate * grads` (sem precisar de `zero_grad()`, pois `image` é recriado a cada iteração!).
• JAX (Sec. 10.5): Crie `grad_fn = jax.grad(compute_loss)` (diferencia arg 0 = `image`), aplique `@jax.jit`, calcule `grads = ops.normalize(grad_fn(image, filter_index))` e retorne `image + learning_rate * grads`.

### Princípio: Chame `model(x)` para Gradientes; Normalize Gradientes da Entrada pela Norma L2
- **Regra:** Sempre que diferenciar em relação a uma imagem de entrada (visualização de filtros, DeepDream, style transfer, testes adversariais), chame `model(image)` diretamente, exclua pixels de borda da perda, monitore/desanexe o tensor conforme o backend e normalize gradientes com `ops.normalize(grads)`.
- **Por que vale:** `predict()` quebra a diferenciação automática ao converter para NumPy, pixels de borda sofrem artefatos de padding e gradientes sem normalização variam absurdamente entre camadas — travando em ruído ou estourando a saturação.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet constrói o `feature_extractor` da Xception (Listings 10.7–10.10), define `compute_loss` com recorte de borda, explica `model.predict(x)` vs. `model(x)` (p. 365) e normalização L2 de gradientes (`ops.normalize`), e implementa subida de gradiente na entrada em TensorFlow (Listing 10.11), PyTorch (Sec. 10.4) e JAX (Sec. 10.5, pp. 363–369).

**Inferência:**
- Errata da MEAP V03 verificada na pág. PDF 372 (p. 367): A Seção 10.4 ('Gradient ascent in PyTorch') imprime por engano `keras.config.set_backend("tensorflow")` em vez de `"torch"` (além de chamar `set_backend` antes de `import keras`; em scripts reais defina `os.environ['KERAS_BACKEND'] = 'torch'` antes de importar `keras`).

*Exemplo trabalhado alinha subida de gradiente em TF, PyTorch e JAX lado a lado (verificados nas págs. PDF 372–374).*

### Exemplo Prático (Criado): Passo de Subida de Gradiente na Entrada Multi-Backend (TF, PyTorch, JAX — Secs. 10.3–10.5)
- **Cenário:** Maximizar a ativação média interior de um filtro alvo da Xception em relação ao tensor da imagem de entrada nos três backends do Keras 3.
- **Implementação:** Compartilhe uma única `compute_loss` agnóstica via `keras.ops` e escreva o passo fino específico de cada backend (`tape.watch` / `requires_grad_(True)` / `jax.grad`).

```text
from keras import ops

def compute_loss(image, filter_index):
    activation = feature_extractor(image)                           # model(x), NOT .predict(x)!
    filter_activation = activation[:, 2:-2, 2:-2, filter_index]     # avoid border artifacts
    return ops.mean(filter_activation)

# --- TensorFlow (Listing 10.11) ---
@tf.function
def tf_ascent_step(image, filter_index, lr):
    with tf.GradientTape() as tape:
        tape.watch(image)                                           # required for non-Variable tensor!
        loss = compute_loss(image, filter_index)
    grads = ops.normalize(tape.gradient(loss, image))
    return image + lr * grads

# --- PyTorch (Sec. 10.4) ---
def torch_ascent_step(image, filter_index, lr):
    image = image.clone().detach().requires_grad_(True)
    loss = compute_loss(image, filter_index)
    loss.backward()
    grads = ops.normalize(image.grad)
    return image + lr * grads

# --- JAX (Sec. 10.5) ---
grad_fn = jax.grad(compute_loss)
@jax.jit
def jax_ascent_step(image, filter_index, lr):
    grads = ops.normalize(grad_fn(image, filter_index))
    return image + lr * grads
```

- **Resultado:** Os três backends calculam gradientes normalizados em L2 idênticos para sintetizar padrões de resposta máxima do filtro.

### Como Aplicar
1. Capture a camada alvo via `keras.Model(inputs=model.input, outputs=model.get_layer(name).output)`.
2. Chame `feature_extractor(image)` diretamente — nunca `.predict(image)` — dentro da função de perda.
3. Recorte 2 pixels de borda (`activation[:, 2:-2, 2:-2, filter_index]`) antes de tirar a média.
4. No TF lembre de `tape.watch(image)`; no PyTorch lembre de `.clone().detach().requires_grad_(True)`; no JAX passe `image` como arg 0 em `jax.grad`.
5. Normalize gradientes com `ops.normalize(grads)` antes de somar `learning_rate * grads`.
- **Onde usar:** Visualização de filtros, DeepDream, transferência de estilo, mapas de saliência e testes adversariais — qualquer fluxo diferenciando em relação às entradas em vez dos pesos.
- **Quando NÃO usar:** Nunca use `model(x)` sobre um array de inferência de 50.000 imagens sem batching — vai estourar a memória; use `model.predict(x, batch_size=...)` quando não precisar de gradientes.
- **Verificação:** Confirme que `grads` não é `None` nem nulo (`float(ops.max(ops.abs(grads))) > 0`) no passo 1, e que `compute_loss` sobe monotonicamente nas 30 iterações.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Esquecer `tape.watch(image)` no TensorFlow (`tape.gradient` retorna `None` em silêncio porque Tensores comuns não são monitorados automaticamente!).
- [Erro comum] Chamar `feature_extractor.predict(image)` dentro de `compute_loss` e quebrar o backpropagation.
- [Erro comum] Subtrair gradientes (`image -= lr * grads`, descida) em vez de somar (`image += lr * grads`, subida) ao maximizar a ativação do filtro.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: Reaproveita as primitivas de autograd nos três backends do Capítulo 3 (`GradientTape`, `.backward()` do PyTorch, `jax.grad`) — agora diferenciando entradas em vez de pesos.
- [related] **deep-learning-python-3e/ch07**: Complementa os loops multi-backend da Sec. 7.4 do Capítulo 7 aplicando os mesmos idiomas TF/PyTorch/JAX à interpretabilidade.

- **Termos de busca:** gradient ascent in input space, model.predict vs model(x), differentiable, tape.watch, requires_grad_, jax.grad, ops.normalize, L2 norm, border artifacts, block3_sepconv1

---

## §10.6 · Sintetizando Grades de Filtros, Pós-Processamento e a Hierarquia de Banco de Filtros Tipo Fourier (`block2` → `block8`) (pp. 369–373)

> **Ideia simples:** Rodar 30 passos de subida de gradiente normalizada (`lr=10,0`) a partir de ruído cinza uniforme (`[0,4, 0,6]`), depois padronizar e recortar 25 pixels de borda (`200×200 -> 150×150`), transforma pesos crus em padrões visuais nítidos. Costurar 64 filtros de `block2_sepconv1`, `block4_sepconv1` e `block8_sepconv1` mostra que convnets operam como uma transformada de Fourier hierárquica: bordas/cores direcionais -> texturas compostas -> penas, olhos e folhas.

Pipeline de Síntese e Pós-Processamento de Filtros (pp. 369–371, Listings 10.12–10.13, Fig. 10.5): `generate_filter_pattern(filter_index)` inicializa uma imagem `(1, 200, 200, 3)` com `keras.random.uniform(minval=0.4, maxval=0.6)` e roda `iterations = 30` passos de subida com `learning_rate = 10.`. Como o tensor float sai da faixa `[0, 255]`, `deprocess_image(image)` padroniza para média `0` / desvio `1`, escala `* 64 + 128`, recorta para `[0, 255]`, faz recorte central `image[25:-25, 25:-25, :]` (`150×150`) para eliminar artefatos de borda e converte para `uint8`. Visualizar `block3_sepconv1` revela linhas horizontais tipo água/pelo (Fig. 10.5).

Costurando Grades de 64 Filtros e a Analogia de Fourier (pp. 371–373, Listing 10.14, Fig. 10.6): Rodar `generate_filter_pattern` nos primeiros `64` filtros e montá-los em grade `8×8` (`margin=5`, salvo com `keras.utils.save_img(...)`) em `block2_sepconv1`, `block4_sepconv1` e `block8_sepconv1` mostra como uma convnet 'enxerga'. Assim como a transformada de Fourier decompõe um sinal 1D em um banco de cossenos, cada camada da convnet projeta a imagem em um banco aprendido de filtros cuja complexidade sobe com a profundidade: (1) camadas iniciais (`block2`) codificam bordas direcionais, listras e cores; (2) camadas médias (`block4`) codificam texturas compostas e grades; (3) camadas profundas (`block8`) lembram texturas naturais — penas, olhos e folhas.

### Princípio: Inspecione Bancos de Filtros em Profundidade para Validar o Vocabulário Visual
- **Regra:** Sintetize padrões de filtros a partir de ruído cinza médio com subida normalizada em L2 e recorte central de 25 pixels em camadas iniciais, médias e profundas para auditar se a convnet aprendeu features ricas em vez de filtros ruidosos ou mortos.
- **Por que vale:** Convnets saudáveis sempre exibem progressão limpa estilo Fourier de bordas orientadas -> texturas -> motivos naturais; grades borradas ou vazias diagnosticam inicialização ruim, treino colapsado ou desalinhamento de domínio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet implementa `generate_filter_pattern` (30 iterações, `lr=10.`, init uniforme `[0,4, 0,6]`, Listing 10.12), `deprocess_image` (padronização + recorte central de 25px, Listing 10.13, Fig. 10.5), o gerador de grade 8×8 de 64 filtros (Listing 10.14) e explica a hierarquia estilo Fourier em `block2_sepconv1`, `block4_sepconv1` e `block8_sepconv1` (Fig. 10.6, pp. 369–373).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 374–376: (1) O comentário #3 do Listing 10.12 diz que a Xception espera `[0, 1]` ao escolher `[0,4, 0,6]` — na verdade `xception.preprocess_input` escala para `[-1, 1]` (`0,4..0,6` funciona bem como ruído inicial, mas `[-0,1, 0,1]` seria o cinza médio exato da Xception). (2) Na p. 370 o código chama `filter_index=2`, a legenda da Fig. 10.5 diz '2º canal' e o texto da p. 371 diz 'filtro 0'! (3) O texto da p. 370 cita 'figure 10.16' em vez de `Figure 10.5`.

*Exemplo trabalhado segue diretamente os Listings 10.12–10.13 (verificados nas págs. PDF 374–375).*

### Exemplo Prático (Criado): Síntese de Padrão de Filtro e Pós-Processamento sem Bordas (Listings 10.12–10.13)
- **Cenário:** Gerar um padrão visual nítido `150×150` mostrando ao que o filtro de `block3_sepconv1` da Xception responde ao máximo.
- **Implementação:** Inicialize ruído uniforme `(1, 200, 200, 3)`, rode 30 passos de subida com `lr=10,0`, padronize para `[0, 255]` e corte 25 pixels de cada lado.

```text
import keras
from keras import ops

def generate_filter_pattern(filter_index, img_size=200, iterations=30, learning_rate=10.0):
    image = keras.random.uniform(minval=0.4, maxval=0.6, shape=(1, img_size, img_size, 3))
    for _ in range(iterations):
        image = gradient_ascent_step(image, filter_index, learning_rate)
    return image[0]

def deprocess_image(image):
    image -= ops.mean(image)
    image /= (ops.std(image) + 1e-5)           # guard against dead filter std == 0
    image *= 64
    image += 128
    image = ops.clip(image, 0, 255)
    image = image[25:-25, 25:-25, :]           # center crop 200x200 -> 150x150 (no border artifacts)
    return ops.convert_to_numpy(ops.cast(image, dtype="uint8"))
```

- **Resultado:** Produz quadros `150×150` nítidos e livres de artefatos prontos para montar uma grade diagnóstica `8×8` da camada.

### Como Aplicar
1. Inicialize uma imagem de ruído `200×200×3` centrada no meio da faixa (`[0,4, 0,6]`).
2. Execute `30` passos de subida de gradiente normalizada (`lr=10,0`).
3. Padronize, escale `*64 + 128`, recorte `[0, 255]` e corte 25 pixels de cada borda (`150×150`).
4. Compare lado a lado grades de camadas iniciais (`block2`), médias (`block4`) e profundas (`block8`).
- **Onde usar:** Auditar bancos de filtros pré-treinados ou próprios em profundidade para confirmar diversidade multiescala e inspecionar texturas aprendidas.
- **Quando NÃO usar:** Depurar por que uma foto específica foi classificada errado — visualização de filtros independe da imagem (use Grad-CAM na Sec. 10.7 para diagnóstico por imagem!).
- **Verificação:** Camadas iniciais mostram bordas/listras orientadas, camadas médias mostram grades/escamas e camadas profundas mostram texturas naturais ricas em vez de ruído cinza chapado.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Pular o recorte central de 25 pixels (`image[25:-25, 25:-25, :]`), deixando faixas feias de artefatos nas bordas.
- [Erro comum] Dividir por `ops.std(image)` sem `+ 1e-5` ao visualizar um filtro morto (gera quadros `NaN` pretos!).
- [Erro comum] Rodar em uma camada cujos filtros nunca disparam com o ruído inicial `[0,4, 0,6]` sem conferir a magnitude do gradiente.

### Links
- [related] **deep-learning-python-3e/ch08**: Fornece prova visual direta da tese de hierarquia espacial do Capítulo 8 (bordas -> texturas -> motivos naturais) dentro da Xception pré-treinada.

- **Termos de busca:** generate_filter_pattern, deprocess_image, center crop 25px, Fourier transform analogy, block2_sepconv1, block4_sepconv1, block8_sepconv1, filter bank, feathers eyes leaves, Fig 10.5, Fig 10.6

---

## §10.7–10.8 · Mapas de Calor de Ativação de Classe Grad-CAM em TF, PyTorch e JAX: Respondendo 'Por Quê' e 'Onde' (pp. 373–386)

> **Ideia simples:** Grad-CAM (Selvaraju et al., 2017) é a ferramenta mais prática para depurar classificadores de imagem: ela pondera cada canal do último mapa convolucional pela média espacial do gradiente da classe prevista em relação àquele canal e sobrepõe o mapa de calor (após ReLU) à foto original — respondendo tanto *por que* o modelo escolheu a classe quanto *onde* o objeto está.

Intuição do Grad-CAM e Divisão do Modelo (Sec. 10.7, pp. 373–376, Listings 10.15–10.17, Fig. 10.7): Carregue a `Xception(weights='imagenet')` completa (DESTA VEZ incluindo o classificador de 1.000 classes no topo!). Pré-processe a foto dos dois elefantes africanos (mãe + filhote) para `(1, 299, 299, 3)` com `xception.preprocess_input` (Listing 10.15); `decode_predictions(preds, top=3)` devolve `African_elephant` (`87,0%`, índice `386`), `tusker` (`7,7%`) e `Indian_elephant` (`2,4%`). Divida a Xception em dois submodelos Funcionais em `block14_sepconv2_act`: (1) `last_conv_layer_model` (`model.inputs -> block14_sepconv2_act`, forma `(1, 10, 10, 2048)`, Listing 10.16) e (2) `classifier_model` (`avg_pool -> predictions`, Listing 10.17).

Obtendo o Gradiente da Classe Vencedora nos 3 Backends (Secs. 10.7.1–10.7.3, pp. 377–382, Listing 10.18):
• TensorFlow (Sec. 10.7.1, Listing 10.18): Calcule `last_conv_layer_output = last_conv_layer_model(img_array)`, abra `with tf.GradientTape() as tape: tape.watch(last_conv_layer_output)`, extraia `top_class_channel = preds[:, ops.argmax(preds[0])]` e chame `grads = tape.gradient(top_class_channel, last_conv_layer_output)`.
• PyTorch (Sec. 10.7.2): Faça `last_conv_layer_output = last_conv_layer_output.clone().detach().requires_grad_(True)`, chame `top_class_channel.backward()` e leia `grads = last_conv_layer_output.grad`.
• JAX (Sec. 10.7.3): Envolva `classifier_model` em `loss_fn(last_conv_layer_output)` retornando o escalar `top_class_channel[0]`, crie `grad_fn = jax.grad(loss_fn)` e chame `grads = grad_fn(last_conv_layer_output)`.
Nos três backends, converta `grads` e `last_conv_layer_output` para NumPy com `ops.convert_to_numpy(...)`.

Ponderação por Canal, ReLU e Sobreposição na Foto (Sec. 10.7.4 e 10.8, pp. 382–386, Listings 10.19–10.21, Figs. 10.8–10.9): Calcule `pooled_grads = np.mean(grads, axis=(0, 1, 2))` (importância escalar de cada um dos 2.048 canais), multiplique cada canal `last_conv_layer_output[:, :, i] *= pooled_grads[i]`, tire a média nos canais `heatmap = np.mean(last_conv_layer_output, axis=-1)` (Listing 10.19), zere valores negativos com `np.maximum(heatmap, 0)` e divida por `np.max(heatmap)` gerando o mapa `10×10` normalizado (Listing 10.20, Fig. 10.8). Por fim, colorize com o mapa `jet`, redimensione para o tamanho original da foto e sobreponha com 40% de opacidade (`jet_heatmap * 0.4 + img`, Listing 10.21, Fig. 10.9). As orelhas grandes do filhote acendem com máxima intensidade — revelando a pista visual que distingue elefantes africanos de indianos! Resumo do Cap. 10 (Sec. 10.8): ativações intermediárias, visualização de filtros e Grad-CAM tornam convnets altamente interpretáveis.

### Princípio: Audite Todo Classificador Visual Crítico com Grad-CAM Antes da Implantação
- **Regra:** Divida qualquer convnet Funcional treinada em sua última camada convolucional, rode Grad-CAM em acertos e erros e confirme que os picos do mapa de calor caem sobre o objeto real — nunca em fundo espúrio, marcas d'água ou etiquetas hospitalares.
- **Por que vale:** Alta acurácia no teste pode esconder atalhos fatais (ex.: classificar neve no fundo como 'lobo' ou régua no raio-X como 'tumor'); o Grad-CAM expõe vieses espaciais em segundos sem precisar de anotações de bounding box.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet cita Selvaraju et al. (2017) Grad-CAM, executa a Xception pré-treinada completa na foto dos elefantes africanos (`87%` índice `386`, Listing 10.15, Fig. 10.7), divide em `block14_sepconv2_act` (Listings 10.16–10.17), implementa gradientes da classe vencedora em TF (Listing 10.18), PyTorch (Sec. 10.7.2) e JAX (Sec. 10.7.3), calcula ponderação por gradiente + mapa ReLU + sobreposição `jet` a 40% (Listings 10.19–10.21, Figs. 10.8–10.9) e encerra com a Sec. 10.8 (pp. 373–386).

**Inferência:**
- Erratas da MEAP V03 e notas de compatibilidade verificadas nas págs. PDF 384–389: (1) Na p. 379 há o erro de digitação `.backard()` em vez de `.backward()`. (2) Referências textuais (`10.18`, `10.19`, `10.20`) são resquícios da 2ª ed. para `Figs. 10.7–10.9`. (3) No Listing 10.21 (p. 384), `matplotlib.cm.get_cmap('jet')` foi depreciado no Matplotlib >= 3.7 (use `matplotlib.colormaps['jet']`), e proteja `np.max(heatmap)` com `+ 1e-8` caso todas as ativações positivas sejam zero. (4) Em dashboards de produção, considere colormaps acessíveis como `turbo` ou `inferno`.

*Exemplo trabalhado segue diretamente os Listings 10.16–10.20 (verificados nas págs. PDF 381–388).*

### Exemplo Prático (Criado): Pipeline Grad-CAM Ponta a Ponta na Xception Pré-Treinada (Listings 10.16–10.20)
- **Cenário:** Explicar por que a Xception previu `African_elephant` (87%, índice 386) e localizar na foto a região exata que motivou a decisão.
- **Implementação:** Divida a Xception em `block14_sepconv2_act`, diferencie `preds[:, top_idx]` em relação à saída convolucional final, pondere canais por `pooled_grads`, aplique ReLU e normalize.

```text
import keras, numpy as np, tensorflow as tf
from keras import ops

model = keras.applications.Xception(weights="imagenet")  # include_top=True!
last_conv = model.get_layer("block14_sepconv2_act")
last_conv_model = keras.Model(model.inputs, last_conv.output)

clf_in = keras.Input(shape=last_conv.output.shape[1:])
x = clf_in
for name in ("avg_pool", "predictions"):
    x = model.get_layer(name)(x)
classifier_model = keras.Model(clf_in, x)

# TF version (Listing 10.18; swap for PyTorch .backward() or jax.grad in Sec. 10.7.2-10.7.3)
conv_out = last_conv_model(img_array)                    # (1, 10, 10, 2048)
with tf.GradientTape() as tape:
    tape.watch(conv_out)
    preds = classifier_model(conv_out)
    top_channel = preds[:, ops.argmax(preds[0])]
grads = ops.convert_to_numpy(tape.gradient(top_channel, conv_out))
conv_out = ops.convert_to_numpy(conv_out)[0].copy()

# Listings 10.19-10.20: Gradient pooling -> channel weighting -> ReLU + normalize
pooled_grads = np.mean(grads, axis=(0, 1, 2))            # (2048,)
for i in range(pooled_grads.shape[-1]):
    conv_out[:, :, i] *= pooled_grads[i]
heatmap = np.mean(conv_out, axis=-1)                     # (10, 10)
heatmap = np.maximum(heatmap, 0) / (np.max(heatmap) + 1e-8)
```

- **Resultado:** Produz o mapa de calor `10×10` (Fig. 10.8) que, redimensionado e sobreposto a 40% de opacidade (Fig. 10.9), ilumina exatamente as orelhas e o rosto do filhote.

### Como Aplicar
1. Carregue o modelo classificador completo (`include_top=True`) e confirme a previsão principal na imagem alvo.
2. Divida o modelo em `last_conv_layer_model` (entradas -> última ativação convolucional) e `classifier_model` (última conv -> previsões).
3. Calcule os gradientes do canal da classe alvo em relação a `last_conv_layer_output` via autograd do backend (`GradientTape`, `.backward()` ou `jax.grad`).
4. Faça pooling espacial dos gradientes (`np.mean(grads, axis=(0, 1, 2))`), pondere cada canal, tire a média nos canais, aplique `np.maximum(heatmap, 0)` e divida por `np.max(heatmap)`.
5. Colorize com um colormap (`jet`/`turbo`), redimensione para a foto original e sobreponha com ~40% de opacidade.
- **Onde usar:** Depurar erros de classificação, auditar modelos médicos/industriais/autônomos contra vieses espúrios de fundo e localização fraca de objetos sem bounding boxes.
- **Quando NÃO usar:** Contornos exatos pixel a pixel de segmentação — a última grade convolucional é grossa (ex.: `10×10`), logo o Grad-CAM dá mapas regionais aproximados e não máscaras precisas (use redes de segmentação para máscaras!).
- **Verificação:** Rode Grad-CAM em 20 erros de validação E 20 acertos confiantes; confirme se os pontos quentes concentram-se de forma consistente no objeto alvo em vez de cantos do fundo ou artefatos.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Esquecer `np.maximum(heatmap, 0)` (recorte ReLU) — misturando evidência negativa de classes concorrentes no mapa da classe positiva.
- [Erro comum] Passar `include_top=False` ao montar o Grad-CAM (você precisa das camadas classificadoras para calcular o gradiente da classe!).
- [Erro comum] Tratar uma mancha bonita de Grad-CAM como prova formal de segurança do modelo — Grad-CAM é microscópio de depuração, não garantia estatística.

### Links
- [related] **deep-learning-python-3e/ch06**: Operacionaliza a auditoria de target leakage e viés de dados do Capítulo 6 em visão computacional expondo visualmente quando classificadores trapaceiam usando pistas do fundo.
- [related] **ai-engineering/ch03**: Combina com o fluxo de análise de erros de Chip Huyen: inspecionar mapas Grad-CAM nos principais erros mostra se o ajuste é em dados, augmentation ou arquitetura.

- **Termos de busca:** Grad-CAM, class activation map, CAM, Selvaraju 2017, block14_sepconv2_act, African elephant, idx 386, pooled_grads, jet colormap, superimposed_img, interpretability, shortcut learning, Fig 10.7, Fig 10.8, Fig 10.9

---

## Todas as 9 Figuras Inspecionadas (Redesenhos Originais)

### Fig. 10.1 (p. 357, PDF 362) — Pré-Processamento da Imagem de Teste e Extrator Multi-Saída
- **O que mostra:** Imagem inédita de gato redimensionada para (1, 180, 180, 3) e passada ao activation_model Funcional de 9 saídas capturando todas as 5 Conv2D e 4 MaxPooling2D.
- **Como ler:** Leia da esquerda para a direita do pré-processamento pelo activation_model até as 9 formas de saída descendo de (178,178,32) para (7,7,512).
- **Insight:** O acesso ao grafo da API Funcional permite capturar todo tensor intermediário em três linhas de código sem alterar nem retreinar a rede.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-01.svg

```text
cat.jpg -> (1,180,180,3) -> activation_model -> [conv2d (178x178x32) ... conv2d_4 (7x7x512)]
```

### Fig. 10.2 (p. 359, PDF 364) — Ativação de Canal Único: Camada 1 Canal 5 (6º Canal)
- **O que mostra:** Mapa de calor viridis de first_layer_activation[0, :, :, 5] disparando forte ao longo de contornos diagonais do gato e ficando roxo escuro no restante.
- **Como ler:** Pixels amarelo/verde brilhantes marcam correspondência forte do filtro; roxo escuro indica ausência daquela orientação de borda.
- **Insight:** Canais individuais da Camada 1 especializam-se em detectores simples de borda/cor orientada, embora o índice exato varie entre seeds de treino.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-02.svg

```text
first_layer_activation[0, :, :, 5] (178x178, viridis) -> Diagonal edge detector
```

### Fig. 10.3 (p. 361, PDF 366) — Ativações em Profundidade: Destilação de Informação e Esparsidade Crescente
- **O que mostra:** Comparação lado a lado das grades conv2d -> conv2d_2 -> conv2d_3 -> conv2d_4 mostrando canais vazios (esparsos) crescentes e maior abstração semântica.
- **Como ler:** Percorra da esquerda para a direita os quatro cartões de profundidade: quadros escuros vazios sobem de ~6% na Camada 1 para >70% na última camada.
- **Insight:** Uma convnet funciona como pipeline de destilação de informação: descarta aparência bruta enquanto amplia conceitos esparsos ligados à classe.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-03.svg

```text
Layer 1 (dense edges) -> Mid (textures) -> Deep (~half blank) -> Top (sparse class signal)
```

### Fig. 10.4 (p. 363, PDF 368) — Por que Humanos Não Conseguem Desenhar uma Bicicleta de Memória
- **O que mostra:** Contraste esquemático entre um desenho falho de memória (triângulos do quadro errados) e uma bicicleta real — ilustrando abstração visual humana.
- **Como ler:** Compare o rascunho vermelho de memória à esquerda com o quadro diamante verde correto + corrente traseira à direita.
- **Insight:** Como convnets profundas, a percepção visual humana descarta geometria de baixo nível depois de destilar a identidade semântica ('bicicleta').
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-04.svg

```text
[Flawed Memory Sketch] vs. [True Diamond-Frame Bicycle] -> Perceptual Information Distillation
```

### Fig. 10.5 (p. 370, PDF 375) — Visualizando um Filtro via Subida de Gradiente na Entrada
- **O que mostra:** Loop de síntese em três passos: ruído uniforme [0,4, 0,6] -> 30 passos de subida normalizada em L2 (lr=10,0) -> padronização + corte de 25px -> padrão horizontal para block3_sepconv1.
- **Como ler:** Siga as setas azuis da inicialização passando pela subida diferenciável e pós-processamento até a textura sintetizada à direita.
- **Insight:** Subida de gradiente na entrada exige chamar model(image) (não .predict) e normalizar gradientes em L2 para os padrões surgirem limpos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-05.svg

```text
Noise [0.4,0.6] -> 30x (image += 10 * normalize(dLoss/dImage)) -> Crop 150x150 -> Filter Pattern
```

### Fig. 10.6 (p. 372, PDF 377) — Complexidade do Banco de Filtros na Xception (Analogia de Fourier)
- **O que mostra:** Progressão em três níveis na Xception: block2_sepconv1 (bordas/listras direcionais) -> block4_sepconv1 (texturas/grades compostas) -> block8_sepconv1 (motivos naturais: penas, olhos, folhas).
- **Como ler:** Compare as linhas de cima para baixo conforme os padrões evoluem de linhas orientadas simples para texturas orgânicas complexas.
- **Insight:** Cada camada da convnet atua como um banco de filtros aprendido tipo Fourier decompondo entradas em bases visuais cada vez mais complexas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-06.svg

```text
block2 (edges/colors) -> block4 (grids/textures) -> block8 (feathers, eyes, leaves)
```

### Fig. 10.7 (p. 374, PDF 379) — Configuração Grad-CAM: Foto de Teste e Submodelos da Xception
- **O que mostra:** Foto de mãe e filhote de elefantes africanos (299×299×3) passando pela Xception dividida (last_conv_layer_model -> classifier_model) gerando top-3: African_elephant 87,0% (índice 386), tusker 7,7%, Indian_elephant 2,4%.
- **Como ler:** Siga entrada -> last_conv_layer_model (10×10×2048) -> classifier_model (1000 probs) -> gráfico top-3 à direita.
- **Insight:** Dividir um classificador Funcional na última camada convolucional isola o tensor exato necessário para retropropagar gradientes de importância da classe.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-07.svg

```text
elephant.jpg (299x299) -> block14_sepconv2_act (10x10x2048) -> avg_pool/predictions -> African_elephant 87% (idx 386)
```

### Fig. 10.8 (p. 383, PDF 388) — Mapa de Calor Grad-CAM Isolado (10×10)
- **O que mostra:** Grade viridis 10×10 normalizada de ativação de classe ao lado dos 4 passos exatos em NumPy: pooling de gradientes -> ponderação de canais -> média nos canais -> ReLU + normalização [0, 1].
- **Como ler:** Células amarelo/verde brilhantes nas linhas 2–4 / colunas 3–6 marcam a região espacial que mais contribuiu positivamente para African_elephant.
- **Insight:** O recorte ReLU (np.maximum(heatmap, 0)) isola a evidência positiva da classe, descartando pixels que favorecem classes rivais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-08.svg

```text
pooled_grads = mean(grads) -> conv_out *= pooled_grads -> heatmap = max(mean(conv_out), 0) / max
```

### Fig. 10.9 (p. 385, PDF 390) — Sobreposição Grad-CAM: Explicando 'Por Quê' e 'Onde' (Elefante Africano)
- **O que mostra:** Mapa de calor jet redimensionado e mesclado com 40% de opacidade sobre a foto dos elefantes africanos, iluminando as orelhas grandes e o rosto do filhote como evidência máxima.
- **Como ler:** Zonas vermelho/amarelo quentes marcam o pico de atribuição para African_elephant (especialmente as orelhas do filhote); zonas verdes/azuis contribuem pouco.
- **Insight:** O Grad-CAM responde tanto 'por quê' (orelhas grandes diferenciam elefante africano de indiano) quanto 'onde' (localização fraca sem bounding boxes).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-09.svg

```text
jet_heatmap * 0.4 + original_img -> Peak hotspot on calf's ears & head
```
