# DLWP3 Capítulo 17: Geração de imagens

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 621–662 (PDF 626–667)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch17-image-generation
- **Verificação:** 9/10 (2026-12-31) · Ledger 36/40 extracted

> **Resumo direto:** A geração de imagens aprende um espaço vetorial latente contínuo onde qualquer ponto decodifica numa imagem plausível e inédita — interpolando entre imagens de treino sem possuir um modelo físico real do mundo. Enquanto GANs caíram em desuso, **Autoencoders Variacionais (VAEs)** impõem espaços contínuos e editáveis por vetores de conceito via amostragem estocástica Normal + divergência KL, e **Modelos de Difusão** (autoencoders U-Net de remoção de ruído em laço a partir de ruído branco puro sob agenda cosseno preservadora de variância, estabilizados com `AdamW` + Polyak EMA) dominam o fotorrealismo. No Keras 3, sobrescrever `compute_loss()` mantém o treino autossupervisionado de VAEs e difusão 100% agnóstico de backend, enquanto `keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium')` entrega difusão texto-para-imagem e caminhadas suaves via `slerp` entre prompts.

## §17.1 · Espaços Latentes de Imagens, Por que GANs Cederam a VAEs e Difusão, e Implementação Agnóstica de VAE em Keras 3 (pp. 621–633)

> **Ideia simples:** Geradores de imagens mapeiam pontos de um **espaço vetorial latente** para pixels (Fig. 17.1), opcionalmente guiados por texto (Fig. 17.2) — interpolando combinações inéditas como `'um cavalo andando de bicicleta na lua'` sem possuir um modelo físico real (dedos extras, pedalada incoerente!). A 3ª edição dispensa GANs em favor de **VAEs** e **Difusão**. Diferente de autoencoders clássicos (código fixo descontínuo, Fig. 17.3), um **VAE** codifica cada imagem numa distribuição `(z_mean, z_log_var)`, amostra `z = z_mean + exp(0.5 * z_log_var) * epsilon` e treina com **Perda de Reconstrução + Divergência KL** via **`compute_loss()`** agnóstico de backend — gerando um plano 2D contínuo no MNIST onde dígitos se transformam suavemente numa grade 30×30 (Fig. 17.4)!

Sec. 17.1 e 17.1.1 — Espaços Latentes, Texto-para-Imagem e Limite Físico (pp. 621–623, Figs. 17.1–17.2): Toda geração profunda de imagens aprende um **espaço vetorial latente** + **gerador/decoder** que mapeia pontos para imagens inéditas intermediárias (Fig. 17.1), ou guiadas por texto (Fig. 17.2). Limite crucial (p. 623): o espaço latente não codifica física real — surgem mãos com dedos extras e cavalos pedalando de modo impossível! A 3ª edição abandona GANs (substituídas por difusão) e foca em **VAEs** e **Modelos de Difusão**.

Sec. 17.1.2 — Autoencoders Clássicos vs. Variacionais (pp. 623–625, Fig. 17.3): Co-descobertos por **Kingma & Welling (2013)** e **Rezende et al. (2014)**, VAEs unem deep learning e inferência Bayesiana. Autoencoders clássicos mapeiam `x -> código fixo -> x'` (descontínuo); um **VAE** codifica `x` nos parâmetros **`(z_mean, z_log_var)`** de uma Normal e amostra **`z = z_mean + exp(0.5 * z_log_var) * epsilon`**. Essa estocasticidade força toda vizinhança a decodificar numa imagem válida -> **variedade contínua** ideal para edição via vetores de conceito. Treinado com **Perda de Reconstrução + Divergência KL** (puxando para `N(0,1)`).

Sec. 17.1.3 — Implementação Agnóstica de Backend do VAE em Keras 3 no MNIST (pp. 625–633, Listings 17.1–17.6, Fig. 17.4): **Encoder (`69.076` parâmetros):** convoluções com `strides=2` em vez de `MaxPooling2D` (para preservar localização espacial na reconstrução!). **`Sampler`:** instancia `keras.random.SeedGenerator()` no `__init__()` e calcula `z_mean + ops.exp(0.5 * z_log_var) * epsilon`. **Decoder (`65.089` parâmetros):** `Dense(7*7*64)` + duas `Conv2DTranspose(strides=2)` + `Conv2D(1, sigmoid)`. **Novidade da 3ª Edição (`compute_loss()`, Listing 17.4):** em vez de `train_step()` preso ao `GradientTape` do TF ou `loss.backward()` do PyTorch, sobrescrever **`compute_loss(self, x, y, y_pred, ...)`** soma `binary_crossentropy` nos eixos `(1, 2)` + divergência KL mantendo o código **100% agnóstico de backend**! Treinando nos **70.000** dígitos do MNIST (`train + test`, sem alvos `y` nem `loss=` no `compile`, 30 épocas, `batch_size=128`), decodificar uma grade **`30 × 30` (900 dígitos)** em `[-1, 1]²` (Fig. 17.4) exibe transições totalmente suaves entre dígitos!

### Princípio: Imponha Continuidade Latente via Regularização Estocástica KL e Sobrescreva `compute_loss()` para Autossupervisão Multi-Backend
- **Regra:** Use convoluções com stride (nunca max pooling) em autoencoders de imagem, amostre via `z_mean + exp(0.5 * z_log_var) * epsilon` com `SeedGenerator` e implemente perdas autossupervisionadas em `compute_loss()` em vez de `train_step()` preso a um backend.
- **Por que vale:** Strides preservam geometria espacial, amostragem estocástica + KL eliminam buracos no espaço latente e `compute_loss()` roda sem alterações em TensorFlow, JAX e PyTorch.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica amostragem latente e texto-para-imagem (Figs. 17.1–17.2) e a ausência de modelo físico; dispensa GANs na 3ª edição; contrasta autoencoders clássicos (Fig. 17.3) com VAEs (Kingma & Welling 2013, Rezende et al. 2014); constrói um VAE 2D no MNIST (encoder strided de `69.076` params, `Sampler` com `SeedGenerator` e `exp(0.5 * z_log_var)`, decoder `Conv2DTranspose` de `65.089` params, `compute_loss()` agnóstico somando BCE em `axis=(1,2)` + KL); treina em 70.000 dígitos por 30 épocas (`batch_size=128`); e decodifica grade 30×30 (Fig. 17.4, pp. 621–633, Listings 17.1–17.6).

**Inferência:**
- Quatro detalhes editoriais da MEAP V03 detectados visualmente: (1) p. 624 traz o placeholder AsciiDoc `FIGUER: ... image::vae.png[image]` e vários `see figure TODO`; (2) a prosa das pp. 624–625 escreve `exp(z_log_variance)` sem `0.5 *` (o Listing 17.2 na p. 628 usa corretamente `ops.exp(0.5 * z_log_var)`, pois `desvio = sqrt(var)`); (3) p. 626 cita segmentação no 'chapter 9' (é Cap. 11 na 3ª ed.!) e p. 632 cita 'figure 12.18' (numeração da 2ª ed. para Fig. 17.4!); (4) no Listing 17.4, ao escalar `latent_dim` bem acima de 2, somar `kl_loss` em `axis=1` antes da média preserva a escala exata do ELBO.

*O exemplo trabalhado reproduz diretamente os Listings 17.2 e 17.4 das págs. PDF 633, 635–636.*

### Exemplo Prático (Criado): `Sampler` e `VAE.compute_loss()` Agnósticos de Backend em Keras 3 (Listings 17.2 e 17.4)
- **Cenário:** Treinar um VAE 2D autossupervisionado no MNIST sem alterações entre TensorFlow, JAX e PyTorch, sem código de gradiente específico de backend.
- **Implementação:** Use `keras.random.SeedGenerator()` em `Sampler.call()` com `ops.exp(0.5 * z_log_var)`, sobrescreva `VAE.compute_loss()` retornando `reconstruction_loss + ops.mean(kl_loss)` e chame `vae.fit(mnist_digits)` sem alvos.

```text
from keras import layers, ops

class Sampler(keras.Layer):
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.seed_generator = keras.random.SeedGenerator()
        self.built = True
    def call(self, z_mean, z_log_var):
        eps = keras.random.normal(ops.shape(z_mean), seed=self.seed_generator)
        return z_mean + ops.exp(0.5 * z_log_var) * eps

class VAE(keras.Model):
    def __init__(self, encoder, decoder, **kwargs):
        super().__init__(**kwargs)
        self.encoder, self.decoder, self.sampler = encoder, decoder, Sampler()
        self.reconstruction_loss_tracker = keras.metrics.Mean(name="reconstruction_loss")
        self.kl_loss_tracker = keras.metrics.Mean(name="kl_loss")
    def call(self, inputs):
        return self.encoder(inputs)
    def compute_loss(self, x, y, y_pred, sample_weight=None, training=True):
        z_mean, z_log_var = y_pred
        reconstruction = self.decoder(self.sampler(z_mean, z_log_var))
        rec_loss = ops.mean(ops.sum(keras.losses.binary_crossentropy(x, reconstruction), axis=(1, 2)))
        kl_loss = -0.5 * (1 + z_log_var - ops.square(z_mean) - ops.exp(z_log_var))
        self.reconstruction_loss_tracker.update_state(rec_loss)
        self.kl_loss_tracker.update_state(kl_loss)
        return rec_loss + ops.mean(kl_loss)
```

- **Resultado:** Roda de forma idêntica em TF, JAX e PyTorch (`vae.compile(optimizer=Adam())`, `vae.fit(mnist_digits, epochs=30, batch_size=128)`) gerando uma variedade 30×30 totalmente suave.

### Como Aplicar
1. Use `Conv2D` com `strides=2` no encoder e `Conv2DTranspose` no decoder (sem `MaxPooling2D`).
2. Instancie `keras.random.SeedGenerator()` no `__init__()` para qualquer camada estocástica usando `keras.random` em `call()`.
3. Sobrescreva `compute_loss(x, y, y_pred, ...)` em vez de `train_step()` sempre que não precisar manipular gradientes manualmente.
4. Não passe `loss=` no `compile()` e passe apenas `x` (sem `y`) no `fit()`.
- **Onde usar:** Espaços latentes interpretáveis, edição via vetores de conceito, reconstrução/anomalias e compressores latentes (inclusive dentro do próprio Stable Diffusion!).
- **Quando NÃO usar:** Geração fotorrealista isolada em alta resolução — VAEs tendem a gerar imagens levemente borradas; use modelos de difusão (Sec. 17.2–17.7).
- **Verificação:** Verifique se `reconstruction_loss` e `kl_loss` permanecem equilibradas (sem colapso de posterior para 0 nem explosão) e plote uma grade 2D para confirmar transições suaves.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Esquecer o fator `0.5 *` em `ops.exp(0.5 * z_log_var)` — amostrando com variância em vez de desvio-padrão e desestabilizando o treino.
- [Erro comum] Escrever `train_step()` com `GradientTape` preso ao TF quando `compute_loss()` resolve o mesmo laço portavelmente em TF, JAX e PyTorch.
- [Erro comum] Chamar `keras.random.normal(...)` dentro de `call()` sem `keras.random.SeedGenerator()` — quebrando a compatibilidade com RNG stateless do JAX.

### Links
- [undefined] **undefined/undefined**: Estende o fluxo de subclassificação de `Model` do Capítulo 7 com `compute_loss()` agnóstico de backend do Keras 3 como alternativa mais limpa a `train_step()`.
- [undefined] **undefined/undefined**: Reaplica a regra de segmentação do Capítulo 11 de usar convoluções com stride em vez de max pooling sempre que a geometria espacial precisa ser reconstruída.

- **Termos de busca:** image generation, latent space sampling, text-to-image, skip GANs 3rd edition, Variational Autoencoder VAE, Kingma Welling 2013, Rezende 2014, z_mean z_log_var, SeedGenerator, exp(0.5 * z_log_var), strided Conv2D vs MaxPooling, compute_loss backend agnostic, KL divergence, 69076 encoder 65089 decoder, 30x30 MNIST latent grid, geração de imagens, autoencoder variacional

---

## §17.2–17.6 · Difusão Reversa do Zero: U-Net Preditor de Máscara de Ruído, Agenda Cosseno, `AdamW` + Polyak EMA e Oxford Flowers (pp. 633–646)

> **Ideia simples:** Autoencoders brilham em **remoção de ruído** (incluindo super-resolução de celulares — que alucina crateras nítidas num borrão impresso da Lua, logo nunca use para perícia! Fig. 17.5). Repita pequenos passos de remoção de ruído num laço partindo de **ruído branco Gaussiano puro (`t = 1,0 -> 0,0`, Fig. 17.6)** e nasce o **Modelo de Difusão Reversa**! Chollet constrói um do zero em **8.189 imagens de Oxford Flowers** (`128×128`, `crop_to_aspect_ratio=True`, Fig. 17.7): uma **U-Net** residual prevendo a **máscara de ruído** sob uma **agenda cosseno preservadora de variância (`noise² + signal² == 1`, Fig. 17.8)**, treinada com MAE em `compute_loss()`, **`AdamW` + `InverseTimeDecay` + Polyak EMA (`use_ema=True`, sobrescrita a cada 100 lotes)** e monitorada por um `VisualizationCallback` 3×6 — florescendo em 100 épocas (~90 min numa T4 gratuita, Fig. 17.9)!

Sec. 17.2 — Da Alucinação em Super-Resolução à Difusão Reversa (pp. 633–635, Figs. 17.5–17.6): Autoencoders de remoção de ruído movem a super-resolução de celulares (Fig. 17.5), NÃO recuperando detalhes mágicos estilo *Blade Runner*, mas alucinando detalhes plausíveis (fotografar um borrão impresso da Lua gera crateras nítidas inventadas!). Aplicar esse motor iterativamente sobre **ruído branco puro** origina a **difusão reversa** (Fig. 17.6; analogia da estátua no bloco de pedra de Michelangelo).

Sec. 17.2.1 e 17.2.2 — Oxford Flowers 102 e U-Net Preditor de Ruído (pp. 635–639, Fig. 17.7): `102flowers.tgz` (**`8.189` imagens**, `102` espécies), `labels=None`, `(128, 128)`, **`crop_to_aspect_ratio=True`** (sem distorcer proporções!), `rebatch(32, drop_remainder=True)`. U-Net (`widths=[32, 64, 96, 128]`, `block_depth=2`): recebe `[noisy_images, noise_rates]`, usa blocos residuais com `BatchNormalization(center=False, scale=False)` + `swish`, `AveragePooling2D(2)` na descida, `UpSampling2D(bilinear)` + `Concatenate` na subida e saída **`Conv2D(3, 1, kernel_initializer='zeros')`** prevendo **`pred_noise_masks`** (zero-init assume 'sem ruído' antes do treino!).

Sec. 17.2.3 — Tempo de Difusão e Agenda Cosseno (pp. 639–640, Listing 17.7, Fig. 17.8): Tempo contínuo `t` vai de **`1,0` (ruído puro)** a **`0,0` (sinal limpo)**. `diffusion_schedule()` interpola ângulos de `arccos(0.95)` até `arccos(0.02)`, retornando `signal_rates = cos` e `noise_rates = sin` — preservando **`noise_rates ** 2 + signal_rates ** 2 == 1`**!

Sec. 17.3–17.6 — Treino (`compute_loss`), Geração Reversa e Polyak EMA (pp. 640–646, Fig. 17.9): Adapta `Normalization()` no dataset (`mean=0, var=1` igual ao ruído `N(0,1)`!). No treino, sorteia `noise_masks` e `t ~ U(0,1)`, mistura `noisy = signal*img + noise*eps`, prevê `pred_noise_masks` e minimiza **MAE** via `compute_loss()`. Na geração (`20` passos), parte de ruído puro e recombina `next_signal * pred_img + next_noise * pred_eps` passo a passo, desnormalizando para `[0, 255]`. Treino com **`AdamW`**, **`InverseTimeDecay(1e-3, 1000, 0.1)`** e **Polyak EMA (`use_ema=True, ema_overwrite_frequency=100`)** por `100` épocas (~90 min numa T4 gratuita; dica Colab: 5 chamadas de 20 épocas para não estourar o buffer de saída!).

Tamanho Fixo de Lote via `.rebatch(batch_size, drop_remainder=True)` (p. 636, nota #3): Descartar o último lote irregular garante que **todos os lotes tenham exatamente o mesmo tamanho (`32`)**, simplificando a amostragem de ruído e a compilação do grafo.

### Princípio: Preveja Máscaras de Ruído Sob Agenda Cosseno Preservadora de Variância e Estabilize Difusão com Polyak EMA
- **Regra:** Normalize imagens para média 0 / variância 1 igual ao ruído `N(0,1)`, preserve `signal² + noise² == 1`, inicialize a conv final da U-Net com zeros, treine com MAE nas máscaras de ruído e ative `AdamW(..., use_ema=True)` + callbacks visuais.
- **Por que vale:** Escalas casadas e mistura de variância unitária mantêm ativações estáveis em todo `t in [0, 1]`, enquanto Polyak EMA suaviza oscilações de peso em lotes de tempo aleatório.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica alucinações de super-resolução (Blade Runner e foto da Lua borrada, Fig. 17.5) e difusão reversa iterativa (Fig. 17.6, citação de Michelangelo); carrega Oxford Flowers 102 (`8.189` imagens, `crop_to_aspect_ratio=True`, `128×128`, Fig. 17.7); constrói U-Net residual Swish (`widths=[32,64,96,128]`, `block_depth=2`, `AveragePooling2D`, `UpSampling2D` bilinear, saída zero-init); define agenda cosseno (`0,02..0,95`, `noise² + signal² == 1`, Listing 17.7, Fig. 17.8); implementa `DiffusionModel` com `Normalization`, MAE em `compute_loss()`, `denoise()` e `generate()`; e treina 100 épocas (~90 min em T4) com `AdamW(InverseTimeDecay, use_ema=True, ema_overwrite_frequency=100)` + `VisualizationCallback` (Fig. 17.9, pp. 633–646).

**Inferência:**
- Três detalhes da MEAP V03 detectados visualmente: (1) p. 640 sob `17.3` mantém a nota de rascunho `'explain normalization random diffusion times...'`; (2) p. 645 usa `ModelCheckpoint(save_best_only=True)` sem `monitor='loss'` apesar de não passar `validation_data` ao `fit()`; (3) o passo determinístico de `generate()` (sem reinjetar ruído novo) corresponde matematicamente ao **DDIM** (Song et al. 2020), razão pela qual gera flores nítidas em apenas **20 passos** em vez de 1.000 passos DDPM! Também vale trocar o `batch_size` global em `call()` por `ops.shape(images)[0]`.

*O exemplo trabalhado reproduz o Listing 17.7 e os métodos `denoise()`, `call()`, `compute_loss()` e `generate()` das págs. PDF 644–648.*

### Exemplo Prático (Criado): Agenda Cosseno, Treino MAE de Máscara de Ruído e Amostragem Reversa em 20 Passos (Listing 17.7 e Sec. 17.3–17.4)
- **Cenário:** Treinar um modelo de difusão reversa autossupervisionado em flores 128×128 do Oxford Flowers e gerar novas flores a partir de ruído Gaussiano puro em 20 passos.
- **Implementação:** Calcule `(noise_rates, signal_rates)` via `arccos`, misture imagens normalizadas com ruído `N(0,1)` em `t` aleatório, minimize MAE em `pred_noise_masks` via `compute_loss()` e caminhe `t` de `1 -> 0` em `generate()`.

```text
def diffusion_schedule(diffusion_times, min_signal_rate=0.02, max_signal_rate=0.95):
    start_angle = ops.cast(ops.arccos(max_signal_rate), "float32")
    end_angle   = ops.cast(ops.arccos(min_signal_rate), "float32")
    angles = start_angle + diffusion_times * (end_angle - start_angle)
    return ops.sin(angles), ops.cos(angles)  # noise_rates, signal_rates (sin^2 + cos^2 == 1)

# Inside DiffusionModel (Sec. 17.3-17.4):
def denoise(self, noisy_images, noise_rates, signal_rates):
    pred_noise = self.denoising_model([noisy_images, noise_rates])
    pred_images = (noisy_images - noise_rates * pred_noise) / signal_rates
    return pred_images, pred_noise

def generate(self, num_images, diffusion_steps=20):
    noisy = keras.random.normal((num_images, self.image_size, self.image_size, 3), seed=self.seed_generator)
    step_size = 1.0 / diffusion_steps
    for step in range(diffusion_steps):
        t = ops.ones((num_images, 1, 1, 1)) - step * step_size
        nr, sr = diffusion_schedule(t)
        pred_imgs, pred_noise = self.denoise(noisy, nr, sr)
        next_nr, next_sr = diffusion_schedule(t - step_size)
        noisy = next_sr * pred_imgs + next_nr * pred_noise
    return ops.clip(self.normalizer.mean + pred_imgs * self.normalizer.variance ** 0.5, 0.0, 255.0)
```

- **Resultado:** Com `AdamW(InverseTimeDecay, use_ema=True, ema_overwrite_frequency=100)`, 100 épocas (~90 min em T4) produzem flores nítidas e variadas a partir de ruído puro em apenas 20 passos.

### Como Aplicar
1. Use `crop_to_aspect_ratio=True` e `model.normalizer.adapt(dataset)` antes de treinar.
2. Inicialize a `Conv2D(3, 1, kernel_initializer='zeros')` de saída da U-Net com zeros e condicione toda chamada em `noise_rates`.
3. Ative `AdamW(..., use_ema=True, ema_overwrite_frequency=100)` com decaimento de LR (`InverseTimeDecay`).
4. Anexe um `VisualizationCallback` plotando grades a cada época (e use `monitor='loss'` no `ModelCheckpoint` se não houver conjunto de validação).
- **Onde usar:** Aprender difusão a partir dos primeiros princípios, geração não condicionada de nicho e síntese científica/médica sob medida.
- **Quando NÃO usar:** Geração texto-para-imagem geral (use Stable Diffusion 3 pré-treinado na Sec. 17.7!) ou uso forense onde pixels alucinados destroem evidência.
- **Verificação:** Confirme `noise_rates**2 + signal_rates**2 == 1,0` em `[0, 1]`, valide que `normalizer` foi adaptado antes do `fit()` e acompanhe a nitidez das pétalas nas grades do callback.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Esquecer `model.normalizer.adapt(dataset)` — deixando pixels em `[0, 255]` descasados em 255× do ruído Gaussiano `N(0,1)`!
- [Erro comum] Confiar só no MAE escalar do ruído para julgar qualidade visual — o MAE estabiliza muito antes da estética terminar de melhorar.
- [Erro comum] Usar super-resolução por IA em perícias forenses ou diagnósticos médicos onde detalhes alucinados parecem reais mas nunca existiram.

### Links
- [undefined] **undefined/undefined**: Reutiliza a arquitetura U-Net com conexões de salto do Capítulo 11 para predição densa de máscaras de ruído pixel a pixel.

- **Termos de busca:** diffusion models, reverse diffusion, super-resolution Blade Runner moon craters, Oxford Flowers 102 8189 images, crop_to_aspect_ratio, U-Net noise mask denoiser, Swish residual block, zero kernel_initializer, cosine diffusion schedule noise^2 + signal^2 = 1, DiffusionModel compute_loss MAE, DDIM 20 steps, AdamW InverseTimeDecay Polyak EMA use_ema, VisualizationCallback, modelos de difusão, agenda cosseno

---

## §17.7–17.8 · Stable Diffusion 3 Pré-treinado (`keras_hub.models.TextToImage`), JAX `StatelessScope`, Morphing via SLERP e Grades de 4 Pontas (pp. 646–662)

> **Ideia simples:** Conectar um encoder de texto (como BERT/CLIP) a um modelo de difusão gera modelos **texto-para-imagem** — acessíveis em duas linhas com `keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium', dtype='float16')` (compilação automática, prompts em lote, `num_steps` e `guidance_scale`, Figs. 17.10–17.11). Para provar a continuidade da variedade, Chollet caminha no espaço latente de texto do SD3 usando **interpolação linear esférica (`slerp`)** com **latentes de ruído fixos (`seed=42`, forma `(1, H//8, W//8, 16)`)** e `@jax.jit` + `keras.StatelessScope`: transformando uma borboleta mecânica vitoriana numa borboleta bioluminescente em 64 quadros e montando uma **grade 8×8 de 4 pontas** entre concha, xícara, orquídea e tsuru de origami (Fig. 17.12)!

Sec. 17.7 e 17.7.1 — Condicionamento por Texto e `TextToImage` no KerasHub (pp. 646–650, Figs. 17.10–17.11): Carrega-se **`keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium', image_shape=(512,512,3), dtype='float16')`**. Cinco recursos: (1) pipeline ponta a ponta; (2) compilação automática na 1ª chamada `.generate()` (mais rápida nas seguintes); (3) suporte a lista de prompts em lote (Figs. 17.10–17.11); (4) **`dtype='float16'`** reduzindo bastante VRAM e latência; (5) controles **`num_steps`** (`25–28`, velocidade vs. nitidez) e **`guidance_scale`** (`7,0–7,5`, criatividade vs. fidelidade ao prompt).

Sec. 17.7.2 — Caminhada Latente, JAX `StatelessScope`, `slerp` e Grade 8×8 de 4 Pontas (pp. 651–662, Fig. 17.12): Acessa-se `Backbone` (`encode_text_step`, `denoise_step`, `decode_step`) e o preprocessador. Para compilar em JAX com `@jax.jit`, envolve-se a chamada com **`with keras.StatelessScope(state_mapping=mapping):`** e `ops.fori_loop(0, num_steps, ...)`. **Por que `slerp` (Interpolação Linear Esférica, p. 655) vence interpolação linear:** embeddings em alta dimensão moram próximos à superfície de uma hiperesfera; `slerp` percorre o arco esférico em `float32` (caindo para `lerp` se `|dot| > 0,9995`), evitando artefatos. **Segredo para morphing coerente:** fixar o ruído latente inicial **`(1, H//8, W//8, 16)` com `seed=42`** em todos os quadros trava a câmera e composição enquanto o estilo muda (borboleta mecânica -> bioluminescente em 64 quadros)! Estendendo para **4 prompts** (concha, xícara, orquídea, origami), interpola-se `1↔2`, `3↔4` e entre ambos gerando a **grade 8×8** (Fig. 17.12)!

Condicionamento por Texto no Treino vs. Geração (p. 646) e `preprocessor.generate_preprocess` (p. 653): Para dotar um modelo de difusão de compreensão textual, acopla-se um encoder de texto como **BERT ou CLIP**. No **tempo de treino**, o modelo recebe pares `(imagem, descrição textual)`; o encoder gera embeddings contextualizados **combinados com as representações visuais em vários estágios do processo de difusão**, ensinando o denoiser a usar features de texto e imagem em conjunto. No **tempo de geração**, parte-se de ruído puro + prompt textual e o denoising iterativo alucina características visuais associadas ao prompt. No código de caminhada latente do SD3 (p. 653), o prompt é tokenizado com `token_ids = preprocessor.generate_preprocess([prompt])` junto ao prompt negativo vazio `negative_token_ids = preprocessor.generate_preprocess([''])` antes de `backbone.encode_text_step(token_ids, negative_token_ids)`.

### Princípio: Rode Difusão Pré-treinada em `float16`, Fixe a Semente de Ruído para Coerência e Caminhe em Latentes com `slerp`
- **Regra:** Use `TextToImage.from_preset(..., dtype='float16')`, ajuste `num_steps` e `guidance_scale` explicitamente e, ao interpolar embeddings de alta dimensão, calcule `slerp` em `float32` mantendo fixo o tensor latente de ruído inicial.
- **Por que vale:** Meia precisão reduz pela metade a VRAM e acelera a GPU; fixar o ruído isola semântica do prompt de mudanças aleatórias de cena; e arcos esféricos preservam a norma no espaço de alta dimensão.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica difusão condicionada a texto (BERT/CLIP) e carrega `stable_diffusion_3_medium` via `keras_hub.models.TextToImage` (`float16`, prompts em lote, `num_steps=25–28`, `guidance_scale=7,0–7,5`, Figs. 17.10–17.11); demonstra `Backbone` (`encode_text_step`, `denoise_step`, `decode_step`) com `@jax.jit` + `keras.StatelessScope` + `ops.fori_loop`; implementa `slerp` em `float32` (`dot_threshold=0,9995`) com latentes fixos `seed=42` `(1, H//8, W//8, 16)`; executa morphing de borboletas em 64 quadros e grade 8×8 de 4 pontas (Fig. 17.12); e encerra o Cap. 17 (pp. 646–662).

**Inferência:**
- Dois resquícios editoriais da MEAP V03 detectados visualmente: (1) p. 647 passa `height=1024, width=1024` a `from_preset`, enquanto pp. 648 e 652 passam `image_shape=(512, 512, 3)`; (2) pp. 655–657 dizem 'dog' vira 'cat' e salvam `dog_to_cat_64.gif`, mas os prompts no código são borboletas vitoriana e bioluminescente! Note também que o latente `(H//8, W//8, 16)` do SD3 usa um **VAE de 16 canais** internamente — unindo VAEs (Sec. 17.1) e difusão (Sec. 17.2) na difusão latente moderna!

*O exemplo trabalhado sintetiza a chamada em lote de `TextToImage` e a função `slerp()` das págs. PDF 653, 660.*

### Exemplo Prático (Criado): Stable Diffusion 3 `TextToImage` em `float16` e Interpolação Latente `slerp()` (pp. 648, 655)
- **Cenário:** Gerar imagens fotorrealistas e ilustrações a partir de prompts em `float16`, e calcular interpolações esféricas suaves entre embeddings de alta dimensão.
- **Implementação:** Carregue `stable_diffusion_3_medium` em `float16`, chame `model.generate(prompts, num_steps=25, guidance_scale=7.5)` e use `slerp()` em `float32` para transições suaves entre prompts.

```text
import keras_hub
from keras import ops

model = keras_hub.models.TextToImage.from_preset(
    "stable_diffusion_3_medium", image_shape=(512, 512, 3), dtype="float16"
)
images = model.generate(
    ["A photograph of a cat wearing a top hat, photorealistic",
     "A neon sci-fi skyline at night, illustration"],
    num_steps=25, guidance_scale=7.5,
)

def slerp(v1, v2, num, dot_threshold=0.9995):
    ori_dtype = v1.dtype
    v1, v2 = ops.cast(v1, "float32"), ops.cast(v2, "float32")
    dot = ops.sum(v1 * v2 / (ops.linalg.norm(ops.ravel(v1)) * ops.linalg.norm(ops.ravel(v2))))
    def interp(t):
        if ops.abs(dot) > dot_threshold:
            return (1 - t) * v1 + t * v2
        theta_0 = ops.arccos(dot)
        return (ops.sin(theta_0 * (1 - t)) * v1 + ops.sin(theta_0 * t) * v2) / ops.sin(theta_0)
    return ops.cast(ops.stack([interp(t) for t in ops.linspace(0, 1, num)], axis=0), ori_dtype)
```

- **Resultado:** Compila uma vez na primeira chamada `.generate()`, roda rápido em `float16` e gera morphs de 64 quadros e grades 8×8 sem artefatos quando combinado com latentes fixos (`seed=42`).

### Como Aplicar
1. Carregue `keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium', dtype='float16')` em GPUs com suporte a meia precisão.
2. Passe prompts em lote e ajuste `num_steps` (`25–28`) e `guidance_scale` (`7,0–7,5`).
3. Para caminhadas latentes, trave o ruído inicial `(1, H//8, W//8, 16)` com semente fixa e interpole `positive_embeddings` e `positive_pooled_embeddings` via `slerp` em `float32`.
4. No JAX, envolva laços de baixo nível em `@jax.jit` + `keras.StatelessScope(state_mapping=...)` para geração rápida em lote.
- **Onde usar:** Ideação criativa, prototipagem visual, geração de ativos sintéticos e animações de morphing suave.
- **Quando NÃO usar:** Tarefas que exigem precisão física garantida, diagramas/tipografia exatos ou fidelidade forense determinística.
- **Verificação:** Confirme que `dtype='float16'` cabe na VRAM, cronometre a 2ª chamada `.generate()` (pós-compilação) e garanta que `slerp` trata vetores quase colineares (`|dot| > 0,9995`) sem `NaN` no `arccos`.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Rodar `slerp` direto em `float16` sem converter para `float32` — provocando perda de precisão ou `NaN` perto de `arccos(1,0)`.
- [Erro comum] Resortear o ruído latente a cada quadro de uma interpolação de prompt — gerando quadros saltando aleatoriamente em vez de morphing suave.
- [Erro comum] Medir a latência de `TextToImage.generate()` só na 1ª chamada — confundindo compilação única de grafo com latência de inferência.

### Links
- [undefined] **undefined/undefined**: Completa o arco de foundation models do Capítulo 16 mostrando modelos de difusão ao lado de LLMs como modelos autossupervisionados no KerasHub.
- [undefined] **undefined/undefined**: Introduz a aceleração em meia precisão `dtype='float16'` que o Capítulo 18 sistematiza em fluxos completos de mixed-precision, float8 e quantização.

- **Termos de busca:** Stable Diffusion 3, stable_diffusion_3_medium, keras_hub TextToImage, float16 VRAM, num_steps 25 28, guidance_scale 7.0 7.5, latent space walking, slerp spherical linear interpolation, dot_threshold 0.9995, keras.StatelessScope jax.jit, ops.fori_loop, fixed noise latents seed=42, 4-way interpolation 8x8 grid, difusão latente, interpolação esférica

---

## Todas as 12 Figuras Inspecionadas (Redesenhos Originais)

### Figure 17.1 (p. 622, PDF 627) — Amostragem de Novas Imagens de um Espaço Vetorial Latente
- **O que mostra:** Um ponto latente `z` amostrado de uma variedade latente contínua passando pelo Decoder/Gerador até uma imagem inédita.
- **Como ler:** Siga da esquerda para a direita do ponto vermelho na variedade -> vetor `z` -> Decoder -> imagem gerada.
- **Insight:** Modelos generativos convertem pontos arbitrários de um espaço vetorial compacto em imagens intermediárias inéditas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-01.svg

```text
[Latent Image Space (z)] -> [Vector z] -> [Decoder / Generator] -> [Novel Generated Image]
```

### Figure 17.2 (p. 622, PDF 627) — Geração de Imagens Guiada por Linguagem (Texto-para-Imagem)
- **O que mostra:** Prompt `'Horse riding bike on the moon'` codificado por um Text Encoder num espaço latente compartilhado texto/imagem e decodificado em imagem.
- **Como ler:** Siga o prompt por Text Encoder -> ponto latente compartilhado -> Image Decoder -> cena gerada.
- **Insight:** Condicionamento por texto compõe conceitos visuais inéditos, mas sem compreensão física real (pedalar, gravidade, dedos).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-02.svg

```text
Text Prompt -> [Text Encoder] -> [Shared Text/Image Latent] -> [Image Decoder] -> Generated Image
```

### Figure 17.3 (p. 624, PDF 629) — Autoencoder Clássico vs. Autoencoder Variacional (VAE)
- **O que mostra:** Topo: Autoencoder clássico comprimindo `x -> código fixo -> x'`. Base: VAE mapeando `x -> (z_mean, z_log_var) -> Sampler estocástico + regularização KL -> Decoder -> x'`.
- **Como ler:** Compare o gargalo fixo âmbar no topo com a bifurcação `(z_mean, z_log_var)` + `Sampler` + KL na parte inferior.
- **Insight:** Amostragem estocástica em `(z_mean, z_log_var)` mais divergência KL força o espaço latente do VAE a ser contínuo e bem estruturado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-03.svg

```text
AE:  x -> Encoder -> fixed z -> Decoder -> x'
VAE: x -> Encoder -> (z_mean, z_log_var) -> z = mean + exp(0.5*lv)*eps (+ KL) -> Decoder -> x'
```

### Figure 17.4 (p. 633, PDF 638) — Espaço Latente 2D Contínuo do MNIST Decodificado pelo VAE
- **O que mostra:** Mapa esquemático da grade 30×30 em `[-1, 1]²` mostrando transições contínuas (`9 -> 8 -> 3 -> 2 -> 6 -> 0`) ao lado do resumo exato de Encoder (`69.076`) e Decoder (`65.089`).
- **Como ler:** Percorra horizontal (`z[0]`) ou verticalmente (`z[1]`) pelas regiões coloridas para ver o morphing contínuo sem buracos mortos.
- **Insight:** Direções específicas no espaço latente de um VAE codificam fatores semânticos contínuos, permitindo edição direta por vetores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-04.svg

```text
z[1]^ [9 9 8 8] -> [8 3 5 6] -> [2 6 0 0] -> z[0]  (smooth 30x30 manifold, 70k MNIST digits, 30 epochs)
```

### Figure 17.5 (p. 634, PDF 639) — Autoencoders de Remoção de Ruído, Super-Resolução e Alerta Forense
- **O que mostra:** Entrada ruidosa/baixa resolução passando por um modelo de super-resolução até saída nítida, destacando o alerta de alucinação de crateras lunares.
- **Como ler:** Leia da esquerda para a direita observando o alerta à direita sobre alucinação educada vs. recuperação real de pixels.
- **Insight:** Super-resolução alucina detalhes plausíveis do pré-treino — ótimo para fotografia e difusão, mas inválido para perícia forense.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-05.svg

```text
[Noisy Low-Res] -> [Denoising Super-Res AE] -> [Crisp Output (Hallucinated Priors — NOT forensic!)]
```

### Figure 17.6 (p. 634, PDF 639) — Difusão Reversa: Esculpindo Ruído Puro em uma Imagem
- **O que mostra:** Linha do tempo de 5 estágios (`t = 1,0 -> 0,0`) mostrando a Taxa de Ruído (`sin`) encolhendo enquanto a Taxa de Sinal (`cos`) cresce até uma imagem limpa.
- **Como ler:** Compare as barras vermelha (ruído) e verde (sinal) dentro de cada estágio da esquerda (`t=1,0`) para a direita (`t=0,0`).
- **Insight:** Aplicar iterativamente uma única rede de remoção de ruído em laço transforma ruído branco puro em imagens de alta fidelidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-06.svg

```text
[t=1.0 Pure Noise] -> [t=0.75] -> [t=0.50] -> [t=0.25] -> [t=0.0 Clean Image]
```

### Figure 17.7 (p. 637, PDF 642) — Preparo do Oxford Flowers 102 e U-Net Residual Preditor de Ruído
- **O que mostra:** Esquerda: preparo do Oxford Flowers 102 (`8.189` imagens, `crop_to_aspect_ratio=True`, `Normalization`). Direita: U-Net residual (`widths=[32,64,96,128]`, Swish, AvgPool, UpSample bilinear + saltos, saída zero-init).
- **Como ler:** Siga `noisy_images + noise_rate` descendo pelo encoder, passando pelo gargalo 128 e subindo com conexões de salto até `pred_noise_masks`.
- **Insight:** Condicionar uma U-Net residual inicializada com zeros em `noise_rates` permite que uma única rede remova ruído em qualquer nível `t`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-07.svg

```text
noisy_img + noise_rate -> Down(32,64,96) ==skips==> Up(96,64,32) -> Conv1x1(init=zeros) -> pred_noise_mask
                                  \-> Bottleneck(128) -/
```

### Figure 17.8 (p. 640, PDF 645) — Agenda Cosseno de Difusão: Taxa de Sinal vs. Taxa de Ruído
- **O que mostra:** Curvas exatas de `noise_rates = sin(theta)` (azul, `0,31 -> 0,9998`) e `signal_rates = cos(theta)` (âmbar, `0,95 -> 0,02`) em `t in [0, 1]`, junto à lei `noise² + signal² == 1`.
- **Como ler:** Leia da esquerda para a direita (`t=0 -> 1`) para adição de ruído e da direita para a esquerda (`t=1 -> 0`) para geração reversa.
- **Insight:** Mapear o tempo de difusão para ângulos trigonométricos mantém a variância total da imagem ruidosa constante em toda a agenda.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-08.svg

```text
1.0 | *signal(0.95)         /---noise(0.9998)
0.5 |              \       /
0.0 | noise(0.31)---\-----*signal(0.02)   (sin^2 + cos^2 == 1)
```

### Figure 17.9 (p. 646, PDF 651) — Treino da Difusão no Oxford Flowers e Laço de Amostragem com Polyak EMA
- **O que mostra:** Fluxo em 3 etapas: (1) treino MAE em `compute_loss()`, (2) `AdamW` + `InverseTimeDecay` + Polyak EMA (`use_ema=True`, cada 100 lotes), (3) `VisualizationCallback` 3×6 em 20 passos por 100 épocas (~90 min em T4).
- **Como ler:** Siga da esquerda para a direita do objetivo de treino -> estabilidade do otimizador -> monitoramento visual.
- **Insight:** Média móvel exponencial de Polyak nos pesos e grades visuais por época são ingredientes práticos essenciais para treinar difusão nítida.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-09.svg

```text
[1. MAE Noise Loss] -> [2. AdamW + InverseTimeDecay + Polyak EMA(100)] -> [3. 20-step 3x6 Visual Grid]
```

### Figure 17.10 (p. 649, PDF 654) — Pipeline Ponta a Ponta Stable Diffusion 3 TextToImage no KerasHub
- **O que mostra:** Prompt em lote entrando em `StableDiffusion3TextToImage` (`float16`, compilado automaticamente, `num_steps=25`, `guidance_scale=7,5`) e gerando imagens `uint8`.
- **Como ler:** Siga o prompt da esquerda para a direita pela classe unificada `TextToImage` do KerasHub até arrays `uint8`.
- **Insight:** O KerasHub encapsula tokenização, condicionamento de texto, difusão latente compilada e decodificação VAE numa API de duas linhas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-10.svg

```text
Prompts -> [TextToImage('stable_diffusion_3_medium', float16, steps=25, cfg=7.5)] -> uint8 Images
```

### Figure 17.11 (p. 650, PDF 655) — Direcionamento de Estilo via Prompts, `num_steps` e `guidance_scale`
- **O que mostra:** Dois controles de compromisso do Stable Diffusion 3: `num_steps` (`10` borrado -> `25–28` ideal -> `50+` lento) e `guidance_scale` (`1–3` solto -> `7,0–7,5` equilibrado -> muito alto saturado).
- **Como ler:** Use os pontos verdes centrais como padrões confiáveis (`num_steps=25–28`, `guidance_scale=7,0–7,5`) ao alternar estilos fotorrealistas e ilustrações.
- **Insight:** O texto do prompt escolhe o estilo enquanto `num_steps` e `guidance_scale` regulam orçamento de computação e aderência ao prompt.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-11.svg

```text
num_steps: [10 fast/blurry] -- [25-28 sweet spot] -- [50+ slow] | guidance_scale: [1-3 loose] -- [7.0-7.5 balanced] -- [high rigid]
```

### Figure 17.12 (p. 661, PDF 666) — Interpolação SLERP de 4 Pontas em Grade Latente 8×8
- **O que mostra:** Quatro prompts de canto (concha, xícara, orquídea, origami) interpolados via `slerp` em 64 imagens (`8×8`) com latentes fixos `seed=42` `(1, H//8, W//8, 16)` e `@jax.jit` + `StatelessScope`.
- **Como ler:** Siga as arestas horizontais `slerp` (`1↔2`, `3↔4`) e a mistura vertical (`12↔34`) à esquerda, e à direita por que `slerp` + semente fixa preservam coerência.
- **Insight:** Interpolação esférica contínua entre objetos distintos comprova a estrutura contínua e interpolativa da variedade texto-imagem do SD3.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-12.svg

```text
[Seashell] <--slerp--> [Teacup]
     \       8x8       /
      +--slerp(12,34)--+
     /    (seed=42)    \
[Orchid]   <--slerp--> [Origami Crane]
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] CFG-Zero⋆ (Mar 2025) e Rectified-CFG++ (Out 2025): Transformers de Fluxo Retificado Substituem U-Net DDIM e Corrigem Deriva do CFG (2025-10-09)
- **Fonte primária:** https://arxiv.org/abs/2503.18886 (Weichen Fan, Amber Yijia Zheng, Raymond A. Yeh, Ziwei Liu (CFG-Zero⋆); Shreshth Saini, Shashank Gupta, Alan C. Bovik (Rectified-CFG++) · arXiv:2503.18886 (Mar 2025) & NeurIPS / arXiv:2510.07631 (Oct 2025))
- **O que mudou:** O Capítulo 17 ensina difusão do zero com U-Net convolucional prevendo ruído sob agenda cosseno (Secs. 17.2–17.6) e usa CFG padrão (`guidance_scale=7.5`) no Stable Diffusion 3 (Sec. 17.7). Em 2025, geradores visuais de fronteira (SD3/3.5, FLUX) consolidaram **Rectified Flow / Flow Matching** com **Diffusion Transformers (DiT/MMDiT)** aprendendo campos de velocidade em linha reta — e artigos de 2025 (`CFG-Zero⋆` e `Rectified-CFG++`) mostraram que o CFG clássico causa deriva fora do manifold e supersaturação em modelos de fluxo, corrigindo isso com escala inicial zero-init e guia preditor-corretor.
- **Relação com o Cap. 5:** Atualiza a formulação U-Net + agenda cosseno e o ajuste clássico de `guidance_scale` do Capítulo 17 com o paradigma moderno de Rectified Flow Transformers e guia sensível à geometria.
- **Ação prática:** Use a U-Net com agenda cosseno de Chollet para dominar os fundamentos, mas adote arquiteturas Flow Matching / DiT e esquemas de guia retificado ao treinar ou ajustar geradores visuais de produção.
