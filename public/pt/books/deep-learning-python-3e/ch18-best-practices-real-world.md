# DLWP3 Capítulo 18: Boas práticas para o mundo real

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 663–691 (PDF 668–696)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch18-best-practices-real-world
- **Verificação:** 9/10 (2026-12-31) · Ledger 33/39 extracted

> **Resumo direto:** O Capítulo 18 faz a ponte entre protótipos didáticos e engenharia de ML no mundo real em dois eixos: maximizar desempenho preditivo e maximizar velocidade e escala de hardware. Primeiro, Chollet e Watson substituem ajustes manuais de hiperparâmetros pelo KerasTuner (funções construtoras, subclasses de HyperModel, RandomSearch/BayesianOptimization/Hyperband, executions_per_trial, retomada pós-queda com overwrite=False, retreino nos dados completos por 1,2x best_epoch, overfitting no conjunto de validação e espaços pré-prontos como HyperXception/HyperResNet) e explicam por que ensembling só brilha quando os modelos são genuinamente diversos (parábola dos homens cegos e o elefante, média ponderada com Nelder-Mead e o 4º lugar de Chollet no Kaggle Higgs Boson de 2014). Segundo, ancorados no 'ciclo do progresso' (Ideia -> Keras -> Experimento -> GPUs/TPUs -> Resultados -> TensorBoard), detalham o treinamento distribuído do Keras 3 no backend JAX: DataParallel (uma linha, ganho de ~2x/3,8x/7,3x em 2/4/8 GPUs), particionamento horizontal vs. vertical de modelo, DeviceMesh 2D + LayoutMap + ModelParallel em 8 dispositivos, treino em TPU (15x mais rápido que P100, 3x mais custo-efetivo, dataset.cache(), step fusing com steps_per_execution=8), precisão de ponto flutuante (codificação float32 de Pi, tabela float16 vs. bfloat16), precisão mista (keras.config.set_dtype_policy('mixed_float16'), variable_dtype vs. compute_dtype, LossScaleOptimizer), treino em float8 (modelos >5B em H100) e quantização int8 (escala abs-max do zero e model.quantize('int8')).

## §18.1–18.2 · 18.1–18.2 Tirando o Máximo dos Seus Modelos: Otimização de Hiperparâmetros, KerasTuner e Design do Espaço de Busca (pp. 664–672)

> **Ideia simples:** Escolhas arquiteturais (número de camadas, unidades, ativações, posição de BatchNorm, taxas de dropout, otimizador) são hiperparâmetros — não pesos aprendidos por backpropagation. Como escolhas manuais iniciais são quase sempre subótimas, use o KerasTuner para explorar sistematicamente faixas bem desenhadas com base em métricas de validação, faça a média de múltiplas execuções por trial para domar o ruído, retreine as melhores configurações nos dados completos por 1,2x best_epoch e vigie o overfitting no conjunto de validação.

Diferentemente dos pesos do modelo — que vivem em um espaço contínuo e diferenciável otimizado de forma barata a cada mini-batch via backpropagation —, a otimização de hiperparâmetros enfrenta três obstáculos fundamentais (p. 665): (1) o espaço de busca é majoritariamente composto de decisões discretas e não diferenciáveis, exigindo métodos sem gradiente muito menos eficientes (RandomSearch, BayesianOptimization, Hyperband, algoritmos genéticos); (2) calcular um único sinal de feedback é caro, pois exige criar e treinar um modelo inteiro do zero; e (3) o sinal é ruidoso (um ganho de 0,2% pode ser apenas sorte na inicialização aleatória dos pesos). O KerasTuner resolve a infraestrutura permitindo trocar constantes fixas por faixas tipadas (`hp.Int`, `hp.Float`, `hp.Boolean`, `hp.Choice`), tanto em uma função `build_model(hp)` (Listagem 18.1) quanto em uma subclasse `kt.HyperModel` com parâmetros de construtor como `num_classes` (Listagem 18.2). O tuner funciona como um loop inteligente — `kt.BayesianOptimization` modela a relação entre escolhas passadas e métricas de validação para propor os próximos trials promissores. Parâmetros centrais (p. 668): `objective` (sempre métrica de validação como `'val_accuracy'`; métricas nativas inferem direção automaticamente, mas customizadas exigem `kt.Objective(name='...', direction='max'|'min')`), `max_trials=100`, `executions_per_trial=2` (treina cada configuração várias vezes e tira a média para reduzir variância), `directory` (logs em disco) e `overwrite` (`True` ao alterar `build_model`, `False` para retomar buscas longas após falhas).

Em `tuner.search(...)` (p. 669), use `epochs=100` com `EarlyStopping(monitor='val_loss', patience=5)` e NUNCA use o conjunto de teste na validação. Ao final, `tuner.get_best_hyperparameters(top_n)` (Listagem 18.3) devolve as melhores configurações. Como `patience=5` pode subajustar levemente, descubra `best_epoch` com `patience=10` e retreine um modelo novo nos dados completos (`x_train_full`, `y_train_full` — 20% mais dados no split 50k/10k do MNIST) por `int(best_epoch * 1.2)` épocas — ou use o atalho `tuner.get_best_models(top_n)`. Em larga escala, surge o overfitting no conjunto de validação (p. 671): os hiperparâmetros acabam sendo treinados no sinal de validação. Por fim, a Seção 18.2 lembra que o espaço cresce combinatoriamente — tuning é automação, não mágica: ele eleva o engenheiro de microdecisões (largura de camada) para decisões macroarquiteturais e templates reutilizáveis como `kt.applications.HyperXception` e `kt.applications.HyperResNet`.

### Princípio: 18.1–18.2 Tirando o Máximo dos Seus Modelos: Otimização de Hiperparâmetros, KerasTuner e Design do Espaço de Busca
- **Regra:** Automatize a busca de micro-hiperparâmetros sobre um espaço enxuto e guiado por domínio usando métricas de validação e média de múltiplas execuções, jamais toque o conjunto de teste durante a busca e retreine as melhores configurações nos dados completos com early stopping relaxado.
- **Por que vale:** Como espaços discretos crescem combinatoriamente e cada trial custa um treino completo, buscas exaustivas sem critério desperdiçam computação e vazam informação da validação para os hiperparâmetros, enquanto templates macro bem desenhados concentram a busca bayesiana onde há ganhos reais de generalização.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet e Watson apontam três razões pelas quais otimizar hiperparâmetros é mais difícil que treinar pesos (espaço discreto não diferenciável, feedback caro via retreino completo, sinal ruidoso), detalham as Listagens 18.1–18.3 (`build_model`, `SimpleMLP(kt.HyperModel)`, `kt.BayesianOptimization`, `kt.Objective`, `tuner.search`, `get_best_hyperparameters`, `get_best_epoch` com `patience=10`, retreino em `x_train_full` por `int(best_epoch * 1.2)`, `get_best_models`), alertam para overfitting na validação e recomendam espaços contidos e `kt.applications.HyperXception`/`HyperResNet` (pp. 664–672).

**Inferência:**
- Três erratas da MEAP V03 foram detectadas diretamente na inspeção do PDF: (1) a p. 665 cita 'code listing 13.1' (numeração da 2ª edição) em vez da Listagem 18.1; (2) a saída de `search_space_summary()` na p. 668 mostra `min_value: 128, max_value: 1024, step: 128`, embora a Listagem 18.1 defina `16..64, step=16`; (3) `get_best_trained_model(hp)` na p. 671 omite `model = build_model(hp)` antes de `model.fit(...)`.

*O exemplo consolida diretamente as Listagens 18.1–18.3 e as pp. 668–671 do livro, apontando explicitamente a instanciação ausente de `build_model(hp)` na p. 671.*

### Exemplo Prático (Criado): Exemplo Prático — Otimização de Hiperparâmetros, KerasTuner e Design do Espaço de Busca
- **Cenário:** Listagens 18.1–18.3 e pp. 666–671 (KerasTuner no MNIST, 50k treino / 10k validação / 10k teste):
- **Implementação:** Listagens 18.1–18.3 e pp. 666–671 (KerasTuner no MNIST, 50k treino / 10k validação / 10k teste):

(Nota sobre bug na MEAP V03 p. 671: o trecho impresso de `get_best_trained_model(hp)` esquece `model = build_model(hp)` antes de `model.fit(x_train_full, ...)`, linha obrigatória para treinar um modelo limpo.)

```text
import keras
from keras import layers
import keras_tuner as kt

class SimpleMLP(kt.HyperModel):
    def __init__(self, num_classes):
        self.num_classes = num_classes
    def build(self, hp):
        units = hp.Int(name="units", min_value=16, max_value=64, step=16)
        model = keras.Sequential([
            layers.Dense(units, activation="relu"),
            layers.Dense(self.num_classes, activation="softmax"),
        ])
        optimizer = hp.Choice(name="optimizer", values=["rmsprop", "adam"])
        model.compile(
            optimizer=optimizer,
            loss="sparse_categorical_crossentropy",
            metrics=["accuracy"],
        )
        return model

tuner = kt.BayesianOptimization(
    SimpleMLP(num_classes=10),
    objective=kt.Objective(name="val_accuracy", direction="max"),
    max_trials=100,
    executions_per_trial=2,
    directory="mnist_kt_test",
    overwrite=True,
)
tuner.search(
    x_train, y_train,
    batch_size=128,
    epochs=100,
    validation_data=(x_val, y_val),
    callbacks=[keras.callbacks.EarlyStopping(monitor="val_loss", patience=5)],
)
top_n = 4
best_hps = tuner.get_best_hyperparameters(top_n)
# Find best_epoch with patience=10 on (x_train, x_val), then retrain fresh model on
# x_train_full (60k = 20% more data) for int(best_epoch * 1.2) epochs and evaluate on x_test.
```

- **Resultado:** Execute `tuner.search_space_summary()` antes de iniciar para conferir limites sensatos; verifique se os checkpoints em `directory` retomam com `overwrite=False`; confirme que a métrica no conjunto de teste intocado acompanha de perto a validação (sem overfitting severo na validação).

### Como Aplicar
1. Parta de uma família arquitetural sólida (ou templates `HyperXception` / `HyperResNet`) em vez de transformar cada detalhe em hiperparâmetro.
2. Defina `build_model(hp)` ou subclasse de `kt.HyperModel` usando `hp.Int`, `hp.Float`, `hp.Boolean`, `hp.Choice`, retornando um modelo compilado.
3. Configure `kt.BayesianOptimization` (ou `Hyperband` / `RandomSearch`) com `objective` de validação (`kt.Objective` explícito para métricas customizadas), `executions_per_trial>=2` quando houver variância e um `directory` em disco.
4. Rode `tuner.search()` com `epochs` alto e `EarlyStopping(patience=5)` em `validation_data` — nunca `x_test`; use `overwrite=False` para retomar buscas interrompidas.
5. Recupere `tuner.get_best_hyperparameters(top_n)`, descubra `best_epoch` com `patience=10`, retreine modelos novos em `treino+validação` por `~1,2 * best_epoch` e avalie uma única vez no conjunto de teste intocado.
- **Onde usar:** Quando você já possui um baseline funcional acima do senso comum e deseja avançar rumo a desempenho estado da arte sem gastar dias de engenharia ajustando manualmente larguras, taxas de aprendizado ou dropout.
- **Quando NÃO usar:** Não rode varreduras massivas de hiperparâmetros antes de validar limpeza dos dados, qualidade dos rótulos e capacidade básica de ajuste (Caps. 5–6), nem em modelos fundacionais gigantes onde um único treino custa semanas de multi-GPU.
- **Verificação:** Execute `tuner.search_space_summary()` antes de iniciar para conferir limites sensatos; verifique se os checkpoints em `directory` retomam com `overwrite=False`; confirme que a métrica no conjunto de teste intocado acompanha de perto a validação (sem overfitting severo na validação).

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Passar o conjunto de teste como `validation_data` em `tuner.search()`, contaminando a avaliação final.
- [Erro comum] Otimizar métrica de treino (`'accuracy'`) em vez de métrica de validação (`'val_accuracy'`).
- [Erro comum] Deixar `overwrite=True` ao reiniciar uma busca longa interrompida, apagando os trials salvos.
- [Erro comum] Tratar o KerasTuner como mágica e transformar cada detalhe da arquitetura em hiperparâmetro solto.
- [Erro comum] Copiar literalmente `get_best_trained_model` da p. 671 sem instanciar `model = build_model(hp)` dentro da função.

### Links
- [undefined] **undefined/undefined**: Operacionaliza o alerta de vazamento de informação do Capítulo 5 — a busca automatizada acelera o overfitting na validação, tornando obrigatório um conjunto de teste intocado.
- [undefined] **undefined/undefined**: Reforça a disciplina de avaliação de Chip Huyen: automatizar iterações exige separação rígida entre splits de ajuste e splits finais de avaliação.

- **Termos de busca:** hyperparameter optimization, KerasTuner, build_model, HyperModel, BayesianOptimization, RandomSearch, Hyperband, executions_per_trial, kt.Objective, search_space_summary, overwrite=False, get_best_hyperparameters, get_best_models, validation-set overfitting, HyperXception, HyperResNet, otimização de hiperparâmetros, espaço de busca

---

## §18.3 · 18.3 Ensembling de Modelos: Combinando Modelos Diversos para Superar Qualquer Modelo Isolado (pp. 672–674)

> **Ideia simples:** Ensembling combina previsões de vários modelos treinados independentemente na inferência — como os homens cegos tocando partes diferentes do elefante — para que os vieses individuais se cancelem. O que mais importa é a diversidade entre famílias e arquiteturas de modelos, e não apenas tirar a média da mesma rede com sementes aleatórias diferentes.

Em competições de machine learning (especialmente no Kaggle), soluções vencedoras quase sempre usam ensembles que superam qualquer modelo isolado. O fundamento conceitual é ilustrado pela parábola dos homens cegos e o elefante (p. 672): cada modelo aproxima o manifold dos dados sob uma perspectiva parcial — moldada por seus vieses indutivos arquiteturais e inicialização —, capturando parte da verdade junto a vieses sistemáticos próprios. Somar perspectivas cancela erros não correlacionados. Em classificação, a forma mais simples é a média aritmética das probabilidades (`0.25 * (preds_a + preds_b + preds_c + preds_d)`), que só funciona bem quando os classificadores têm qualidade comparável — um modelo muito fraco derruba o conjunto.

Um baseline mais forte usa média ponderada (`0.5 * preds_a + 0.25 * preds_b + 0.1 * preds_c + 0.15 * preds_d`) com pesos aprendidos na validação via busca aleatória ou algoritmo Nelder-Mead (p. 673); médias de exponenciais das previsões são outra variante. A alavanca decisiva é a diversidade: combine modelos *tão bons quanto possível e tão diferentes quanto possível*. Fazer ensemble da mesma rede treinada várias vezes apenas com inicializações e ordens de embaralhamento diferentes traz baixa diversidade e ganho mínimo, pois todos compartilham o mesmo viés. Já combinar paradigmas distintos — como árvores (random forests, gradient-boosted trees) com redes neurais profundas — produz grandes saltos. Chollet relata o 4º lugar dele e de Andrei Kolev no desafio Kaggle Higgs Boson de 2014 (p. 674): um modelo de paradigma diferente (regularized greedy forest) tinha score individual bem inferior e peso pequeno, mas elevou fortemente o ensemble inteiro por trazer informação inacessível aos demais modelos.

### Princípio: 18.3 Ensembling de Modelos: Combinando Modelos Diversos para Superar Qualquer Modelo Isolado
- **Regra:** Priorize diversidade estrutural sobre duplicação homogênea: combine modelos com vieses indutivos distintos usando pesos ajustados na validação (ex.: Nelder-Mead).
- **Por que vale:** Se todos os modelos compartilham o mesmo viés arquitetural, a média preserva esse erro comum; quando erram em regiões diferentes do manifold de dados, a ponderação reduz tanto a variância quanto o viés estrutural.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica ensembling pela parábola dos homens cegos e o elefante, mostra média simples (`0.25 * ...`) e ponderada (`0.5, 0.25, 0.1, 0.15`) com Nelder-Mead ou busca aleatória, argumenta que diversidade vence repetir a mesma rede com seeds diferentes e relata o 4º lugar com Andrei Kolev no Kaggle Higgs Boson 2014 onde uma regularized greedy forest mais fraca elevou fortemente o ensemble (pp. 672–674).

**Inferência:**
- Times de produção frequentemente combinam ensembles diversos offline com destilação de conhecimento quando SLAs de latência impedem servir múltiplos modelos pesados online.

*Os comentários de famílias de modelos no trecho de média ponderada ilustram candidatos heterogêneos concretos ao lado da expressão exata da p. 673.*

### Exemplo Prático (Criado): Exemplo Prático — Combinando Modelos Diversos para Superar Qualquer Modelo Isolado
- **Cenário:** Ensemble ponderado de probabilidades (p. 673) + exemplo ilustrativo de famílias diversas:
- **Implementação:** Ensemble ponderado de probabilidades (p. 673) + exemplo ilustrativo de famílias diversas:

Mesmo um quarto modelo individualmente mais fraco (`peso=0,10` ou `0,15`) melhora o ensemble quando seus erros são pouco correlacionados com os dos modelos A e B (como no 4º lugar de Chollet e Kolev no Kaggle Higgs Boson 2014, p. 674).

```text
# Book pattern (p. 673): weighted average across four diverse models
preds_a = model_a.predict(x_val)  # e.g., ConvNet
preds_b = model_b.predict(x_val)  # e.g., Vision Transformer
preds_c = model_c.predict(x_val)  # e.g., Gradient-Boosted Trees
preds_d = model_d.predict(x_val)  # e.g., Regularized Greedy Forest
final_preds = 0.5 * preds_a + 0.25 * preds_b + 0.1 * preds_c + 0.15 * preds_d
```

- **Resultado:** Compare as métricas do ensemble na validação e no teste contra o melhor modelo individual; inspecione a correlação de erros entre pares de candidatos para confirmar diversidade real.

### Como Aplicar
1. Treine de 3 a 5 famílias de modelos genuinamente distintas (ex.: GBDTs/random forests + MLP + ConvNet/Transformer, ou backbones de arquiteturas diferentes).
2. Gere previsões de probabilidade na validação (ou out-of-fold) para cada candidato.
3. Otimize pesos não negativos somando 1 sobre a validação usando busca aleatória ou Nelder-Mead.
4. Verifique se cada candidato adicionado melhora a validação — mantenha modelos diversos com score menor se eles elevarem a combinação.
5. Confirme o ganho final no conjunto de teste intocado e valide se latência e memória de inferência cabem nos SLAs de produção.
- **Onde usar:** Alvos de alta acurácia, competições de ML, problemas híbridos tabulares+deep learning ou inferência em lote/offline onde o custo extra de computação compensa o ganho confiável de qualidade.
- **Quando NÃO usar:** Orçamentos rígidos de baixa latência, edge ou mobile em que rodar N modelos estoura latência ou custo (lembre a lição do Netflix Prize no Cap. 19: um mega-ensemble impraticável pode nunca ir para produção sem destilação para um único modelo).
- **Verificação:** Compare as métricas do ensemble na validação e no teste contra o melhor modelo individual; inspecione a correlação de erros entre pares de candidatos para confirmar diversidade real.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Tirar a média exatamente da mesma arquitetura treinada com 5 seeds aleatórias esperando grandes ganhos.
- [Erro comum] Usar média simples sem pesos quando um dos modelos é bem mais fraco que os demais.
- [Erro comum] Descartar um modelo de paradigma diferente apenas porque seu score isolado é inferior ao do melhor modelo.
- [Erro comum] Otimizar os pesos do ensemble no conjunto de teste em vez da validação.

### Links
- [undefined] **undefined/undefined**: A Regra do Atalho do Capítulo 19 cita o mega-ensemble vencedor do Netflix Prize de 2009 que nunca foi a produção pelo custo de inferência e manutenção — lembrando de ponderar acurácia vs. operação.
- [undefined] **undefined/undefined**: Alinha-se à análise de trade-offs de Ford e Richards: ensembling troca custo de inferência e simplicidade operacional por acurácia preditiva.

- **Termos de busca:** model ensembling, blind men and the elephant, diversity, weighted average, Nelder-Mead, random forests, gradient-boosted trees, regularized greedy forest, Kaggle Higgs Boson 2014, Andrei Kolev, ensemble de modelos, diversidade arquitetural, média ponderada

---

## §18.4–18.6 · 18.4–18.6 Escalando o Treino em Múltiplos Dispositivos: Ciclo do Progresso, Paralelismo de Dados e de Modelo em Multi-GPU (JAX) e Step Fusing em TPU (pp. 674–684)

> **Ideia simples:** Assim que o Keras elimina o tempo de codificação como gargalo no 'ciclo do progresso', a velocidade de treino vira o gargalo. Escale vazão com DataParallel síncrono (replicando um modelo que cabe em um dispositivo), escale tamanho de modelo com particionamento vertical ModelParallel via DeviceMesh e LayoutMap do Keras 3 + JAX (combinando ambos numa malha 2D sem alterar o código do modelo/fit) e destrave aceleração massiva em TPU evitando gargalo de I/O (prefetch/cache do tf.data) e fundindo passos com steps_per_execution.

Retomando o 'ciclo do progresso' do Capítulo 7 (Fig. 18.1, p. 674: Ideia -> Keras -> Experimento -> GPUs/TPUs -> Resultados -> TensorBoard -> Ideia), a qualidade do modelo cresce com o número de ciclos de refinamento; infraestrutura rápida que reduz treinos a 10–15 minutos melhora diretamente a solução final. O treinamento distribuído divide-se em dois paradigmas (pp. 675–678): (1) **Paralelismo de Dados** (padrão quando o modelo cabe em uma GPU): replica o modelo inteiro em N GPUs, divide o batch global (ex.: 128) em N sub-batches locais (ex.: 2×64), concatena previsões na inferência e, no treino, faz a média síncrona dos gradientes para manter todas as réplicas idênticas ao treino em lote cheio (treino assíncrono caiu em desuso por ser menos eficiente). Com Keras 3 no backend JAX — recomendado enfaticamente por Chollet como o backend mais performático e escalável 'com folga' (p. 678) —, basta uma linha antes de criar o modelo: `keras.distribution.set_distribution(keras.distribution.DataParallel())` (ou selecionando dispositivos via `keras.distribution.list_devices()`). O ganho prático é sublinear pelo overhead de sincronização: ~2× em 2 GPUs, ~3,8× em 4 GPUs e ~7,3× em 8 GPUs (desde que o batch global sature todas as GPUs).

(2) **Paralelismo de Modelo** (sharding/particionamento, usado quando o modelo não cabe em um único dispositivo — ilustrado na Listagem 18.4 com ~1B + ~512M parâmetros): o **particionamento horizontal** distribui camadas distintas entre GPUs, gerando gargalo de transferência de ativações e GPUs ociosas; o **particionamento vertical** fatia cada camada ao longo do último eixo paralelizável (ex.: dividir o kernel `(16000, 64000)` em duas metades `(16000, 32000)` em `gpu:0` e `gpu:1`) e é quase sempre superior em modelos grandes. Na prática, combina-se ambos numa **DeviceMesh 2D** (Fig. 18.2, pp. 678–682): `DeviceMesh(shape=(2, 4), axis_names=['data', 'model'])` organiza 8 GPUs em 2 réplicas, cada uma fatiada em 4 GPUs. Com **LayoutMap**, mapeia-se o caminho de cada variável (`v.path` em `model.variables`, ex.: `'sequential/dense/kernel'`) para uma tupla por dimensão em que `None` replica e `'model'` faz shard no eixo `'model'` — regra prática para Dense: fatiar a última dimensão em `'model'` (`(None, 'model')` para kernels, `('model',)` para biases) e replicar o resto. Passando `ModelParallel(layout_map=layout_map, batch_dim_name='data')` para `set_distribution(...)` antes de instanciar o modelo, nem o código do modelo nem `fit()` mudam; audite com `variable.value.sharding` (`NamedSharding`) ou `jax.debug.visualize_sharding(...)` (p. 683). Alimente sempre com `tf.data.Dataset` + `dataset.prefetch(tf.data.AUTOTUNE)`. Por fim, **treino em TPU** (Secs. 18.5–18.6, pp. 683–684): ASICs do Google entregam ~15× mais velocidade que uma NVIDIA P100 (TPU v2 gratuita no Colab; TPU v3–v5 na Cloud) e ~3× melhor custo-benefício em média usando a mesma API JAX `set_distribution(...)`. Dois cuidados essenciais em TPU: use `dataset.cache()` na RAM da VM quando o dataset couber para evitar gargalo de I/O do GCS e, para modelos pequenos que exigiriam batches enormes (>10.000 amostras, pedindo learning rate maior), use **step fusing** com `compile(..., steps_per_execution=8)` para executar vários passos de treino por ida-e-volta entre VM e TPU.

Concatenação das Saídas no Particionamento Vertical (p. 677), Siglas ASIC/TPU (p. 683) e Por que Batches Gigantes Pedem Learning Rate Maior (p. 684): No exemplo vertical em duas GPUs (p. 677), após calcular `half_output_0` na `gpu:0` e `half_output_1` na `gpu:1`, **mesclam-se as duas saídas parciais concatenando-as** ao longo do eixo de features. Na Sec. 18.5 (p. 683), chips especializados de propósito único chamam-se **ASICs (Application-Specific Integrated Circuits)**, tendo a **TPU (Tensor Processing Unit)** do Google como principal destaque. Na Sec. 18.6 (p. 684), ao usar batches enormes na TPU (`>10.000` amostras), **é preciso aumentar a taxa de aprendizado proporcionalmente porque o modelo faz menos atualizações de pesos, mas cada gradiente é mais preciso (calculado sobre muito mais amostras), justificando passos de maior magnitude**.

### Princípio: 18.4–18.6 Escalando o Treino em Múltiplos Dispositivos: Ciclo do Progresso, Paralelismo de Dados e de Modelo em Multi-GPU (JAX) e Step Fusing em TPU
- **Regra:** Use DataParallel sempre que o modelo couber em um dispositivo; combine sharding vertical ModelParallel (DeviceMesh + LayoutMap) com DataParallel em JAX quando exceder a VRAM individual; alimente aceleradores com pipelines tf.data com prefetch/cache e funda passos na TPU.
- **Por que vale:** O sharding vertical alinha-se aos eixos paralelizáveis de matmul/convolução reduzindo travamentos entre GPUs, o compilador SPMD do JAX move a computação automaticamente para onde vivem as variáveis fatiadas e prefetch/cache/step-fusing eliminam ociosidade entre host e acelerador.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet e Watson apresentam a Fig. 18.1 (ciclo do progresso), comparam paralelismo de dados vs. modelo e particionamento horizontal vs. vertical (Listagem 18.4, camadas Dense de ~1B + ~512M parâmetros), ilustram distribuição híbrida 2×4 em 8 GPUs (Fig. 18.2), mostram `DataParallel` em JAX (~2×/3,8×/7,3× em 2/4/8 GPUs) e `DeviceMesh` + `LayoutMap` + `ModelParallel` + `NamedSharding`/`visualize_sharding`, recomendam `tf.data.Dataset.prefetch(tf.data.AUTOTUNE)` e detalham treino em TPU (15× mais rápido que P100, 3× mais custo-efetivo, `dataset.cache()` e step fusing via `steps_per_execution=8`) (pp. 674–684).

**Inferência:**
- Quatro artefatos de rascunho da MEAP V03 foram detectados na inspeção do PDF: (1) as pp. 675, 677, 680 e 682 contêm placeholders 'figure TODO' / 'listing TODO' referindo-se à Fig. 18.2 e Listagem 18.4; (2) a p. 680 nomeia a variável `mesh`, enquanto a p. 682 passa `device_mesh` para `LayoutMap(device_mesh)`; (3) o texto da p. 684 especifica corretamente `steps_per_execution=8` em `compile()`, enquanto o bloco de código logo abaixo imprime `model.compile(..., step_fusing=8)` — erro tipográfico de rascunho; o argumento real no Keras 3 é `steps_per_execution`.

*O exemplo unifica os trechos exatos das pp. 676 e 680–684 com o nome consistente `device_mesh` e o argumento verificado `steps_per_execution=8`.*

### Exemplo Prático (Criado): Exemplo Prático — Ciclo do Progresso, Paralelismo de Dados e de Modelo em Multi-GPU (JAX) e Step Fusing em TPU
- **Cenário:** Listagem 18.4 e pp. 679–684 (Paralelismo híbrido 2D de Dados + Modelo em 8 GPUs com Keras 3 + JAX):
- **Implementação:** Listagem 18.4 e pp. 679–684 (Paralelismo híbrido 2D de Dados + Modelo em 8 GPUs com Keras 3 + JAX):

```text
import keras, jax

# 1) Create 2x4 mesh: 2 replicas (axis 'data') x 4 model shards (axis 'model')
device_mesh = keras.distribution.DeviceMesh(
    shape=(2, 4),
    axis_names=["data", "model"],
)
# 2) Rule of thumb: shard last dim along 'model', replicate others (None)
layout_map = keras.distribution.LayoutMap(device_mesh)
layout_map["sequential/dense/kernel"] = (None, "model")
layout_map["sequential/dense/bias"] = ("model",)
layout_map["sequential/dense_1/kernel"] = (None, "model")
layout_map["sequential/dense_1/bias"] = ("model",)

# 3) Set distribution BEFORE instantiating the model
model_parallel = keras.distribution.ModelParallel(
    layout_map=layout_map,
    batch_dim_name="data",
)
keras.distribution.set_distribution(model_parallel)

# 4) Listing 18.4 (~1.5B params) — unchanged Keras model definition!
model = keras.Sequential([
    keras.layers.Input(shape=(16000,)),
    keras.layers.Dense(64000, activation="relu"),   # ~1B params
    keras.layers.Dense(8000, activation="sigmoid"), # ~512M params
])
# Verify sharding & TPU step fusing:
print(model.layers[0].kernel.value.sharding)
# NamedSharding(mesh=Mesh('data': 2, 'model': 4), spec=PartitionSpec(None, 'model'))
# On TPU for small models: model.compile(..., steps_per_execution=8)
```

- **Resultado:** Inspecione `variable.value.sharding` e `jax.debug.visualize_sharding(...)` para confirmar o `PartitionSpec` exato; meça o ganho de vazão frente a 1 GPU (espere ~2×/3,8×/7,3× em 2/4/8 GPUs) e confirme que a utilização de GPU/TPU não está travada em I/O do host.

### Como Aplicar
1. Alugue uma VM multi-GPU ou TPU pré-configurada na nuvem (Google Cloud, AWS, Azure), a menos que treine 24/7 localmente.
2. Selecione o backend JAX (`KERAS_BACKEND=jax`) para treinos distribuídos em grande escala.
3. Se o modelo cabe em 1 GPU/core de TPU, chame `keras.distribution.set_distribution(keras.distribution.DataParallel())` ANTES de criar o modelo e aumente o batch global para manter cada dispositivo ocupado.
4. Se o modelo exceder a VRAM de 1 dispositivo, crie uma `DeviceMesh` 2D, inspecione `[v.path for v in model.variables]`, preencha o `LayoutMap` com sharding vertical em `'model'` e registre `ModelParallel(layout_map, batch_dim_name='data')` ANTES de criar o modelo.
5. Confirme via `v.value.sharding` / `jax.debug.visualize_sharding`, alimente os dados com `tf.data.Dataset.cache().prefetch(tf.data.AUTOTUNE)` e, em TPUs, passe `steps_per_execution=8` (ou aumente a taxa de aprendizado se escalar o batch acima de 10.000).
- **Onde usar:** DataParallel sempre que o tempo por época em 1 GPU atrasar o ciclo de iteração além de ~10–15 minutos; ModelParallel em modelos de bilhões de parâmetros que não cabem em um único dispositivo; TPUs para cargas pesadas em JAX buscando máximo rendimento por dólar.
- **Quando NÃO usar:** Não use ModelParallel apenas para acelerar um modelo pequeno que já cabe com folga em uma GPU (o overhead de comunicação atrapalha); não distribua antes de destravar um data loader limitado por I/O ou ativar precisão mista.
- **Verificação:** Inspecione `variable.value.sharding` e `jax.debug.visualize_sharding(...)` para confirmar o `PartitionSpec` exato; meça o ganho de vazão frente a 1 GPU (espere ~2×/3,8×/7,3× em 2/4/8 GPUs) e confirme que a utilização de GPU/TPU não está travada em I/O do host.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Chamar `keras.distribution.set_distribution(...)` DEPOIS de instanciar o modelo (as variáveis não serão distribuídas!).
- [Erro comum] Manter um batch global pequeno em 8 GPUs, deixando cada sub-batch local insuficiente para saturar o hardware.
- [Erro comum] Usar particionamento horizontal (camada por camada) em camadas gigantes em vez de particionamento vertical.
- [Erro comum] Deixar TPUs famintas lendo dados sem cache repetidamente do GCS em vez de usar `dataset.cache()` e `dataset.prefetch(tf.data.AUTOTUNE)`.
- [Erro comum] Copiar literalmente o erro tipográfico da p. 684 na MEAP V03 (`step_fusing=8`) em vez do argumento real do Keras `steps_per_execution=8` explicado no parágrafo imediatamente acima.

### Links
- [undefined] **undefined/undefined**: Expande o 'ciclo do progresso' do Capítulo 7 (Fig. 18.1) da ergonomia da API Keras para infraestrutura distribuída em multi-GPU e TPU.
- [undefined] **undefined/undefined**: Apoia-se no modelo stateless/compilado do JAX apresentado no Capítulo 3, explicando por que Chollet escolhe JAX como principal backend do Keras 3 para treino distribuído em larga escala.

- **Termos de busca:** loop of progress, multi-GPU training, data parallelism, synchronous training, model parallelism, horizontal partitioning, vertical partitioning, sharding, Keras JAX backend, keras.distribution.DataParallel, list_devices, DeviceMesh, LayoutMap, variable path, ModelParallel, NamedSharding, visualize_sharding, tf.data prefetch AUTOTUNE, TPU training, ASIC, dataset.cache, step fusing, steps_per_execution, paralelismo de dados, paralelismo de modelo

---

## §18.7–18.13 · 18.7–18.13 Computação de Menor Precisão: Ponto Flutuante IEEE 754, Inferência Float16/BFloat16, Precisão Mista + Loss Scaling, Treino em Float8 e Quantização Int8 (pp. 685–691)

> **Ideia simples:** Aritmética de menor precisão pode quase dobrar a velocidade em GPU/TPU e cortar memória pela metade praticamente de graça — desde que se respeite como funciona a resolução em ponto flutuante. Float16/bfloat16 puro acelera inferência (~2x), treino em precisão mista mantém pesos e atualizações em float32 enquanto executa o forward em 16 bits (com LossScaleOptimizer para impedir que gradientes minúsculos em float16 zerem por underflow), treino em float8 só compensa em modelos >5B em GPUs classe H100 e quantização int8 pós-treino (abs-max) acelera inferência de Dense/Transformers em uma linha: `model.quantize('int8')`.

Números de ponto flutuante são codificações binárias não uniformes na forma `{sinal} * (2 ** ({expoente} - 127)) * 1.{mantissa}` (Fig. 18.3, pp. 685–686, ilustrando Pi em `float32`: sinal `0` -> `+1`, expoente de 8 bits `10000000` -> `128`, mantissa de 23 bits `10010010000111111011011` -> `1.5707963705062866`, resultando em `3.1415927410125732`). Crucialmente, existe exatamente a mesma quantidade de valores representáveis entre `2^N` e `2^(N+1)` que entre `1` e `2` — logo números maiores têm menor resolução. Resoluções seguras práticas (p. 686): `float64` ~`1e-16`, `float32` ~`1e-7` (adequado para learning rates de `1e-3` e atualizações de `1e-6`) e `float16` apenas ~`1e-3`.

**Inferência Float16/BFloat16 (Sec. 18.8, pp. 686–687):** Chamar `keras.config.set_dtype_policy('float16')` antes de definir o modelo traz quase 2× de ganho na inferência em GPUs/TPUs modernas. Já `bfloat16` (excelente em TPUs) distribui os 16 bits como **8 bits de expoente + 7 de mantissa + 1 de sinal** contra **5 de expoente + 10 de mantissa + 1 de sinal** do `float16` (Tabela p. 687), trocando resolução fina pela faixa dinâmica do `float32`.

**Treino em precisão mista (Sec. 18.9, pp. 687–688):** Treinar puramente em 16 bits quebra a descida do gradiente porque atualizações pequenas de `1e-5`–`1e-6` desaparecem. `keras.config.set_dtype_policy('mixed_float16')` separa `compute_dtype` (`float16`, forward com cópias em meia precisão) de `variable_dtype` (`float32`, pesos armazenados e atualizados em precisão simples após converter gradientes para `float32`). Camadas numericamente instáveis (softmax, crossentropy) podem optar por fora com `dtype='float32'`.

**Loss scaling (Sec. 18.10, p. 688):** Como os gradientes ainda nascem em `float16`, valores muito pequenos podem zerar por underflow. Multiplicar a perda por um fator escalar protege os gradientes — fixo via `loss_scale_factor=10` no otimizador ou, preferencialmente, dinâmico via `keras.optimizers.LossScaleOptimizer(keras.optimizers.Adam(learning_rate=1e-3))`.

**Treino em Float8 (Sec. 18.11, pp. 688–689):** `float16` é o menor nível que 'simplesmente funciona'. Em `float8`, perde-se informação demais; o Keras oferece suporte nativo apenas para camadas de Transformer (`Dense`, `EinsumDense` usado em `MultiHeadAttention` e `Embedding`), rastreando ativações passadas para reescalar ativações e sobrescrevendo parte do backward para gradientes. Pelo custo desse overhead, `float8` só compensa em modelos muito grandes (`>5B` parâmetros) em GPUs recentes como NVIDIA H100.

**Quantização Int8 (Sec. 18.12, pp. 689–691):** Para inferência ainda mais rápida, escala-se tensores `float32` para o intervalo `int8` `[-127, 127]` (256 valores) via esquema abs-max (`scale = 127 / (abs_max + 1e-7)`, arredonda, faz clip, converte para `int8`), executa `ops.matmul(int_x, int_kernel)` em `int8`, converte para `float32` e divide por `x_scale * kernel_scale` — pela linearidade da multiplicação matricial, os fatores se cancelam e resta apenas pequeno erro de arredondamento (`[[0.984, 0.393], [-1.015, -3.197]]` vs. exato `[[0.98, 0.41], [-1.0, -3.2]]`). No Keras 3, uma única chamada ativa quantização `int8` em `Dense`, `EinsumDense` e `Embedding`: `model.quantize('int8')`.

### Princípio: 18.7–18.13 Computação de Menor Precisão: Ponto Flutuante IEEE 754, Inferência Float16/BFloat16, Precisão Mista + Loss Scaling, Treino em Float8 e Quantização Int8
- **Regra:** Case a precisão numérica à sensibilidade de cada operação: use mixed_float16 (+ LossScaleOptimizer) ou mixed_bfloat16 no treino, float16/bfloat16 ou quantização abs-max int8 na inferência e reserve treino em float8 para modelos fundacionais >5B em GPUs classe H100.
- **Por que vale:** Multiplicações matriciais do forward toleram bem ruído de 16 bits ou 8 bits reescalados, enquanto acúmulos de pesos no otimizador e softmax/crossentropy exigem a faixa dinâmica e resolução (~1e-7) de 32 bits para evitar underflow ou divergência.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet e Watson explicam codificação não uniforme de ponto flutuante e a Fig. 18.3 (Pi em `float32`), dão resoluções seguras (`1e-16`, `1e-7`, `1e-3`), comparam `float16` (5 exp / 10 mantissa) vs. `bfloat16` (8 exp / 7 mantissa) na tabela da p. 687, apresentam `keras.config.set_dtype_policy('float16'|'mixed_float16')` no Keras 3, `variable_dtype` vs. `compute_dtype`, opt-out `dtype='float32'`, `loss_scale_factor=10` e `LossScaleOptimizer`, treino `float8` nativo (`Dense`/`EinsumDense`/`Embedding`, viável apenas >5B em H100), matmul `int8` abs-max do zero com verificação numérica exata e `model.quantize('int8')` (pp. 685–691).

**Inferência:**
- Note que versões mais novas do Keras 3 também suportam quantização `int4`, embora o Cap. 18 da MEAP V03 cubra especificamente quantização `int8` (`model.quantize('int8')`). Também há pequenos erros tipográficos na p. 687 (`bloat16`, `bfloa16`, `table TODO`) referindo-se a `bfloat16` e à tabela da p. 687.

*Todas as chamadas de API, o código `abs_max_quantize` e as matrizes numéricas de comparação seguem exatamente a lógica e os valores das pp. 687–691.*

### Exemplo Prático (Criado): Exemplo Prático — Ponto Flutuante IEEE 754, Inferência Float16/BFloat16, Precisão Mista + Loss Scaling, Treino em Float8 e Quantização Int8
- **Cenário:** Precisão mista + LossScaleOptimizer (pp. 687–688) e quantização int8 abs-max do zero + API de 1 linha do Keras 3 (pp. 690–691):
- **Implementação:** Precisão mista + LossScaleOptimizer (pp. 687–688) e quantização int8 abs-max do zero + API de 1 linha do Keras 3 (pp. 690–691):

```text
import keras
from keras import ops

# 1) Mixed-precision training with dynamic loss scaling (Keras 3 API)
keras.config.set_dtype_policy("mixed_float16")
optimizer = keras.optimizers.LossScaleOptimizer(
    keras.optimizers.Adam(learning_rate=1e-3)
)
# Keep numerically sensitive final softmax in float32 if needed:
# outputs = keras.layers.Dense(num_classes, activation="softmax", dtype="float32")(x)

# 2) Abs-max int8 quantized matmul from scratch (p. 690)
x = ops.array([[0.1, 0.9], [1.2, -0.8]])
kernel = ops.array([[-0.1, -2.2], [1.1, 0.7]])

def abs_max_quantize(value):
    abs_max = ops.max(ops.abs(value), keepdims=True)
    scale = ops.divide(127, abs_max + 1e-7)
    scaled = ops.clip(ops.round(value * scale), -127, 127)
    return ops.cast(scaled, dtype="int8"), scale

int_x, x_scale = abs_max_quantize(x)
int_k, k_scale = abs_max_quantize(kernel)
int_y = ops.matmul(int_x, int_k)
y = ops.cast(int_y, dtype="float32") / (x_scale * k_scale)
# y       ~= [[ 0.9843736,  0.3933239], [-1.0151455, -3.1965137]]
# float32 == [[ 0.98,       0.40999997], [-1.0,       -3.2      ]]

# 3) Built-in Keras 3 post-training quantization (Dense, EinsumDense, Embedding)
model.quantize("int8")
predictions = model.predict(x_test)
```

- **Resultado:** Verifique `layer.compute_dtype` (`float16`) vs. `layer.variable_dtype` (`float32`) no modelo construído; confirme ausência de `NaN` na perda em precisão mista; meça o ganho real de throughput (~1,5×–2×) e compare métricas de teste entre `int8` e `float32` antes do deploy.

### Como Aplicar
1. Para treino em GPU/TPU, chame `keras.config.set_dtype_policy('mixed_float16')` (ou compare com `mixed_bfloat16` em TPUs / GPUs modernas) ANTES de definir o modelo.
2. Mantenha camadas finais instáveis (ex.: `softmax`) com `dtype='float32'`.
3. Envolva o otimizador em `keras.optimizers.LossScaleOptimizer(...)` ao treinar em `mixed_float16` para impedir underflow de gradientes pequenos.
4. Na inferência, compare `keras.config.set_dtype_policy('float16')` vs. `'bfloat16'`, e em modelos dominados por Transformer/Dense chame `model.quantize('int8')` verificando a precisão no conjunto de teste.
5. Considere treino em `float8` apenas se o modelo ultrapassar ~5B de parâmetros em hardware classe H100.
- **Onde usar:** Precisão mista (`mixed_float16`/`mixed_bfloat16`) é quase universalmente benéfica em GPUs com Tensor Cores e TPUs; `float16`/`bfloat16` e `model.quantize('int8')` são ideais para cortar latência e VRAM em inferência de produção.
- **Quando NÃO usar:** Não treine em `float16` puro (gradientes somem); não use treino em `float8` em modelos pequenos (<5B parâmetros) ou GPUs antigas (o overhead de reescala deixa mais lento); não coloque `int8` em produção sem medir a acurácia em casos de borda.
- **Verificação:** Verifique `layer.compute_dtype` (`float16`) vs. `layer.variable_dtype` (`float32`) no modelo construído; confirme ausência de `NaN` na perda em precisão mista; meça o ganho real de throughput (~1,5×–2×) e compare métricas de teste entre `int8` e `float32` antes do deploy.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Chamar `keras.config.set_dtype_policy(...)` DEPOIS de instanciar o modelo.
- [Erro comum] Usar a API obsoleta da 2ª edição (`keras.mixed_precision.set_global_policy`) em vez de `keras.config.set_dtype_policy(...)` do Keras 3.
- [Erro comum] Converter tensores float diretamente para `int8` sem escala abs-max (transforma `[[0.1, 0.9], [1.2, -0.8]]` em `[[0, 0], [1, 0]]`, destruindo o sinal!).
- [Erro comum] Esquecer `LossScaleOptimizer` em `mixed_float16` e diagnosticar errado a perda travada como erro de learning rate.
- [Erro comum] Ativar `float8` em modelo pequeno ou GPU T4 e obter queda de velocidade.

### Links
- [undefined] **undefined/undefined**: Alinha-se diretamente à pilha de otimização de inferência do Capítulo 9 de Chip Huyen (quantização e serviço em baixa precisão para cortar VRAM e elevar throughput).
- [undefined] **undefined/undefined**: Explica a mecânica por trás do `dtype='float16'` usado no Stable Diffusion 3 do Capítulo 17 (`TextToImage.from_preset`), que corta VRAM pela metade e quase dobra a velocidade.

- **Termos de busca:** floating-point precision, IEEE 754, sign bit, exponent, mantissa, Pi float32, float16, bfloat16, mixed_float16, keras.config.set_dtype_policy, variable_dtype, compute_dtype, loss scaling, loss_scale_factor, LossScaleOptimizer, float8 training, H100, int8 quantization, abs_max_quantize, model.quantize, EinsumDense, precisão mista, quantização int8

---

## Todas as 3 Figuras Inspecionadas (Redesenhos Originais)

### Figure 18.1 (p. 674, PDF 679) — Figura 18.1 — O ciclo do progresso
- **O que mostra:** Um ciclo de engenharia de três estágios conectando Ideia -> Experimento (habilitado pelo Keras) -> Resultados (acelerado por GPUs e TPUs) -> Ideia (analisado via TensorBoard), ilustrando como a velocidade de iteração impulsiona a qualidade do modelo.
- **Como ler:** Siga o ciclo no sentido horário de Ideia (topo) para Experimento (inferior direito) e Resultados (inferior esquerdo), lendo cada aresta como a camada de ferramenta que remove o gargalo daquela transição; leia o painel direito para ver por que o hardware de treino vira o gargalo dominante após dominar o Keras.
- **Insight:** Infraestrutura de treino mais rápida em multi-GPU/TPU não economiza apenas relógio — ela multiplica o número de ciclos de refinamento de hipóteses por dia, elevando diretamente a qualidade final do modelo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-18-01.svg

```text
           [ Idea ]
          ^        \
TensorBoard         Keras
        /            v
[ Results ] <-- GPUs/TPUs -- [ Experiment ]
```

### Figure 18.2 (p. 678, PDF 683) — Figura 18.2 — Distribuindo um modelo em 8 dispositivos: 2 réplicas de modelo cada uma operada por um grupo de 4 dispositivos
- **O que mostra:** Execução distribuída híbrida 2D em 8 GPUs (`DeviceMesh(shape=(2, 4), axis_names=['data', 'model'])`): um Global Batch divide-se em dois Local Batches alimentando a Réplica 0 (GPU:0–GPU:3) e a Réplica 1 (GPU:4–GPU:7), com cada réplica fatiada verticalmente em 4 GPUs antes da fusão de saídas/gradientes.
- **Como ler:** Leia horizontalmente entre as duas colunas de réplicas para o eixo 'data' (paralelismo de dados 2×) e verticalmente por GPU:0..3 / GPU:4..7 para o eixo 'model' (sharding vertical em 4 partes controlado pelo LayoutMap).
- **Insight:** Treino real de LLMs e modelos fundacionais quase sempre combina paralelismo de dados (vazão) com paralelismo vertical de modelo (caber na VRAM), expressos declarativamente no Keras 3 + JAX sem reescrever o código do modelo ou do treino.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-18-02.svg

```text
             [ Global Batch ]
              /            \
      Local batch 0     Local batch 1
      +-----------+     +-----------+
      | Replica 0 |     | Replica 1 |
      | GPU:0..3  |     | GPU:4..7  |
      +-----------+     +-----------+
              \            /
             [ Merged Output ]
```

### Figure 18.3 (p. 686, PDF 691) — Figura 18.3 — O número Pi codificado em precisão simples por meio de um bit de sinal, um expoente inteiro e uma 'mantissa' inteira
- **O que mostra:** Decomposição binária IEEE 754 float32 de Pi (1 bit de sinal `0` -> `+1`, 8 bits de expoente `10000000` -> `128`, 23 bits de mantissa `10010010000111111011011` -> `1.5707963705062866`, resultando em `3.1415927410125732`) acompanhada dos limites práticos de resolução e do trade-off de bits entre `float16` e `bfloat16`.
- **Como ler:** Leia de cima para baixo dos blocos binários de 32 bits até seus componentes decimais decodificados e valor reconstruído; depois compare os limites de resolução no canto inferior esquerdo (`1e-16` / `1e-7` / `1e-3`) com o trade-off de 16 bits à direita (`float16` vs `bfloat16`).
- **Insight:** Como o espaçamento em ponto flutuante dobra a cada potência de 2 e a resolução do float16 limita-se perto de 1e-3, float16 puro não consegue acumular atualizações de gradiente de 1e-6 — motivando precisão mista (pesos float32 + computação em 16 bits + loss scaling).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-18-03.svg

```text
[0] (1b Sign:+1) | [10000000] (8b Exp:128) | [10010010000111111011011] (23b Mantissa)
=> +1 * 2^(128 - 127) * 1.5707963705062866 = 3.1415927410125732
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] NVIDIA 'Pretraining Large Language Models with NVFP4' (Set 2025): Pré-Treino em 4 Bits Iguala FP8 em 12B Parâmetros e 10T Tokens (2025-09-29)
- **Fonte primária:** https://arxiv.org/abs/2509.25149 (NVIDIA Research & Engineering (Bryan Catanzaro, Mohammad Shoeybi, Paulius Micikevicius et al.) · arXiv:2509.25149)
- **O que mudou:** Na Seção 18.11 (pp. 688–689), Chollet e Watson descrevem `float16` como o menor nível que 'simplesmente funciona' e tratam `float8` como o piso experimental restrito a modelos >5B em H100. Em setembro de 2025, a NVIDIA demonstrou pré-treino ponta a ponta em 4 bits (**NVFP4**) de um LLM de 12B parâmetros por 10 trilhões de tokens em hardware classe Blackwell — igualando perda e métricas do FP8 via Transformadas Aleatórias de Hadamard (contendo outliers), quantização em blocos 2D, arredondamento estocástico e camadas sensíveis em maior precisão (ganho de 2×–3× sobre FP8).
- **Relação com o Cap. 5:** Atualiza o limite inferior de precisão viável para treino da Seção 18.11 de `float8` para `NVFP4` nativo em hardware, confirmando o princípio de Chollet de que treino abaixo de 16 bits exige reescala de outliers e camadas seletivas em alta precisão.
- **Ação prática:** Mantenha `mixed_float16`/`mixed_bfloat16` em treinos padrão de GPU/TPU, mas considere receitas FP8 e NVFP4 (com camadas seletivas em alta precisão) ao planejar pré-treino em clusters Hopper/Blackwell.
