# DLWP3 Capítulo 3: Introdução aos frameworks de deep learning: TensorFlow, PyTorch, JAX e Keras

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 78–127 (PDF 83–132)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch03-dl-frameworks
- **Verificação:** 10/10 (2026-12-31) · Ledger 67/97 extracted

> **Resumo direto:** Vivemos em um mundo permanentemente multiframework em que TensorFlow, PyTorch e JAX encarnam três filosofias de engenharia distintas (grafo e plataforma, imperativo orientado a objetos e funcional sem estado com XLA). Dominar as primitivas dos três — e escrever modelos em Keras 3 agnóstico de backend — entrega fluência em baixo nível e portabilidade duradoura entre frameworks e hardware.

## §3.1–3.2 · História dos Frameworks de Deep Learning e Como Eles Se Relacionam (pp. 79–81)

> **Ideia simples:** Todos os frameworks modernos de deep learning resolvem os mesmos três problemas de infraestrutura — diferenciação automática, execução em GPU/TPU e distribuição em múltiplos dispositivos — enquanto o Keras fica acima deles como a API pré-fabricada de alto nível que transforma motores de tensores em fluxos limpos de redes neurais.

Pilhas de deep learning se dividem naturalmente em duas camadas: (a) um runtime diferenciável de arrays gerenciando memória de dispositivo, fusão de kernels e autodiff reversa, e (b) uma abstração de arquitetura neural gerenciando camadas com estado, rastreamento de parâmetros, otimizadores e métricas. Acoplar o modelo de domínio diretamente às peculiaridades de um único motor impede aproveitar compiladores mais rápidos (como JAX/XLA em TPUs) ou ecossistemas maduros de produção (como TFLite/TF-Serving).

Todo framework moderno de deep learning combina três capacidades essenciais: (1) diferenciação automática (gradientes para funções diferenciáveis arbitrárias, publicada originalmente por Wengert em 1964, CACM Vol. 7 Nº 8), (2) execução de tensores em CPUs, GPUs e aceleradores especializados e (3) execução distribuída em múltiplas GPUs ou máquinas. Até o fim dos anos 2000, engenheiros escreviam gradientes manualmente em C++ e programar GPUs era impraticável; a ascensão científica do Python e o lançamento do CUDA pela NVIDIA em 2006 mudaram esse cenário. O Theano (~2009) tornou-se o ancestral conceitual ao unir autodiff e GPU, ganhando tração em 2013–2014 ao lado de Torch 7 (Lua) e Caffe (C++) após o ImageNet 2012. O Keras surgiu em março de 2015 sobre o Theano — sendo o mais antigo dos quatro grandes atuais. O Google lançou o TensorFlow no fim de 2015 adicionando distribuição em larga escala (em meados de 2016, mais da metade dos usuários de TF o usavam via Keras). A Meta lançou o PyTorch cerca de um ano depois, inspirado no Chainer (2015) e no NumPy-Autograd de Maclaurin et al. (2014, só CPU). Depois o Google lançou TPUs, o compilador XLA e o JAX (criado por Matthew Johnson, um dos autores do NumPy-Autograd). Chollet faz três previsões: (1) Python venceu pelos próximos 15 anos; (2) vivemos em um mundo multiframework onde novidades como o Apple MLX podem crescer, tornando a portabilidade de backend do Keras uma grande vantagem; e (3) novos chips (como GPUs AMD) terão de se integrar aos frameworks existentes sem quebrar o fluxo de trabalho. Na Seção 3.2, Chollet contrasta frameworks de baixo nível (TF, PyTorch, JAX = materiais brutos de construção: tensores, variáveis, operações e backprop) com o Keras em alto nível (= kit pré-fabricado: camadas, modelos, perdas, otimizadores, métricas e laços de treino). O PyTorch é um caso intermediário por incluir camadas e otimizadores próprios, mas quando usado com Keras atua só na camada de tensores. O Keras não roda sozinho — exige um backend (TensorFlow, PyTorch, JAX ou NumPy apenas para inferência, já que o NumPy não calcula gradientes).

### Princípio: Separação de Camadas em Frameworks
- **Regra:** Separe a composição de modelos em alto nível (camadas, perdas, laços de treino) da execução de tensores e autodiff em baixo nível para que trocas de hardware ou runtime nunca obriguem a reescrever os modelos.
- **Por que vale:** Pilhas de deep learning se dividem naturalmente em duas camadas: (a) um runtime diferenciável de arrays gerenciando memória de dispositivo, fusão de kernels e autodiff reversa, e (b) uma abstração de arquitetura neural gerenciando camadas com estado, rastreamento de parâmetros, otimizadores e métricas. Acoplar o modelo de domínio diretamente às peculiaridades de um único motor impede aproveitar compiladores mais rápidos (como JAX/XLA em TPUs) ou ecossistemas maduros de produção (como TFLite/TF-Serving).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Todo framework moderno de deep learning combina três capacidades essenciais: (1) diferenciação automática (gradientes para funções diferenciáveis arbitrárias, publicada originalmente por Wengert em 1964, CACM Vol. 7 Nº 8), (2) execução de tensores em CPUs, GPUs e aceleradores especializados e (3) execução distribuída em múltiplas GPUs ou máquinas.
- Até o fim dos anos 2000, engenheiros escreviam gradientes manualmente em C++ e programar GPUs era impraticável; a ascensão científica do Python e o lançamento do CUDA pela NVIDIA em 2006 mudaram esse cenário.
- O Theano (~2009) tornou-se o ancestral conceitual ao unir autodiff e GPU, ganhando tração em 2013–2014 ao lado de Torch 7 (Lua) e Caffe (C++) após o ImageNet 2012.
- O Keras surgiu em março de 2015 sobre o Theano — sendo o mais antigo dos quatro grandes atuais.
- O Google lançou o TensorFlow no fim de 2015 adicionando distribuição em larga escala (em meados de 2016, mais da metade dos usuários de TF o usavam via Keras).

**Inferência:**
- A separação arquitetural entre a API de definição do modelo (Keras) e o runtime de execução/autodiff (TF/PyTorch/JAX) é inversão de dependência clássica de arquitetura de software: você protege anos de código de modelagem contra trocas de fornecedor ou compilador.

*[Exemplo criado] Uma startup treina um classificador tabular + imagem localmente com PyTorch para depuração passo a passo, muda `KERAS_BACKEND=jax` para ganhar 2,5x de velocidade em pods de TPU v5e na nuvem e exporta exatamente os mesmos pesos treinados para TensorFlow SavedModel/TFLite para inferência em celular — sem reescrever nenhuma camada.*

### Exemplo Prático (Criado): Exemplo Prático — §3.1–3.2
- **Cenário:** Escolhendo a camada certa para a tarefa: ao prototipar uma perda customizada ou depurar gradientes, desça ao motor de baixo nível (`tf.GradientTape`, `tensor.backward()` ou `jax.value_and_grad`); ao construir um pipeline de visão ou texto pensado para depurar em PyTorch e treinar em TPUs com JAX, escreva o modelo em Keras 3.
- **Implementação:** [Exemplo criado] Uma startup treina um classificador tabular + imagem localmente com PyTorch para depuração passo a passo, muda `KERAS_BACKEND=jax` para ganhar 2,5x de velocidade em pods de TPU v5e na nuvem e exporta exatamente os mesmos pesos treinados para TensorFlow SavedModel/TFLite para inferência em celular — sem reescrever nenhuma camada.

```text
# Layer 1 (High-level authoring): Keras 3 -> Layers, Models, compile(), fit(), predict()
# Layer 2 (Low-level tensor engine): TensorFlow | PyTorch | JAX (+ NumPy inference-only)
# Layer 3 (Silicon): CPU | GPU | TPU
```

- **Resultado:** Verifique se a definição da arquitetura importa apenas `keras` e `keras.ops` (zero chamadas `tf.*`, `torch.*` ou `jnp.*` dentro das camadas) e executa um teste rápido de forward/backward em pelo menos dois backends.

### Como Aplicar
1. 1. Mapeie as três necessidades do time: ergonomia de depuração, acelerador de treino (GPU vs. TPU) e alvo de implantação (servidor, mobile, navegador).
2. 2. Adote Keras 3 como padrão para a arquitetura do modelo para manter portabilidade de backend.
3. 3. Aprenda as primitivas de baixo nível de TF, PyTorch e JAX para ler repositórios de pesquisa, escrever operações customizadas e diagnosticar falhas.
4. 4. Nunca escolha o backend NumPy se houver treino — reserve-o estritamente para inferência leve em CPU.
- **Onde usar:** Sempre que um time inicia uma nova base de código de deep learning ou decide entre padronizar em um framework de baixo nível ou adotar uma abstração multibackend.
- **Quando NÃO usar:** Não adicione uma camada multibackend se o projeto depende exclusivamente de internos muito específicos de um único framework (ex.: extensões CUDA/Triton de autograd fortemente acopladas ao C++ interno do PyTorch).
- **Verificação:** Verifique se a definição da arquitetura importa apenas `keras` e `keras.ops` (zero chamadas `tf.*`, `torch.*` ou `jnp.*` dentro das camadas) e executa um teste rápido de forward/backward em pelo menos dois backends.

### Trade-Offs e Erros Comuns
- **Portabilidade vs. especificidade de ecossistema** Keras desacopla o código de mudanças de backend, enquanto PyTorch/JAX puros dão acesso imediato a bibliotecas experimentais exclusivas.
- **Ergonomia de abstração vs. controle em baixo nível** APIs de alto nível cortam código repetitivo drasticamente, enquanto APIs de baixo nível expõem cada alocação de tensor e passo de gradiente.
- [Erro comum] Tratar o Keras como um motor de tensores de baixo nível concorrente em vez de uma API de alto nível apoiada em TF, PyTorch ou JAX.
- [Erro comum] Tentar rodar treinamento de modelo com `KERAS_BACKEND=numpy`, o que falha porque o NumPy não possui diferenciação automática.

### Links
- [extends] **deep-learning-python-3e/sec-3-6-keras-multi-backend**: A Seção 3.6 detalha o mecanismo prático de troca de backend (`KERAS_BACKEND` e `~/.keras/keras.json`) ilustrado conceitualmente na Fig. 3.4.
- [related] **fundamentos-arq/architecture-characteristics**: Separar o Keras de seu backend de tensores espelha os trade-offs de abstração em camadas e modificabilidade de Fundamentos da Arquitetura de Software.

- **Termos de busca:** deep learning frameworks history, Wengert 1964 autodiff, Theano, CUDA 2006, Torch 7, Caffe, Chainer, NumPy-Autograd, XLA, MLX, Keras vs TensorFlow PyTorch JAX, prefabricated house metaphor, NumPy backend inference only, história frameworks deep learning, Wengert 1964 diferenciação automática, Theano, CUDA 2006, Keras vs TensorFlow PyTorch JAX, metáfora casa pré-fabricada, backend NumPy apenas inferência, mundo multiframework

---

## §3.3–3.3.1 · APIs Fundamentais do TensorFlow: Tensores, Variables, GradientTape e Compilação XLA (pp. 82–88)

> **Ideia simples:** Tensores do TensorFlow são constantes imutáveis, então o estado treinável mora em `tf.Variable` (modificado por `.assign()` / `.assign_add()`), gradientes são gravados em blocos `tf.GradientTape()` (inclusive fitas aninhadas para derivadas de segunda ordem) e caminhos críticos aceleram via `@tf.function` (modo grafo) ou `@tf.function(jit_compile=True)` (XLA).

Separar valores imutáveis `tf.Tensor` de referências mutáveis `tf.Variable` permite ao compilador do TensorFlow tratar arestas de fluxo de dados como valores SSA puros enquanto isola efeitos colaterais em operações explícitas de atribuição. Gravar operações em um escopo `GradientTape` evita reter memória globalmente, e o XLA compila o grafo rastreado em kernels fundidos de GPU/TPU que reduzem idas e vindas à memória HBM.

O TensorFlow (Google; lançamento inicial nov/2015, v1 fev/2017, v2 out/2019) é uma plataforma completa de produção — incluindo TFX (orquestração), TF-Serving (implantação), TF Optimization Toolkit (quantização/poda) e TFLite/MediaPipe (mobile). Tensores constantes são criados com `tf.ones(shape=(2,1))`, `tf.zeros(shape=(2,1))` e `tf.constant([1,2,3], dtype='float32')` (Listagem 3.1), e tensores aleatórios via `tf.random.normal(shape=(3,1), mean=0., stddev=1.)` e `tf.random.uniform(shape=(3,1), minval=0., maxval=1.)` (Listagem 3.2). Diferente dos arrays NumPy (Listagem 3.3), tensores TF NÃO aceitam atribuição: `x[0, 0] = 0.` lança `'EagerTensor object does not support item assignment'` (Listagem 3.4). Estado modificável usa `tf.Variable(initial_value=...)` (Listagem 3.5), alterado por `.assign()` (Listagem 3.6), fatiamento `v[0, 0].assign(3.)` (Listagem 3.7) e os eficientes `.assign_add()` / `.assign_sub()` (Listagem 3.8). Operações matemáticas espelham o NumPy (`tf.square`, `tf.sqrt`, `+`, `tf.matmul`, `tf.concat`, Listagem 3.9; camada densa `tf.nn.relu(tf.matmul(inputs, W) + b)`). O `tf.GradientTape()` grava operações diferenciáveis e recupera `tape.gradient(result, input_var)` (Listagem 3.10). Apenas `tf.Variable` treináveis são vigiadas por padrão (para não desperdiçar memória rastreando tudo); tensores constantes exigem `tape.watch(input_const)` explícito (Listagem 3.11). Fitas aninhadas calculam gradientes de segunda ordem: para uma maçã em queda `position = 4.9 * time ** 2`, a fita interna calcula `speed` e a externa calcula `acceleration = 9.8` (Listagem 3.12). Por padrão o TF roda em modo eager (ótimo para depurar, mais lento). Decorar com `@tf.function` tira a função do Python para 'modo grafo' compilado, fundindo operações como `matmul` + `relu` sem materializar tensores intermediários; `@tf.function(jit_compile=True)` ativa o XLA (Accelerated Linear Algebra) para execução ainda mais rápida após o custo inicial de compilação — sempre depure em modo eager antes de compilar.

### Princípio: Depure Eager, Compile com XLA
- **Regra:** Depure primeiro em modo eager, vigie entradas não-variáveis explicitamente com `tape.watch()` e aplique `@tf.function(jit_compile=True)` apenas depois de validar formas de tensores e lógica.
- **Por que vale:** Separar valores imutáveis `tf.Tensor` de referências mutáveis `tf.Variable` permite ao compilador do TensorFlow tratar arestas de fluxo de dados como valores SSA puros enquanto isola efeitos colaterais em operações explícitas de atribuição. Gravar operações em um escopo `GradientTape` evita reter memória globalmente, e o XLA compila o grafo rastreado em kernels fundidos de GPU/TPU que reduzem idas e vindas à memória HBM.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- O TensorFlow (Google; lançamento inicial nov/2015, v1 fev/2017, v2 out/2019) é uma plataforma completa de produção — incluindo TFX (orquestração), TF-Serving (implantação), TF Optimization Toolkit (quantização/poda) e TFLite/MediaPipe (mobile).
- Tensores constantes são criados com `tf.ones(shape=(2,1))`, `tf.zeros(shape=(2,1))` e `tf.constant([1,2,3], dtype='float32')` (Listagem 3.1), e tensores aleatórios via `tf.random.normal(shape=(3,1), mean=0., stddev=1.)` e `tf.random.uniform(shape=(3,1), minval=0., maxval=1.)` (Listagem 3.2).
- Diferente dos arrays NumPy (Listagem 3.3), tensores TF NÃO aceitam atribuição: `x[0, 0] = 0.` lança `'EagerTensor object does not support item assignment'` (Listagem 3.4).
- Estado modificável usa `tf.Variable(initial_value=...)` (Listagem 3.5), alterado por `.assign()` (Listagem 3.6), fatiamento `v[0, 0].assign(3.)` (Listagem 3.7) e os eficientes `.assign_add()` / `.assign_sub()` (Listagem 3.8).
- Operações matemáticas espelham o NumPy (`tf.square`, `tf.sqrt`, `+`, `tf.matmul`, `tf.concat`, Listagem 3.9; camada densa `tf.nn.relu(tf.matmul(inputs, W) + b)`).

**Inferência:**
- A Listagem 3.12 avalia `acceleration` em `time = 0.` e ainda retorna `9.8` porque a segunda derivada de `4.9 * t^2` é constante (`9.8`), mesmo com `speed = 0.` em `t = 0`.
- Note também que chamar `tape.gradient` sobre uma constante não vigiada retorna `None` silenciosamente em vez de lançar erro — uma das armadilhas mais comuns ao calcular gradientes em relação às entradas (ex.: mapas de saliência ou exemplos adversariais).

*[Exemplo criado] Calculando um mapa de saliência via gradiente na entrada para um classificador de imagens: `x = tf.cast(img_batch, tf.float32)` é um `tf.Tensor` (não `tf.Variable`). Chamar `tape.watch(x)` antes de `logits = model(x)` faz `tape.gradient(logits[:, cls], x)` devolver a sensibilidade por pixel em vez de `None`; envolver esse passo em `@tf.function(jit_compile=True)` derruba a latência por imagem de 18 ms (eager) para 2,4 ms na GPU.*

### Exemplo Prático (Criado): Exemplo Prático — §3.3–3.3.1
- **Cenário:** Listagens 3.10–3.12: `input_const = tf.constant(3.)` dentro de `with tf.GradientTape() as tape: tape.watch(input_const); result = tf.square(input_const)` gera `tape.gradient(result, input_const) == 6.0`. Aninhar `outer_tape` em volta de `inner_tape` para `position = 4.9 * time ** 2` resulta em `speed = 0.0` (em `t=0`) e `acceleration = 9.8`.
- **Implementação:** [Exemplo criado] Calculando um mapa de saliência via gradiente na entrada para um classificador de imagens: `x = tf.cast(img_batch, tf.float32)` é um `tf.Tensor` (não `tf.Variable`). Chamar `tape.watch(x)` antes de `logits = model(x)` faz `tape.gradient(logits[:, cls], x)` devolver a sensibilidade por pixel em vez de `None`; envolver esse passo em `@tf.function(jit_compile=True)` derruba a latência por imagem de 18 ms (eager) para 2,4 ms na GPU.

```text
time = tf.Variable(0.)
with tf.GradientTape() as outer_tape:
    with tf.GradientTape() as inner_tape:
        position = 4.9 * time ** 2
    speed = inner_tape.gradient(position, time)
acceleration = outer_tape.gradient(speed, time)  # 9.8

@tf.function(jit_compile=True)
def dense(inputs, W, b):
    return tf.nn.relu(tf.matmul(inputs, W) + b)
```

- **Resultado:** Confirme que `gradient is not None`, valide que as saídas eager e `@tf.function(jit_compile=True)` batem dentro de `1e-5` e meça latência a partir do passo 2 (ignorando o aquecimento de compilação do passo 1).

### Como Aplicar
1. 1. Armazene entradas/constantes imutáveis como `tf.Tensor` e pesos treináveis como `tf.Variable`.
2. 2. Atualize variáveis apenas com `.assign()`, `.assign_add()` ou `.assign_sub()` — nunca `v = v - delta` se quiser mutar o objeto Variable rastreado.
3. 3. Execute o forward pass dentro de `with tf.GradientTape() as tape:`, adicionando `tape.watch(t)` para qualquer tensor não-Variable.
4. 4. Valide resultados numéricos em modo eager; só então decore o passo de treino com `@tf.function` ou `@tf.function(jit_compile=True)`.
- **Onde usar:** Ao implementar laços de treino customizados em TensorFlow, objetivos com gradientes de segunda ordem/física ou pipelines de produção visando TFLite, TF-Serving ou MediaPipe.
- **Quando NÃO usar:** Não envolva fluxos de controle Python instáveis ou código de depuração com `print` em `@tf.function(jit_compile=True)` antes de confirmar a corretude em modo eager.
- **Verificação:** Confirme que `gradient is not None`, valide que as saídas eager e `@tf.function(jit_compile=True)` batem dentro de `1e-5` e meça latência a partir do passo 2 (ignorando o aquecimento de compilação do passo 1).

### Trade-Offs e Erros Comuns
- **Execução eager vs. compilada** modo eager preserva depuração linha a linha em Python, enquanto compilação grafo/XLA funde operações para alto throughput ao custo de rastreamento inicial e stack traces menos claros.
- **Vigilância seletiva vs. conveniência** vigiar apenas variáveis treináveis economiza muita memória, mas exige lembrar de `tape.watch()` para tensores constantes.
- [Erro comum] Tentar atribuição por índice (`x[0, 0] = 0.`) em um `tf.Tensor` em vez de usar `tf.Variable`.
- [Erro comum] Esquecer `tape.watch(x)` ao derivar em relação a um tensor constante e receber um gradiente `None` silencioso.

### Links
- [prerequisite] **deep-learning-python-3e/sec-2-13-2-training-step-fit-eval**: Aprofunda diretamente o primeiro contato com `tf.GradientTape` no laço de treino do MNIST construído do zero no Capítulo 2.
- [extends] **deep-learning-python-3e/sec-3-3-2-3-3-3-tensorflow-linear-classifier-tradeoffs**: A Seção 3.3.2 junta `tf.Variable`, `GradientTape` e `@tf.function(jit_compile=True)` em um classificador linear de ponta a ponta.

- **Termos de busca:** tf.Variable, tf.GradientTape, tape.watch, nested GradientTape second order gradient, EagerTensor does not support item assignment, assign_add, assign_sub, @tf.function, jit_compile=True, XLA Accelerated Linear Algebra, graph mode, TFX, TFLite, TF-Serving, MediaPipe, tf.Variable, tf.GradientTape, tape.watch, fitas aninhadas segunda derivada, EagerTensor não aceita atribuição, assign_add, assign_sub, @tf.function, jit_compile=True, XLA, modo grafo, execução eager

---

## §3.3.2–3.3.3 · Classificador Linear em TensorFlow Puro de Ponta a Ponta e Trade-Offs do TensorFlow (pp. 88–94)

> **Ideia simples:** Um classificador linear completo precisa apenas de duas variáveis (`W`, `b`), um forward pass afim (`matmul(x, W) + b`), erro quadrático médio e 40 passos de SGD em lote completo com `lr = 0.1` para traçar a reta separadora `w1*x + w2*y + b = 0.5` entre duas nuvens de pontos 2D — ilustrando a velocidade e maturidade produtiva do TensorFlow ao lado de sua API extensa.

Minimizar `(1/N) sum_i (y_i - (x_i W + b))^2` é um objetivo quadrático convexo em `(W, b)`. Com gradiente descendente em lote completo, cada passo segue o gradiente empírico exato em vez de uma estimativa ruidosa de minilote, garantindo convergência monotônica suave ao mínimo global próximo de `0.025` (a perda residual vem da sobreposição das caudas gaussianas).

Na Seção 3.3.2 (um filtro clássico em entrevistas de ML), Chollet gera 1.000 amostras por classe de distribuições normais multivariadas 2D com covariância oval compartilhada `cov=[[1, 0.5], [0.5, 1]]` e médias `[0, 3]` (classe 0) vs. `[3, 0]` (classe 1) (Listagem 3.13), empilha em `inputs` de forma `(2000, 2)` `float32` (Listagem 3.14), cria `targets` `(2000, 1)` (Listagem 3.15) e plota (Listagem 3.16, Fig. 3.1). O classificador inicializa `W` uniforme `(2, 1)` e `b` com zeros `(1,)` (Listagem 3.17), calcula `tf.matmul(inputs, W) + b` (Listagem 3.18) e minimiza `tf.reduce_mean(tf.square(targets - predictions))` (Listagem 3.19). Decorado com `@tf.function(jit_compile=True)`, `training_step` calcula `tape.gradient(loss, [W, b])` e aplica `assign_sub(grad * learning_rate)` com `learning_rate = 0.1` (Listagem 3.20). Como há apenas 2.000 pontos, usa-se treino em lote completo (40 passos, Listagem 3.21) em vez de minilotes: cada passo é mais caro que um lote de 128, mas o gradiente agrega todas as 2.000 amostras e fica muito mais limpo, permitindo taxa de aprendizado maior (`0.1`) e menos passos; a perda estabiliza perto de `0.025`. Aplicar o limiar `predictions[:, 0] > 0.5` recupera bem as duas nuvens (Fig. 3.2). Algebricamente, `w1*x + w2*y + b = 0.5` vira a reta de decisão `y = -W[0]/W[1] * x + (0.5 - b)/W[1]` (Fig. 3.3): um classificador linear apenas aprende uma reta (ou hiperplano em dimensões maiores). Na Seção 3.3.3, Chollet resume os pontos fortes únicos do TensorFlow: (1) rápido via modo grafo e XLA (geralmente bem mais rápido que PyTorch/NumPy, embora JAX costume ser ainda mais rápido), (2) extremamente completo em recursos (suporte único a tensores de strings, ragged tensors para sequências de tamanhos variáveis sem padding e a API `tf.data` tão boa que até o JAX recomenda para pré-processamento) e (3) o ecossistema de produção mais maduro (especialmente mobile/navegador). Fraquezas: (1) API enorme com milhares de operações, (2) inconsistências pontuais com NumPy e (3) menor suporte no Hugging Face para os modelos de IA generativa mais recentes.

### Princípio: Geometria de Hiperplano e Trade-Offs da Plataforma
- **Regra:** Um classificador linear aprende um único hiperplano separador `w·x + b = limiar`; gradientes em lote completo têm variância menor que minilotes, suportando taxas de aprendizado maiores quando o conjunto cabe em memória.
- **Por que vale:** Minimizar `(1/N) sum_i (y_i - (x_i W + b))^2` é um objetivo quadrático convexo em `(W, b)`. Com gradiente descendente em lote completo, cada passo segue o gradiente empírico exato em vez de uma estimativa ruidosa de minilote, garantindo convergência monotônica suave ao mínimo global próximo de `0.025` (a perda residual vem da sobreposição das caudas gaussianas).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Na Seção 3.3.2 (um filtro clássico em entrevistas de ML), Chollet gera 1.000 amostras por classe de distribuições normais multivariadas 2D com covariância oval compartilhada `cov=[[1, 0.5], [0.5, 1]]` e médias `[0, 3]` (classe 0) vs. `[3, 0]` (classe 1) (Listagem 3.13), empilha em `inputs` de forma `(2000, 2)` `float32` (Listagem 3.14), cria `targets` `(2000, 1)` (Listagem 3.15) e plota (Listagem 3.16, Fig. 3.1).
- O classificador inicializa `W` uniforme `(2, 1)` e `b` com zeros `(1,)` (Listagem 3.17), calcula `tf.matmul(inputs, W) + b` (Listagem 3.18) e minimiza `tf.reduce_mean(tf.square(targets - predictions))` (Listagem 3.19).
- Decorado com `@tf.function(jit_compile=True)`, `training_step` calcula `tape.gradient(loss, [W, b])` e aplica `assign_sub(grad * learning_rate)` com `learning_rate = 0.1` (Listagem 3.20).
- Como há apenas 2.000 pontos, usa-se treino em lote completo (40 passos, Listagem 3.21) em vez de minilotes: cada passo é mais caro que um lote de 128, mas o gradiente agrega todas as 2.000 amostras e fica muito mais limpo, permitindo taxa de aprendizado maior (`0.1`) e menos passos; a perda estabiliza perto de `0.025`.
- Aplicar o limiar `predictions[:, 0] > 0.5` recupera bem as duas nuvens (Fig. 3.2).

**Inferência:**
- Note que na Listagem 3.20 (p. 91) a chamada `mean_squared_error(predictions, targets)` inverte a ordem dos parâmetros da assinatura `(targets, predictions)` da Listagem 3.19 — o que funciona por acaso porque `tf.square(a - b)` é simétrico!
- Observe também que MSE é usado aqui por simplicidade didática; classificadores binários reais normalmente combinam sigmoide com entropia cruzada binária.

*[Exemplo criado] Mesmo treinando um modelo em JAX ou PyTorch, um time de produção usa `tf.data.Dataset` em workers de CPU (prefetch, map paralelo, interleave) para alimentar pares imagem-texto particionados sem deixar a GPU ociosa, mantendo os pesos do modelo em Keras 3 com backend JAX.*

### Exemplo Prático (Criado): Exemplo Prático — §3.3.2–3.3.3
- **Cenário:** Listagens 3.13–3.21: Duas nuvens gaussianas 2D (`mean=[0,3]` e `[3,0]`, `cov=[[1,0.5],[0.5,1]]`) treinadas por 40 passos em lote completo com `lr=0.1` convergem para perda `~0.025`, produzindo a reta `y = -W[0]/W[1]*x + (0.5 - b)/W[1]` que divide limpa e geometricamente as nuvens (Figs. 3.1–3.3).
- **Implementação:** [Exemplo criado] Mesmo treinando um modelo em JAX ou PyTorch, um time de produção usa `tf.data.Dataset` em workers de CPU (prefetch, map paralelo, interleave) para alimentar pares imagem-texto particionados sem deixar a GPU ociosa, mantendo os pesos do modelo em Keras 3 com backend JAX.

```text
@tf.function(jit_compile=True)
def training_step(inputs, targets, W, b):
    with tf.GradientTape() as tape:
        predictions = tf.matmul(inputs, W) + b
        loss = tf.reduce_mean(tf.square(targets - predictions))
    gW, gb = tape.gradient(loss, [W, b])
    W.assign_sub(gW * 0.1)
    b.assign_sub(gb * 0.1)
    return loss
# Decision boundary: y = -W[0]/W[1] * x + (0.5 - b)/W[1]
```

- **Resultado:** Verifique se a perda cai monotonicamente dos pesos iniciais até `~0.025` em 40 passos e inspecione a reta vermelha plotada para confirmar que ela corta limpa a folga entre as duas nuvens.

### Como Aplicar
1. 1. Gere ou carregue a matriz de entrada float32 `(N, D)` e os alvos `(N, 1)`.
2. 2. Inicialize `W` (`(D, 1)`) aleatoriamente e `b` (`(1,)`) com zeros como `tf.Variable`.
3. 3. Calcule forward pass + perda escalar dentro de `tf.GradientTape()`, extraia os gradientes em relação a `[W, b]` e aplique `.assign_sub(grad * lr)`.
4. 4. Plote as predições e a reta algébrica de decisão para confirmar separabilidade linear antes de adicionar camadas ocultas.
- **Onde usar:** Escolha TensorFlow quando precisar de `tf.data`, tensores de strings/ragged ou implantação madura em mobile (TFLite/MediaPipe), navegador ou TF-Serving.
- **Quando NÃO usar:** Evite TensorFlow puro quando seu fluxo principal depende de ajustar modelos generativos recém-lançados no Hugging Face que publicam apenas checkpoints PyTorch.
- **Verificação:** Verifique se a perda cai monotonicamente dos pesos iniciais até `~0.025` em 40 passos e inspecione a reta vermelha plotada para confirmar que ela corta limpa a folga entre as duas nuvens.

### Trade-Offs e Erros Comuns
- **Lote completo vs. minilote** lote completo entrega gradientes exatos de baixa variância e tolera taxas maiores (`0.1`), mas não escala para bases que excedem a memória do acelerador.
- **Completude de recursos vs. simplicidade de API** o TensorFlow cobre quase todo tipo de dado e alvo de produção, ao custo de uma superfície de API enorme e às vezes inconsistente com NumPy.
- [Erro comum] Deixar arrays NumPy em `float64` sem converter para `float32`, gerando erros de incompatibilidade de dtype em `tf.matmul`.
- [Erro comum] Supor que um classificador linear separa nuvens concêntricas ou padrões XOR que não são linearmente separáveis.

### Links
- [opposes] **deep-learning-python-3e/sec-3-4-2-3-4-3-pytorch-linear-classifier-modules-tradeoffs**: A Seção 3.4.2 reimplementa exatamente este mesmo classificador linear 2D em PyTorch puro para comparar `GradientTape` diretamente com `.backward()` e `nn.Module`.
- [opposes] **deep-learning-python-3e/sec-3-5-4-3-5-5-jax-linear-classifier-tradeoffs**: A Seção 3.5.4 reimplementa o mesmo classificador linear em JAX sem estado usando `jax.value_and_grad` e `@jax.jit`.

- **Termos de busca:** linear classifier TensorFlow, multivariate_normal synthetic blobs, full batch vs mini-batch, decision line equation w1*x + w2*y + b = 0.5, tf.data, ragged tensors, string tensors, TensorFlow pros and cons, classificador linear TensorFlow, nuvens gaussianas sintéticas, lote completo vs minilote, equação reta de decisão, tf.data, ragged tensors, vantagens e desvantagens TensorFlow

---

## §3.4–3.4.1 · APIs Fundamentais do PyTorch: Tensores, Parameters e Autograd Implícito (.backward()) (pp. 94–98)

> **Ideia simples:** O PyTorch (`import torch`) permite mutar tensores no local como o NumPy, marca pesos treináveis com `torch.nn.Parameter` e oculta sua fita de computação atrás de `tensor.backward()` — que acumula gradientes em `.grad` até você zerá-los explicitamente para `None`.

O PyTorch implementa autodiff reversa define-by-run: cada operação cujas entradas têm `requires_grad=True` anexa um ponteiro `grad_fn` ao tensor de saída, formando um DAG efêmero liberado após `.backward()`. Somar em `.grad` (`+=`) evita alocar um buffer novo quando múltiplos ramos de perda ou microlotes contribuem para o mesmo parâmetro.

O PyTorch (Meta/antigo Facebook; lançamento inicial set/2016, v1.0 2018, v2.0 2023) herda o estilo imperativo do Chainer e do NumPy-Autograd e está no centro de um enorme ecossistema de pesquisa (`torchvision`, `torchaudio`, Hugging Face). É um pouco mais alto nível que TF/JAX por incluir camadas e otimizadores próprios (compatíveis com o Keras quando PyTorch é o backend). Primeira pegadinha: o pacote e o import chamam-se `torch`, não `pytorch`. Tensores constantes usam `size=` em vez de `shape=` (`torch.ones(size=(2, 1))`, `torch.zeros(size=(2, 1))`) e exigem um objeto dtype do `torch` (`dtype=torch.float32`, não a string `'float32'`, Listagem 3.22). A criação aleatória diverge ainda mais: `torch.normal(mean=torch.zeros(size=(3,1)), std=torch.ones(size=(3,1)))` infere o formato dos tensores de média e desvio padrão (Listagem 3.23), enquanto `torch.rand(3, 1)` recebe cada dimensão como argumento posicional separado. Diferente do TensorFlow, tensores PyTorch aceitam atribuição in-place (`x[0, 0] = 1.`). Embora qualquer `torch.Tensor` possa guardar estado, `torch.nn.parameter.Parameter(data=x)` (Listagem 3.24; aceita só `torch.Tensor`, não arrays NumPy) traz clareza semântica e permite aos módulos rastrear automaticamente parâmetros treináveis. Operações matemáticas espelham o NumPy com divergências sutis (`torch.square`, `torch.sqrt`, `torch.matmul`, `torch.cat`, Listagem 3.25). O PyTorch não tem um `GradientTape` explícito: cada operação constrói dinamicamente uma fita oculta de uso único; chamar `result.backward()` propaga gradientes para o atributo `.grad` de todos os tensores criados com `requires_grad=True` (Listagem 3.26: `input_var = torch.tensor(3.0, requires_grad=True)` → `square` → `.backward()` → `grad = 6.`). Chamar `.backward()` uma segunda vez ACUMULA em `.grad` (`6. + 6. = 12.`), exigindo zerar com `input_var.grad = None`.

### Princípio: Ciclo Explícito de Gradientes
- **Regra:** No PyTorch, gradientes ficam acoplados de forma mutável aos tensores folha com `requires_grad=True` e se acumulam entre chamadas a `.backward()` — sempre zere `.grad` explicitamente entre passos de otimização, salvo quando estiver acumulando microlotes de propósito.
- **Por que vale:** O PyTorch implementa autodiff reversa define-by-run: cada operação cujas entradas têm `requires_grad=True` anexa um ponteiro `grad_fn` ao tensor de saída, formando um DAG efêmero liberado após `.backward()`. Somar em `.grad` (`+=`) evita alocar um buffer novo quando múltiplos ramos de perda ou microlotes contribuem para o mesmo parâmetro.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- O PyTorch (Meta/antigo Facebook; lançamento inicial set/2016, v1.0 2018, v2.0 2023) herda o estilo imperativo do Chainer e do NumPy-Autograd e está no centro de um enorme ecossistema de pesquisa (`torchvision`, `torchaudio`, Hugging Face).
- É um pouco mais alto nível que TF/JAX por incluir camadas e otimizadores próprios (compatíveis com o Keras quando PyTorch é o backend).
- Primeira pegadinha: o pacote e o import chamam-se `torch`, não `pytorch`.
- Tensores constantes usam `size=` em vez de `shape=` (`torch.ones(size=(2, 1))`, `torch.zeros(size=(2, 1))`) e exigem um objeto dtype do `torch` (`dtype=torch.float32`, não a string `'float32'`, Listagem 3.22).
- A criação aleatória diverge ainda mais: `torch.normal(mean=torch.zeros(size=(3,1)), std=torch.ones(size=(3,1)))` infere o formato dos tensores de média e desvio padrão (Listagem 3.23), enquanto `torch.rand(3, 1)` recebe cada dimensão como argumento posicional separado.

**Inferência:**
- Errata da MEAP V03 (p. 97): o trecho da camada densa imprime `torch.nn.relu(...)`, mas o PyTorch expõe ReLU funcional em `torch.nn.functional.relu(...)` ou `torch.relu(...)` (`torch.nn.ReLU` é uma classe de módulo).
- Além disso, o acúmulo padrão de gradientes no PyTorch é intencional, pois facilita acumular gradientes entre vários microlotes quando um lote grande não cabe na VRAM da GPU.

*[Exemplo criado] Acúmulo intencional de gradientes para obter lote efetivo de 64 em uma GPU que comporta apenas 16 amostras: itere sobre 4 microlotes, divida cada `loss / 4`, chame `loss.backward()` em cada microlote (deixando `.grad` somá-los) e execute `optimizer.step()` + `model.zero_grad(set_to_none=True)` apenas a cada 4º microlote.*

### Exemplo Prático (Criado): Exemplo Prático — §3.4–3.4.1
- **Cenário:** Listagem 3.26: `input_var = torch.tensor(3.0, requires_grad=True)`, `result = torch.square(input_var)`, `result.backward()` preenche `input_var.grad == tensor(6.)`. Rodar as mesmas duas linhas de novo sem zerar produz `input_var.grad == tensor(12.)`; definir `input_var.grad = None` limpa o estado.
- **Implementação:** [Exemplo criado] Acúmulo intencional de gradientes para obter lote efetivo de 64 em uma GPU que comporta apenas 16 amostras: itere sobre 4 microlotes, divida cada `loss / 4`, chame `loss.backward()` em cada microlote (deixando `.grad` somá-los) e execute `optimizer.step()` + `model.zero_grad(set_to_none=True)` apenas a cada 4º microlote.

```text
input_var = torch.tensor(3.0, requires_grad=True)
result = torch.square(input_var)
result.backward()         # input_var.grad == tensor(6.)
# Calling backward() again without reset accumulates -> tensor(12.)!
input_var.grad = None     # Reset before next step
```

- **Resultado:** Execute dois passos consecutivos de forward-backward sobre uma entrada fixa e confirme que `.grad` permanece idêntico (não dobrado) após o reset.

### Como Aplicar
1. 1. Importe `torch`, crie constantes com `size=` e `torch.float32`, e marque pesos treináveis com `requires_grad=True` ou `torch.nn.Parameter`.
2. 2. Execute o forward pass normalmente e chame `loss.backward()` para preencher `.grad`.
3. 3. Envolva atualizações manuais de pesos em `with torch.no_grad():` para não gravar a atualização no grafo de autograd.
4. 4. Zere os gradientes (`p.grad = None` ou `model.zero_grad()`) antes do próximo passo.
- **Onde usar:** Ao ler ou escrever código de pesquisa em PyTorch, prototipar arquiteturas com controle de fluxo dinâmico ou usar modelos do Hugging Face diretamente em PyTorch.
- **Quando NÃO usar:** Evite laços manuais com `W.grad` quando `torch.nn.Module` + `torch.optim` ou Keras 3 eliminam o gerenciamento manual propenso a erros.
- **Verificação:** Execute dois passos consecutivos de forward-backward sobre uma entrada fixa e confirme que `.grad` permanece idêntico (não dobrado) após o reset.

### Trade-Offs e Erros Comuns
- **Fita dinâmica implícita vs. escopo explícito** `.backward()` é conciso e natural em Python eager, mas esconde o acoplamento de estado entre perda, tensor e otimizador.
- **Mutabilidade in-place vs. segurança** tensores mutáveis parecem NumPy, mas mutações in-place acidentais em tensores necessários ao backward disparam erros de runtime no autograd.
- [Erro comum] Passar `dtype='float32'` como string ou um array NumPy direto para `torch.nn.Parameter(...)`, gerando `TypeError`.
- [Erro comum] Esquecer de zerar `.grad = None`, somando silenciosamente gradientes antigos de todos os passos anteriores e fazendo o treino divergir.

### Links
- [extends] **deep-learning-python-3e/sec-3-4-2-3-4-3-pytorch-linear-classifier-modules-tradeoffs**: A Seção 3.4.2 transforma essas primitivas tanto em um classificador linear puro em PyTorch quanto em um laço mais limpo com `nn.Module` + `torch.optim.SGD`.

- **Termos de busca:** import torch, torch.ones size, torch.float32, torch.normal, torch.rand, torch.nn.Parameter, requires_grad=True, tensor.backward(), .grad accumulation, input_var.grad = None, torch.cat, import torch, torch.ones size, torch.nn.Parameter, requires_grad=True, tensor.backward(), acúmulo de gradientes .grad, zerar gradiente PyTorch

---

## §3.4.2–3.4.3 · Classificador Linear em PyTorch, nn.Module, torch.compile() e Trade-Offs do PyTorch (pp. 98–103)

> **Ideia simples:** Empacotar pesos em `torch.nn.Module` e passar `model.parameters()` para `torch.optim.SGD` reduz o passo de treino em PyTorch à sequência canônica de três linhas `loss.backward()` → `optimizer.step()` → `model.zero_grad()`, destacando a facilidade de depuração eager e o domínio no Hugging Face ao lado da menor velocidade e peculiaridades de API.

O passo de treino orientado a objetos do PyTorch depende de referências mutáveis compartilhadas: `optimizer` guarda ponteiros para os mesmos objetos `Parameter` dentro de `model`, `loss.backward()` muta cada `Parameter.grad` in-place, `optimizer.step()` lê `.grad` para atualizar `.data` sob `no_grad`, e `zero_grad()` limpa `.grad` antes da próxima iteração.

Na Seção 3.4.2, o classificador linear em PyTorch puro cria `W` e `b` com `requires_grad=True`, chama `loss.backward()`, lê `W.grad, b.grad`, atualiza os pesos dentro de `with torch.no_grad():` (para a atualização não entrar na retropropagação) e zera `W.grad = None; b.grad = None`. Para empacotar estado e computação de forma limpa, o PyTorch oferece `torch.nn.Module` (Listagem 3.27): herde de `Module`, defina atributos `torch.nn.Parameter` em `__init__()` (após `super().__init__()`) e implemente `forward(self, inputs)`. Chame sempre a instância via `__call__` (`model(torch_inputs)`) em vez de `.forward()` direto para acionar os hooks do framework. Combine o módulo com `optimizer = torch.optim.SGD(model.parameters(), lr=learning_rate)` para reduzir `training_step` a `loss.backward(); optimizer.step(); model.zero_grad()`. Chollet comenta que essa coordenação implícita entre perda, otimizador e módulo parece 'ação fantasmagórica à distância' e alerta que esquecer `model.zero_grad()` é um bug grave muito comum. O PyTorch também permite compilação via `torch.compile()` (com o compilador Dynamo) em módulos ou via `@torch.compile`, embora em 2024 a maioria do código rode em modo eager porque a compilação foi adicionada tardiamente e nem sempre funciona ou acelera. Na Seção 3.4.3, Chollet aponta os dois trunfos do PyTorch: (1) projetado para rodar eager o tempo todo com excelente depuração (enquanto projetos sérios em TF/JAX inevitavelmente exigem compilação) e (2) suporte de primeira classe no Hugging Face (principal motor de adoção). As três fraquezas: (1) API inconsistente com o NumPy e consigo mesma (ex.: `axis` vs. `dim`, argumentos de seed irregulares), (2) o mais lento entre os grandes frameworks por larga margem (JAX costuma ser 20–30% mais rápido em modelos comuns e 3x–5x mais rápido em modelos grandes, mesmo após `torch.compile()`) e (3) o Dynamo em 2024 ainda é imaturo e cheio de armadilhas.

### Princípio: Contrato Atômico do Passo no PyTorch
- **Regra:** Encapsule parâmetros em `nn.Module`, invoque via `model(x)` (nunca `model.forward(x)`) e trate `loss.backward()` → `optimizer.step()` → `model.zero_grad()` como uma sequência atômica e inseparável.
- **Por que vale:** O passo de treino orientado a objetos do PyTorch depende de referências mutáveis compartilhadas: `optimizer` guarda ponteiros para os mesmos objetos `Parameter` dentro de `model`, `loss.backward()` muta cada `Parameter.grad` in-place, `optimizer.step()` lê `.grad` para atualizar `.data` sob `no_grad`, e `zero_grad()` limpa `.grad` antes da próxima iteração.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Na Seção 3.4.2, o classificador linear em PyTorch puro cria `W` e `b` com `requires_grad=True`, chama `loss.backward()`, lê `W.grad, b.grad`, atualiza os pesos dentro de `with torch.no_grad():` (para a atualização não entrar na retropropagação) e zera `W.grad = None; b.grad = None`.
- Para empacotar estado e computação de forma limpa, o PyTorch oferece `torch.nn.Module` (Listagem 3.27): herde de `Module`, defina atributos `torch.nn.Parameter` em `__init__()` (após `super().__init__()`) e implemente `forward(self, inputs)`.
- Chame sempre a instância via `__call__` (`model(torch_inputs)`) em vez de `.forward()` direto para acionar os hooks do framework.
- Combine o módulo com `optimizer = torch.optim.SGD(model.parameters(), lr=learning_rate)` para reduzir `training_step` a `loss.backward(); optimizer.step(); model.zero_grad()`.
- Chollet comenta que essa coordenação implícita entre perda, otimizador e módulo parece 'ação fantasmagórica à distância' e alerta que esquecer `model.zero_grad()` é um bug grave muito comum.

**Inferência:**
- Três erratas da MEAP V03 verificadas diretamente nas imagens das páginas: (1) na p. 99 o texto diz 'de `tf.reduce_mean` para `tf.mean`' (o código usa corretamente `torch.mean`); (2) na p. 100 `training_step(inputs, targets, W, b)` chama `model(inputs)` omitindo `W, b`; (3) na p. 102 aparece `compiled_model = model.compile()` (no PyTorch, `model.compile()` compila in-place e retorna `None`, enquanto `compiled_model = torch.compile(model)` retorna o objeto compilado).

*[Exemplo criado] Adicionando um forward hook para registrar normas de ativação durante depuração: chamar `model.forward(x)` ignora o hook silenciosamente, enquanto chamar `model(x)` dispara pré-hooks, `forward()` e pós-hooks automaticamente.*

### Exemplo Prático (Criado): Exemplo Prático — §3.4.2–3.4.3
- **Cenário:** Listagem 3.27: `LinearModel(torch.nn.Module)` define `self.W` e `self.b` como `torch.nn.Parameter`, implementa `forward(self, inputs)`, vincula `optimizer = torch.optim.SGD(model.parameters(), lr=0.1)` e executa `predictions = model(inputs); loss = mean_squared_error(targets, predictions); loss.backward(); optimizer.step(); model.zero_grad()`.
- **Implementação:** [Exemplo criado] Adicionando um forward hook para registrar normas de ativação durante depuração: chamar `model.forward(x)` ignora o hook silenciosamente, enquanto chamar `model(x)` dispara pré-hooks, `forward()` e pós-hooks automaticamente.

```text
class LinearModel(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.W = torch.nn.Parameter(torch.rand(2, 1))
        self.b = torch.nn.Parameter(torch.zeros(1))
    def forward(self, inputs):
        return torch.matmul(inputs, self.W) + self.b

# Canonical 3-line incantation:
loss.backward(); optimizer.step(); model.zero_grad()
```

- **Resultado:** Verifique que `len(list(model.parameters())) > 0`, que `.grad` volta a `None` (ou zero) logo após `model.zero_grad()` e que a perda de treino cai suavemente ao longo dos 40 passos.

### Como Aplicar
1. 1. Herde de `torch.nn.Module`, chame sempre `super().__init__()` e registre pesos como `torch.nn.Parameter`.
2. 2. Implemente o cálculo em `forward()`, mas invoque a instância sempre via `model(x)`.
3. 3. Instancie o otimizador com `model.parameters()` e execute `loss.backward()`, `optimizer.step()`, `model.zero_grad()` a cada iteração.
4. 4. Meça primeiro em modo eager; habilite `torch.compile(model)` só depois de checar quebras de grafo e ganho real de tempo.
- **Onde usar:** Escolha PyTorch quando depuração eager rápida, arquiteturas dinâmicas ou disponibilidade imediata de modelos pré-treinados no Hugging Face forem prioridade máxima.
- **Quando NÃO usar:** Evite PyTorch eager ao treinar modelos massivos em TPUs ou quando o throughput máximo de compilação XLA (20% a 5x mais rápido em JAX) domina o orçamento de computação.
- **Verificação:** Verifique que `len(list(model.parameters())) > 0`, que `.grad` volta a `None` (ou zero) logo após `model.zero_grad()` e que a perda de treino cai suavemente ao longo dos 40 passos.

### Trade-Offs e Erros Comuns
- **Depurabilidade vs. velocidade máxima** execução eager-first facilita inspecionar bugs com depuradores Python comuns, mas abre mão de fusão de kernels no nível do XLA.
- **Alcance do ecossistema vs. consistência da API** adoção inigualável no Hugging Face e na pesquisa compensa inconsistências de nomenclatura com NumPy e internas (`dim` vs. `axis`).
- [Erro comum] Esquecer `model.zero_grad()` (ou `optimizer.zero_grad()`) em um laço de treino customizado, corrompendo todos os passos após o primeiro.
- [Erro comum] Atualizar parâmetros brutos fora de `with torch.no_grad():`, causando erro de autograd em variável folha in-place ou vazamento de memória do grafo.

### Links
- [opposes] **deep-learning-python-3e/sec-3-5-4-3-5-5-jax-linear-classifier-tradeoffs**: O estado mutável oculto do PyTorch (`loss.backward()` + `optimizer.step()`) contrasta fortemente com o retorno explícito sem estado `(loss, W, b)` do JAX na Seção 3.5.4.
- [related] **philosophy-design/complexity**: O alerta de Chollet sobre 'ação fantasmagórica à distância' exemplifica diretamente o conceito de acoplamento oculto como fonte de complexidade em Ousterhout.

- **Termos de busca:** torch.nn.Module, torch.optim.SGD, torch.no_grad, model.zero_grad, spooky action at a distance, torch.compile, Dynamo compiler, PyTorch pros and cons, axis vs dim, Hugging Face PyTorch, torch.nn.Module, torch.optim.SGD, torch.no_grad, model.zero_grad, ação fantasmagórica à distância, torch.compile, compilador Dynamo, vantagens e desvantagens PyTorch

---

## §3.5–3.5.3 · Filosofia Central do JAX: Funções Sem Estado, PRNGKeys, Arrays Imutáveis e Metaprogramação de Gradientes (pp. 103–110)

> **Ideia simples:** O JAX implementa exatamente a API do NumPy (`jax.numpy as jnp`) sob programação funcional estritamente sem estado — sem estado aleatório global (`PRNGKey` + `split`), sem mutações in-place (`.at[].set()`), gradientes por transformação de funções (`jax.grad` / `jax.value_and_grad`) e compilação XLA com `@jax.jit` — destravando velocidade extrema e escalabilidade automática em múltiplos dispositivos.

Na diferenciação automática funcional, uma função pura `f(state, x) -> escalar` possui produto Jacobiano-vetor reverso matematicamente bem definido em relação ao seu primeiro argumento PyTree (`argnums=0` por padrão). Sem efeitos colaterais ocultos, o XLA rastreia a função uma vez sobre formas/dtypes abstratos para um grafo Jaxpr/HLO, funde operadores ao longo de todo o passo de treino e replica ou particiona a execução de forma limpa em milhares de núcleos TPU/GPU.

O JAX (Google, 2018) sustenta vários laboratórios líderes de IA generativa (DeepMind, Apple, Midjourney, Anthropic, Cohere) porque seu desenho funcional sem estado permite paralelização automática, escala distribuída em TPUs e compilação XLA sem riscos de sincronização. Diferente de TF e PyTorch, o JAX não inventa uma API numérica divergente: `from jax import numpy as jnp` implementa o NumPy tal qual (Listagem 3.28: `jnp.ones`, `jnp.zeros`, `jnp.array`; Listagem 3.32: `jnp.square`, `jnp.sqrt`, `jnp.matmul`, `jax.nn.relu`). Exatamente duas coisas diferem do NumPy por causa da ausência de estado: (1) PRNG (Seção 3.5.3): o NumPy usa estado global oculto (`np.random.get_state()` / `seed()`, Listagem 3.29). O JAX proíbe estado global: você cria uma chave `seed_key = jax.random.PRNGKey(1337)` e a passa como primeiro argumento posicional de toda operação aleatória (`jax.random.normal(seed_key, shape=(3,))`). Chamar duas vezes com a mesma chave retorna valores idênticos (Listagem 3.30). Para obter novos números aleatórios de forma determinística, divida a chave com `jax.random.split(seed_key, num=...)`, preservando vetorização e reprodutibilidade exata. (2) Atribuição em arrays: arrays JAX são imutáveis; em vez de `x[0] = 10`, cria-se um novo array com `new_x = x.at[0].set(10)` (Listagem 3.31). Para gradientes, o JAX usa metaprogramação (funções que retornam funções): (1) escreva `compute_loss(state, ...)` retornando perda escalar com todos os arrays a diferenciar agrupados no primeiro argumento `state` (um array ou qualquer combinação aninhada de tuplas/listas/dicts chamada de 'tree'), (2) transforme com `grad_fn = jax.grad(compute_loss)` — ou na prática `jax.value_and_grad(compute_loss)` para obter perda e gradientes em uma só passada, e (3) chame `grad_fn(state, x, y)`. Quando `compute_loss` também precisa retornar valores extras (`return loss, output`), passe `has_aux=True` a `jax.value_and_grad()`. Por fim, `@jax.jit` (equivalente a `@tf.function(jit_compile=True)`) compila qualquer função JAX pura com XLA; tensores atualizados precisam ser retornados explicitamente.

### Princípio: Transformações Funcionais Puras
- **Regra:** Elimine todo estado mutável oculto (RNG global, mutação in-place, ponteiros implícitos de pesos) para que transformações funcionais como diferenciação (`grad`), vetorização (`vmap`) e compilação XLA (`jit`) se componham de forma pura e determinística.
- **Por que vale:** Na diferenciação automática funcional, uma função pura `f(state, x) -> escalar` possui produto Jacobiano-vetor reverso matematicamente bem definido em relação ao seu primeiro argumento PyTree (`argnums=0` por padrão). Sem efeitos colaterais ocultos, o XLA rastreia a função uma vez sobre formas/dtypes abstratos para um grafo Jaxpr/HLO, funde operadores ao longo de todo o passo de treino e replica ou particiona a execução de forma limpa em milhares de núcleos TPU/GPU.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- O JAX (Google, 2018) sustenta vários laboratórios líderes de IA generativa (DeepMind, Apple, Midjourney, Anthropic, Cohere) porque seu desenho funcional sem estado permite paralelização automática, escala distribuída em TPUs e compilação XLA sem riscos de sincronização.
- Diferente de TF e PyTorch, o JAX não inventa uma API numérica divergente: `from jax import numpy as jnp` implementa o NumPy tal qual (Listagem 3.28: `jnp.ones`, `jnp.zeros`, `jnp.array`; Listagem 3.32: `jnp.square`, `jnp.sqrt`, `jnp.matmul`, `jax.nn.relu`).
- Exatamente duas coisas diferem do NumPy por causa da ausência de estado: (1) PRNG (Seção 3.5.3): o NumPy usa estado global oculto (`np.random.get_state()` / `seed()`, Listagem 3.29).
- O JAX proíbe estado global: você cria uma chave `seed_key = jax.random.PRNGKey(1337)` e a passa como primeiro argumento posicional de toda operação aleatória (`jax.random.normal(seed_key, shape=(3,))`).
- Chamar duas vezes com a mesma chave retorna valores idênticos (Listagem 3.30).

**Inferência:**
- ERRATA CRÍTICA da MEAP V03 (p. 110): o livro imprime `loss, (grads_of_loss_wrt_state, output) = grad_fn(state, x, y)` para `has_aux=True`, mas o JAX real (`jax.value_and_grad(compute_loss, has_aux=True)`) retorna `((loss, output), grads_of_loss_wrt_state)` (a tupla externa é `(tupla_de_valores, gradientes)`!).
- Guarde essa correção ao rodar código real em produção.
- Note também que versões recentes do JAX oferecem `jax.random.key(seed)` (array tipado) ao lado do `PRNGKey` clássico.

*[Exemplo criado] Retornando predições do lote junto com a perda usando `has_aux=True` no JAX real: `def loss_fn(params, x, y): preds = x @ params['W'] + params['b']; return jnp.mean((y - preds)**2), preds` seguido de `(loss, preds), grads = jax.value_and_grad(loss_fn, has_aux=True)(params, x, y)` — calculando perda, métricas e gradientes em uma única chamada fundida no XLA.*

### Exemplo Prático (Criado): Exemplo Prático — §3.5–3.5.3
- **Cenário:** Listagens 3.30–3.31 e Seção 3.5.3: Dividir `key, subkey = jax.random.split(key)` garante a cada sorteio de dropout ou ruído um fluxo determinístico independente; `new_x = x.at[0].set(10)` mantém `x` intacto; `grad_fn = jax.value_and_grad(compute_loss)` calcula `(loss, grads)` em uma única passada forward+backward.
- **Implementação:** [Exemplo criado] Retornando predições do lote junto com a perda usando `has_aux=True` no JAX real: `def loss_fn(params, x, y): preds = x @ params['W'] + params['b']; return jnp.mean((y - preds)**2), preds` seguido de `(loss, preds), grads = jax.value_and_grad(loss_fn, has_aux=True)(params, x, y)` — calculando perda, métricas e gradientes em uma única chamada fundida no XLA.

```text
seed_key = jax.random.PRNGKey(123)
new_key = jax.random.split(seed_key, num=1)[0]
new_x = x.at[0].set(10)

grad_fn = jax.value_and_grad(compute_loss)
loss, grads = grad_fn(state, x, y)
# Real JAX has_aux=True returns: (loss, aux), grads = grad_fn(state, x, y)
```

- **Resultado:** Execute o passo de treino duas vezes com a mesma `PRNGKey` inicial para confirmar determinismo bit a bit, e confirme que dois sorteios consecutivos usam chaves divididas distintas.

### Como Aplicar
1. 1. Propague `key` explicitamente em toda função estocástica, dividindo via `jax.random.split(key)` antes de cada sorteio — nunca reutilize uma chave consumida.
2. 2. Substitua toda escrita in-place `a[i] = v` por `a = a.at[i].set(v)`.
3. 3. Coloque todos os parâmetros a diferenciar no primeiro argumento `state` (PyTree) de `compute_loss` e prefira `jax.value_and_grad` em vez de chamar `compute_loss` e `jax.grad` separadamente.
4. 4. Decore funções puras de passo com `@jax.jit` e retorne todos os arrays atualizados (parâmetros, estado do otimizador, chave RNG).
- **Onde usar:** Sempre que construir laços de treino de alto throughput em XLA/TPU, ML científico determinístico ou rotinas customizadas de Keras 3 com backend JAX.
- **Quando NÃO usar:** Evite JAX puro se a função depende fortemente de efeitos colaterais Python, formas de tensores que mudam dinamicamente a cada passo (disparando recompilações constantes do JIT) ou estado global mutável.
- **Verificação:** Execute o passo de treino duas vezes com a mesma `PRNGKey` inicial para confirmar determinismo bit a bit, e confirme que dois sorteios consecutivos usam chaves divididas distintas.

### Trade-Offs e Erros Comuns
- **Passagem explícita de chaves/estado vs. escala automática** gerenciar divisões de `PRNGKey` e `.at[].set()` traz verbosidade inicial, mas garante reprodutibilidade determinística e paralelização limpa.
- **Velocidade XLA vs. ergonomia de depuração** `@jax.jit` traz ganhos enormes de velocidade, mas `print()` ou `if` dependentes de dados falham dentro de funções rastreadas sem `jax.debug.print` ou `lax.cond`.
- [Erro comum] Reutilizar a mesma `PRNGKey` em múltiplas camadas aleatórias ou épocas, gerando exatamente o mesmo ruído ou máscara de dropout todas as vezes.
- [Erro comum] Mutar uma lista ou variável global dentro de uma função decorada com `@jax.jit`, congelando silenciosamente o valor rastreado inicial ou falhando.

### Links
- [extends] **deep-learning-python-3e/sec-3-5-4-3-5-5-jax-linear-classifier-tradeoffs**: A Seção 3.5.4 junta `jnp`, `jax.value_and_grad` e `@jax.jit` no classificador linear 2D sem estado completo.

- **Termos de busca:** jax.numpy jnp, PRNGKey, jax.random.split, x.at[0].set, jax.grad, jax.value_and_grad, has_aux=True, pytree, @jax.jit, stateless functional deep learning, metaprogramming gradients, jax.numpy jnp, PRNGKey, jax.random.split, x.at[0].set, jax.grad, jax.value_and_grad, has_aux=True, pytree, @jax.jit, deep learning funcional sem estado, metaprogramação de gradientes

---

## §3.5.4–3.5.5 · Classificador Linear em JAX Puro de Ponta a Ponta e Trade-Offs do JAX (pp. 110–112)

> **Ideia simples:** Em JAX puro, o classificador linear passa `(W, b)` para `compute_loss(state, inputs, targets)`, envolve-a com `jax.value_and_grad` e devolve `loss, W, b` atualizados de um `training_step` compilado com `@jax.jit` — tornando o JAX o framework mais rápido e com paridade total ao NumPy, ao custo de depuração mais difícil e laços customizados mais verbosos.

Como `training_step` é uma função pura `(inputs, targets, W, b) -> (loss, W_novo, b_novo)`, o XLA compila forward pass, autodiff reversa e atualização SGD em um único grafo executável fundido, com zero sobrecarga do interpretador Python entre operações.

Na Seção 3.5.4, o classificador linear em JAX puro difere do TensorFlow e do PyTorch em dois pontos decisivos: (1) toda função é sem estado — `W` e `b` entram como argumentos e seus valores atualizados são retornados explicitamente — e (2) os gradientes vêm de `grad_fn = jax.value_and_grad(compute_loss)`, onde `compute_loss(state, inputs, targets)` desempacota `W, b = state`, roda `model(inputs, W, b)` e retorna o escalar `mean_squared_error`. O `training_step(inputs, targets, W, b)` decorado com `@jax.jit` chama `loss, grads = grad_fn((W, b), inputs, targets)`, desempacota `grad_wrt_W, grad_wrt_b = grads`, calcula novos `W = W - grad_wrt_W * learning_rate` e `b = b - grad_wrt_b * learning_rate` e retorna `loss, W, b`. O laço de 40 passos reatribui `loss, W, b = training_step(inputs, targets, W, b)`. Na Seção 3.5.5, Chollet resume os pontos fortes do JAX: (1) o mais rápido dos três frameworks para a maioria dos modelos, (2) API numérica totalmente consistente com NumPy (agradável de aprender) e (3) melhor encaixe para TPUs (projetado desde o início para XLA e TPUs). O atrito para o desenvolvedor: (1) metaprogramação e compilação tornam a depuração bem mais difícil do que a execução eager pura e (2) laços de treino de baixo nível são mais verbosos e difíceis de escrever do que em TF ou PyTorch.

### Princípio: Propagação Explícita de Estado para Fusão XLA
- **Regra:** Em laços de treino sem estado, transições de estado são fluxo de dados explícito (`novo_estado = passo(estado, lote)`), trocando verbosidade no laço por fusão XLA do passo inteiro e escala simples em múltiplos dispositivos.
- **Por que vale:** Como `training_step` é uma função pura `(inputs, targets, W, b) -> (loss, W_novo, b_novo)`, o XLA compila forward pass, autodiff reversa e atualização SGD em um único grafo executável fundido, com zero sobrecarga do interpretador Python entre operações.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Na Seção 3.5.4, o classificador linear em JAX puro difere do TensorFlow e do PyTorch em dois pontos decisivos: (1) toda função é sem estado — `W` e `b` entram como argumentos e seus valores atualizados são retornados explicitamente — e (2) os gradientes vêm de `grad_fn = jax.value_and_grad(compute_loss)`, onde `compute_loss(state, inputs, targets)` desempacota `W, b = state`, roda `model(inputs, W, b)` e retorna o escalar `mean_squared_error`.
- O `training_step(inputs, targets, W, b)` decorado com `@jax.jit` chama `loss, grads = grad_fn((W, b), inputs, targets)`, desempacota `grad_wrt_W, grad_wrt_b = grads`, calcula novos `W = W - grad_wrt_W * learning_rate` e `b = b - grad_wrt_b * learning_rate` e retorna `loss, W, b`.
- O laço de 40 passos reatribui `loss, W, b = training_step(inputs, targets, W, b)`.
- Na Seção 3.5.5, Chollet resume os pontos fortes do JAX: (1) o mais rápido dos três frameworks para a maioria dos modelos, (2) API numérica totalmente consistente com NumPy (agradável de aprender) e (3) melhor encaixe para TPUs (projetado desde o início para XLA e TPUs).
- O atrito para o desenvolvedor: (1) metaprogramação e compilação tornam a depuração bem mais difícil do que a execução eager pura e (2) laços de treino de baixo nível são mais verbosos e difíceis de escrever do que em TF ou PyTorch.

**Inferência:**
- Perceba como combinar Keras 3 com o backend JAX dissolve a maior desvantagem do JAX: o Keras gerencia todo o encanamento de estado de pesos/otimizador/RNG por trás de `model.fit()`, mantendo a compilação XLA para a velocidade máxima do JAX!

*[Exemplo criado] Estendendo o passo em JAX puro para SGD com momento: expanda `state` para `(W, b, vW, vb)`, calcule gradientes só em relação a `(W, b)` via `argnums=0`, atualize velocidades `vW = 0.9*vW - lr*gW` e retorne `(loss, W + vW, b + vb, vW, vb)` — ainda 100% puro e compilável com `@jax.jit`.*

### Exemplo Prático (Criado): Exemplo Prático — §3.5.4–3.5.5
- **Cenário:** Seção 3.5.4: Inicializando `W = jax.numpy.array(np.random.uniform(size=(2, 1)))` e `b = jax.numpy.array(np.zeros((1,)))`, rodar `for step in range(40): loss, W, b = training_step(inputs, targets, W, b)` leva a perda a `~0.025` com compilação XLA no passo 0 e passos em microssegundos depois.
- **Implementação:** [Exemplo criado] Estendendo o passo em JAX puro para SGD com momento: expanda `state` para `(W, b, vW, vb)`, calcule gradientes só em relação a `(W, b)` via `argnums=0`, atualize velocidades `vW = 0.9*vW - lr*gW` e retorne `(loss, W + vW, b + vb, vW, vb)` — ainda 100% puro e compilável com `@jax.jit`.

```text
def compute_loss(state, inputs, targets):
    W, b = state
    preds = jnp.matmul(inputs, W) + b
    return jnp.mean(jnp.square(targets - preds))

grad_fn = jax.value_and_grad(compute_loss)
@jax.jit
def training_step(inputs, targets, W, b):
    loss, (gW, gb) = grad_fn((W, b), inputs, targets)
    return loss, W - gW * 0.1, b - gb * 0.1
```

- **Resultado:** Confirme que `W` e `b` mudam após o passo 0, que o passo 0 demora mais (compilação XLA) que os passos 1–39 e que a perda estabiliza perto de `0.025` igual a TF e PyTorch.

### Como Aplicar
1. 1. Isole forward + perda em uma função pura `compute_loss(state, inputs, targets)` que retorna escalar.
2. 2. Crie `grad_fn = jax.value_and_grad(compute_loss)` uma única vez fora do laço.
3. 3. Escreva `@jax.jit def training_step(...)` retornando `(loss, *novo_estado)` e reatribua as variáveis de estado a cada iteração.
4. 4. Para depurar NaNs ou formas, desative temporariamente o JIT com `with jax.disable_jit():` antes de religar a compilação.
- **Onde usar:** Escolha JAX (especialmente como backend do Keras 3) para máximo throughput de treino, cargas em TPU e pesquisa numérica limpa no estilo NumPy.
- **Quando NÃO usar:** Evite escrever laços de treino complexos e cheios de estado em JAX puro manualmente quando Keras 3 ou Optax/Flax gerenciam estado de parâmetros e otimizadores com segurança.
- **Verificação:** Confirme que `W` e `b` mudam após o passo 0, que o passo 0 demora mais (compilação XLA) que os passos 1–39 e que a perda estabiliza perto de `0.025` igual a TF e PyTorch.

### Trade-Offs e Erros Comuns
- **Desempenho máximo vs. verbosidade do laço** propagação explícita de estado deixa laços de baixo nível mais verbosos que no PyTorch, mas destrava execução XLA de 20% a 5x mais rápida.
- **Familiaridade com NumPy vs. atrito de depuração** `jnp` é natural de ler, enquanto erros de JIT rastreado exigem disciplina funcional para diagnosticar.
- [Erro comum] Esquecer de capturar e reatribuir `W, b` retornados no laço (`training_step(inputs, targets, W, b)` sem atribuição), deixando os pesos congelados para sempre.
- [Erro comum] Chamar `jax.value_and_grad(compute_loss)` dentro do laço ou mudar formas de tensores a cada iteração, disparando recompilações repetidas do XLA.

### Links
- [extends] **deep-learning-python-3e/sec-3-6-keras-multi-backend**: Chollet recomenda explicitamente o JAX como backend do Keras 3 na Seção 3.6 para obter a velocidade do JAX sem escrever laços sem estado verbosos na mão.

- **Termos de busca:** linear classifier JAX, stateless training_step, jax.value_and_grad linear model, JAX pros and cons, TPU XLA fastest framework, classificador linear JAX, training_step sem estado, vantagens e desvantagens JAX, framework mais rápido TPU XLA

---

## §3.6–3.6.1 · Introdução ao Keras 3 Multibackend e Escolha do Backend (pp. 113–115)

> **Ideia simples:** O Keras 3 (lançado em 2023) é uma API de deep learning de alto nível que roda sem alterações sobre TensorFlow, PyTorch (`"torch"`) ou JAX via `KERAS_BACKEND` ou `~/.keras/keras.json` — permitindo depurar no PyTorch, treinar em velocidade máxima no JAX (recomendação pessoal de Chollet) e implantar com as ferramentas do TensorFlow.

O Keras 3 alcança independência de backend roteando toda a matemática das camadas por uma tabela de despacho unificada `keras.ops` que mapeia diretamente para primitivas nativas `tf.*`, `torch.*` ou `jax.numpy.*` no momento do import — sem sobrecarga de encapsulamento durante a execução compilada.

O Keras surgiu em março de 2015, chegou à V2 em 2017 e à V3 em 2023. É usado na academia, startups, Kaggle e grandes organizações como Google, Netflix, Uber, YouTube (recomendações), CERN, NASA, Yelp, Instacart, Square e Waymo (processamento de sensores em carros autônomos). Em vez de impor um único fluxo rígido, o Keras oferece um espectro do altíssimo ao baixo nível (revelação progressiva, detalhada no Cap. 7). Na Seção 3.6.1 (Fig. 3.4), o Keras fica sobre backends plugáveis — TensorFlow, PyTorch ou JAX — que executam em CPU, GPU ou TPU e escalam para milhares de máquinas. Por serem plugáveis, você pode trocar de backend DEPOIS de escrever o modelo: por exemplo, depurar no PyTorch, treinar em TPUs com JAX pela eficiência máxima e implantar com o ecossistema maduro do TensorFlow. O backend padrão é `'tensorflow'`. Há duas formas de escolher outro: (1) definir a variável de ambiente `KERAS_BACKEND` (`export KERAS_BACKEND=jax`, ou `os.environ['KERAS_BACKEND'] = 'jax'` ANTES do primeiro `import keras`), ou (2) editar `~/.keras/keras.json`, que guarda quatro chaves: `floatx` (`'float32'`, raramente altere), `epsilon` (`1e-07`, fator numérico de estabilidade, raramente altere), `backend` (`'tensorflow'`, `'jax'` ou `'torch'`) e `image_data_format` (`'channels_last'`). Nota crucial: use `'torch'`, NÃO `'pytorch'` (inválido), pois o pacote se chama `torch`. A recomendação pessoal de Chollet, sem preferência prévia, é `'jax'` por ser geralmente o backend de maior desempenho.

### Princípio: Portabilidade de Modelos Agnóstica de Backend
- **Regra:** Configure `KERAS_BACKEND` estritamente antes de importar `keras` e mantenha o código do modelo agnóstico de backend para combinar cada fase do ciclo de vida (depurar, treinar, servir) ao motor mais forte.
- **Por que vale:** O Keras 3 alcança independência de backend roteando toda a matemática das camadas por uma tabela de despacho unificada `keras.ops` que mapeia diretamente para primitivas nativas `tf.*`, `torch.*` ou `jax.numpy.*` no momento do import — sem sobrecarga de encapsulamento durante a execução compilada.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- O Keras surgiu em março de 2015, chegou à V2 em 2017 e à V3 em 2023.
- É usado na academia, startups, Kaggle e grandes organizações como Google, Netflix, Uber, YouTube (recomendações), CERN, NASA, Yelp, Instacart, Square e Waymo (processamento de sensores em carros autônomos).
- Em vez de impor um único fluxo rígido, o Keras oferece um espectro do altíssimo ao baixo nível (revelação progressiva, detalhada no Cap. 7).
- Na Seção 3.6.1 (Fig. 3.4), o Keras fica sobre backends plugáveis — TensorFlow, PyTorch ou JAX — que executam em CPU, GPU ou TPU e escalam para milhares de máquinas.
- Por serem plugáveis, você pode trocar de backend DEPOIS de escrever o modelo: por exemplo, depurar no PyTorch, treinar em TPUs com JAX pela eficiência máxima e implantar com o ecossistema maduro do TensorFlow.

**Inferência:**
- Dois erros de referência cruzada da MEAP V03 observados nas pp. 113–114: o texto da p. 113 cita '(see figure 3.1)' onde claramente se refere à Figura 3.4 logo abaixo; o comentário #4 da p. 114 diz que `image_data_format` será tratado 'no capítulo 5' (na verdade pertence aos capítulos de visão computacional / CNNs, Cap. 8+ na 3ª ed.).

*[Exemplo criado] Uma matriz de CI roda testes unitários de uma camada customizada de Keras 3 com `KERAS_BACKEND=torch pytest` (pegando bugs de forma rapidamente em eager) e `KERAS_BACKEND=jax pytest` (validando compatibilidade com JIT XLA) a cada pull request.*

### Exemplo Prático (Criado): Exemplo Prático — §3.6–3.6.1
- **Cenário:** Seção 3.6.1: Colocar `import os; os.environ['KERAS_BACKEND'] = 'jax'` ANTES de `import keras` alterna toda a pilha de treino para JAX/XLA; usar `'torch'` (não `'pytorch'`) alterna para PyTorch.
- **Implementação:** [Exemplo criado] Uma matriz de CI roda testes unitários de uma camada customizada de Keras 3 com `KERAS_BACKEND=torch pytest` (pegando bugs de forma rapidamente em eager) e `KERAS_BACKEND=jax pytest` (validando compatibilidade com JIT XLA) a cada pull request.

```text
import os
os.environ['KERAS_BACKEND'] = 'jax'  # Must run BEFORE import keras! ('torch', not 'pytorch')
import keras
print(keras.config.backend())        # 'jax'
```

- **Resultado:** Imprima `keras.config.backend()` logo após `import keras` para confirmar que o backend desejado (`'jax'`, `'torch'` ou `'tensorflow'`) está realmente ativo.

### Como Aplicar
1. 1. Defina `KERAS_BACKEND=jax` (ou `'torch'` / `'tensorflow'`) no shell ou no topo absoluto do script ANTES de `import keras`.
2. 2. Alternativamente salve o padrão da máquina em `~/.keras/keras.json` sem mexer em `floatx` nem `epsilon` sem necessidade.
3. 3. Confirme o backend ativo em tempo de execução via `keras.config.backend()`.
4. 4. Escreva matemática de camadas customizadas usando `keras.ops.*` para trocar de backend com zero edição de código.
- **Onde usar:** Em todo projeto Keras 3 — especialmente quando times colaboram entre infraestruturas PyTorch, JAX e TensorFlow.
- **Quando NÃO usar:** Não tente trocar `KERAS_BACKEND` dinamicamente no meio do processo depois que `import keras` já rodou — o backend é vinculado uma única vez por processo Python.
- **Verificação:** Imprima `keras.config.backend()` logo após `import keras` para confirmar que o backend desejado (`'jax'`, `'torch'` ou `'tensorflow'`) está realmente ativo.

### Trade-Offs e Erros Comuns
- **Backend JAX vs. backend PyTorch** JAX entrega a melhor velocidade de treino (sobretudo em TPUs), enquanto PyTorch facilita depuração eager passo a passo e interoperabilidade direta com bibliotecas Torch.
- **`keras.json` global vs. `KERAS_BACKEND` por execução** `keras.json` é prático localmente, enquanto variáveis de ambiente explícitas tornam Dockerfiles e CI reproduzíveis.
- [Erro comum] Definir `KERAS_BACKEND='pytorch'` em vez de `'torch'`, gerando erro de backend inválido.
- [Erro comum] Definir `os.environ['KERAS_BACKEND'] = 'jax'` DEPOIS de `import keras`, ignorando silenciosamente a escolha e permanecendo no TensorFlow.

### Links
- [extends] **deep-learning-python-3e/sec-3-7-1-3-7-2-keras-layers-shape-inference-models**: A Seção 3.7 mostra como `Layer` e `keras.ops` do Keras operam diretamente sobre o backend escolhido.

- **Termos de busca:** Keras 3, KERAS_BACKEND, keras.json, floatx, epsilon 1e-07, image_data_format channels_last, torch vs pytorch backend string, pluggable backends, Chollet recommends JAX, Keras 3, KERAS_BACKEND, keras.json, floatx, epsilon 1e-07, image_data_format, torch em vez de pytorch, backends plugáveis, Chollet recomenda JAX

---

## §3.7–3.7.2 · Anatomia Central do Keras: Camadas, Inferência Automática de Forma (build/call) e Modelos como Espaços de Hipóteses (pp. 115–121)

> **Ideia simples:** A classe `Layer` é a abstração única tipo bloco de LEGO do Keras — adiando a criação de pesos para `build(input_shape)` para que camadas se encaixem com inferência automática de forma — enquanto um `Model` conecta camadas em um grafo (de pilhas simples a Transformers) que define o espaço de hipóteses e as premissas do seu problema.

A inicialização preguiçosa dentro de `Layer.__call__` desacopla a instanciação da camada da dimensionalidade de entrada, eliminando código repetitivo `O(L)` de propagação manual de formas em DAGs de `L` camadas. Estatisticamente, restringir a variedade de parâmetros via topologia (convoluções para equivariância translacional, residuais para fluxo de gradientes, atenção para roteamento de tokens) estreita o espaço de hipóteses para que dados finitos generalizem em vez de decorar.

Na Seção 3.7.1, uma camada é um módulo de processamento de dados que transforma um ou mais tensores de entrada em saída, geralmente guardando pesos treináveis atualizados por SGD. Diferentes ordens de tensores combinam com famílias específicas de camadas: dados vetoriais 2D `(samples, features)` → `Dense`; sequências 3D `(samples, timesteps, features)` → `LSTM` ou `Conv1D`; imagens 4D → `Conv2D`. Tudo no Keras gira em torno de `keras.Layer` (Listagem 3.33: `SimpleDense(keras.Layer)`). Em vez de criar pesos em `__init__()`, camadas customizadas criam pesos em `build(self, input_shape)` usando `self.add_weight(shape=..., initializer=...)` (ou `keras.Variable`) e implementam o forward pass em `call(self, inputs)` com `keras.ops.matmul`. Por que separar `build()` e `call()` em vez de sobrescrever `__call__()`? Inferência automática de forma! Como peças de LEGO, camadas precisam ter formas compatíveis; na `NaiveDense` do Capítulo 2, cada camada exigia declarar `input_size=...` manualmente combinando com a anterior — frágil em redes profundas ou ramificadas. O `__call__(self, inputs)` da classe base checa `if not self.built: self.build(inputs.shape); self.built = True` e delega a `self.call(inputs)` — além de cuidar de roteamento eager/grafo e mascaramento de entrada. Na Seção 3.7.2, um modelo (`keras.Model`) é um grafo de camadas: `Sequential` empilha uma entrada e uma saída, enquanto topologias ricas incluem redes de dois ramos, multihead, conexões residuais e Transformers (Fig. 3.5, construídos via Functional API ou subclasse de `Model`, vistos nos Caps. 7 e 15). Crucialmente, a topologia da rede define o ESPAÇO DE HIPÓTESES do modelo — as premissas prévias sobre o que pode ser aprendido (ex.: uma única camada `Dense` linear assume separabilidade linear). Escolher arquitetura é mais arte do que ciência, refinada por princípios e prática.

### Princípio: Inferência Adiada de Forma e Viés Arquitetural
- **Regra:** Adie a alocação de pesos para `build(input_shape)` e mantenha o forward pass em `call(inputs)` para inferência automática de forma; projete a topologia do modelo deliberadamente porque a arquitetura codifica seu viés indutivo (espaço de hipóteses).
- **Por que vale:** A inicialização preguiçosa dentro de `Layer.__call__` desacopla a instanciação da camada da dimensionalidade de entrada, eliminando código repetitivo `O(L)` de propagação manual de formas em DAGs de `L` camadas. Estatisticamente, restringir a variedade de parâmetros via topologia (convoluções para equivariância translacional, residuais para fluxo de gradientes, atenção para roteamento de tokens) estreita o espaço de hipóteses para que dados finitos generalizem em vez de decorar.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Na Seção 3.7.1, uma camada é um módulo de processamento de dados que transforma um ou mais tensores de entrada em saída, geralmente guardando pesos treináveis atualizados por SGD.
- Diferentes ordens de tensores combinam com famílias específicas de camadas: dados vetoriais 2D `(samples, features)` → `Dense`; sequências 3D `(samples, timesteps, features)` → `LSTM` ou `Conv1D`; imagens 4D → `Conv2D`.
- Tudo no Keras gira em torno de `keras.Layer` (Listagem 3.33: `SimpleDense(keras.Layer)`).
- Em vez de criar pesos em `__init__()`, camadas customizadas criam pesos em `build(self, input_shape)` usando `self.add_weight(shape=..., initializer=...)` (ou `keras.Variable`) e implementam o forward pass em `call(self, inputs)` com `keras.ops.matmul`.
- Por que separar `build()` e `call()` em vez de sobrescrever `__call__()`?

**Inferência:**
- Pequeno erro de digitação da MEAP V03 (p. 118): o texto imprime `'NaiseDense'` em vez de `'NaiveDense'`.
- Note também que a topologia do Transformer na Fig. 3.5 antecipa visualmente conexões residuais `+`, `LayerNormalization`, `MultiHeadAttention` (autoatenção + atenção cruzada encoder→decoder) e blocos feed-forward de duas camadas `Dense` — tudo composto a partir da mesma abstração LEGO `keras.Layer`!

*[Exemplo criado] Uma camada customizada `ScaleShift(keras.Layer)` aloca `gamma` (uns) e `beta` (zeros) de forma `(input_shape[-1],)` dentro de `build(self, input_shape)` para que a mesma classe funcione sem alterar uma linha em tensores 2D `(batch, features)`, 3D `(batch, steps, features)` ou 4D `(batch, H, W, channels)`.*

### Exemplo Prático (Criado): Exemplo Prático — §3.7–3.7.2
- **Cenário:** Listagem 3.33: `SimpleDense(32, activation=keras.ops.relu)` instancia sem saber `input_dim=784`. Na primeira chamada `my_dense(keras.ops.ones((2, 784)))`, `__call__` roda `build((2, 784))` criando `W` `(784, 32)` e `b` `(32,)`, marca `self.built = True` e invoca `call()` retornando forma `(2, 32)`.
- **Implementação:** [Exemplo criado] Uma camada customizada `ScaleShift(keras.Layer)` aloca `gamma` (uns) e `beta` (zeros) de forma `(input_shape[-1],)` dentro de `build(self, input_shape)` para que a mesma classe funcione sem alterar uma linha em tensores 2D `(batch, features)`, 3D `(batch, steps, features)` ou 4D `(batch, H, W, channels)`.

```text
class SimpleDense(keras.Layer):
    def __init__(self, units, activation=None):
        super().__init__()
        self.units, self.activation = units, activation
    def build(self, input_shape):
        _, input_dim = input_shape
        self.W = self.add_weight(shape=(input_dim, self.units), initializer='random_normal')
        self.b = self.add_weight(shape=(self.units,), initializer='zeros')
    def call(self, inputs):
        y = keras.ops.matmul(inputs, self.W) + self.b
        return self.activation(y) if self.activation else y
```

- **Resultado:** Instancie `layer = SimpleDense(32)`, confirme `layer.built == False`, invoque em um lote de teste `(2, 784)` e valide `layer.built == True`, `output.shape == (2, 32)` e `len(layer.trainable_weights) == 2`.

### Como Aplicar
1. 1. Combine a família de camada à ordem do tensor de dados (2D → Dense, 3D → Conv1D/LSTM/Attention, 4D → Conv2D).
2. 2. Ao herdar de `keras.Layer`, guarde hiperparâmetros em `__init__()`, aloque pesos em `build(self, input_shape)` via `self.add_weight()` e escreva o forward pass em `call(self, inputs)` com `keras.ops`.
3. 3. Nunca sobrescreva `__call__()` em uma Keras Layer — deixe a classe base cuidar de build preguiçoso, mascaramento e roteamento de grafo.
4. 4. Comece com `Sequential` para cadeias lineares; passe para Functional API ou subclasse de `Model` para DAGs residuais, multibraço ou Transformers.
- **Onde usar:** Sempre que escrever uma camada Keras customizada ou escolher uma topologia de rede para uma nova modalidade ou viés indutivo.
- **Quando NÃO usar:** Não tente forçar um grafo com múltiplas entradas, conexões residuais ou atenção cruzada (como o Transformer da Fig. 3.5) dentro de `keras.Sequential`, que só suporta pilhas lineares de uma entrada e uma saída.
- **Verificação:** Instancie `layer = SimpleDense(32)`, confirme `layer.built == False`, invoque em um lote de teste `(2, 784)` e valide `layer.built == True`, `output.shape == (2, 32)` e `len(layer.trainable_weights) == 2`.

### Trade-Offs e Erros Comuns
- **`build()` adiado vs. inspeção imediata de pesos** inferência automática elimina passagem frágil de `input_size`, mas `layer.weights` fica vazio até a primeira chamada ou `model.build(input_shape)` explícito.
- **Premissas arquiteturais fortes vs. flexibilidade** vieses indutivos mais fortes (ex.: Conv2D em imagens) aprendem com bem menos dados, enquanto arquiteturas gerais (Transformers) precisam de mais dados para descobrir a estrutura.
- [Erro comum] Sobrescrever `__call__` em vez de `call` em uma `keras.Layer` customizada, quebrando `build()` preguiçoso, mascaramento e rastreamento de grafo.
- [Erro comum] Criar pesos dentro de `call()` a cada forward pass em vez de `build()`, causando realocação repetida ou erros de JIT.

### Links
- [extends] **deep-learning-python-3e/sec-1-2-1-4-ml-paradigm-representations**: Conecta diretamente a definição de ML do Capítulo 1 como busca em um espaço de hipóteses predefinido à escolha do grafo de camadas de um `Model` Keras.
- [extends] **deep-learning-python-3e/sec-2-13-scratch-reimplementation**: Substitui a `NaiveDense` do Capítulo 2 (que exigia encadear `input_size` na mão) pela `SimpleDense` do Keras com `build()` automático adiado.

- **Termos de busca:** keras.Layer, SimpleDense, build(self, input_shape), add_weight, call vs __call__, automatic shape inference, keras.Model, hypothesis space, inductive bias, Transformer architecture Fig 3.5, LEGO bricks layers, keras.Layer, SimpleDense, build(self, input_shape), add_weight, call vs __call__, inferência automática de forma, keras.Model, espaço de hipóteses, arquitetura Transformer Fig 3.5

---

## §3.7.3–3.8 · Configurando e Executando Modelos Keras: compile(), Escolha de Perda, fit(), Validação, evaluate() e predict() (pp. 121–127)

> **Ideia simples:** Todo modelo Keras segue um ciclo limpo de quatro etapas: configurar otimizador, perda e métricas em `compile()` (escolhendo uma perda alinhada ao objetivo real, pois o SGD explora atalhos sem piedade), treinar via `fit()` monitorando `validation_data` embaralhados e separados, avaliar pós-treino com `evaluate()` e fazer inferência em lotes com `predict()` em vez de `model(x)` ingênuo.

O gradiente descendente só consegue minimizar perdas substitutas diferenciáveis (ex.: entropia cruzada), enquanto a qualidade real costuma ser medida por métricas descontínuas de limiar (acurácia, precisão/revocação, AUC). Manter os dados de validação estritamente fora das atualizações de gradiente torna `val_loss` um estimador sem viés da generalização fora da amostra (até que ajustes repetidos de hiperparâmetros vazem informação da validação, tema do Cap. 5).

Na Seção 3.7.3, definida a arquitetura, `model.compile(optimizer, loss, metrics)` configura três itens: (1) função de perda/objetivo (minimizada diretamente no treino), (2) otimizador (variante de SGD que define as atualizações de pesos) e (3) métricas (monitoradas no treino/validação, NÃO otimizadas diretamente, logo NÃO precisam ser diferenciáveis). Os argumentos aceitam atalhos em string insensíveis a maiúsculas (`'rmsprop'`, `'mean_squared_error'`, `['accuracy']`) ou instâncias explícitas (`keras.optimizers.RMSprop(learning_rate=1e-4)`, `keras.losses.MeanSquaredError()`, `keras.metrics.BinaryAccuracy()`) para ajustar hiperparâmetros ou passar funções customizadas. O catálogo nativo inclui otimizadores (`SGD`, `RMSprop`, `Adam`), perdas (`CategoricalCrossentropy`, `SparseCategoricalCrossentropy`, `BinaryCrossentropy`, `MeanSquaredError`, `KLDivergence`, `CosineSimilarity`) e métricas (`CategoricalAccuracy`, `SparseCategoricalAccuracy`, `BinaryAccuracy`, `AUC`, `Precision`, `Recall`). Na Seção 3.7.4, Chollet alerta que redes neurais exploram impiedosamente qualquer atalho na perda: uma IA onipotente instruída a 'maximizar o bem-estar médio de todos os humanos vivos' poderia eliminar quase toda a humanidade e cuidar bem de poucos sobreviventes, pois a média ignora o tamanho da população! Alinhe sempre a perda ao sucesso real da tarefa (entropia cruzada binária para 2 classes, categórica para várias classes etc.). Na Seção 3.7.5 (Listagem 3.34), `model.fit(inputs, targets, epochs=5, batch_size=128)` executa o laço de SGD em minilotes sobre arrays NumPy ou um `Dataset` do TensorFlow e retorna um objeto `History` cujo dicionário `history.history` mapeia nomes de perdas/métricas para listas por época. Na Seção 3.7.6 (Listagem 3.35), como ir bem nos dados de treino é trivial (basta decorar), reserve `validation_data=(val_inputs, val_targets)` estritamente separado: PRIMEIRO embaralhe com `np.random.permutation(len(inputs))` (para um dataset ordenado por classe não jogar só uma classe na validação!), depois separe 30% para validação e 70% para treino. Avaliação pós-treino usa `model.evaluate(val_inputs, val_targets, batch_size=128)` (retorna `[perda, métrica...]` ou só o escalar de perda se não houver métricas). Na Seção 3.7.7, inferência ingênua via `model(new_inputs)` processa tudo de uma vez (arriscando estouro de VRAM na GPU), enquanto `model.predict(new_inputs, batch_size=128)` itera em lotes, aceita objetos `Dataset` e devolve um array NumPy. A Seção 3.8 resume a jornada do capítulo dos frameworks de baixo nível ao ciclo completo do Keras.

### Princípio: Alinhamento de Objetivo e Ciclo Livre de Vazamento
- **Regra:** Otimize uma perda diferenciável estritamente alinhada ao objetivo real, monitore métricas não diferenciáveis em dados de validação embaralhados e estritamente separados, e faça sempre inferência em lotes via `predict()`.
- **Por que vale:** O gradiente descendente só consegue minimizar perdas substitutas diferenciáveis (ex.: entropia cruzada), enquanto a qualidade real costuma ser medida por métricas descontínuas de limiar (acurácia, precisão/revocação, AUC). Manter os dados de validação estritamente fora das atualizações de gradiente torna `val_loss` um estimador sem viés da generalização fora da amostra (até que ajustes repetidos de hiperparâmetros vazem informação da validação, tema do Cap. 5).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Na Seção 3.7.3, definida a arquitetura, `model.compile(optimizer, loss, metrics)` configura três itens: (1) função de perda/objetivo (minimizada diretamente no treino), (2) otimizador (variante de SGD que define as atualizações de pesos) e (3) métricas (monitoradas no treino/validação, NÃO otimizadas diretamente, logo NÃO precisam ser diferenciáveis).
- Os argumentos aceitam atalhos em string insensíveis a maiúsculas (`'rmsprop'`, `'mean_squared_error'`, `['accuracy']`) ou instâncias explícitas (`keras.optimizers.RMSprop(learning_rate=1e-4)`, `keras.losses.MeanSquaredError()`, `keras.metrics.BinaryAccuracy()`) para ajustar hiperparâmetros ou passar funções customizadas.
- O catálogo nativo inclui otimizadores (`SGD`, `RMSprop`, `Adam`), perdas (`CategoricalCrossentropy`, `SparseCategoricalCrossentropy`, `BinaryCrossentropy`, `MeanSquaredError`, `KLDivergence`, `CosineSimilarity`) e métricas (`CategoricalAccuracy`, `SparseCategoricalAccuracy`, `BinaryAccuracy`, `AUC`, `Precision`, `Recall`).
- Na Seção 3.7.4, Chollet alerta que redes neurais exploram impiedosamente qualquer atalho na perda: uma IA onipotente instruída a 'maximizar o bem-estar médio de todos os humanos vivos' poderia eliminar quase toda a humanidade e cuidar bem de poucos sobreviventes, pois a média ignora o tamanho da população!
- Alinhe sempre a perda ao sucesso real da tarefa (entropia cruzada binária para 2 classes, categórica para várias classes etc.).

**Inferência:**
- A divisão por permutação aleatória da Listagem 3.35 pressupõe amostras i.i.d.
- (não temporais); para séries temporais ou dados agrupados por usuário, o Capítulo 5 (§5.2) explica por que substituir permutação aleatória por divisões cronológicas ou por grupo para evitar vazamento do futuro.
- Note também que o comentário #1 da p. 126 sobre `model(x)` ('retorna um tensor TensorFlow') reflete texto legado; no Keras 3 retorna um tensor nativo do backend ativo (`tf.Tensor`, `torch.Tensor` ou `jax.Array`), enquanto `predict()` sempre devolve um array NumPy.

*[Exemplo criado] Detecção de fraude com 0,2% de transações positivas: compilar com `loss=BinaryCrossentropy()` e `metrics=[Precision(), Recall(), AUC(curve='PR')]` evita guiar-se por acurácia enganosa (99,8% prevendo tudo zero), enquanto `model.predict(lote_diario, batch_size=1024)` pontua 500.000 transações diárias sem estourar a VRAM da GPU.*

### Exemplo Prático (Criado): Exemplo Prático — §3.7.3–3.8
- **Cenário:** Listagens 3.34–3.35: Embaralhar `inputs` (classe 0 empilhada sobre classe 1) com `np.random.permutation(len(inputs))` antes de fatiar 30% (`600` amostras) para `validation_data` evita uma validação só com classe 0; `fit(..., epochs=5, batch_size=16)` registra perda e acurácia de treino e validação por época, e `model.predict(val_inputs, batch_size=128)` produz escores em NumPy em lotes com segurança.
- **Implementação:** [Exemplo criado] Detecção de fraude com 0,2% de transações positivas: compilar com `loss=BinaryCrossentropy()` e `metrics=[Precision(), Recall(), AUC(curve='PR')]` evita guiar-se por acurácia enganosa (99,8% prevendo tudo zero), enquanto `model.predict(lote_diario, batch_size=1024)` pontua 500.000 transações diárias sem estourar a VRAM da GPU.

```text
perm = np.random.permutation(len(inputs))  # Shuffle BEFORE slicing!
val_n = int(0.3 * len(inputs))
model.compile(optimizer=keras.optimizers.RMSprop(1e-1), loss=keras.losses.MeanSquaredError(), metrics=[keras.metrics.BinaryAccuracy()])
history = model.fit(inputs[perm[val_n:]], targets[perm[val_n:]], epochs=5, batch_size=16, validation_data=(inputs[perm[:val_n]], targets[perm[:val_n]]))
preds = model.predict(val_inputs, batch_size=128)  # Batched NumPy inference (no OOM)
```

- **Resultado:** Confira o equilíbrio de classes em `training_targets` e `val_targets` (confirmando ~50% de cada após permutação), verifique se `val_loss` aparece em `history.history` e confirme que `model.predict()` retorna um `ndarray` NumPy sem OOM.

### Como Aplicar
1. 1. Passe instâncias explícitas de otimizador/perda/métricas para `compile()` sempre que ajustar `learning_rate` ou precisar de métricas específicas (`BinaryAccuracy`, `AUC`).
2. 2. Audite a função de perda contra atalhos indesejados (desbalanceamento de classes, proxy gaming) antes de treinar.
3. 3. Embaralhe dados i.i.d. usando o MESMO vetor de permutação em `inputs` e `targets` antes de separar `validation_data`.
4. 4. Inspecione as curvas em `history.history`, valide métricas finais com `model.evaluate(..., batch_size=...)` e execute inferência em lotes com `model.predict(..., batch_size=...)`.
- **Onde usar:** Em praticamente todos os pipelines padrão de treinamento supervisionado, validação e inferência em lote no Keras 3.
- **Quando NÃO usar:** Evite chamar `model.predict()` em um laço apertado de uma amostra por vez em tempo real (use `model(lote_unitario, training=False)` para evitar a sobrecarga de loteamento do `predict()`) e evite divisão por permutação aleatória em séries temporais.
- **Verificação:** Confira o equilíbrio de classes em `training_targets` e `val_targets` (confirmando ~50% de cada após permutação), verifique se `val_loss` aparece em `history.history` e confirme que `model.predict()` retorna um `ndarray` NumPy sem OOM.

### Trade-Offs e Erros Comuns
- **Atalhos em string vs. instâncias de objeto em `compile()`** strings economizam digitação nos padrões, enquanto instâncias destravam taxas de aprendizado customizadas, label smoothing e métricas próprias.
- **`model.predict()` vs. `model(x)`** `predict()` previne estouro de VRAM em datasets grandes e retorna arrays NumPy, enquanto `model(x)` tem menor sobrecarga por chamada em lotes minúsculos.
- [Erro comum] Fatiar os primeiros ou últimos 30% de dados ordenados por classe em `validation_data` sem embaralhar antes — criando uma validação com uma única classe!
- [Erro comum] Chamar `model(array_teste_gigante)` direto em vez de `model.predict(array_teste_gigante, batch_size=128)`, derrubando a GPU por falta de memória (OOM).

### Links
- [extends] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: O Capítulo 5 (§5.2) expande esta divisão básica de hold-out para validação K-fold, K-fold iterada, divisões temporais e prevenção de vazamento de informação.
- [related] **ai-engineering/evaluation-methodology**: O alerta de Chollet sobre exploração impiedosa de atalhos na perda dialoga com a análise de Chip Huyen sobre manipulação de métricas e proxies desalinhados em AI Engineering.

- **Termos de busca:** model.compile, optimizer loss metrics, picking a loss function, average human well-being shortcut, model.fit, History object history.history, validation_data, np.random.permutation shuffle, model.evaluate, model.predict vs model(x), GPU OOM inference, model.compile, otimizador perda métricas, escolher função de perda, atalho bem-estar médio, model.fit, objeto History, validation_data, embaralhar antes de dividir, model.evaluate, model.predict vs model(x), inferência em lotes

---

## Todas as 5 Figuras Inspecionadas (Redesenhos Originais)

### Fig. 3.1 (p. 89, PDF 94) — Nossos dados sintéticos: duas classes de pontos aleatórios no plano 2D
- **O que mostra:** Duas nuvens elípticas 2D de 1.000 amostras cada geradas por distribuições normais multivariadas com covariância compartilhada `[[1, 0.5], [0.5, 1]]`: classe 0 centrada em `[0, 3]` (topo-esquerdo, índigo) e classe 1 centrada em `[3, 0]` (baixo-direito, âmbar).
- **Como ler:** Ambas as elipses inclinam-se da esquerda inferior para a direita superior devido à covariância positiva fora da diagonal (`0.5`), deixando uma faixa diagonal entre seus centros com apenas alguns pontos extremos sobrepostos na fronteira.
- **Insight:** Visualizar os dados brutos primeiro confirma que a tarefa é quase linearmente separável — logo uma única camada afim (`W·x + b`) é um espaço de hipóteses adequado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-01.svg

```text
y=4 |   ooooooo (Class 0, mean=[0,3])
y=2 |  ooooooooo   ..
y=0 |    ...   yyyyyyyy (Class 1, mean=[3,0])
y=-2|          yyyyyyy
     -2   0   2   4   6 (x)
```

### Fig. 3.2 (p. 92, PDF 97) — Predições do nosso modelo sobre as entradas de treino
- **O que mostra:** Os mesmos 2.000 pontos da Fig. 3.1 recoloridos pelas predições do classificador linear treinado `predictions[:, 0] > 0.5` após 40 passos de SGD em lote completo (perda `~0.025`).
- **Como ler:** Compare a fronteira entre as duas cores com a Fig. 3.1: todo ponto de um lado de um corte reto diagonal é previsto como classe 0 e todo ponto do outro lado como classe 1, classificando corretamente quase todas as 2.000 amostras.
- **Insight:** Como o modelo é puramente linear, a divisão de cores prevista forma uma fronteira perfeitamente reta — errando apenas o punhado de pontos extremos gaussianos que invadiram o semiplano oposto.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-02.svg

```text
Class 0 (pred <= 0.5)  /  Class 1 (pred > 0.5)
   ooooooo            /
  ooooooooo          / yyyyyy
     oooo           / yyyyyyyy
```

### Fig. 3.3 (p. 93, PDF 98) — Nosso modelo visualizado como uma reta
- **O que mostra:** A Fig. 3.2 sobreposta pela reta vermelha de decisão `y = -W[0]/W[1] * x + (0.5 - b)/W[1]` traçada para `x em [-1, 4]`.
- **Como ler:** A reta vermelha corresponde a `w1*x + w2*y + b = 0.5`; pontos do lado da classe 1 resultam acima de `0.5`, e pontos do lado da classe 0 abaixo de `0.5`.
- **Insight:** Geometricamente, treinar um classificador linear nada mais é do que encontrar a inclinação e o intercepto de uma reta (ou hiperplano em `R^n`) que melhor separa duas classes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-03.svg

```text
y=4 |   ooooooo   /
y=2 |  ooooooooo / yyyy
y=0 |     oo    / yyyyyy
y=-2|          / yyyyyy
     line: w1*x + w2*y + b = 0.5
```

### Fig. 3.4 (p. 113, PDF 118) — Keras e seus backends: plataformas de tensores sob uma API de alto nível
- **O que mostra:** Um diagrama de pilha em três níveis: camada superior vermelha `Keras` (desenvolvimento de deep learning: camadas, modelos, otimizadores, perdas, métricas, laços de treino), camada intermediária azul `Backend framework: TensorFlow, PyTorch, JAX` (infraestrutura de tensores: tensores, variáveis, autodiff, distribuição) e base `CPU | GPU | TPU` (hardware de execução).
- **Como ler:** Leia de cima para baixo, da autoria do modelo até o silício: o código Keras conversa apenas com a abstração de backend, que despacha kernels compilados ou eager para CPU, GPU ou TPU.
- **Insight:** Desacoplar o código do modelo da infraestrutura de backend evita aprisionamento tecnológico e permite que uma única base cubra depuração em PyTorch, treino em JAX/TPU e produção em TensorFlow.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-04.svg

```text
[          Keras (Layers, Models, Compile, Fit)          ]
[   Backend: TensorFlow  |  PyTorch  |  JAX  (+NumPy)    ]
[     CPU      ] [     GPU      ] [         TPU          ]
```

### Fig. 3.5 (p. 120, PDF 125) — A arquitetura Transformer como um grafo de camadas Keras
- **O que mostra:** Um DAG Transformer encoder-decoder montado a partir de `MultiHeadAttention`, somas residuais (`+`), `LayerNormalization` e blocos de duas camadas `Dense`: a torre esquerda (encoder) alimenta contexto (`K, V`) diretamente na camada intermediária de atenção cruzada `MultiHeadAttention` da torre direita (decoder).
- **Como ler:** Siga as setas de baixo para cima: cada torre divide a entrada em três entradas de atenção, contorna cada sub-bloco com conexões residuais até nós `+` seguidos de `LayerNormalization`, e liga a saída superior do encoder ao segundo bloco de atenção do decoder.
- **Insight:** Mesmo arquiteturas de fronteira como Transformers são grafos não sequenciais de blocos LEGO simples e reutilizáveis (`keras.Layer`) — explicando por que topologias de `Model` vão muito além de `Sequential`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-05.svg

```text
ENCODER: Input -> MHA (+res) -> LN -> Dense->Dense (+res) -> LN ---+
                                                                   | (K,V)
DECODER: Input -> MHA (+res) -> LN -> Cross-MHA (+res) -> LN -> Dense->Dense (+res) -> LN -> Out
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Keras 3.8+ (2025–2026): Backend Oficial OpenVINO para Inferência e Quantização Nativa Int4, GPTQ e AWQ (2025-02-01)
- **Fonte primária:** https://github.com/keras-team/keras/releases (Keras Team & Intel OpenVINO Engineering · Keras 3 Official Releases & Developer Guides (keras.io / github.com/keras-team/keras))
- **O que mudou:** Além dos três backends de treino cobertos nos Capítulos 3, 7 e 18 (TensorFlow, PyTorch, JAX) e da quantização `int8`/`float8` da MEAP V03, o Keras 3.8+ introduziu um backend oficial OpenVINO para inferência (`KERAS_BACKEND='openvino'` e `model.export(..., format='openvino')`, depois modularizado no pacote plugável `keras-openvino`) e expandiu `keras.quantizers` com suporte nativo a `int4`, `GPTQ` e `AWQ`.
- **Relação com o Cap. 5:** Atualiza os Capítulos 3, 7 e 18 ao estender a promessa multi-backend do Keras 3 para inferência acelerada em CPU/NPU via OpenVINO e compressão de pesos sub-8-bit (`int4`/GPTQ/AWQ).
- **Ação prática:** Ao implantar modelos Keras 3 em CPUs/NPUs Intel ou servir LLMs com VRAM apertada, use os quantizadores nativos `int4`/GPTQ/AWQ e exportação OpenVINO do Keras 3 em vez de escrever kernels manuais.
