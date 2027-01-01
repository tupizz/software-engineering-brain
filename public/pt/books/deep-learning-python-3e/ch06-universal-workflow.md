# DLWP3 Capítulo 6: O fluxo de trabalho universal de machine learning

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 208–228 (PDF 213–233)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch06-universal-workflow
- **Verificação:** 9.5/10 (2026-12-31) · Ledger 20/34 extracted

> **Resumo direto:** ML no mundo real é um ciclo de três etapas — Definir a tarefa, Desenvolver o modelo, Implantar e manter — no qual enquadramento do problema, coleta de dados representativos, combate a target leakage, alinhamento com stakeholders, otimização de inferência (`model.export()`, `model.quantize('int8')`) e monitoramento contínuo contra concept drift importam muito mais do que microajustes de arquitetura.

## §6.1 · Etapa 1 (Definir a Tarefa): Enquadrando Problemas de Negócio como Tarefas de ML, Restrições, Hipóteses e Ética (pp. 208–211)

> **Ideia simples:** Projetos reais de ML nunca começam de `keras.datasets` — começam de um problema de negócio ambíguo. Antes de encostar em código, mapeie entradas, alvos, tipo exato de tarefa de ML (ou alternativa sem ML!), sistemas existentes, restrições de implantação (privacidade/latência), hipóteses explícitas de previsibilidade e impacto ético.

Chollet estrutura o Fluxo Universal de Machine Learning em três macroetapas: (1) Definir a tarefa, (2) Desenvolver o modelo e (3) Implantar o modelo (p. 209). Ele percorre sete projetos realistas de consultoria mostrando como o enquadramento traduz metas de negócio em formulações técnicas exatas: (1) busca personalizada de fotos -> classificação multiclasse multirrótulo; (2) spam/conteúdo ofensivo em chat -> classificação binária ou de 3 classes (restrito ao dispositivo por criptografia ponta a ponta!); (3) recomendação de músicas -> fatoração de matrizes / filtragem colaborativa (NÃO deep learning!); (4) fraude de cartão -> classificação binária; (5) CTR de anúncios -> regressão escalar; (6) biscoitos defeituosos na esteira -> detecção de objeto + classificação binária (NÃO 'detecção de anomalias' genérica!, com restrição de latência embarcada na fábrica); e (7) sítios arqueológicos em imagens de satélite -> ranqueamento por similaridade de imagem.

Todo enquadramento de ML apoia-se em duas hipóteses não comprovadas até que um modelo vença um baseline: (a) os alvos são previsíveis a partir das entradas e (b) os dados disponíveis/coletáveis contêm informação suficiente (ex.: prever ações só pelo histórico recente de preços falha por falta de sinal).

Nota sobre Ética (p. 211): Chollet alerta explicitamente contra projetos eticamente duvidosos como 'avaliar a confiabilidade de alguém por uma foto do rosto'. Além de carecerem de validade científica, dão a preconceitos humanos um fino verniz de legitimidade: em uma sociedade majoritariamente pouco letrada em tecnologia, 'o algoritmo de IA disse que esta pessoa não é confiável' parece carregar mais peso e objetividade do que 'John Smith disse que esta pessoa não é confiável', embora o primeiro seja apenas uma aproximação aprendida do segundo — lavando e operacionalizando viés humano em escala (p. 211). Tecnologia nunca é neutra — escolhas técnicas são escolhas éticas.

### Princípio: Enquadre Tarefa, Restrições e Ética Antes de Modelar
- **Regra:** Mapeie sempre problema de negócio -> tarefa exata de ML (ou método mais simples sem ML) -> restrições rígidas de privacidade/latência -> hipóteses explícitas de previsibilidade -> revisão ética ANTES de coletar dados ou escrever um modelo.
- **Por que vale:** Enquadrar errado a tarefa (ex.: detecção de anomalias em vez de recorte + classificação binária) ou ignorar criptografia ponta a ponta invalida meses de modelagem.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Apresenta o Fluxo Universal em 3 etapas (Definir, Desenvolver, Implantar) e mapeia 7 projetos de consultoria para formulações exatas e restrições (pp. 208–211).
- Enuncia as duas hipóteses implícitas de enquadramento e alerta na Nota sobre Ética que modelos caixa-preta lavam vieses humanos sob falso verniz de objetividade (p. 211).

**Inferência:**
- Note como Chollet descarta deep learning na recomendação de música (preferindo filtragem colaborativa / fatoração de matrizes) e descarta detecção genérica de anomalias nos biscoitos defeituosos (como há exemplos rotulados de defeito, recorte + classificação binária supervisionada é muito superior).

*O exemplo criado traduz um pedido de previsão de churn em SaaS em um briefing de enquadramento checando dados, latência e justiça ética.*

### Exemplo Prático (Criado): Enquadramento dos 7 Projetos de Consultoria (Seção 6.1.1)
- **Cenário:** Sete demandas de clientes com fontes de dados, barreiras de privacidade e orçamentos de latência distintos.
- **Implementação:** Produza uma ficha de 1 página definindo entradas, alvos, tipo exato de tarefa, baseline humano/heurístico atual, restrições de implantação e checagem ética.

```text
Photo search      -> Multiclass multilabel (10k tags) | REST API
Chat spam (E2EE)  -> Binary / 3-way classification    | On-device / Browser (external training data!)
Music radio       -> Matrix factorization (not DL!)   | REST API
Credit fraud      -> Binary classification            | REST API (fast daily concept drift)
Ad CTR            -> Scalar regression                | REST API
Cookie factory    -> Object crop + Binary classif.    | Embedded factory GPU (strict latency)
Archeology sat.   -> Image-similarity ranking         | REST API
```

- **Resultado:** Evita construir um modelo em servidor inutilizável para chat criptografado ou gastar meses em deep learning onde fatoração de matrizes vence.

### Como Aplicar
1. Entreviste stakeholders para especificar entradas, alvos e fluxo manual/heurístico atual.
2. Mapeie para a tarefa exata de ML (ou confirme se solução sem ML é melhor).
3. Documente restrições rígidas (criptografia E2EE, latência offline/edge, limites de hardware).
4. Registre as duas hipóteses de previsibilidade e aplique um gate explícito de ética/viés.
- **Onde usar:** Dia 1 de todo projeto de machine learning antes de iniciar coleta de dados ou prototipação.
- **Quando NÃO usar:** Não avance para coleta de dados se o projeto falhar em validade científica ou revisão ética (ex.: pontuação baseada em fisionomia).
- **Verificação:** Confirme a existência de um documento de enquadramento listando entradas, alvos, tipo de tarefa, baseline atual, restrições e aprovação ética.

### Trade-Offs e Erros Comuns
- **Deep learning vs. métodos clássicos/estatísticos** Deep learning brilha em percepção/linguagem, enquanto filtragem colaborativa ou estatística clássica costumam vencer em matrizes de interação ou tabelas pequenas.
- [Erro comum] Aceitar enquadramento vago ('use IA para achar biscoitos ruins') sem decompor em recorte de objeto + classificação binária supervisionada.
- [Erro comum] Tratar tarefas eticamente danosas ou pseudocientíficas como 'apenas um problema técnico' — lavando vieses humanos em decisões automatizadas.

### Links
- [related] **ai-engineering/ai-engineering-intro**: Tanto Chollet quanto Chip Huyen insistem que enquadrar o problema e decidir se IA é mesmo adequada vêm antes de escolher qualquer modelo.

- **Termos de busca:** universal workflow of machine learning, Define Develop Deploy, frame the problem, 7 consulting projects, cookie factory, E2EE chat spam, music recommender matrix factorization, note on ethics trustworthiness face, technology is never neutral

---

## §6.2–6.4 · Coleta de Dados, Infraestrutura de Anotação, Viés de Amostragem, Concept Drift, Análise Exploratória, Target Leakage e Métricas de Sucesso (pp. 212–216)

> **Ideia simples:** Coleta e anotação de dados são a parte mais difícil e de maior retorno em ML ('The Unreasonable Effectiveness of Data'): treine com dados realmente representativos da produção, proteja-se contra viés de amostragem ('DEWEY DEFEATS TRUMAN') e concept drift, inspecione amostras/histogramas/mapas/equilíbrio de classes/target leakage antes de treinar e escolha uma métrica de sucesso ligada às metas do negócio.

A Seção 6.2 enfatiza que generalização vem quase inteiramente de volume de dados, confiabilidade dos rótulos e qualidade das features — citando o artigo do Google de 2009 'The Unreasonable Effectiveness of Data' (alusão ao ensaio de 1960 de Eugene Wigner). Com 50 horas extras, invista em coletar/limpar dados em vez de microajustar arquiteturas. A Seção 6.2.1 (p. 213) pesa três opções de anotação e seus trade-offs: (1) rotular internamente (controle total; se optar por isso, pergunte qual software registrará as anotações — talvez precise construí-lo, e um software produtivo economiza muito tempo, valendo o investimento cedo no projeto); (2) crowdsourcing como Mechanical Turk (barato e escalável, mas com anotações potencialmente bem ruidosas); e (3) empresas especializadas de rotulagem (terceirizar economiza tempo e dinheiro, mas **tira o seu controle**). A escolha segue três perguntas diagnósticas: (a) Os anotadores precisam ser especialistas no domínio ou qualquer pessoa rotula (gatos vs. cães = qualquer pessoa; raças de cães = conhecimento especializado; tomografias de fratura óssea = diploma de medicina)? (b) Se exige conhecimento especializado, **você consegue treinar pessoas para fazer isso? Se não, como terá acesso a especialistas relevantes?** (c) **Você mesmo entende como os especialistas chegam às anotações?** Se não entender, terá de **tratar o dataset como uma caixa-preta** e **não conseguirá fazer engenharia manual de features** (não é crítico, mas é limitante).

A Seção 6.2.2 alerta contra dados não representativos ('inferno do machine learning'): ex., treinar um app reconhecedor de pratos com fotos iluminadas de redes gastronômicas bate >90% no teste, mas erra 8 em 10 fotos tremidas de celular em restaurantes. Colete no ambiente real de produção (IMDb != Yelp != Tweets). Concept drift ocorre quando a produção muda com o tempo (música 2013 != hoje; IMDb 2011 != 2020; fraude de cartão muda todo dia), quebrando a premissa de que o futuro repete o passado. Viés de amostragem (Fig. 6.1) surge quando a coleta interage com o alvo — caso célebre da manchete de 1948 do Chicago Tribune 'DEWEY DEFEATS TRUMAN', baseada em pesquisa telefônica quando donos de telefone em 1948 eram mais ricos e republicanos.

A Seção 6.3 proíbe tratar o dataset como caixa-preta: inspecione amostras brutas + rótulos, plote histogramas numéricos, mapeie geolocalização, cheque valores ausentes, imprima contagens por classe e cace TARGET LEAKING (features presentes no histórico que não existirão na inferência — como 'já foi diagnosticado com câncer' ao prever tratamento futuro!). A Seção 6.4 liga métricas ao negócio: acurácia e ROC AUC para classificação balanceada; precisão/revocação ou matriz de confusão para desbalanceamento, ranqueamento ou multirrótulo; ou métricas customizadas (Kaggle ilustra essa variedade).

### Princípio: Audite Representatividade, Vazamento e Métricas Antes de Modelar
- **Regra:** Trate os dados de treino como ativo de engenharia de primeira classe: verifique se espelham a produção (zero viés de amostragem), audite cada feature contra target leakage, inspecione amostras brutas e conecte métricas diretamente aos resultados do negócio.
- **Por que vale:** Um modelo treinado em dados enviesados, com drift ou target leakage pode marcar >90% offline enquanto falha catastroficamente no dia 1 de produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Cita 'The Unreasonable Effectiveness of Data' (Google 2009 / Wigner 1960) e compara anotação interna vs. Mechanical Turk vs. empresas especializadas (pp. 212–213).
- Ilustra a falha do app de comida (90% teste vs. 20% produção), concept drift (música, IMDb, fraude diária) e viés de amostragem de 1948 'DEWEY DEFEATS TRUMAN' (Fig. 6.1, pp. 213–215).
- Lista 6 verificações obrigatórias de EDA incluindo target leakage ('diagnosticado com câncer') e mapeia tipos de tarefa para métricas de sucesso (pp. 215–216).

**Inferência:**
- Target leakage é ainda mais traiçoeiro em data warehouses modernos onde ETLs sobrescrevem colunas mutáveis (ex.: `account_status='churned'` gravado sobre fotos históricas): sempre faça junções com carimbo temporal point-in-time.

*O exemplo criado audita uma tabela de inadimplência e flagra uma coluna `collections_agency_assigned` preenchida apenas DEPOIS do calote — clássico target leakage.*

### Exemplo Prático (Criado): Checklist de Auditoria de Dados e Vazamento Pré-Modelagem (Seções 6.2–6.4)
- **Cenário:** App de fotos de pratos marcando >90% offline em fotos gourmet vs. 20% em uploads reais de celular.
- **Implementação:** Inspecione 50 amostras reais de produção junto às de treino, valide disponibilidade temporal de cada coluna, cheque distribuição de classes e selecione precisão/revocação/ROC AUC.

```text
# Pre-modeling 6-point audit:
# 1. Visual sample check (train vs prod look identical?)
# 2. Numeric histograms & map plots (outliers, ranges)
# 3. Missing-value rates per feature
# 4. Class balance counts
# 5. Point-in-time target-leakage audit (available at inference time?)
# 6. Business-aligned success metric (ROC AUC / PR / custom)
```

- **Resultado:** Elimina o abismo entre treino e produção e ilusões de target leakage antes de escrever uma única camada de modelo.

### Como Aplicar
1. Colete dados diretamente do canal de produção sempre que possível; caso contrário, meça e corrija o viés de coleta.
2. Construa ou escolha ferramenta de anotação alinhada à especialidade necessária.
3. Execute a auditoria de 6 pontos de EDA e target leakage antes de treinar.
4. Fixe uma métrica de sucesso alinhada ao negócio (acurácia/AUC para balanceado; precisão/revocação ou customizada para desbalanceado).
- **Onde usar:** Obrigatório antes de todo ciclo de desenvolvimento de modelo.
- **Quando NÃO usar:** Nunca pule a inspeção visual de amostras brutas só porque estatísticas resumidas parecem limpas — erros de rótulo e mudanças de domínio saltam aos olhos em minutos.
- **Verificação:** Confirme que amostras de treino espelham entradas reais de produção, que nenhuma coluna pós-evento permanece e que o equilíbrio de classes combina com a métrica escolhida.

### Trade-Offs e Erros Comuns
- **Anotação interna vs. crowdsourcing (Mechanical Turk)** Crowdsourcing escala barato em tarefas de senso comum (gatos vs. cães), mas gera rótulos ruidosos; domínios especializados (medicina, raças) exigem anotadores treinados ou especialistas.
- [Erro comum] Treinar com fotos impecáveis da web e implantar para fotos tremidas de celular no mundo real ('inferno do machine learning').
- [Erro comum] Manter colunas pós-evento (ex.: diagnóstico prévio, envio a cobrança) nas features de treino, gerando acurácia falsa perto de 100%.

### Links
- [extends] **deep-learning-python-3e/sec-5-4-1-dataset-curation**: Aprofunda diretamente a regra do Capítulo 5 de que curadoria de dados vence ajustes algorítmicos, somando viés de amostragem e concept drift em produção.

- **Termos de busca:** Unreasonable Effectiveness of Data, Eugene Wigner, Mechanical Turk, non-representative data, foodie photos vs smartphone, concept drift, sampling bias, Dewey Defeats Truman 1948, target leaking cancer diagnosis, ROC AUC precision recall

---

## §6.5–6.7 · Etapa 2 (Desenvolver o Modelo): Pré-Processamento, Valores Ausentes, Tabela Canônica de Perdas (p. 220) e Ciclo Baseline -> Overfit -> Regularizar (pp. 217–222)

> **Ideia simples:** Desenvolver o modelo é na verdade a etapa mais fácil quando os dados estão limpos: vetorize e normalize entradas para faixas pequenas e homogêneas, trate valores ausentes sem zeros arbitrários (e simule ausências esperadas no teste!), combine tarefa -> ativação -> perda substituta diferenciável -> métricas pela tabela canônica da p. 220 e execute o ciclo de 3 passos: vencer baseline -> escalar até dar overfitting -> regularizar/ajustar evitando viciar a validação.

A Seção 6.5.1 cobre o pré-processamento universal: (1) vetorização para tensores float32, (2) normalização de valores (pequenos ~0–1 e homogêneos entre features, ou média 0 e desvio 1 por feature `x -= x.mean(axis=0); x /= x.std(axis=0)` para evitar atualizações de gradiente instáveis) e (3) valores ausentes: em categóricas, crie uma categoria própria `'ausente'`; em numéricas, NUNCA preencha com `0` arbitrário (cria descontinuidade no espaço latente!) — use média/mediana ou um modelo preditivo para a coluna. Dica crucial (p. 219): se o teste tiver categorias ausentes que não faltavam no treino, duplique artificialmente amostras de treino removendo essas features para o modelo aprender a lidar!

A Seção 6.5.2 escolhe um dos três protocolos de validação do Cap. 5 (hold-out, K-fold, K-fold iterada). A Seção 6.5.3 busca poder estatístico (vencer um baseline simples) via engenharia de features, arquitetura correta e perda diferenciável por minilote. Como métricas como ROC AUC não são diferenciáveis em minilotes, otimizamos perdas substitutas como entropia cruzada. A tabela canônica da p. 220 mapeia: Binária -> Sigmoid + Binary crossentropy (Binary acc, ROC AUC); Multiclasse rótulo único -> Softmax + Categorical crossentropy (Cat acc, Top-k, ROC AUC); Multiclasse multirrótulo -> Sigmoid + Binary crossentropy (Binary acc, ROC AUC); Regressão -> Nenhuma + MSE (MAE). Se nenhum modelo razoável vencer o baseline, as duas hipóteses podem ser falsas — volte à prancheta.

A Seção 6.6 cruza deliberadamente a fronteira underfit/overfit (mais camadas, mais unidades, mais épocas até a validação piorar). A Seção 6.7 gasta a maior parte do tempo maximizando generalização via arquiteturas, dropout, L1/L2 (em modelos pequenos), hiperparâmetros (ou KerasTuner, Cap. 13) e curadoria de dados — alertando que ajustes repetidos vazam informação da validação. Ao final, retreine em `treino + validação` e avalie uma única vez no `teste`; se o teste cair muito abaixo da validação, o protocolo falhou ou vazou — suba para K-fold iterada.

### Princípio: Baseline -> Overfit Deliberado -> Regularizar e Testar Uma Vez
- **Regra:** Use a tabela canônica tarefa->ativação->perda, trate valores ausentes sem descontinuidades latentes, comprove poder estatístico, cruze deliberadamente para o overfitting e então regularize até o pico na validação antes de uma única checagem final no teste.
- **Por que vale:** Você só sabe onde está a fronteira ótima de capacidade depois de cruzá-la, e só otimiza métricas não diferenciáveis por meio de uma perda substituta suave por minilote.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Explica vetorização, normalização pequena/homogênea e regras para valores ausentes (nova categoria em categóricas; média/mediana/modelo — nunca 0 arbitrário — em numéricas; injeção artificial de ausência se faltar só no teste, pp. 217–219).
- Fornece a tabela canônica de 4 linhas Tarefa / Ativação final / Perda / Métricas (p. 220) e explica por que ROC AUC exige perda substituta diferenciável em minilote.
- Detalha escalar até overfit (Seção 6.6), regularizar/ajustar + KerasTuner + alerta de vazamento na validação e retreino final em treino+validação avaliado uma vez no teste (pp. 221–222).

**Inferência:**
- Nota remanescente da MEAP V03 (p. 218): o texto menciona 'a primeira feature (índice 0) era taxa de criminalidade per capita', herança do exemplo Boston Housing da 2ª edição (o Cap. 4 da 3ª edição usa California Housing onde a coluna 0 é longitude).

*O exemplo criado mostra um marcador automático de fotos (multiclasse multirrótulo em 10k tags) usando `Dense(10000, activation='sigmoid')` + `binary_crossentropy` em vez de `softmax`.*

### Exemplo Prático (Criado): Aplicando a Tabela Canônica de Perdas (p. 220) + Aumento de Dados Ausentes
- **Cenário:** Buscador de fotos onde cada imagem pode ter várias tags (`casamento`, `externo`, `noite`) e metadados EXIF da câmera às vezes faltam na produção.
- **Implementação:** Configure `Dense(num_tags, activation='sigmoid')` + `binary_crossentropy` (Bernoulli independente por tag!), crie uma categoria `'EXIF_ausente'` e remova EXIF aleatoriamente em 15% de cópias de treino.

```text
# Multiclass, multilabel head (Table p. 220):
outputs = layers.Dense(num_tags, activation='sigmoid')(x)
model.compile(
    optimizer='adam',
    loss='binary_crossentropy',
    metrics=[keras.metrics.BinaryAccuracy(), keras.metrics.AUC(name='roc_auc')]
)
```

- **Resultado:** O modelo prevê combinações arbitrárias de tags simultaneamente e degrada de forma suave quando metadados EXIF faltam em produção.

### Como Aplicar
1. Vetorize, normalize features (pequenas e homogêneas) e impute numéricos ausentes com média/mediana (nunca 0 arbitrário).
2. Selecione ativação final, perda e métricas diretamente da tabela canônica da p. 220.
3. Vença o baseline -> escale capacidade até `val_loss` piorar -> regularize (dropout, L1/L2, curadoria).
4. Retreine a configuração final em `treino + val` e teste uma vez; investigue vazamento se teste << val.
- **Onde usar:** Todo ciclo de desenvolvimento supervisionado assim que dataset e métrica de sucesso estiverem prontos.
- **Quando NÃO usar:** Nunca itere indefinidamente sobre a validação sem reservar um teste intocado ou migrar para K-fold iterada.
- **Verificação:** Confirme que o baseline foi vencido, que a validação degrada ao superescalar, que a regularização eleva a validação e que o teste final bate de perto com a validação.

### Trade-Offs e Erros Comuns
- **Softmax vs. Sigmoid para múltiplas categorias** Softmax força a soma das probabilidades a 1 (rótulo único exclusivo); Sigmoid pontua cada rótulo independentemente (multirrótulo onde 0, 1 ou várias tags podem ocorrer juntas).
- [Erro comum] Imputar valores numéricos ausentes (como idade ou pressão) com `0`, criando uma descontinuidade artificial no espaço latente.
- [Erro comum] Usar `softmax` + `categorical_crossentropy` em um problema multirrótulo onde várias classes podem ser verdadeiras ao mesmo tempo.

### Links
- [extends] **deep-learning-python-3e/sec-5-3-improving-model-fit**: Sintetiza as alavancas de otimização e generalização do Capítulo 5 no manual completo da Etapa 2.

- **Termos de busca:** picking the right loss function table p 220, binary softmax sigmoid multilabel regression, missing values arbitrary 0 discontinuity, artificial missing training samples, beat a baseline, scale up overfit, regularize tune, KerasTuner, validation leakage

---

## §6.8–6.9 · Etapa 3 (Implantar e Manter): Expectativas de Stakeholders, Exportação (TF Serving / ONNX), Borda/Navegador, Poda e Quantização int8, Monitoramento e Drift (pp. 222–228)

> **Ideia simples:** Colocar um modelo em produção é metade comunicação e metade engenharia de sistemas: mostre casos reais de falha e contagens diárias concretas de FP/FN (nunca '98% de acurácia' abstrata), exporte para fora do Python via `model.export()` (TF SavedModel / ONNX) para REST, dispositivo (TFLite) ou navegador (TF.js / ONNX JS), comprima com poda e `model.quantize('int8')` (4x menor), monitore com testes A/B e auditorias manuais em produção e planeje a próxima geração do modelo desde o lançamento.

A Seção 6.8.1 (Stakeholders): Não especialistas costumam esperar senso comum humano e arredondam '98% de acurácia' mentalmente para 100%. Mostre sempre exemplos concretos de falhas surpreendentes e traduza limiares em contagens diárias de negócio — ex.: '5% de falsos negativos e 2,5% de falsos positivos -> 200 transações legítimas revisadas/dia, 14 fraudes perdidas, 266 fraudes bloqueadas' — negociando o limiar de operação com o negócio.

A Seção 6.8.2 (Entregar modelo de inferência): Raramente se serve o objeto Python bruto de treino. O Keras oferece `model.export(path, format='tf_saved_model')` (`tf.saved_model.load(...).serve(...)`) e `model.export(path, format='onnx')` (`onnxruntime.InferenceSession(...).run(...)`). Três modos de implantação: (1) API REST (internet confiável, ~500 ms aceitável, dados descriptografáveis no servidor, próprio ou gerenciado como o Google Cloud AI Platform, que cuida automaticamente de batching de predições, balanceamento de carga e escalabilidade após o upload para o GCS, p. 224; foto, música, fraude, satélite); (2) No dispositivo (TFLite / ONNX Runtime em Android, iOS, ARM, Raspberry Pi, microcontroladores — latência estrita, offline ou dados sensíveis como chat E2EE e esteira da fábrica, trocando acurácia máxima por memória/energia); (3) No navegador (TensorFlow.js — originalmente 'WebKeras' — ou ONNX JS: transfere computação ao usuário, mantém dados locais, corta ~100 ms de rede, funciona offline, MAS baixa os pesos publicamente — nunca exponha modelos treinados em dados confidenciais recuperáveis!). Duas otimizações de inferência: poda de pesos (weight pruning — mantendo apenas os coeficientes mais significativos e ajustando o grau de poda para controlar diretamente o trade-off entre tamanho e acurácia, p. 226) e quantização (`float32` -> `int8`, 4x menor via `model.quantize('int8')`).

A Seção 6.8.3 (Monitorar em campo): Acompanhe KPIs de negócio via testes A/B randomizados, faça auditorias manuais periódicas reusando o pipeline de anotação em amostras de produção ou pesquisas de usuários quando auditoria manual for impossível (chat E2EE). A Seção 6.8.4 (Manter): Nenhum modelo dura para sempre — recomendação de música dura semanas, detecção de fraude dias, busca de imagens alguns anos. Colete continuamente amostras difíceis de produção e treine a próxima geração. A Seção 6.9 resume as 3 etapas.

### Princípio: Operacionalize Expectativas, Exporte Leve, Monitore e Retreine Continuamente
- **Regra:** Entregue modelos traduzindo taxas de erro em impacto diário de negócio, exportando artefatos otimizados (`tf_saved_model`/`onnx` + quantização `int8`) para a topologia certa (REST/borda/navegador) e rodando ciclos contínuos de A/B, auditoria e retreino contra concept drift.
- **Por que vale:** ML em produção degrada silenciosamente sob concept drift, e expectativas desalinhadas matam modelos tecnicamente fortes mais rápido do que pequenas diferenças de acurácia.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Traduz acurácia de fraude em números diários concretos (5% FN, 2,5% FP: 200 revisões, 14 perdidas, 266 capturadas, p. 222).
- Mostra sintaxe exata `model.export(..., format='tf_saved_model')`, `format='onnx'` e `model.quantize('int8')` (4x menor que float32), compara REST (~500ms) vs. Dispositivo (TFLite/ONNX) vs. Navegador (TF.js/WebKeras, alertando sobre extração de dados dos pesos) e informa vidas úteis (fraude=dias, música=semanas, busca de imagens=anos, pp. 223–227).

**Inferência:**
- Escolher entre REST, Borda e Navegador é um trade-off clássico de arquitetura de software conectando privacidade, latência, custo de servidor, confidencialidade dos pesos e acurácia.

*O exemplo criado exporta um classificador Keras 3 com `model.quantize('int8')` e `model.export(..., format='onnx')`, cortando o artefato de 44 MB para 11 MB para inferência na borda da fábrica.*

### Exemplo Prático (Criado): Exportando, Quantizando e Negociando Limiares com Stakeholders (Seção 6.8)
- **Cenário:** Lançando um detector de fraudes e um filtro de spam no dispositivo de forma limpa em produção.
- **Implementação:** Apresente tabela diária de FP/FN em 3 limiares candidatos, quantize o modelo de borda com `model.quantize('int8')`, exporte para ONNX/SavedModel e lance sob teste A/B de 10% com auditorias manuais semanais.

```text
# 1. Compress 4x (float32 -> int8):
model.quantize('int8')
# 2. Export portable inference graph:
model.export('artifacts/spam_onnx', format='onnx')
model.export('artifacts/fraud_tf', format='tf_saved_model')
# 3. Monitor in prod: randomized A/B test + manual audit of hard samples -> next-gen retrain
```

- **Resultado:** Alinha expectativas de negócio, reduz o modelo em 4x, isola o impacto em produção via A/B e cria um ciclo contínuo de renovação de dados.

### Como Aplicar
1. Apresente a stakeholders falhas concretas e volumes diários de FP/FN ligados aos limiares de operação.
2. Escolha a topologia (REST vs. Dispositivo vs. Navegador) por privacidade, latência, conectividade e sigilo dos pesos.
3. Otimize com poda e `model.quantize('int8')`, e exporte com `model.export(..., format='tf_saved_model' | 'onnx')`.
4. Lance com teste A/B, auditorias manuais periódicas (ou pesquisas de usuários) e coleta contínua de amostras difíceis para retreino.
- **Onde usar:** Todo lançamento de ML em produção e cadência de manutenção pós-lançamento.
- **Quando NÃO usar:** Nunca envie um modelo treinado em dados confidenciais/PII para download público no navegador (TF.js/ONNX JS), pois informações de treino podem ser recuperadas dos pesos.
- **Verificação:** Verifique se o artefato exportado roda fora do Python com saídas idênticas, se a quantização `int8` preserva a acurácia-alvo, se o painel A/B mede KPIs reais e se a auditoria contínua está ativa.

### Trade-Offs e Erros Comuns
- **API REST vs. No Dispositivo vs. No Navegador** REST maximiza acurácia e protege a propriedade dos pesos (~500ms, exige internet); Borda/Navegador entregam privacidade offline, baixa latência e baixo custo de servidor ao custo de modelos menores e pesos expostos.
- [Erro comum] Reportar apenas '98% de acurácia' aos stakeholders, que arredondam mentalmente para 100% e perdem confiança no primeiro erro visível.
- [Erro comum] Tratar o deploy como linha de chegada em vez de iniciar coleta contínua de amostras difíceis contra concept drift.

### Links
- [related] **ai-engineering/inference-optimization**: A poda/quantização int8 e topologias de serviço de Chollet conectam-se diretamente ao aprofundamento de Chip Huyen em otimização de inferência e ciclos de feedback em produção.

- **Termos de busca:** stakeholder expectations 98% accuracy, FNR FPR daily counts, model.export tf_saved_model onnx, REST API 500ms, TFLite on-device, TensorFlow.js WebKeras browser, weight pruning, model.quantize int8 4x smaller, A/B testing, manual audit, concept drift lifespan

---

## Todas as 1 Figuras Inspecionadas (Redesenhos Originais)

### Fig. 6.1 (p. 215, PDF 220) — “DEWEY DEFEATS TRUMAN”: um exemplo famoso de viés de amostragem
- **O que mostra:** Comparação esquemática da falha de pesquisa eleitoral dos EUA em 1948: a amostragem telefônica capturou apenas donos de telefone de 1948 (mais ricos e conservadores, prevendo Dewey), perdendo a maioria sem telefone que elegeu Truman.
- **Como ler:** Leia da esquerda para a direita: o subconjunto laranja dentro do eleitorado total alimenta a pesquisa enviesada -> manchete errada, enquanto toda a população determina o resultado real.
- **Insight:** Sempre que o mecanismo de coleta se correlaciona com o que você tenta prever, mesmo amostras enormes produzem modelos confiantemente errados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-6-01.svg

```text
Full 1948 Voters: [Phone Owners (wealthier/Dewey)] --poll--> 'DEWEY DEFEATS TRUMAN' (WRONG)
                  [Non-Phone Majority (Truman)   ] --vote--> Truman Wins (REALITY)
```
