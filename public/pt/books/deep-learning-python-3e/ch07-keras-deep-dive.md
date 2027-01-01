# DLWP3 Capítulo 7: Trabalhando com Keras: um mergulho profundo

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 229–281 (PDF 234–286)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch07-keras-deep-dive
- **Verificação:** 9.5/10 (2026-12-31) · Ledger 48/65 extracted

> **Resumo direto:** O Keras entrega divulgação progressiva de complexidade sobre uma única base interoperável: use a API Funcional + `Layer`s customizadas na maioria dos modelos, estenda `fit()` com `Metric`s customizadas, `Callback`s e TensorBoard antes de abandoná-lo e, quando precisar de matemática de gradiente customizada em TensorFlow, PyTorch ou JAX, sobrescreva `Model.train_step()` com `self.compute_loss()` e `self.metrics` para manter batching, callbacks e compilação JIT automática do `fit()`.

## §7.1–7.2.1 · Divulgação Progressiva de Complexidade e a API Sequential (pp. 229–234)

> **Ideia simples:** O Keras é projetado como o 'Python do deep learning': fluxos simples continuam em poucas linhas, e você só desce para APIs de nível mais baixo quando o problema realmente exige topologias ou matemática de treino customizadas. O modelo Sequential é o ponto de partida mais simples — uma pilha linear de camadas cujos pesos são criados sob demanda na primeira chamada, a menos que você declare `keras.Input(shape=...)` logo no início.

Sec. 7.1 — Divulgação Progressiva de Complexidade (pp. 230–231, Fig. 7.1): Chollet rejeita a falsa dicotomia entre 'ferramentas de alto nível para iniciantes' e 'frameworks flexíveis para pesquisa'. O Keras oferece um espectro contínuo de quatro degraus sobre as mesmas primitivas `Layer` e `Model`: (1) API Sequential + camadas prontas para iniciantes/pilhas lineares; (2) API Funcional + camadas prontas para DAGs padrão de engenharia; (3) API Funcional + camadas, métricas e perdas customizadas para nichos de engenharia; e (4) Subclassing de `Model` + loops customizados para pesquisadores que precisam de execução dinâmica arbitrária. Todos os fluxos interoperam sem atrito — você não precisa reescrever o projeto quando os requisitos crescem.

Sec. 7.2.1 — Modelo Sequential e Criação Preguiçosa de Pesos (pp. 231–234, Listings 7.1–7.7): Você pode criar `keras.Sequential([layers.Dense(64, activation='relu'), layers.Dense(10, activation='softmax')])` (Listing 7.1) ou montar incrementalmente com `model.add(...)` (Listing 7.2). Como as camadas só sabem o formato da matriz de pesos quando veem o formato de entrada, um `Sequential` ainda não construído tem `model.weights == []` e falha se você chamar `model.summary()` antes de construir (Listing 7.3).

Construção, Inspeção, Nomeação e `keras.Input` Antecipado (Listings 7.4–7.7): Chamar `model.build(input_shape=(None, 3))` (onde `None` significa qualquer tamanho de batch, Listing 7.4) cria 4 tensores de peso (`len(model.weights) == 4`): `dense` com `3*64 + 64 = 256` parâmetros e `dense_1` com `64*10 + 10 = 650` parâmetros, somando `Total params: 906 (3.54 KB)` em `model.summary(line_length=80)` (Listing 7.5). Todo modelo e camada aceita `name=...` (identificador Python válido, sem espaços, Listing 7.6). Melhor prática: adicionar `keras.Input(shape=(3,))` primeiro (Listing 7.7) para construir o modelo na hora e conseguir chamar `model.summary()` após cada `.add()` para depurar formas de saída.

### Princípio: Divulgação Progressiva e Declaração Antecipada de Entrada
- **Regra:** Comece na abstração mais alta do Keras que atende à sua topologia (`Sequential` para pilhas de uma entrada e uma saída), declare `keras.Input(shape=...)` logo no início para validar formas na hora e só desça no espectro quando uma necessidade concreta de arquitetura ou treino exigir.
- **Por que vale:** Abstrações mais altas eliminam categorias inteiras de bugs de boilerplate e liberam introspecção completa (`summary()`, checagem de shapes); colocar `keras.Input` no início transforma erros de dimensão em tempo de execução em feedback imediato na construção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet fundamenta o Keras na 'divulgação progressiva de complexidade' (Sec. 7.1, Fig. 7.1, pp. 230–231) e demonstra `Sequential` por lista vs. `.add()`, `.weights` vazio antes do build, `model.build((None, 3))`, `model.summary()` (`906` parâmetros / `3.54 KB`), `name=` e `keras.Input(shape=(3,))` nos Listings 7.1–7.7 (pp. 231–234).

**Inferência:**
- Inferência prática: No Keras 3, passar `input_shape=` direto na primeira camada (ex.: `Dense(64, input_shape=(3,))`) gera aviso de depreciação — o padrão do Listing 7.7 (`model.add(keras.Input(shape=(3,)))`) é o idioma canônico do Keras 3.

*Exemplo trabalhado segue diretamente os Listings 7.1–7.7 (verificados nas págs. PDF 236–238).*

### Exemplo Prático (Criado): Modelo Sequential Incremental com `keras.Input` Antecipado e Camadas Nomeadas (Listings 7.4–7.7)
- **Cenário:** Construir um classificador denso de 2 camadas para entradas de 3 features conferindo formas intermediárias e contagem exata de parâmetros antes do treino.
- **Implementação:** Adicione `keras.Input(shape=(3,))` primeiro e depois acrescente camadas `Dense` nomeadas com `.add()`, chamando `model.summary()` em cada passo.

```text
import keras
from keras import layers

# Listing 7.6 + 7.7: Eagerly built, named Sequential model
model = keras.Sequential(name="my_example_model")
model.add(keras.Input(shape=(3,)))
model.add(layers.Dense(64, activation="relu", name="my_first_layer"))
model.summary()  # Immediately shows (None, 64), 256 params (1.00 KB)

model.add(layers.Dense(10, activation="softmax", name="my_last_layer"))
model.summary(line_length=80)  # Total params: 906 (3.54 KB)
assert len(model.weights) == 4  # 2 kernels + 2 biases
```

- **Resultado:** Cada chamada `.add()` valida dimensões na hora e exibe a contagem exata de parâmetros (`256` após a camada 1; `906` no total / `3.54 KB` após a camada 2) sem precisar de um forward pass fictício.

### Como Aplicar
1. Confirme se a arquitetura é estritamente linear (1 tensor de entrada -> 1 tensor de saída, sem ramificações nem conexões residuais).
2. Crie `keras.Sequential(name='...')` usando identificadores Python válidos (sem espaços).
3. Adicione `keras.Input(shape=formato_da_amostra)` como primeiro elemento (omita o eixo de batch; `shape=(3,)` produz `(None, 3)`).
4. Adicione camadas incrementalmente e rode `model.summary()` para verificar shapes de saída e memória dos parâmetros antes de compilar.
- **Onde usar:** MLPs de baseline, ConvNets simples ou pipelines de classificação/regressão de fluxo único onde cada camada alimenta apenas a seguinte.
- **Quando NÃO usar:** Qualquer modelo com múltiplas entradas, múltiplas saídas, camadas compartilhadas, conexões residuais ou fluxo de controle dependente dos dados — mude logo para a API Funcional ou Subclassing.
- **Verificação:** Chamar `model.summary()` funciona logo após a construção e `model.weights` já está preenchido antes de chamar `fit()`.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Chamar `model.summary()` em um `Sequential` ainda não construído sem `keras.Input` ou `model.build()`.
- [Erro comum] Colocar espaços ou hifens em `name=` (viola a regra de identificador Python).
- [Erro comum] Forçar pipelines com ramificações ou múltiplas entradas em gambiarras com `Sequential` em vez de ir direto para a API Funcional.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: O Capítulo 3 apresentou as bases de Layers e Model.compile/fit multi-backend do Keras 3 que o Capítulo 7 expande em todo o espectro de APIs.
- [related] **philosophy-design/ch04**: A divulgação progressiva de Chollet espelha o ideal de módulos profundos de Ousterhout: padrões simples escondem a complexidade liberando controle mais baixo só quando necessário.

- **Termos de busca:** progressive disclosure of complexity, Sequential API, lazy weight creation, model.build, model.summary, keras.Input, Python of deep learning, model has not been built, weights list is empty

---

## §7.2.2 · A API Funcional: DAGs Multi-Entrada/Multi-Saída, Introspecção de Topologia e Extração de Features (pp. 234–243)

> **Ideia simples:** A maioria dos modelos reais de deep learning não é uma linha reta — eles combinam entradas heterogêneas (texto + metadados + imagens), preveem múltiplas saídas ao mesmo tempo ou se ramificam com skip connections. A API Funcional trata camadas como funções chamáveis sobre objetos simbólicos `KerasTensor`, gerando um grafo acíclico dirigido (DAG) estático que você pode plotar, validar antes do treino, serializar e fatiar para reaproveitar features intermediárias.

Tensores Simbólicos (`KerasTensor`, pp. 234–235, Listing 7.8): A partir de `inputs = keras.Input(shape=(3,), name='my_input')`, `inputs` não guarda números reais — é um `KerasTensor` simbólico com `shape=(None, 3)` e `dtype='float32'`. Chamar `features = layers.Dense(64, activation='relu')(inputs)` passa esse tensor simbólico pela camada e devolve um novo `KerasTensor` de forma `(None, 64)`. Envolver tudo em `keras.Model(inputs=inputs, outputs=outputs)` rastreia o grafo das saídas até as entradas.

Classificador Multi-Entrada e Multi-Saída de Chamados (pp. 236–239, Listings 7.9–7.11): Chollet constrói um roteador de chamados de suporte com três entradas (`title` multi-hot `(None, 10000)`, `text_body` multi-hot `(None, 10000)`, `tags` multi-hot `(None, 100)`), concatenadas com `layers.Concatenate()` em `(None, 20100)`, projetadas por `Dense(64, activation='relu')` e enviadas para duas cabeças de saída: `priority` (`Dense(1, activation='sigmoid')`, perda `mean_squared_error`, métrica `mean_absolute_error`) e `department` (`Dense(4, activation='softmax')`, perda `categorical_crossentropy`, métrica `accuracy`, compilado com `optimizer="adam"` na 3ª Edição MEAP V03, pp. 238–239).

Listas Posicionais vs. Dicionários Nomeados em `compile()` / `fit()` (Listings 7.10–7.11): Você pode passar perdas, entradas e alvos como listas posicionais na mesma ordem declarada em `keras.Model` (Listing 7.10). Mais seguro para manutenção: dê `name=` a cada `Input` e camada de saída e passe dicionários Python `{'title': title_data, ...}` e `{'priority': priority_data, ...}` (Listing 7.11), eliminando bugs silenciosos de ordem trocada.

Introspecção do Grafo, `plot_model()` e Extração de Features (pp. 239–243, Figs. 7.2–7.4, Listings 7.12–7.13): Como um modelo Funcional é uma estrutura de grafo explícita, `keras.utils.plot_model(model, ..., show_shapes=True, show_layer_names=True)` desenha toda a topologia com as dimensões exatas (`None` = batch dinâmico, Figs. 7.2–7.3). Você pode inspecionar `model.layers` (7 camadas: índices 0–2 entradas, 3 `Concatenate`, 4 `dense_10`, 5 `priority`, 6 `department`) e ler `model.layers[3].input` / `.output` (Listing 7.12). Melhor ainda: reaproveitar `features = model.layers[4].output` para plugar uma nova cabeça `difficulty` de 3 classes (`quick`, `medium`, `difficult`) sem recriar o tronco do zero (Listing 7.13, Fig. 7.4).

### Princípio: Estrutura Explícita de Grafo Libera Segurança Estática e Reúso de Features
- **Regra:** Adote a API Funcional como padrão para qualquer arquitetura DAG (multi-entrada, multi-saída, conexões residuais, camadas compartilhadas), nomeie sempre entradas e saídas para usar dicionários e inspecione `plot_model(..., show_shapes=True)` antes de treinar.
- **Por que vale:** Representar a topologia como grafo simbólico de `KerasTensor` garante compatibilidade de shapes na construção, libera depuração visual (`plot_model`), permite serialização limpa e deixa modelos derivados reutilizarem qualquer camada intermediária via `model.layers[i].output`.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta `KerasTensor` (Listing 7.8), constrói o modelo de chamados com 3 entradas e 2 saídas (`vocabulary_size=10000`, `num_tags=100`, `num_departments=4`, Listing 7.9), compara treino por listas vs. dicionários (Listings 7.10–7.11), visualiza o grafo com `plot_model()` (Figs. 7.2–7.3) e faz extração de features via `model.layers[4].output` para acoplar a cabeça `difficulty` de 3 classes (Listings 7.12–7.13, Fig. 7.4, pp. 234–243).

**Inferência:**
- Nota da MEAP V03 (p. 236): Chollet comenta que codificação de texto será vista no 'capítulo 11' (referência remanescente da 2ª edição; na 3ª edição, texto está no Capítulo 14). Observe ainda que `plot_model()` exige `pydot` e `graphviz` instalados; e em modelos multi-saída o Keras soma as perdas das cabeças — quando as escalas diferem muito, passe `loss_weights={...}` em `compile()`.

*Exemplo trabalhado segue diretamente os Listings 7.9, 7.11 e 7.13 (verificados nas págs. PDF 242–247).*

### Exemplo Prático (Criado): Classificador Multi-Entrada / Multi-Saída de Chamados e Extensão por Extração de Features (Listings 7.9, 7.11, 7.13)
- **Cenário:** Rotear chamados de suporte usando título, corpo do texto e tags para prever prioridade e departamento, e depois reutilizar a representação treinada de 64 dimensões para adicionar uma cabeça de dificuldade em 3 classes.
- **Implementação:** Defina nós `keras.Input` nomeados, una com `Concatenate`, conecte duas cabeças nomeadas, compile/treine com dicionários e depois ramifique `difficulty` a partir de `model.layers[4].output`.

```text
import keras
from keras import layers

vocab_size, num_tags, num_departments = 10000, 100, 4

# Listing 7.9: Multi-input, multi-output Functional model
title = keras.Input(shape=(vocab_size,), name="title")
text_body = keras.Input(shape=(vocab_size,), name="text_body")
tags = keras.Input(shape=(num_tags,), name="tags")

features = layers.Concatenate()([title, text_body, tags])       # (None, 20100)
features = layers.Dense(64, activation="relu")(features)        # (None, 64) = model.layers[4]
priority = layers.Dense(1, activation="sigmoid", name="priority")(features)
department = layers.Dense(num_departments, activation="softmax", name="department")(features)

model = keras.Model(inputs=[title, text_body, tags], outputs=[priority, department])

# Listing 7.11: Dict-based compile/fit (immune to ordering bugs)
model.compile(
    optimizer="adam",
    loss={"priority": "mean_squared_error", "department": "categorical_crossentropy"},
    metrics={"priority": ["mean_absolute_error"], "department": ["accuracy"]},
)
# model.fit({"title": title_data, "text_body": text_body_data, "tags": tags_data},
#           {"priority": priority_data, "department": department_data}, epochs=1)

# Listing 7.13: Feature extraction — add 3-class difficulty head reusing dense_10
shared_features = model.layers[4].output
difficulty = layers.Dense(3, activation="softmax", name="difficulty")(shared_features)
new_model = keras.Model(
    inputs=[title, text_body, tags],
    outputs=[priority, department, difficulty],
)
```

- **Resultado:** Produz um DAG inspecionável de 7 camadas (`plot_model` Figs. 7.2–7.3) que se estende de forma limpa para um modelo de 3 cabeças (`Fig. 7.4`) compartilhando os pesos já treinados de `dense_10`.

### Como Aplicar
1. Declare um `keras.Input(shape=..., name=...)` nomeado para cada modalidade de entrada.
2. Componha camadas funcionalmente (`x = layer(x)`) e una ramos com `Concatenate`, `Add` ou `Multiply`.
3. Atribua `name=` explícito a cada cabeça de saída e encapsule em `keras.Model(inputs=..., outputs=...)`.
4. Execute `keras.utils.plot_model(model, show_shapes=True, show_layer_names=True)` para conferir visualmente as conexões.
5. Passe dicionários indexados pelos nomes das entradas e saídas para `compile()`, `fit()` e `evaluate()`.
6. Para extrair representações intermediárias depois, pegue `model.get_layer('...').output` (ou `model.layers[i].output`) e instancie um novo `keras.Model`.
- **Onde usar:** Quase todos os modelos de produção e pesquisa representáveis como DAG estático: pipelines multimodais, cabeças multitarefa, ResNets, blocos Inception, U-Nets, redes Siamesas e Transformers padrão.
- **Quando NÃO usar:** Arquiteturas dinâmicas cujo grafo forward muda a cada amostra em tempo de execução (ex.: Tree-RNNs, laços recursivos de profundidade variável ou ramificação estocástica) — use Subclassing nesses casos.
- **Verificação:** `plot_model(..., show_shapes=True)` exibe exatamente os shapes esperados em cada nó, e `evaluate()` baseado em dicionários relata métricas para cada cabeça nomeada.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Indexar camadas intermediárias por índice numérico frágil (`model.layers[4]`) em produção em vez de nomear a camada e usar `model.get_layer('shared_features').output`.
- [Erro comum] Passar arrays NumPy/tensores brutos em vez de objetos `keras.Input` ao montar um grafo Funcional.
- [Erro comum] Treinar modelos multi-saída com escalas de perda muito discrepantes (ex.: MSE em `[0, 1000]` vs. entropia cruzada em `[0, 2]`) sem configurar `loss_weights`.

### Links
- [related] **deep-learning-python-3e/ch06**: Modelos Funcionais multi-saída operacionalizam simultaneamente as ativações e perdas por tarefa da Tabela da p. 220 do Capítulo 6 em várias cabeças.
- [related] **fundamentos-arq/ch04**: Nomear entradas/saídas e verificar a topologia via `plot_model()` atua como uma função de fitness estrutural que pega erros de conexão antes de gastar treino.

- **Termos de busca:** Functional API, KerasTensor, multi-input multi-output, Concatenate, plot_model, show_shapes, feature extraction, model.layers, DAG, ticket classifier

---

## §7.2.3–7.2.5 · Subclassing de Model, Seus Pontos Cegos e Combinação de Componentes Funcionais e Subclassed (pp. 243–247)

> **Ideia simples:** Fazer subclassing de `keras.Model` dá liberdade total de Python dentro de `call()` — laços, condicionais, recursão — mas cobra um preço real: o Keras perde a visibilidade do grafo de conexão entre camadas, fazendo sumir `plot_model()`, a conectividade no `summary()` e a extração de features pelo grafo. O ponto ótimo para a maioria dos engenheiros é híbrido: montar o DAG externo com a API Funcional e encapsular blocos internos exóticos como subclasses de `Layer` ou `Model`.

Sec. 7.2.3 — Subclassing de `keras.Model` (pp. 243–245, Listing 7.14): Você cria as camadas em `__init__()` e escreve o forward pass de forma imperativa em `call(self, inputs)` (ex.: `CustomerTicketModel(keras.Model)`). Conceitualmente, uma subclasse de `Model` é quase idêntica a uma subclasse de `Layer` (Cap. 3), com a diferença de que `Model` oferece os métodos de ciclo de vida de topo: `fit()`, `evaluate()`, `predict()` e `save()` — use `Layer` para blocos reutilizáveis e `Model` para o objeto externo que você treina e salva. Contrato essencial (p. 245, notas #1–#2): a estrutura passada para `loss`, `metrics` e alvos em `compile()`/`fit()` deve **corresponder exatamente ao que `call()` retorna** (por exemplo, se `call()` retorna uma lista/tupla de dois elementos `[priority, department]`, `loss`, `metrics` e os alvos precisam ser listas de dois elementos), e a estrutura dos dados de entrada deve corresponder exatamente ao que `call()` espera (aqui, um dicionário com as 3 chaves `'title'`, `'text_body'` e `'tags'`).

Cuidado — O que Modelos Subclassed NÃO Suportam (pp. 245–246): Como o forward pass vive dentro de bytecode Python opaco (`call()`), o Keras NÃO conhece o grafo de camadas. Consequências: (1) `model.summary()` não mostra como as camadas se conectam; (2) `keras.utils.plot_model()` não consegue plotar a topologia interna; (3) você NÃO consegue acessar nós intermediários (`layer.output`) para extração de features; e (4) sua superfície de erro aumenta porque o Keras não valida conexões estaticamente antes da execução.

Sec. 7.2.4–7.2.5 — Interoperabilidade Total e a Ferramenta Certa (pp. 246–247, Listings 7.15–7.16): Todos os paradigmas compartilham a mesma interface `Layer`/`Model`: você pode embutir um `Classifier(keras.Model)` subclassed dentro de um modelo Funcional (Listing 7.15) OU chamar um modelo Funcional dentro do `call()` de um `MyModel(keras.Model)` subclassed (Listing 7.16). Veredito de Chollet (Sec. 7.2.5): a API Funcional entrega o melhor equilíbrio — monte o modelo externo com a API Funcional usando `Layer`s customizadas para lógica especial, reservando o subclassing total de `Model` para fluxos dinâmicos que não cabem num DAG.

### Princípio: Casca Funcional, Núcleos Subclassed
- **Regra:** Mantenha a arquitetura externa do modelo na API Funcional para preservar validação estática, `plot_model()` e extração de features, e isole cálculos customizados ou dinâmicos dentro de pequenos blocos subclassed de `Layer` (ou `Model`).
- **Por que vale:** O bytecode Python dentro de `Model.call()` troca introspecção estática de grafo por fluxo de controle arbitrário; confinar o subclassing a sub-blocos autocontidos entrega 100% da expressividade mantendo o sistema externo depurável e inspecionável.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet reescreve o classificador de chamados como `CustomerTicketModel(keras.Model)` (Listing 7.14), contrasta `Layer` vs. `Model` (`fit`/`evaluate`/`predict`/`save`), lista o que modelos subclassed não suportam (pp. 245–246), demonstra aninhamento bidirecional entre Funcional e Subclassed (Listings 7.15–7.16) e recomenda API Funcional + `Layer`s customizadas como ponto ótimo (Sec. 7.2.5, p. 247).

**Inferência:**
- Regra arquitetural inferida: Trate o subclassing de `Model` como válvula de escape — se o seu método `call()` não tem nenhum `if` ou laço Python dependente de valores de tensor em tempo de execução, reescrevê-lo na API Funcional entrega ferramentas estritamente superiores sem perder nenhuma capacidade.

*Exemplo trabalhado segue diretamente os Listings 7.14–7.16 (verificados nas págs. PDF 249–252).*

### Exemplo Prático (Criado): `Classifier` Subclassed Embutido em Modelo Funcional (Listing 7.15) e Vice-Versa (Listing 7.16)
- **Cenário:** Combinar uma cabeça de classificação customizada que escolhe a ativação dinamicamente (`num_classes == 2` -> sigmoid, senão softmax) com um backbone Funcional padrão.
- **Implementação:** Faça subclasse de `keras.Model` para `Classifier`, chame-o sobre um `KerasTensor` simbólico dentro de um modelo Funcional (Listing 7.15) e mostre o padrão inverso embutindo um modelo Funcional dentro de um `MyModel` subclassed (Listing 7.16).

```text
import keras
from keras import layers

# Listing 7.15: Functional model containing a subclassed Model
class Classifier(keras.Model):
    def __init__(self, num_classes=2):
        super().__init__()
        if num_classes == 2:
            num_units, activation = 1, "sigmoid"
        else:
            num_units, activation = num_classes, "softmax"
        self.dense = layers.Dense(num_units, activation=activation)

    def call(self, inputs):
        return self.dense(inputs)

inputs = keras.Input(shape=(3,))
features = layers.Dense(64, activation="relu")(inputs)
outputs = Classifier(num_classes=10)(features)
functional_with_subclassed = keras.Model(inputs=inputs, outputs=outputs)

# Listing 7.16: Subclassed model containing a Functional Model
inner_in = keras.Input(shape=(64,))
inner_out = layers.Dense(1, activation="sigmoid")(inner_in)
binary_classifier = keras.Model(inputs=inner_in, outputs=inner_out)

class MyModel(keras.Model):
    def __init__(self):
        super().__init__()
        self.dense = layers.Dense(64, activation="relu")
        self.classifier = binary_classifier

    def call(self, inputs):
        return self.classifier(self.dense(inputs))
```

- **Resultado:** As duas direções compilam, treinam e executam de forma idêntica — permitindo misturar backbones Funcionais com blocos de pesquisa subclassed sem reescrever nenhum dos lados.

### Como Aplicar
1. Pergunte primeiro: este forward pass pode ser expresso como um DAG estático? Se sim, fique na API Funcional.
2. Se apenas um bloco precisa de matemática customizada ou ramificação dinâmica, faça subclasse de `keras.layers.Layer` (não `keras.Model`) e plugue em um modelo Funcional.
3. Ao fazer subclasse de `keras.Model`, instancie TODAS as camadas dentro de `__init__()` (nunca dentro de `call()`) e conecte-as em `call(self, inputs)`.
4. Lembre que subclasses de `Model` precisam ser chamadas com dados reais (ou `.build()`) antes de `summary()` exibir parâmetros, e não geram grafo no `plot_model()`.
- **Onde usar:** Tree-RNNs, computação adaptativa / roteamento dinâmico, arquiteturas recursivas ou blocos de pesquisa embutidos em modelos Funcionais maiores.
- **Quando NÃO usar:** DAGs padrão feed-forward, residuais ou multimodais onde o subclassing sacrifica sem necessidade a checagem estática de shapes, `plot_model()` e extração fácil de features.
- **Verificação:** Execute um forward pass com entradas fictícias no formato exato de batch/dicionário, confira se `model.trainable_weights` bate com as camadas esperadas e confirme que nenhuma camada é recriada dentro de `call()`.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Instanciar `layers.Dense(...)` dentro de `call()` em vez de `__init__()` (cria pesos novos não treinados a cada forward pass!).
- [Erro comum] Usar subclassing de `Model` por hábito (vindo do `nn.Module` do PyTorch) em um DAG comum e estranhar por que `plot_model()` mostra uma caixa única opaca.
- [Erro comum] Passar uma lista de 3 entradas para um modelo subclassed cujo `call(self, inputs)` espera um dicionário (`inputs['title']`), ou esquecer `super().__init__()`.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: O subclassing de `Model` apoia-se diretamente na mecânica de `keras.Layer` customizada do Capítulo 3 (`__init__`, `build`, `call`, rastreamento de pesos).
- [related] **pragmatic-programmer/ch02**: Misturar componentes Funcionais e subclassed exemplifica ortogonalidade — cada abstração se compõe sem ditar a implementação dos vizinhos.

- **Termos de busca:** Model subclassing, CustomerTicketModel, Layer vs Model, what subclassed models don't support, opaque Python bytecode, mixing Functional and subclassed, nn.Module equivalent, plot_model not working

---

## §7.3 · Estendendo `fit()`: Métricas Customizadas, Callbacks (Avião de Papel → Drone Autônomo) e TensorBoard (pp. 247–258)

> **Ideia simples:** Raramente você precisa abandonar `model.fit()` só porque quer monitoramento customizado, parada antecipada, checkpoints ou métricas de domínio. O Keras permite estender o loop nativo de três formas cirúrgicas: fazer subclasse de `keras.metrics.Metric` para métricas com estado, acoplar `Callback`s nativos ou customizados que transformam `fit()` de um 'avião de papel' em um 'drone autônomo', e visualizar execuções no TensorBoard para acelerar o Ciclo do Progresso.

Fluxo Padrão de Referência (Sec. 7.3, p. 248, Listing 7.17): Chollet define um benchmark limpo em MNIST (`50.000` treino / `10.000` validação / `10.000` teste, `Dense(512, relu) -> Dropout(0.5) -> Dense(10, softmax)`, `adam`, `sparse_categorical_crossentropy`) rodando `compile()` -> `fit()` -> `evaluate()` -> `predict()`. Antes de escrever loops na mão, estenda `fit()` com métricas customizadas e callbacks.

Sec. 7.3.1 — Métricas Customizadas (`keras.metrics.Metric`, pp. 249–250, Listing 7.18): Ao contrário de uma função de perda sem estado, uma métrica acumula estatísticas ao longo de todos os batches de uma época (evitando viés quando o último batch é menor). Faça subclasse de `keras.metrics.Metric` e implemente quatro métodos: `__init__()` (cria variáveis de estado com `self.add_weight(..., initializer='zeros')`, ex.: `mse_sum` e `total_samples`), `update_state(y_true, y_pred, sample_weight=None)` (atualiza com `.assign_add()` usando `keras.ops` agnóstico de backend — `ops.one_hot`, `ops.sum`, `ops.square`), `result()` (retorna `ops.sqrt(self.mse_sum / self.total_samples)`) e `reset_state()` (zera as variáveis com `.assign(0.0)` entre épocas).

Sec. 7.3.2–7.3.3 — Callbacks Nativos e Customizados (pp. 250–255, Listings 7.19–7.20, Fig. 7.5): Sem callbacks, chamar `model.fit()` é como lançar um avião de papel — depois de soltar, você não corrige a rota. Até a familiar **barra de progresso do `fit()` é implementada como um callback** (p. 251)! Callbacks transformam o treino em um drone autônomo que observa seu próprio estado e reage dinamicamente: `EarlyStopping`, `ModelCheckpoint(filepath='...keras', monitor='val_loss', save_best_only=True)` (pré-requisito essencial, Listing 7.19 nota #8, p. 252: qualquer métrica monitorada por callbacks, como `'accuracy'` ou `'val_accuracy'`, **deve ser incluída em `model.compile(metrics=[...])`** e `validation_data` precisa ser passado ao `fit()` ao monitorar métricas de validação — caso contrário o Keras não rastreia a métrica e lança erro) (além de salvamento manual via `model.save("my_checkpoint_path.keras")` e recarga via `keras.models.load_model("checkpoint_path.keras")`, p. 252), `LearningRateScheduler`, `ReduceLROnPlateau` e `CSVLogger`. Para criar o seu, faça subclasse de `keras.callbacks.Callback` e sobrescreva qualquer um dos seis ganchos: `on_train_begin`, `on_train_end`, `on_epoch_begin`, `on_epoch_end`, `on_batch_begin` e `on_batch_end(batch, logs)`, todos recebendo o dicionário `logs` com informações sobre o batch, a época ou a execução de treino anterior (como métricas de treino e validação), enquanto `on_epoch_*`/`on_batch_*` também recebem o índice inteiro da época ou do batch como primeiro argumento (p. 253) — como `LossHistory` (Listing 7.20, Fig. 7.5), que registra a perda de cada um dos `1.563` batches da época 0 do MNIST e salva `plot_at_epoch_{epoch}.png` (`dpi=300`).

Sec. 7.3.4 — Monitoramento com TensorBoard e o Ciclo do Progresso (pp. 255–258, Figs. 7.6–7.7): Boa engenharia e pesquisa dependem de encurtar o Ciclo do Progresso (Fig. 7.6): `Ideia` --(Keras)--> `Experimento` --(GPUs/TPUs)--> `Resultados` --(TensorBoard)--> `Ideia`. Anexe `keras.callbacks.TensorBoard(log_dir=...)`, rode `tensorboard --logdir ...` (ou `%load_ext tensorboard` + `%tensorboard --logdir ...` no Colab) e acompanhe curvas suavizadas e brutas ao vivo (Fig. 7.7 mostra `epoch_accuracy` no MNIST chegando a `train 0.9815` vs. `validation 0.9808` no passo 9 com `smoothing=0.6`), oferecendo quatro capacidades principais (p. 256): monitorar visualmente métricas durante o treino, visualizar a arquitetura do modelo, visualizar **histogramas de ativações e gradientes** e **explorar embeddings em 3D**.

### Princípio: Instrumente `fit()` Antes de Substituí-lo
- **Regra:** Mantenha `model.fit()` como motor padrão para tarefas supervisionadas, estendendo-o com subclasses com estado de `keras.metrics.Metric`, callbacks `EarlyStopping` + `ModelCheckpoint` e logs no `TensorBoard` para encurtar cada volta do Ciclo do Progresso.
- **Por que vale:** O `fit()` nativo cuida automaticamente de embaralhamento, batching, validação, compilação de grafo por backend, reset de métricas e execução distribuída — escrever loop manual só para logar métrica ou salvar checkpoint duplica encanamento frágil.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet percorre o fluxo padrão no MNIST (`compile/fit/evaluate/predict`, Listing 7.17), a métrica customizada `RootMeanSquaredError` com `add_weight`/`update_state`/`result`/`reset_state` (Listing 7.18), callbacks nativos `EarlyStopping` + `ModelCheckpoint` (Listing 7.19, formato `.keras`), o callback customizado `LossHistory` com 6 ganchos (Listing 7.20, Fig. 7.5), o Ciclo do Progresso (Fig. 7.6) e o monitoramento no TensorBoard (Fig. 7.7, pp. 247–258).

**Inferência:**
- Errata da MEAP V03 (Listing 7.19, p. 252, verificada na pág. PDF 257): O código imprime `EarlyStopping(monitor='accuracy', patience=1)` enquanto o comentário #3 diz 'Monitora a acurácia de validação do modelo' — em treino real você quase sempre quer `monitor='val_accuracy'` (ou `monitor='val_loss'`) junto com `validation_data=...`! Lembre também que `patience=1` interrompe após 2 épocas sem melhora (1 época de tolerância após o pico).

*Exemplo trabalhado combina os Listings 7.18–7.20 com a correção de `val_accuracy` da errata MEAP destacada (verificados nas págs. PDF 254–259).*

### Exemplo Prático (Criado): Métrica Customizada RMSE com Estado + Pilha de Callbacks de Produção (`EarlyStopping`, `ModelCheckpoint`, `TensorBoard`)
- **Cenário:** Acompanhar RMSE exato por época em previsões de probabilidade multiclasse enquanto salva automaticamente apenas o melhor checkpoint de validação e envia curvas ao TensorBoard.
- **Implementação:** Faça subclasse de `keras.metrics.Metric` usando `keras.ops` agnóstico de backend e passe `[EarlyStopping, ModelCheckpoint, TensorBoard]` para `model.fit()`.

```text
import keras
from keras import ops

# Listing 7.18: Stateful backend-agnostic custom metric
class RootMeanSquaredError(keras.metrics.Metric):
    def __init__(self, name="rmse", **kwargs):
        super().__init__(name=name, **kwargs)
        self.mse_sum = self.add_weight(name="mse_sum", initializer="zeros")
        self.total_samples = self.add_weight(name="total_samples", initializer="zeros")

    def update_state(self, y_true, y_pred, sample_weight=None):
        y_true = ops.one_hot(y_true, num_classes=ops.shape(y_pred)[1])
        mse = ops.sum(ops.square(y_true - y_pred))
        self.mse_sum.assign_add(mse)
        num_samples = ops.shape(y_pred)[0]
        self.total_samples.assign_add(num_samples)

    def result(self):
        return ops.sqrt(self.mse_sum / self.total_samples)

    def reset_state(self):
        self.mse_sum.assign(0.0)
        self.total_samples.assign(0.0)

# Listing 7.19 (with val_accuracy fix noted) + Sec 7.3.4 TensorBoard
callbacks = [
    keras.callbacks.EarlyStopping(monitor="val_accuracy", patience=2),
    keras.callbacks.ModelCheckpoint(
        filepath="best_model.keras", monitor="val_loss", save_best_only=True
    ),
    keras.callbacks.TensorBoard(log_dir="./tb_logs"),
]
```

- **Resultado:** Calcula o RMSE exato da época mesmo com último batch menor, grava em disco só o melhor checkpoint `.keras`, interrompe épocas desperdiçadas automaticamente e gera curvas ao vivo no TensorBoard.

### Como Aplicar
1. Em métricas customizadas, acumule numerador e denominador separadamente com `self.add_weight()` em vez de fazer média das médias de batch.
2. Implemente sempre `reset_state()` em métricas customizadas para a época 2 não se contaminar com os totais da época 1.
3. Combine `EarlyStopping` com `ModelCheckpoint(save_best_only=True)` e passe sempre `validation_data=...` ao monitorar métricas `val_*`.
4. Use a extensão moderna `.keras` para checkpoints e recarregue com `keras.models.load_model()`.
5. Anexe `keras.callbacks.TensorBoard(log_dir=...)` com um subdiretório único por experimento para comparar curvas lado a lado.
- **Onde usar:** Todo treino supervisionado mais longo que um teste rápido — callbacks e TensorBoard transformam rodadas noturnas cegas em experimentos seguros, auditáveis e interrompíveis.
- **Quando NÃO usar:** Não coloque I/O síncrono pesado (como salvar PNGs a cada batch!) dentro de `on_batch_end()` — acumule escalares leves por batch e gere gráficos ou arquivos em `on_epoch_end()`.
- **Verificação:** Verifique se `reset_state()` zera os pesos da métrica entre épocas, confirme que `best_model.keras` recarrega sem erro via `keras.models.load_model()` e valide se o TensorBoard mostra as séries `train` e `validation`.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Monitorar `'val_loss'` em `EarlyStopping` ou `ModelCheckpoint` sem passar `validation_data` para `fit()` (o callback apenas emite aviso e nunca dispara).
- [Erro comum] Esquecer `reset_state()` em uma `keras.metrics.Metric` customizada, gerando média acumulada de todas as épocas em vez do valor da época atual.
- [Erro comum] Usar `EarlyStopping(monitor='accuracy')` em vez de `'val_accuracy'` — a acurácia de treino continua subindo enquanto o modelo faz overfitting e a parada não dispara.
- [Erro comum] Gravar todas as execuções exatamente no mesmo `log_dir` do TensorBoard sem subdiretórios por rodada, embaralhando curvas de experimentos diferentes.

### Links
- [related] **deep-learning-python-3e/ch05**: EarlyStopping e ModelCheckpoint automatizam o ponto de parada guiado por validação do Capítulo 5 logo antes do overfitting degradar a generalização.
- [related] **ai-engineering/ch03**: O Ciclo do Progresso de Chollet (Ideia -> Experimento -> Resultados via TensorBoard) é a contraparte em deep learning do ciclo iterativo guiado por avaliação de Chip Huyen.

- **Termos de busca:** custom metric, RootMeanSquaredError, add_weight, update_state, reset_state, Callbacks, EarlyStopping, ModelCheckpoint, LossHistory, TensorBoard, Loop of Progress, paper airplane autonomous drone, save_best_only

---

## §7.4.1–7.4.3 · Loops de Treinamento e Métricas de Baixo Nível em TensorFlow, PyTorch e JAX (pp. 258–269)

> **Ideia simples:** Quando o seu algoritmo sai do aprendizado supervisionado padrão — como GANs, difusão, aprendizado autossupervisionado ou aprendizado por reforço — você precisa escrever seu próprio passo de treino. Como a diferenciação automática é específica de cada backend, o Keras 3 oferece padrões explícitos para TensorFlow (`GradientTape`), PyTorch (`loss.backward()` + `torch.no_grad()` + `zero_grad()`) e JAX (`model.stateless_call`, `jax.value_and_grad`, `optimizer.stateless_apply` e métricas stateless).

Sec. 7.4.1 — Treino vs. Inferência e Pesos Treináveis vs. Não Treináveis (pp. 259–260): Duas sutilezas críticas separam o forward pass de treino do de inferência. Primeiro, passe `training=True` durante os passos de gradiente (`model(inputs, training=True)`) para camadas como `Dropout` agirem estocasticamente, e `training=False` na avaliação/inferência. Segundo, separe `model.trainable_weights` (atualizados por backprop — kernels/biases de `Dense`, filtros `Conv`) de `model.non_trainable_weights` (atualizados no forward pass, NÃO por gradiente — ex.: média e variância móveis de `BatchNormalization`, que Chollet destaca ser a ÚNICA camada nativa do Keras com pesos não treináveis!). Calcule gradientes apenas em relação a `model.trainable_weights`.

Sec. 7.4.2 — Mecânica de `train_step` por Backend (pp. 260–268):
• TensorFlow (pp. 260–261): Abra `with tf.GradientTape() as tape:`, rode `predictions = model(inputs, training=True)`, calcule `loss = loss_fn(targets, predictions)`, obtenha `gradients = tape.gradient(loss, model.trainable_weights)` e aplique `optimizer.apply(gradients, model.trainable_weights)`.
• PyTorch (pp. 261–263): No backend PyTorch, **todas as camadas e modelos Keras herdam de `torch.nn.Module`** e expõem a API nativa de `Module` (interagindo via `loss.backward()`, `weight.value.grad` e `model.zero_grad()`). Rode `predictions = model(inputs, training=True)` e `loss = loss_fn(targets, predictions)`, limpe gradientes com `model.zero_grad()`, rode `loss.backward()` para preencher `.value.grad` em cada variável Keras, extraia `gradients = [v.value.grad for v in model.trainable_weights]` e envolva `with torch.no_grad(): optimizer.apply(gradients, model.trainable_weights)` para o autograd do PyTorch não rastrear a atualização dos pesos!
• JAX (pp. 263–268): Como transformações do JAX exigem funções puras sem mutação de estado, inicialize `optimizer.build(model.trainable_variables)` antes, escreva uma `compute_loss_and_updates(trainable_variables, non_trainable_variables, inputs, targets)` pura usando `model.stateless_call(trainable_variables, non_trainable_variables, inputs, training=True)` e retornando `(loss, non_trainable_variables)`. Diferencie com `grad_fn = jax.value_and_grad(compute_loss_and_updates, has_aux=True)` (diferencia em relação ao arg 0 = `trainable_variables` devolvendo `non_trainable_variables` como auxiliar), atualize sem mutação via `optimizer.stateless_apply(optimizer_variables, grads, trainable_variables)` — isso é necessário porque, diferentemente do `keras.optimizers.SGD` puro, todo outro otimizador do Keras (como Adam) mantém **variáveis auxiliares (em especial estado de momentum)** atualizadas a cada passo para acelerar o treino, exigindo uma função stateless no JAX que receba e devolva essas variáveis (p. 266) e propague `state = (trainable_variables, non_trainable_variables, optimizer_variables)` a cada passo.

Sec. 7.4.3 — Uso de Métricas em Baixo Nível (pp. 268–269): Em TF e PyTorch, conduza qualquer métrica manualmente com `update_state()`, `result()` e `reset_state()` entre épocas, usando `keras.metrics.Mean()` para média móvel de perda escalar. Em funções puras de JAX, mutação é proibida — use a API stateless paralela: `metric_variables = metric.variables`, `metric.stateless_update_state(...)`, `metric.stateless_result(...)` e `metric.stateless_reset_state()`.

### Princípio: Diferencie Apenas o Estado Treinável e Respeite o Modelo de Estado de Cada Backend
- **Regra:** Passe sempre `training=True` em passos customizados de treino, diferencie estritamente em relação a `trainable_weights` e siga o contrato exato de autograd de cada backend (tape no TF, `zero_grad` + `no_grad` no PyTorch, propagação pura stateless no JAX).
- **Por que vale:** Omitir `training=True` desliga o Dropout em silêncio; diferenciar `non_trainable_weights` corrompe estatísticas do BatchNorm; esquecer `torch.no_grad()` vaza memória no grafo autograd; mutar variáveis dentro de `jax.jit` dispara erros de tracer.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explica `training=True/False` e `trainable_weights` vs. `non_trainable_weights` (`BatchNormalization` como a única camada nativa do Keras com pesos não treináveis, Sec. 7.4.1), implementa funções `train_step` independentes em TensorFlow, PyTorch e JAX (`stateless_call`, `jax.value_and_grad(..., has_aux=True)`, `optimizer.build()`, `optimizer.stateless_apply`, Sec. 7.4.2) e mostra métricas de baixo nível com estado e stateless no JAX (`Mean`, `stateless_update_state`, Sec. 7.4.3, pp. 258–269).

**Inferência:**
- Erratas da MEAP V03 (verificadas diretamente nas págs. PDF 268–270): (1) Na p. 264 o trecho introdutório imprime `model.stateless_call(inputs, trainable_weights, non_trainable_weights)` com ordem trocada de argumentos, enquanto a p. 265 traz a assinatura real do Keras 3 `model.stateless_call(trainable_variables, non_trainable_variables, inputs, training=True)`. (2) Os trechos chamam `keras.config.set_backend(...)` antes de `import keras` — em scripts Python reais, defina `os.environ['KERAS_BACKEND'] = 'jax'` (ou `'torch'` / `'tensorflow'`) ANTES de importar `keras`. (3) A Sec. 7.4 (p. 258) cita o 'capítulo 12' para aprendizado generativo (Capítulo 17 na 3ª edição).

*Exemplo trabalhado sintetiza os padrões exatos de `train_step` de baixo nível nos três backends da Sec. 7.4.2 (usando a assinatura JAX correta da p. 265).*

### Exemplo Prático (Criado): `train_step` Mínimo de Baixo Nível Lado a Lado em TensorFlow, PyTorch e JAX (Sec. 7.4.2)
- **Cenário:** Implementar um passo manual de descida de gradiente nos três backends do Keras 3 respeitando a semântica de autograd e estado de cada motor.
- **Implementação:** Mostre o núcleo exato do passo em TF (`GradientTape`), PyTorch (`zero_grad` + `backward` + `torch.no_grad`) e JAX (`stateless_call` + `value_and_grad(has_aux=True)` + `stateless_apply`).

```text
# --- 1) TensorFlow backend ---
def tf_train_step(inputs, targets):
    with tf.GradientTape() as tape:
        preds = model(inputs, training=True)
        loss = loss_fn(targets, preds)
    grads = tape.gradient(loss, model.trainable_weights)
    optimizer.apply(grads, model.trainable_weights)
    return loss

# --- 2) PyTorch backend ---
def torch_train_step(inputs, targets):
    preds = model(inputs, training=True)
    loss = loss_fn(targets, preds)
    model.zero_grad()
    loss.backward()
    grads = [v.value.grad for v in model.trainable_weights]
    with torch.no_grad():
        optimizer.apply(grads, model.trainable_weights)
    return loss

# --- 3) JAX backend (pure, stateless — verified p. 265 signature) ---
optimizer.build(model.trainable_variables)
def compute_loss_and_updates(trainable_vars, non_trainable_vars, inputs, targets):
    preds, non_trainable_vars = model.stateless_call(
        trainable_vars, non_trainable_vars, inputs, training=True
    )
    return loss_fn(targets, preds), non_trainable_vars

grad_fn = jax.value_and_grad(compute_loss_and_updates, has_aux=True)

@jax.jit
def jax_train_step(state, inputs, targets):
    trainable_vars, non_trainable_vars, opt_vars = state
    (loss, non_trainable_vars), grads = grad_fn(
        trainable_vars, non_trainable_vars, inputs, targets
    )
    trainable_vars, opt_vars = optimizer.stateless_apply(opt_vars, grads, trainable_vars)
    return loss, (trainable_vars, non_trainable_vars, opt_vars)
```

- **Resultado:** Os três loops executam atualizações de gradiente idênticas sobre a mesma arquitetura Keras, deixando claro como cada backend troca mutabilidade por pureza funcional.

### Como Aplicar
1. Confirme se a tarefa realmente não cabe no `fit()` padrão (ex.: GANs, RL, múltiplos otimizadores ou grafos de perda customizados).
2. Passe sempre `training=True` nos passos de treino e `training=False` nos passos de avaliação.
3. Mire apenas em `model.trainable_weights` (nunca `model.weights`, que inclui estatísticas não treináveis do BatchNorm).
4. No PyTorch, limpe gradientes com `model.zero_grad()` e envolva `optimizer.apply()` em `with torch.no_grad():`.
5. No JAX, chame `optimizer.build(model.trainable_variables)` uma vez, use `stateless_call` / `stateless_apply` / `stateless_update_state` e retorne as tuplas de estado atualizadas.
6. Zere as métricas ao fim de cada época (`metric.reset_state()` ou `metric.stateless_reset_state()`).
- **Onde usar:** Modelos generativos (VAEs, GANs, difusão), aprendizado autossupervisionado contrastivo, aprendizado por reforço, acumulação de gradientes ou otimizadores de pesquisa.
- **Quando NÃO usar:** Classificação ou regressão supervisionada comum — fique com `fit()` (ou sobrescreva `Model.train_step()` na Sec. 7.4.4) para manter callbacks, batching e compilação JIT de graça.
- **Verificação:** Verifique se a perda cai monotonicamente em um teste rápido de overfitting em 1 batch, se `non_trainable_weights` atualizam quando há `BatchNormalization` e se a memória GPU no PyTorch fica estável entre iterações (confirmando `torch.no_grad()`).

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Esquecer `with torch.no_grad():` em volta de `optimizer.apply()` no PyTorch, fazendo o autograd rastrear atualizações de pesos e vazar memória.
- [Erro comum] Passar `model.weights` em vez de `model.trainable_weights` para `tape.gradient()` ou `optimizer.apply()`.
- [Erro comum] Esquecer `optimizer.build(model.trainable_variables)` antes de ler `optimizer.variables` no JAX (as variáveis ficam vazias até o build!).
- [Erro comum] Chamar `metric.update_state()` com estado dentro de uma função `@jax.jit` em vez de `metric.stateless_update_state()`.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: Estende diretamente a introdução do Capítulo 3 a `tf.GradientTape`, autograd do PyTorch e `value_and_grad` do JAX para passos completos de treino de modelos Keras.
- [related] **deep-learning-python-3e/ch05**: Passar `training=False` na avaliação preserva a separação limpa entre treino e validação essencial para medir generalização com honestidade no Capítulo 5.

- **Termos de busca:** custom training loop, training=True, trainable_weights, non_trainable_weights, BatchNormalization, GradientTape, torch.no_grad, zero_grad, stateless_call, stateless_apply, jax.value_and_grad, has_aux, stateless_update_state, keras.metrics.Mean

---

## §7.4.4–7.5 · O Melhor dos Dois Mundos: Sobrescrevendo `Model.train_step()` com `fit()`, `compute_loss()` e `self.metrics` (pp. 269–281)

> **Ideia simples:** Mesmo quando você precisa de matemática de gradiente customizada, quase NUNCA precisa reescrever do zero o loop externo de épocas, batches e callbacks. Sobrescreva `train_step()` em uma subclasse de `keras.Model` para que `model.fit()` continue entregando batching, callbacks, TensorBoard, validação, compilação JIT automática (`@tf.function` / `@jax.jit`), `self.compute_loss()` e `self.metrics` de graça.

Sec. 7.4.4 — Sobrescrevendo `Model.train_step()` (pp. 269–276, Listing 7.21): Escrever o loop inteiro do zero abre mão dos callbacks do `fit()`, do TensorBoard, dos pipelines de dados e da compilação automática. Em vez disso, faça subclasse de `keras.Model` (você AINDA pode montar a arquitetura com a API Funcional e instanciar `CustomModel(inputs, outputs)`!) e sobrescreva APENAS `train_step()`:
• Assinatura em TensorFlow e PyTorch: `def train_step(self, data):` desempacota `inputs, targets = data`, executa um passo de gradiente, atualiza os rastreadores e retorna um dicionário `{m.name: m.result() for m in self.metrics}`. Se usar rastreadores manuais, defina `@property def metrics(self): return [self.loss_tracker]` para o `fit()` chamar `.reset_state()` automaticamente no início de cada época. Além disso, o `fit()` compila o `train_step` do TF automaticamente — sem precisar de `@tf.function` manual!
• Assinatura em JAX: `def train_step(self, state, data):` desempacota a 4-tupla `state = (trainable_variables, non_trainable_variables, optimizer_variables, metrics_variables)`, chama `jax.value_and_grad(self.compute_loss_and_updates, has_aux=True)`, atualiza pesos via `self.optimizer.stateless_apply(...)` e retorna `(logs, (trainable_variables, non_trainable_variables, optimizer_variables, metrics_variables))`. O Keras aplica `@jax.jit` automaticamente em `train_step()`!

Sec. 7.4.5 — Integrando Perda e Métricas do `compile()` em `train_step()` (pp. 276–281): Fixar `loss_fn` e `loss_tracker` dentro de `CustomModel` impede reusar a classe com outros argumentos de `compile(loss=..., metrics=...)`. Após chamar `compile()`, `CustomModel` expõe automaticamente dois auxiliares: (1) `self.compute_loss(y=targets, y_pred=predictions)` — que soma a perda passada a `compile()` MAIS eventuais perdas de regularização das camadas (como L2 `kernel_regularizer`); e (2) `self.metrics` — a lista completa de métricas de `compile()` MAIS uma métrica nativa chamada `'loss'` que acompanha a perda média. Em TF e PyTorch, percorra `self.metrics` chamando `metric.update_state(loss)` quando `metric.name == 'loss'` ou `metric.update_state(targets, predictions)` nos demais casos. No JAX, fatie `metrics_variables` por `len(metric.variables)`, chame `stateless_update_state`/`stateless_result` e reempacote `new_metrics_vars` na 4-tupla retornada.

Sec. 7.5 — Resumo do Capítulo 7 (p. 281): (1) Espectro de modelagem: Sequential -> Funcional -> Subclassing (Funcional + `Layer`s customizadas é o ponto ótimo padrão, e todos interoperam); (2) O `fit()` nativo se estende de forma limpa via `Metric`s customizadas, `Callback`s nativos/customizados e TensorBoard; (3) Quando lógica de treino customizada é necessária, sobrescrever `Model.train_step()` une autograd customizado com todo o poder do `fit()`.

### Princípio: Customize o Passo, Mantenha o Motor
- **Regra:** Sobrescreva `Model.train_step()` em uma subclasse `CustomModel(inputs, outputs)` construída com a API Funcional e delegue perda/métricas para `self.compute_loss()` e `self.metrics` em vez de escrever um loop externo de épocas do zero.
- **Por que vale:** Sobrescrever apenas `train_step()` preserva compilação JIT automática por backend, callbacks `EarlyStopping`/`ModelCheckpoint`/`TensorBoard`, perdas de regularização via `self.compute_loss()` e reset automático de métricas por época, liberando liberdade total sobre o cálculo de gradientes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet demonstra a sobrescrita de `CustomModel.train_step()` em TF (Listing 7.21, pp. 270–272), PyTorch (pp. 272–274) e JAX (pp. 274–276), explica a compilação JIT automática e `@property def metrics`, atualiza os três backends para `self.compute_loss()` e `self.metrics` na Sec. 7.4.5 (pp. 276–281) e fecha com o resumo do Capítulo 7 (Sec. 7.5, p. 281).

**Inferência:**
- Erratas da MEAP V03 (verificadas diretamente nas págs. PDF 276–285): (1) No Listing 7.21 em TF (p. 271) e na Sec. 7.4.5 TF (p. 277), o trecho usa a variável global `model.trainable_weights` dentro de `CustomModel.train_step(self, data)` — use sempre `self.trainable_weights`! (2) No `CustomModel.train_step` em PyTorch (pp. 273 e 278), o trecho omite `self.zero_grad()` antes de `loss.backward()` — chame sempre `self.zero_grad()` antes de `loss.backward()` para não acumular gradientes entre batches! (3) Repare que `CustomModel(inputs, outputs)` permite combinar topologia da API Funcional com `train_step()` customizado sem perder `plot_model()` nem `summary()`.

*Exemplo trabalhado reflete a Sec. 7.4.5 (padrões TF + JAX) com a correção de `self.trainable_weights` aplicada (verificados nas págs. PDF 281–285).*

### Exemplo Prático (Criado): Topologia Funcional + `train_step()` Customizado com `self.compute_loss()` e `self.metrics` (Sec. 7.4.5)
- **Cenário:** Manter a introspecção de grafo da API Funcional E os callbacks/métricas do `fit()` assumindo controle total do passo de gradiente em TensorFlow ou JAX.
- **Implementação:** Faça subclasse de `keras.Model`, sobrescreva `train_step()` usando `self.compute_loss()` e `self.metrics`, e instancie `CustomModel(inputs, outputs)` a partir de tensores Funcionais.

```text
import keras
from keras import layers

# TensorFlow version (Sec. 7.4.5, using self.trainable_weights)
class CustomTFModel(keras.Model):
    def train_step(self, data):
        inputs, targets = data
        with tf.GradientTape() as tape:
            predictions = self(inputs, training=True)
            loss = self.compute_loss(y=targets, y_pred=predictions)  # includes layer reg losses
        gradients = tape.gradient(loss, self.trainable_weights)
        self.optimizer.apply(gradients, self.trainable_weights)
        for metric in self.metrics:
            if metric.name == "loss":
                metric.update_state(loss)
            else:
                metric.update_state(targets, predictions)
        return {m.name: m.result() for m in self.metrics}

# JAX version (Sec. 7.4.5, pure 4-tuple state threading)
class CustomJAXModel(keras.Model):
    def compute_loss_and_updates(self, trainable_vars, non_trainable_vars, inputs, targets, training=False):
        preds, non_trainable_vars = self.stateless_call(
            trainable_vars, non_trainable_vars, inputs, training=training
        )
        loss = self.compute_loss(y=targets, y_pred=preds)
        return loss, (preds, non_trainable_vars)

    def train_step(self, state, data):
        trainable_vars, non_trainable_vars, opt_vars, metrics_vars = state
        inputs, targets = data
        grad_fn = jax.value_and_grad(self.compute_loss_and_updates, has_aux=True)
        (loss, (preds, non_trainable_vars)), grads = grad_fn(
            trainable_vars, non_trainable_vars, inputs, targets, training=True
        )
        trainable_vars, opt_vars = self.optimizer.stateless_apply(opt_vars, grads, trainable_vars)
        new_metrics_vars, logs = [], {}
        for metric in self.metrics:
            start = len(new_metrics_vars)
            m_vars = metrics_vars[start : start + len(metric.variables)]
            if metric.name == "loss":
                m_vars = metric.stateless_update_state(m_vars, loss)
            else:
                m_vars = metric.stateless_update_state(m_vars, targets, preds)
            logs[metric.name] = metric.stateless_result(m_vars)
            new_metrics_vars += m_vars
        return logs, (trainable_vars, non_trainable_vars, opt_vars, new_metrics_vars)
```

- **Resultado:** Instanciar `CustomTFModel(inputs, outputs)` ou `CustomJAXModel(inputs, outputs)` preserva inspeção completa do grafo Funcional, compilação JIT automática, perdas de regularização das camadas e todos os callbacks do `fit()`.

### Como Aplicar
1. Monte a arquitetura com a API Funcional (`inputs -> ... -> outputs`) e passe `(inputs, outputs)` para sua subclasse `CustomModel`.
2. Chame `self.compute_loss(y=targets, y_pred=predictions)` para somar automaticamente a perda de `compile()` E as perdas de regularização das camadas.
3. Atualize cada métrica em `self.metrics` — passando `(loss)` quando `metric.name == 'loss'` e `(targets, predictions)` nos demais casos.
4. Em `train_step()` no PyTorch, chame sempre `self.zero_grad()` antes de `loss.backward()` e envolva `self.optimizer.apply()` em `with torch.no_grad():`.
5. Em `train_step(self, state, data)` no JAX, fatie `metrics_variables` usando `len(metric.variables)` e retorne `(logs, 4_tupla_atualizada)`.
6. Dispense `@tf.function` / `@jax.jit` manuais — o `fit()` compila `train_step()` automaticamente (use `compile(..., run_eagerly=True)` só temporariamente ao depurar).
- **Onde usar:** VAEs, GANs, perdas contrastivas/autossupervisionadas, recorte/acumulação de gradientes ou objetivos com múltiplos termos onde você ainda quer os callbacks, TensorBoard, validação e pipeline de dados do `fit()`.
- **Quando NÃO usar:** Ambientes de RL multiagente ou agendamentos irregulares de meta-learning onde o próprio loop externo de coleta de dados não é uma iteração de épocas sobre batches do `fit()`.
- **Verificação:** Confirme se `model.fit(..., callbacks=[EarlyStopping(...), TensorBoard(...)], validation_data=...)` roda de ponta a ponta, imprime `loss` e métricas do `compile()` a cada época e zera os valores das métricas corretamente entre épocas.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Esquecer de sobrescrever `@property def metrics` ao usar `self.loss_tracker` manual (faz as médias acumularem de uma época para a outra sem zerar).
- [Erro comum] Chamar `self.loss(targets, predictions)` direto em vez de `self.compute_loss(y=targets, y_pred=predictions)`, descartando em silêncio as perdas de regularização das camadas (`kernel_regularizer` / `activity_regularizer`)!
- [Erro comum] Copiar o `CustomModel.train_step` em PyTorch da MEAP sem `self.zero_grad()` (acumula gradientes entre todos os batches) ou copiar `model.trainable_weights` em vez de `self.trainable_weights`.
- [Erro comum] Retornar a ordem errada na tupla do `train_step()` em JAX (precisa ser `(trainable_variables, non_trainable_variables, optimizer_variables, metrics_variables)`).

### Links
- [related] **deep-learning-python-3e/ch05**: Usar `self.compute_loss()` garante que as perdas de regularização L1/L2 do Capítulo 5 anexadas às camadas nunca sejam descartadas por acidente em um `train_step()` customizado.
- [related] **legacy-code/ch04**: Sobrescrever uma única costura bem definida (`Model.train_step`) preservando todo o arcabouço do `fit()` espelha o princípio de extensão por costuras de Michael Feathers.

- **Termos de busca:** CustomModel, train_step, self.compute_loss, self.metrics, property def metrics, regularization losses, JAX 4-tuple state, run_eagerly, custom fit, zero_grad bug

---

## Todas as 7 Figuras Inspecionadas (Redesenhos Originais)

### Fig. 7.1 (p. 231, PDF 236) — Divulgação Progressiva de Complexidade na Construção de Modelos
- **O que mostra:** Um espectro em quatro estágios, indo de Sequential + camadas prontas (iniciantes), passando por API Funcional + camadas prontas e Funcional + componentes customizados (engenheiros), até Subclassing total de Model (pesquisadores).
- **Como ler:** Leia da esquerda para a direita como aumento de flexibilidade e menor abstração: avance para a direita só quando o problema exigir recursos indisponíveis à esquerda.
- **Insight:** O Keras não obriga a escolher entre facilidade e poder — cada estágio compartilha a mesma base Layer/Model e interopera sem atrito.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-01.svg

```text
[Stage 1: Sequential + built-in] -> [Stage 2: Functional + built-in] -> [Stage 3: Functional + custom] -> [Stage 4: Subclassing]
  <-- Higher abstraction, fewer bugs                                              Total research flexibility -->
```

### Fig. 7.2 (p. 240, PDF 245) — Gráfico Básico de Topologia via plot_model(model)
- **O que mostra:** Diagrama padrão de conectividade do classificador de chamados com 3 entradas e 2 saídas mostrando apenas as classes das camadas (3x InputLayer -> Concatenate -> Dense -> 2x Dense).
- **Como ler:** Siga as setas de cima para baixo desde os três nós de entrada convergindo em Concatenate, passando pela camada Dense compartilhada e bifurcando para duas cabeças Dense.
- **Insight:** Modelos Funcionais são grafos explícitos que podem ser auditados visualmente antes de escrever uma única linha de treino.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-02.svg

```text
[InputLayer]  [InputLayer]  [InputLayer]
      \            |            /
       -----> [Concatenate] <---
                   |
                [Dense]
               /       \
           [Dense]   [Dense]
```

### Fig. 7.3 (p. 241, PDF 246) — Grafo Funcional Anotado com Formas e Nomes de Camadas
- **O que mostra:** plot_model(model, show_shapes=True, show_layer_names=True) revelando nomes e formas exatas: title (None, 10000), text_body (None, 10000), tags (None, 100) -> concatenate (None, 20100) -> dense_10 (None, 64) -> priority (None, 1) e department (None, 4).
- **Como ler:** Observe a primeira dimensão None (batch variável) e confira a soma exata das larguras em Concatenate (10000 + 10000 + 100 = 20100) antes de reduzir para 64 e dividir em 1 e 4.
- **Insight:** Ativar show_shapes=True e show_layer_names=True transforma plot_model() em um depurador estático de dimensões para DAGs multimodais complexos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-03.svg

```text
title (None,10000)   text_body (None,10000)   tags (None,100)
         \                     |                    /
          ----------> concatenate (None,20100) <----
                               |
                       dense_10 (None,64)
                         /            \
            priority (None,1)      department (None,4)
```

### Fig. 7.4 (p. 243, PDF 248) — Extração de Features: Reutilizando a Camada Intermediária dense_10
- **O que mostra:** O modelo Funcional estendido de 3 saídas reutilizando model.layers[4].output (dense_10, forma (None, 64)) para acoplar uma nova cabeça difficulty de 3 classes (quick, medium, difficult) ao lado de priority e department.
- **Como ler:** Acompanhe o ramo tracejado âmbar saindo de dense_10 para a nova cabeça difficulty (None, 3) enquanto todas as camadas anteriores e cabeças existentes permanecem intactas.
- **Insight:** O acesso ao grafo Funcional permite extração de features e extensão multitarefa sem boilerplate — algo indisponível em subclasses opacas de Model.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-04.svg

```text
title, text_body, tags -> concatenate (20100) -> dense_10 [model.layers[4].output] (64)
                                                 /          |               \
                                        priority (1)  department (4)  difficulty (3) [NEW]
```

### Fig. 7.5 (p. 255, PDF 260) — Callback Customizado LossHistory: Perda por Batch (Época 0)
- **O que mostra:** Gráfico de linha gerado por LossHistory.on_epoch_end() mostrando a perda ruidosa por batch ao longo dos 1.563 batches da época 0 no MNIST, despencando de ~2,3 para ~0,45 nos primeiros 200 batches e oscilando em torno de ~0,28–0,35.
- **Como ler:** O eixo X marca o índice do batch (0..1563 para 50.000 amostras / batch 32); o eixo Y mostra a perda de entropia cruzada do mini-batch. A oscilação serrilhada é a variância estocástica normal.
- **Insight:** Curvas por batch dentro da época revelam velocidade inicial de convergência e instabilidades que médias únicas por época escondem por completo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-05.svg

```text
Loss
2.3 |*
1.5 | *
0.5 |   **~~~~~~~
0.3 |        ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    +---------------------------------------------> Batch (0 .. 1563)
```

### Fig. 7.6 (p. 256, PDF 261) — O Ciclo do Progresso em Deep Learning
- **O que mostra:** Um ciclo de três nós ligando IDEIA -> EXPERIMENTO (acelerado por frameworks como o Keras) -> RESULTADOS (acelerado por GPUs/TPUs) -> IDEIA (acelerado por frameworks de visualização como o TensorBoard).
- **Como ler:** Siga no sentido horário pelo ciclo: cada ferramenta da pilha de ML existe para reduzir a latência em uma das três arestas.
- **Insight:** O progresso em deep learning é limitado pela velocidade do ciclo completo — GPUs rápidas se desperdiçam se código lento ou visualização ruim travarem as outras duas arestas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-06.svg

```text
                  [ IDEA ]
          TensorBoard ^  \ Keras
                      |   v
            [ RESULTS ] <- [ EXPERIMENT ]
                     GPUs / TPUs
```

### Fig. 7.7 (p. 258, PDF 263) — Painel TensorBoard: Acurácia de Treino e Validação
- **O que mostra:** Visão de escalares do TensorBoard para epoch_accuracy no MNIST em 10 épocas (passos 0–9) exibindo curvas suavizadas (0,6) e brutas translúcidas convergindo juntas: train 0,9815 vs. validation 0,9808.
- **Como ler:** Compare as linhas sólidas suavizadas para a tendência e as linhas translúcidas de fundo para o ruído bruto por época; distância pequena entre treino e validação indica boa generalização.
- **Insight:** Painéis ao vivo no navegador permitem detectar divergência, comparar rodadas e decidir quando parar ou ajustar hiperparâmetros durante o treino.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-07.svg

```text
epoch_accuracy (smoothing 0.6)
0.98 |                  === train 0.9815 / val 0.9808
0.96 |    ___---===----
0.90 |*---
     +---------------------------------> Step (0..9)
```
