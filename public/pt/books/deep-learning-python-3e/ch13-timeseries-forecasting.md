# DLWP3 Capítulo 13: Previsão de séries temporais

- **Livro:** Deep Learning com Python, 3ª Edição (François Chollet, Matthew Watson)
- **Edição:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Páginas:** pp. 434–470 (PDF 439–475)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/deep-learning-python-3e/ch13-timeseries-forecasting
- **Verificação:** 9.5/10 (2026-12-31) · Ledger 52/58 extracted

> **Resumo direto:** Modelar séries temporais exige compreender dinâmica temporal, periodicidade e causalidade: divida sempre em ordem cronológica (validação/teste estritamente mais recentes que treino), calcule normalização apenas no treino e vença um baseline de bom senso antes de escalar complexidade. Redes densas achatadas apagam o tempo e convnets 1D falham quando invariância à translação não vale ou pooling destrói a recência; Redes Neurais Recorrentes (LSTM e GRU) preservam a ordem temporal e vencem gradientes evanescentes via trilha paralela de transporte (carry track), alcançando o melhor resultado com `recurrent_dropout` constante no tempo e empilhamento disciplinado — enquanto mercados financeiros seguem sendo um beco sem saída de arbitragem de informação para dados históricos públicos.

## §13.1–13.4 · Tarefas de Séries Temporais, Periodicidade Multi-Escala, Divisões Cronológicas sem Vazamento, `timeseries_dataset_from_array()` e Baseline de Bom Senso (pp. 434–444)

> **Ideia simples:** Uma série temporal é qualquer medição feita em intervalos regulares — suportando previsão (forecasting), detecção não supervisionada de anomalias, classificação (bot vs. humano) e detecção de eventos/hotwords ('Ok Google', 'Hey Alexa'). Antes de treinar qualquer rede neural nos 8 anos de dados climáticos de Jena, procure periodicidade em múltiplas escalas, imponha divisões estritamente cronológicas (`50% / 25% / 25%`), normalize usando APENAS os passos de treino, gere janelas sob demanda com `timeseries_dataset_from_array()` e meça o baseline de bom senso ('temperatura amanhã = agora': MAE de validação `2,44 °C`, teste `2,62 °C`).

Sec. 13.1 — Quatro Tarefas Centrais de Séries Temporais (pp. 434–435): Séries temporais capturam a dinâmica de um sistema — ciclos periódicos, tendências, regimes regulares e picos súbitos — tanto na natureza (sismologia, populações de peixes, clima) quanto na atividade humana (tráfego web, PIB, cartões). Quatro tarefas principais: (1) **Previsão (forecasting)** (prever o futuro — consumo de energia, receita, clima); (2) **Detecção de anomalias** (flagrar eventos incomuns em fluxos contínuos como invasões de rede ou falhas na fábrica — geralmente **não supervisionada**, pois raramente se sabe de antemão qual anomalia surgirá); (3) **Classificação** (atribuir rótulo categórico a uma trajetória, ex.: bot vs. humano); e (4) **Detecção de eventos** (identificar um evento específico esperado num fluxo contínuo, como detecção de hotwords em áudio: 'Ok Google' ou 'Hey Alexa').

Sec. 13.2 — Dataset Climático de Jena, Periodicidade Multi-Escala e Divisões Cronológicas (pp. 435–439, Listings 13.1–13.5, Figs. 13.1–13.2): Medido a cada 10 minutos (2009–2016) na Estação Meteorológica do Instituto Max Planck em Jena, Alemanha (`420.551` linhas, `Date Time` descartado + `14` sensores numéricos, com `T (degC)` na coluna de índice `1`). Plotar os 420 mil pontos mostra nítida **periodicidade anual de 8 anos** (Fig. 13.1); ampliar os primeiros `1.440` pontos (`10 dias × 144 pts/dia`, Fig. 13.2) revela **ciclos diários** (claros nos últimos 4 dias de um inverno frio) misturados a frentes caóticas. **Procure sempre periodicidade** (diária, anual e semanal em dados humanos!). **Lei da divisão cronológica (p. 439):** primeiros **50% treino (`210.225`)**, seguintes **25% validação (`105.112`)** e últimos **25% teste (`105.114`)** — validação e teste DEVEM ser estritamente mais recentes que o treino, pois alguns problemas ficam artificialmente fáceis ao inverter o eixo do tempo!

Sec. 13.3 — Normalização Só no Treino e Janelas Deslizantes Sob Demanda (pp. 439–443, Listings 13.6–13.8): Como as grandezas têm escalas muito diferentes (pressão `~1.000 mbar` vs. `H2OC ~3 mmol/mol`), calcule `mean` e `std` ESTRITAMENTE em `raw_data[:num_train_samples]` e normalize tudo (`Listing 13.6`). Formulação exata: dados **5 dias passados amostrados de hora em hora (`sampling_rate=6`, `sequence_length=120`)**, prever a temperatura **24 horas após o fim da sequência (`delay = sampling_rate * (sequence_length + 24 - 1) = 858` passos brutos)**. Como janelas consecutivas sobrepõem 119/120 passos, materializar todas na RAM desperdiçaria memória; `keras.utils.timeseries_dataset_from_array(...)` gera janelas sob demanda com formato de lote **`(256, 120, 14)`** e alvos **`(256,)`** (Listing 13.8).

Sec. 13.4 — Baseline de Bom Senso Sem ML (pp. 443–444, Listing 13.9): Crie sempre um baseline elementar antes de redes neurais (como prever a classe de 90% em classificação desbalanceada). Como a temperatura é contínua e tem período diário, preveja que a temperatura daqui a 24h será igual à de agora: desnormalize a coluna 1 do último passo (`preds = samples[:, -1, 1] * std[1] + mean[1]`) e calcule o MAE. Resultado: **MAE de Validação = `2,44 °C`**, **MAE de Teste = `2,62 °C`** — o alvo mínimo a superar!

### Princípio: Imponha Divisões Cronológicas, Escala Só no Treino e um Baseline de Bom Senso Antes de Tudo
- **Regra:** Em toda previsão temporal: (1) coloque validação e teste estritamente após o treino no tempo, (2) ajuste média/desvio apenas nos passos de treino, (3) gere janelas sobrepostas sob demanda via `timeseries_dataset_from_array()` e (4) meça um baseline de persistência sem ML antes de construir qualquer rede.
- **Por que vale:** Embaralhar passos brutos aleatoriamente vaza o futuro para o treino (inflando métricas), enquanto pular o baseline esconde quando uma rede neural perde para uma heurística de 1 linha.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet categoriza previsão, detecção de anomalias (geralmente não supervisionada), classificação e detecção de eventos/hotwords; analisa o dataset Jena (`420.551` linhas, 14 sensores, 2009–2016); destaca periodicidade multi-escala (Figs. 13.1–13.2); exige divisões cronológicas `50/25/25` (`210.225 / 105.112 / 105.114`) e normalização só no treino; explica `timeseries_dataset_from_array()` com `sampling_rate=6`, `sequence_length=120`, `delay=sampling_rate*(sequence_length+24-1)`; e calcula o baseline de persistência (`MAE Val 2,44 °C`, `MAE Teste 2,62 °C`, pp. 434–444, Listings 13.1–13.9).

**Inferência:**
- Detalhe sutil de fronteira no Listing 13.7 (p. 442): iniciar `val_dataset` exatamente em `num_train_samples` deixa uma pequena sobreposição de ~6 dias (`delay=858` passos) na fronteira entre o alvo do fim do treino e o início da validação, e `shuffle=True` em `val_dataset`/`test_dataset` é desnecessário para avaliação. Em produção rigorosa, insira um embargo de tamanho `delay` entre divisões e use `shuffle=False` em validação/teste! Note também na p. 435 o resquício editorial mencionando 'detecção de anomalias no próximo capítulo' (o Cap. 14 é texto).

*Exemplo trabalhado reproduz diretamente os Listings 13.6, 13.7 e 13.9 (verificados nas págs. PDF 444–449).*

### Exemplo Prático (Criado): Divisões Cronológicas, `timeseries_dataset_from_array()` e Baseline de Persistência (Listings 13.6–13.9)
- **Cenário:** Preparar 420.551 linhas do clima de Jena (14 features a cada 10 min) para prever a temperatura +24h a partir de 5 dias passados por hora e medir o MAE do baseline sem ML.
- **Implementação:** Calcule média/desvio apenas nos primeiros 50% (`210.225` linhas), crie datasets sob demanda com `delay = 6 * (120 + 24 - 1) = 858` e avalie `preds = samples[:, -1, 1] * std[1] + mean[1]`.

```text
mean = raw_data[:num_train_samples].mean(axis=0)
raw_data -= mean
std = raw_data[:num_train_samples].std(axis=0)
raw_data /= std

sampling_rate, sequence_length, batch_size = 6, 120, 256
delay = sampling_rate * (sequence_length + 24 - 1)  # 858 raw 10-min steps

train_dataset = keras.utils.timeseries_dataset_from_array(
    raw_data[:-delay], targets=temperature[delay:],
    sampling_rate=sampling_rate, sequence_length=sequence_length,
    shuffle=True, batch_size=batch_size, start_index=0, end_index=num_train_samples)
# val_dataset: start_index=num_train_samples, end_index=num_train_samples+num_val_samples
# test_dataset: start_index=num_train_samples+num_val_samples

def evaluate_naive_method(dataset):
    total_abs_err, samples_seen = 0., 0
    for samples, targets in dataset:
        preds = samples[:, -1, 1] * std[1] + mean[1]  # un-normalize last T(degC)
        total_abs_err += np.sum(np.abs(preds - targets))
        samples_seen += samples.shape[0]
    return total_abs_err / samples_seen
# -> Validation MAE: 2.44 °C | Test MAE: 2.62 °C
```

- **Resultado:** Lotes `(256, 120, 14)` sob demanda sem cópia extra, escala sem vazamento e um baseline sólido de `2,44 °C` (val) / `2,62 °C` (teste).

### Como Aplicar
1. Plote tanto a série inteira quanto recortes curtos para identificar periodicidade anual, semanal e diária.
2. Divida índices cronologicamente (ex.: 50%/25%/25%) com embargo opcional de `delay` passos para alvos futuros não vazarem no treino.
3. Calcule média e desvio padrão ESTRITAMENTE na fatia de treino antes de transformar validação e teste.
4. Valide a fórmula de `delay` em um vetor de teste de 10 elementos (`np.arange(10)`) como faz Chollet (p. 441) antes dos dados reais.
5. Calcule o MAE de um baseline de persistência/sazonalidade antes de escrever qualquer camada Keras.
- **Onde usar:** Qualquer dataset de previsão em intervalos regulares (carga elétrica, vendas, telemetria de sensores, tráfego de servidores, clima).
- **Quando NÃO usar:** Logs irregulares com timestamps erráticos (primeiro reamostre em janelas uniformes ou codifique deltas `dt` explicitamente) ou mercados financeiros eficientes (Sec. 13.15).
- **Verificação:** Inspecione uma amostra desnormalizada (`samples[0, -1, 1] * std[1] + mean[1]`) contra `targets[0]` e confirme que `targets[0]` bate com a temperatura do CSV exatamente 24h após o último passo de `samples[0]`.

### Trade-Offs e Erros Comuns
- **** 
- [Erro comum] Embaralhar timestamps brutos antes da divisão treino/validação/teste — permite interpolar a partir do futuro em vez de prever adiante.
- [Erro comum] Normalizar o CSV inteiro antes de dividir — vaza médias e variâncias futuras no treino.
- [Erro comum] Comparar perda MSE diretamente sem acompanhar MAE na unidade física original (°C).

### Links
- [undefined] **undefined/undefined**: Instancia diretamente a regra do Capítulo 5 de usar divisões estritamente temporais sempre que se prevê o futuro a partir do passado.
- [undefined] **undefined/undefined**: Aplica o contrato de regressão escalar do Capítulo 4 (`Dense(1)` linear irrestrita, perda MSE, métrica MAE, z-score só no treino) a sequências temporais.

- **Termos de busca:** timeseries forecasting, anomaly detection, event detection, hotword detection, Jena weather dataset, chronological split, multi-scale periodicity, timeseries_dataset_from_array, delay formula, common-sense baseline MAE 2.44 2.62, séries temporais, divisão cronológica

---

## §13.5–13.9 · Por que Redes Densas e Conv1D Falham no Clima vs. Como Funcionam RNNs, SimpleRNN e a Trilha de Transporte da LSTM (pp. 444–459)

> **Ideia simples:** Teste modelos baratos antes de justificar os caros: no clima de Jena, uma rede Dense achatada (`MAE Val ~2,54–2,73 °C`) não vence o baseline de `2,44 °C` porque achatar apaga o tempo e o SGD sofre para achar a heurística simples num espaço de hipóteses gigante; uma Conv1D (`MAE Val ~2,9–3,05 °C`) vai ainda pior porque o clima viola invariância à translação (manhã != noite) e o pooling destrói ordem e recência. Uma `LSTM(16)` simples vence o baseline na hora (`MAE Val 2,39 °C`, `Teste 2,55 °C`) porque RNNs iteram passo a passo mantendo estado — e a LSTM adiciona uma 'esteira transportadora' paralela (`c_t`) que derrota o problema do gradiente evanescente.

Sec. 13.5–13.6 — Por que Modelos Baratos Dense e Conv1D Perdem do Bom Senso (pp. 444–448, Listings 13.10–13.11, Figs. 13.3–13.4): Ambos compilam com `optimizer='adam'`, `loss='mse'` (escolhida sobre MAE porque MSE é suave em torno do zero para o gradiente descendente!) e `metrics=['mae']`, por 10 épocas. **(1) Dense (`Flatten -> Dense(16, relu) -> Dense(1)`, Fig. 13.3):** MAE de validação fica em `~2,54–2,73 °C` (pior que `2,44 °C`). Lição profunda (p. 446): *mesmo a heurística de 1 linha existindo dentro do espaço de hipóteses da rede Dense, o SGD não consegue achar essa agulha no palheiro* — provando a importância de priors arquiteturais! **(2) Conv1D (`Conv1D(8, 24) -> MaxPooling1D(2) -> Conv1D(8, 12) -> MaxPooling1D(2) -> Conv1D(8, 6) -> GlobalAveragePooling1D -> Dense(1)`, Fig. 13.4):** piora ainda mais para `~2,9–3,05 °C` por DOIS motivos exatos (p. 448): (a) o clima NÃO respeita invariância à translação (manhã tem dinâmica diferente da noite), e (b) **ordem temporal e recência importam muito** (horas recentes preveem amanhã muito melhor do que 5 dias atrás), o que `MaxPooling1D` e `GlobalAveragePooling1D` destroem! *(Nota de rodapé 2, p. 447: existem `Conv1D`, `SeparableConv1D` e `Conv3D`; não há `SeparableConv3D` apenas porque Chollet não implementou.)*

Sec. 13.7–13.8 — Primeira Vitória da LSTM e Como RNNs Funcionam Por Dentro (pp. 449–454, Listings 13.12–13.15, Figs. 13.5–13.7): Trocar achatamento/pooling por `layers.LSTM(16)` -> `layers.Dense(1)` (Listing 13.12, Fig. 13.5 — omitindo o MAE `7,75` da época 1 para não distorcer a escala) reduz o MAE de validação para **`2,39 °C`** e de teste para **`2,55 °C`**, vencendo o baseline pela primeira vez (mas dando overfitting logo após a época 5). Diferentemente de **redes feedforward** sem memória, uma **RNN** percorre `(timesteps, input_features)` com um laço `for` interno mantendo `state_t` (zerado entre amostras independentes, Fig. 13.6). Em NumPy (Listing 13.15): `output_t = np.tanh(np.dot(W, input_t) + np.dot(U, state_t) + b); state_t = output_t`, desenrolada no tempo na Fig. 13.7 onde cada saída `t` resume os passos `0..t`.

Sec. 13.9 — API Recorrente no Keras (`return_sequences`), Gradiente Evanescente e Anatomia da LSTM (pp. 454–459, Listings 13.16–13.21, Figs. 13.8–13.10): `SimpleRNN`, `LSTM` e `GRU` recebem lotes 3D `(batch_size, timesteps, input_features)`. Usar `shape=(None, num_features)` aceita sequências de tamanho variável (Listing 13.16), mas fixar `steps` exibe formas completas em `model.summary()` e libera otimizações como unrolling. **`return_sequences`** alterna entre retornar só o último passo (`False`, padrão, `(batch, units)`, Listing 13.17) ou a sequência completa (`True`, `(batch, timesteps, units)`, Listing 13.18 — **obrigatório em toda camada intermediária ao empilhar RNNs**, Listing 13.19). Por que `SimpleRNN` falha na prática: **problema do gradiente evanescente** (estudado por Hochreiter, Schmidhuber e Bengio no início dos anos 1990). A **LSTM (Hochreiter & Schmidhuber, 1997)** resolve isso com uma **trilha paralela de transporte (`c_t`)** — análoga a uma esteira transportadora (e às conexões residuais do Cap. 9!) que leva informação antiga intacta até passos futuros, atualizada por três portões (`i_t`, `f_t`, `k_t`, Listing 13.20) via **`c_{t+1} = i_t * k_t + c_t * f_t`** (Listing 13.21, Fig. 13.10). **Filosofia pragmática de Chollet (p. 459):** não super-interprete rótulos de 'esquecer' ou 'lembrar' — os pesos aprendidos ponta a ponta decidem o papel real; lembre apenas que o objetivo da célula LSTM é reinjetar sinais antigos depois para combater o gradiente evanescente.

### Princípio: Alinhe o Prior Arquitetural de Sequência à Causalidade e à Invariância à Translação
- **Regra:** Use MSE como perda suave para o gradiente descendente enquanto monitora o MAE do domínio; evite achatar ou aplicar pooling que destrua ordem/recência; e prefira sempre `LSTM` ou `GRU` (nunca `SimpleRNN`) para que a trilha de transporte impeça gradientes evanescentes.
- **Por que vale:** Mesmo quando uma regra preditiva simples existe no espaço de hipóteses de uma rede Dense, o SGD precisa do viés indutivo estrutural certo (estado recorrente + via de transporte) para descobri-la de forma confiável.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet testa Dense (Listing 13.10, Fig. 13.3) e Conv1D (Fig. 13.4) antes da LSTM (`LSTM(16)->Dense(1)`, Val `2,39 °C`, Teste `2,55 °C`, Listing 13.12, Fig. 13.5); deriva o laço RNN e a versão NumPy (Listings 13.13–13.15, Figs. 13.6–13.7); explica `return_sequences` e empilhamento (Listings 13.16–13.19); deriva a trilha de transporte da LSTM e `c_{t+1} = i_t*k_t + c_t*f_t` (Listings 13.20–13.21, Figs. 13.8–13.10); e alerta contra super-interpretar nomes de portões (pp. 444–459).

**Inferência:**
- Bugs sutis da MEAP V03 verificados nas págs. PDF 454–460: (1) Listing 13.12 (p. 449) esqueceu o prefixo `f` em `print("Test MAE: {model.evaluate(test_dataset)[1]:.2f}")`; (2) Listing 13.15 (p. 453) usa `np.concatenate(successive_outputs, axis=0)` em vetores 1D `(64,)` — o que produz `(6400,)` em vez de `(100, 64)`! Use `np.stack(successive_outputs, axis=0)` para obter `(timesteps, output_features)`; (3) Listing 13.18 (p. 455) imprime `(120, 16)` omitindo o eixo de batch — a forma real no Keras é `(None, 120, 16)`; (4) Todas as listagens da 3ª edição compilam com `optimizer='adam'`.

*Exemplo trabalhado combina o Listing 13.12 (primeira LSTM vencedora) e o Listing 13.15 (com a correção `np.stack`), verificados nas págs. PDF 454–458.*

### Exemplo Prático (Criado): Primeiro Modelo LSTM Vencedor e Função de Passo RNN em NumPy (Listings 13.12 e 13.15)
- **Cenário:** Vencer o baseline de `2,44 °C` (val) / `2,62 °C` (teste) em Jena compreendendo o laço recorrente e a mecânica da trilha de transporte.
- **Implementação:** Conecte `Input(shape=(120, 14)) -> LSTM(16) -> Dense(1)` compilado com `adam` + perda `mse` + métrica `mae`, e inspecione o laço recorrente equivalente em NumPy.

```text
import keras
from keras import layers

# Listing 13.12: First model to beat the common-sense baseline
inputs = keras.Input(shape=(sequence_length, raw_data.shape[-1]))  # (None, 120, 14)
x = layers.LSTM(16)(inputs)                                        # return_sequences=False -> (None, 16)
outputs = layers.Dense(1)(x)                                       # linear scalar regression
model = keras.Model(inputs, outputs)
model.compile(optimizer="adam", loss="mse", metrics=["mae"])
# -> Val MAE: 2.39 °C | Test MAE: 2.55 °C (beats 2.44 / 2.62 °C!)

# Conceptual LSTM carry update (Listings 13.20-13.21):
# i_t = act(state_t @ Ui + input_t @ Wi + bi)
# f_t = act(state_t @ Uf + input_t @ Wf + bf)
# k_t = act(state_t @ Uk + input_t @ Wk + bk)
# c_next = i_t * k_t + c_t * f_t
```

- **Resultado:** Primeiro modelo a superar o baseline de persistência (`2,39 °C` val / `2,55 °C` teste), revelando overfitting após a época 5 como próximo alvo.

### Como Aplicar
1. Comece com um baseline Dense pequeno e/ou Conv1D apenas para confirmar se ordem temporal e não estacionariedade realmente exigem recorrência.
2. Compile regressões temporais com `loss='mse'` (gradiente suave perto de zero) e `metrics=['mae']` (unidades físicas legíveis).
3. Substitua `SimpleRNN` por `LSTM` ou `GRU` em qualquer sequência com mais de ~10 passos.
4. Informe `(steps, num_features)` fixos quando o comprimento for constante para `model.summary()` exibir dimensões concretas e habilitar unrolling.
- **Onde usar:** Sequências causais em que ordem temporal e recência comandam a predição (clima, telemetria de sensores, demanda, sinais fisiológicos).
- **Quando NÃO usar:** NLP de contexto longo ou grandes datasets sequenciais em que Transformers (Cap. 15) paralelizam muito melhor em GPUs do que o laço `for` sequencial das RNNs.
- **Verificação:** Verifique se `LSTM(16)` vence o MAE do baseline sem ML TANTO na validação quanto no teste antes de aumentar largura ou empilhar camadas.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Usar `SimpleRNN` em sequências de 120 passos — gradientes evanescentes apagam os passos iniciais na retropropagação no tempo.
- [Erro comum] Empilhar camadas RNN sem `return_sequences=True` em cada camada recorrente intermediária (gera erro de dimensão rank-2 vs. rank-3).
- [Erro comum] Assumir que uma Conv1D iguala uma RNN só porque o dado é 1D — verifique sempre invariância à translação e impacto do pooling na recência.

### Links
- [undefined] **undefined/undefined**: Chollet compara explicitamente a esteira de transporte da LSTM às conexões residuais do Capítulo 9: ambas criam uma via livre de gradientes contra o gradiente evanescente.
- [undefined] **undefined/undefined**: A falha da rede Dense em vencer o baseline exemplifica a lição de espaço de hipóteses do Capítulo 5: capacidade isolada nunca substitui o viés indutivo adequado.

- **Termos de busca:** Dense vs Conv1D vs LSTM, translation invariance weather, feedforward vs RNN, SimpleRNN NumPy loop, return_sequences, vanishing gradient problem, Hochreiter Schmidhuber Bengio, LSTM carry track conveyor belt, c_t+1 = i_t*k_t + c_t*f_t, MSE smooth around zero

---

## §13.10–13.15 · RNNs Avançadas: Dropout Recorrente Constante no Tempo, cuDNN/Unrolling, GRUs Empilhadas, RNNs Bidirecionais e Por que Mercados Resistem a ML (pp. 459–470)

> **Ideia simples:** Três técnicas levam RNNs ao limite: (1) **Dropout recorrente** (Yarin Gal, 2015) — aplicar a *exata mesma* máscara de dropout em todos os passos (`dropout` + `recurrent_dropout`) para o erro propagar sem ruído no tempo (baixando o MAE de Jena para `2,27 °C` na validação e `2,45 °C` no teste, ao custo de desabilitar kernels cuDNN na GPU); (2) **Empilhamento de camadas recorrentes** (`GRU`, Cho et al. 2014, com `return_sequences=True` nas camadas intermediárias, atingindo o melhor MAE de teste `2,39 °C`, ganho de `8,8%` próximo ao teto de `~10%` de uma única estação); e (3) **RNNs Bidirecionais** (`layers.Bidirectional`) — o canivete suíço de NLP quando a direção não importa, mas prejudicial no clima dominado pela recência! Por fim, Chollet alerta por que aplicar ML em preços públicos de bolsa/câmbio é um beco sem saída: mercados são arbitragem de informação, não física estacionária.

Sec. 13.11 — Dropout Recorrente Constante no Tempo de Yarin Gal e Desempenho em Runtime (pp. 460–463, Listing 13.22, Fig. 13.11): Aplicar dropout ingênuo com máscara aleatória nova a cada passo temporal corrompe o sinal de erro propagado no tempo e prejudica o aprendizado. Em sua tese de 2015 (integrada direto ao Keras!), **Yarin Gal** provou a forma correta: aplicar uma **máscara de dropout constante no tempo** (as mesmas unidades desligadas em todos os passos) nas entradas (`dropout`) E nas ativações recorrentes internas (`recurrent_dropout`). Dobrar a largura para `LSTM(32, recurrent_dropout=0.25)` + `Dropout(0.5)` (para regularizar a `Dense(1)`) e treinar 5x mais (`epochs=50`, pois redes com dropout convergem bem mais devagar!) elimina o overfitting nas primeiras 20+ épocas (Fig. 13.11), alcançando **MAE de Validação `2,27 °C`** (`-7%`) e **MAE de Teste `2,45 °C`** (`-6,5%`). **Quadro de Desempenho de RNN (pp. 462–463):** (a) RNNs pequenas costumam ser mais rápidas em **CPU multicore do que em GPU** devido ao laço `for` pouco paralelizável; (b) `LSTM`/`GRU` com argumentos padrão usam kernels **cuDNN** ultrarrápidos da NVIDIA, que NÃO suportam `recurrent_dropout` — ativá-lo força fallback `2–5×` mais lento na GPU (com o mesmo custo de FLOPs!); (c) Alternativa para sequências curtas (`<= ~100` passos) com `sequence_length` fixo (sem `None`!): use **`unroll=True`** (`layers.LSTM(32, recurrent_dropout=0.2, unroll=True)`) para desenrolar o laço no grafo, trocando RAM por velocidade.

Sec. 13.12 — Empilhando Camadas Recorrentes e Gated Recurrent Units (`GRU`, pp. 463–465, Listing 13.23, Fig. 13.12): Com o overfitting controlado, o fluxo universal do Cap. 6 manda escalar capacidade até o overfitting voltar (ex.: o Google Tradutor já usou 7 LSTMs empilhadas). Toda camada recorrente intermediária PRECISA de `return_sequences=True`. Chollet troca LSTM por **GRU (Gated Recurrent Unit, Cho et al. 2014)** — variante mais enxuta e barata da LSTM — em duas camadas: `GRU(32, recurrent_dropout=0.5, return_sequences=True)` -> `GRU(32, recurrent_dropout=0.5)` -> `Dropout(0.5)` -> `Dense(1)` (`epochs=50`). Resultado (Fig. 13.12): **MAE de Teste `2,39 °C`** (**ganho de `8,8%`** sobre `2,62 °C`) — o melhor resultado do Capítulo 13, já mostrando retornos decrescentes após ~época 25–30.

Sec. 13.13 — RNNs Bidirecionais: Canivete Suíço de NLP vs. Falha no Clima (pp. 465–468, Listing 13.24, Fig. 13.13): RNNs dependem fortemente da ordem. Inverter a sequência de Jena (`samples[:, ::-1, :]`, mais recente primeiro) faz a LSTM perder feio até para o baseline de bom senso porque as horas recentes carregam muito mais sinal que 5 dias atrás (e RNNs retêm melhor o passado recente). Já em **linguagem natural (texto)**, a ordem importa, *mas a direção não* — uma RNN reversa aprende representações diferentes e úteis (efeito de ensemble!). `layers.Bidirectional(layers.LSTM(16))` cria duas instâncias independentes (cronológica + invertida) e funde as saídas (`concatenate` ou `add`, Fig. 13.13). No clima de Jena (Listing 13.24), `Bidirectional(LSTM(16))` vai **pior** que `LSTM(16)` simples porque a metade anticronológica quase não agrega sinal, dobra a capacidade e antecipa o overfitting! Em texto, porém, LSTMs bidirecionais foram estado da arte em 2016 antes dos Transformers.

Sec. 13.14–13.15 — Teto de Estação Única, Iteração e Por que Mercados Resistem a ML (pp. 468–470): Chollet aponta um **teto de ~10% de melhoria** em Jena porque prever clima local sem uma grade geográfica ampla de sensores bate num limite físico de informação. Itere empiricamente (unidades, dropout, taxa de aprendizado/otimizador, pilha `Dense` no topo, janela/amostragem, engenharia de features). **Alerta Crítico — Mercados e Machine Learning (pp. 469–470):** NÃO aplique estas técnicas em preços de ações ou câmbio! Diferentemente de fenômenos físicos (clima, energia, fluxo em loja) onde o passado prevê o futuro, **desempenho passado no mercado não prevê retornos futuros** ('dirigir olhando pelo retrovisor'). Todo trading é fundamentalmente **arbitragem de informação** — vencer exige dados ou insights que outros participantes não têm; rodar ML conhecido sobre dados públicos de mercado dá vantagem informacional zero e é um beco sem saída.

Por que as Unidades da LSTM Dobram (`16 -> 32`) e Por que o MAE de Validação Fica Abaixo do Treino (pp. 460–462, Fig. 13.11): Chollet justifica dobrar a LSTM de 16 para 32 unidades na Listagem 13.22 porque, **graças ao dropout (`recurrent_dropout=0.25` e `Dropout(0.5)`), não é mais preciso depender de um tamanho mínimo de rede para regularização**, permitindo uma camada com o dobro de expressividade (que faria overfitting imediato sem dropout). Além disso, na Fig. 13.11 o MAE de validação fica abaixo do MAE de treino porque **o dropout fica ativo durante o treino (aumentando o erro de treino) e é desativado na validação/avaliação**.

### Princípio: Regularize RNNs com Máscaras Constantes no Tempo, Empilhe Só Após Controlar Overfitting e Alinhe Direcionalidade à Física do Domínio
- **Regra:** Use `recurrent_dropout` (e `Dropout` antes da `Dense`) treinando por mais épocas quando a RNN der overfitting; empilhe `GRU`/`LSTM` com `return_sequences=True` apenas quando o underfitting voltar; reserve `Bidirectional` para domínios de ordem simétrica como texto; e nunca espere que ML em preços públicos históricos vença arbitragem de informação.
- **Por que vale:** Cada acréscimo estrutural (dropout recorrente, empilhamento, bidirecionalidade) negocia velocidade, capacidade ou simetria temporal — e só ajuda quando a dinâmica física do domínio casa com suas premissas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet apresenta `dropout`/`recurrent_dropout` constante no tempo de Yarin Gal (2015; Val `2,27 °C`, Teste `2,45 °C`, Listing 13.22, Fig. 13.11), explica CPU vs. GPU, fallback de cuDNN e `unroll=True` (pp. 462–463), empilha duas camadas `GRU` (Cho et al., 2014; Teste `2,39 °C`, `-8,8%`, Listing 13.23, Fig. 13.12), explica por que `Bidirectional` brilha em NLP mas falha no clima (Listing 13.24, Fig. 13.13), estima o teto de `~10%` de estação única e apresenta o alerta de arbitragem de informação em 'Mercados e machine learning' (pp. 459–470).

**Inferência:**
- Erratas da MEAP V03 verificadas nas págs. PDF 467–473: (1) Legendas das Figs. 13.11–13.12 dizem 'perda' mas os gráficos plotam MAE (omitindo épocas 1–2 pela escala); (2) Fig. 13.13 (p. 467) rotula erroneamente a saída superior como 'Input data' (corrigido em nosso SVG); (3) A p. 468 Sec. 13.14 item #2 ainda cita 'otimizador RMSprop' (resquício da 2ª ed.; todas as listagens do Cap. 13 na 3ª ed. usam `adam`); (4) A p. 466 cita 'ensembling no capítulo 13' (numeração da 2ª ed.); (5) Typos editoriais nas pp. 462–463 ('NIVIDA', 'vworkflow').

*Exemplo trabalhado reproduz o Listing 13.23 (GRU empilhada com dropout, melhor modelo do capítulo) mais a opção `unroll=True` (verificados nas págs. PDF 468–469).*

### Exemplo Prático (Criado): Melhor Modelo do Capítulo 13: GRU Empilhada com Dropout Recorrente (`MAE Teste 2,39 °C`, Listing 13.23)
- **Cenário:** Escalar capacidade além da `LSTM(32, recurrent_dropout=0.25)` de camada única (`MAE Teste 2,45 °C`) para atingir o melhor resultado do Capítulo 13 em Jena.
- **Implementação:** Empilhe duas camadas `GRU(32)` com `recurrent_dropout=0.5` (usando `return_sequences=True` na primeira!), adicione `Dropout(0.5)` antes da `Dense(1)`, compile com `adam` + `mse`, treine 50 épocas com `ModelCheckpoint` e avalie o melhor checkpoint.

```text
inputs = keras.Input(shape=(sequence_length, raw_data.shape[-1]))
x = layers.GRU(32, recurrent_dropout=0.5, return_sequences=True)(inputs)
x = layers.GRU(32, recurrent_dropout=0.5)(x)
x = layers.Dropout(0.5)(x)
outputs = layers.Dense(1)(x)
model = keras.Model(inputs, outputs)

callbacks = [keras.callbacks.ModelCheckpoint("jena_stacked_gru_dropout.keras", save_best_only=True)]
model.compile(optimizer="adam", loss="mse", metrics=["mae"])
history = model.fit(train_dataset, epochs=50, validation_data=val_dataset, callbacks=callbacks)

model = keras.models.load_model("jena_stacked_gru_dropout.keras")
print(f"Test MAE: {model.evaluate(test_dataset)[1]:.2f}")  # -> 2.39 °C (-8.8% vs. 2.62 °C baseline)
# Tip for short fixed-length sequences (<=100 steps) when recurrent_dropout disables cuDNN:
# x = layers.LSTM(32, recurrent_dropout=0.2, unroll=True)(inputs)
```

- **Resultado:** Alcança MAE de teste de `2,39 °C` (`8,8%` melhor que o baseline de `2,62 °C`) — aproximando-se do limite físico de `~10%` para uma estação isolada.

### Como Aplicar
1. Quando uma LSTM/GRU sem regularização der overfitting rápido, adicione `recurrent_dropout` (0,2–0,5) + `Dropout` antes da `Dense`, dobre a largura e treine 3–5× mais épocas.
2. Compare tempo em CPU vs. GPU para RNNs pequenas; se `recurrent_dropout` causar queda de 2–5× por perder cuDNN em sequências curtas fixas (`<= ~100` passos), teste `unroll=True`.
3. Com o overfitting sob controle, teste 2 camadas `GRU` empilhadas (`return_sequences=True` na camada 1) e valide se o ganho compensa o custo.
4. Teste `Bidirectional` SOMENTE quando ler de trás para frente fizer sentido (texto/segmentação offline — NUNCA previsão causal dominada pela recência).
5. Antes de iniciar qualquer previsão financeira, pergunte: *qual vantagem informacional única temos sobre o mercado?* Se nenhuma, pare.
- **Onde usar:** Séries temporais físicas/operacionais de médio porte onde overfitting limita RNNs de 1 camada e (para `Bidirectional`) tarefas de NLP ou classificação de sequência completa.
- **Quando NÃO usar:** Não use `unroll=True` em sequências longas (`>100` passos) ou comprimento `None`; não use `Bidirectional` em previsões causais dominadas pela recência; não tente vencer bolsas/câmbio líquidos só com RNN em histórico público.
- **Verificação:** Confirme que o MAE de validação regularizado permanece abaixo de `2,30 °C` após a época 20 sem divergência imediata e verifique se empilhar ou usar bidirecionalidade realmente reduz o MAE no teste.

### Trade-Offs e Erros Comuns
- **** 
- **** 
- [Erro comum] Colocar `Dropout` comum antes de uma RNN esperando regularizar recorrência — apenas máscaras constantes no tempo (`dropout`/`recurrent_dropout`) preservam o fluxo temporal de gradientes.
- [Erro comum] Parar uma RNN com dropout na época 10 — dropout desacelera a convergência, por isso Chollet treina 5× mais (`50` épocas).
- [Erro comum] Adicionar `Bidirectional` às cegas em previsão causal — desperdiça metade da capacidade na direção reversa inútil e acelera overfitting.
- [Erro comum] Construir previsor de ações só em histórico público OHLCV ignorando arbitragem de informação.

### Links
- [undefined] **undefined/undefined**: Aplica diretamente a modelos de sequência o ciclo de regularização do Capítulo 5 (dar overfitting primeiro com `LSTM(16)`, regularizar com `recurrent_dropout` + `Dropout(0.5)` e depois escalar com `GRU` empilhada).
- [undefined] **undefined/undefined**: Reforça o alerta da Etapa 1 do Capítulo 6 de que nem todo alvo é previsível pelas entradas — reiterando por que histórico de ações carece de vantagem informacional.
- [undefined] **undefined/undefined**: Alinha-se ao insight centrado em dados de *AI Engineering*: quando uma única estação em Jena bate no teto de ~10%, sensores espaciais extras vencem arquiteturas mais profundas.

- **Termos de busca:** recurrent dropout, Yarin Gal 2015, time-constant dropout mask, cuDNN kernel fallback, unroll=True, stacked RNN, GRU Cho 2014, Bidirectional RNN, antichronological reversed sequence, single-station 10% ceiling, markets and machine learning information arbitrage, dropout recorrente

---

## Todas as 13 Figuras Inspecionadas (Redesenhos Originais)

### Figure 13.1 (p. 437, PDF 442) — Temperatura ao longo de todo o período do dataset (°C)
- **O que mostra:** Todas as 420.551 leituras de temperatura em Jena ao longo de 8 anos (2009–2016) exibindo oscilação sazonal anual nítida sobreposta à divisão cronológica 50%/25%/25%.
- **Como ler:** Conte os 8 ciclos anuais de verão/inverno e verifique que validação (`105.112`) e teste (`105.114`) vêm estritamente após o treino (`210.225`).
- **Insight:** A periodicidade anual é forte e previsível, enquanto a divisão estritamente cronológica impede vazamento do futuro para o passado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-01.svg

```text
Train 50% (0..210k) | Val 25% (210k..315k) | Test 25% (315k..420k) — 8 annual cycles (-20°C..+38°C)
```

### Figure 13.2 (p. 438, PDF 443) — Temperatura nos primeiros 10 dias do dataset (°C)
- **O que mostra:** Primeiras 1.440 leituras de 10 minutos (`10 dias × 144 pts/dia`) de um período frio de inverno (`0 °C` a `-23 °C`), mostrando variações caóticas e ciclos diários claros nos dias 7–10.
- **Como ler:** Compare a frente fria errática nos dias 1–6 com os quatro picos diurnos nítidos na região sombreada à direita (passos 960–1440).
- **Insight:** O clima em escala diária é bem mais ruidoso que a sazonalidade anual, justificando tanto o baseline de persistência 24h quanto a janela de 120 horas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-02.svg

```text
Steps 0..1440 (10 days): chaotic drop to -23°C (day 6), then 4 clear 24h cycles (days 7..10)
```

### Figure 13.3 (p. 446, PDF 451) — MAE de treino e validação com rede densamente conectada
- **O que mostra:** Curvas de MAE em 10 épocas para `Flatten -> Dense(16, relu) -> Dense(1)`: MAE de treino cai a `~1,96 °C`, mas validação permanece acima do baseline de `2,44 °C` (`~2,54–2,73 °C`).
- **Como ler:** Note que a curva azul de validação nunca fica abaixo da linha verde tracejada do baseline de `2,44 °C`.
- **Insight:** Achatar destrói a estrutura temporal, e o SGD falha em achar a heurística simples dentro de um espaço de hipóteses sem viés indutivo adequado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-03.svg

```text
Dense(16): Train MAE 2.93->1.96 | Val MAE 2.57->2.54->2.69 (FAILS 2.44°C baseline)
```

### Figure 13.4 (p. 448, PDF 453) — MAE de treino e validação com convnet 1D
- **O que mostra:** Curvas de MAE em 10 épocas para `Conv1D(8, 24/12/6) + MaxPooling1D + GlobalAveragePooling1D`: validação estaciona em `3,05–3,23 °C` (pior que Dense e muito pior que `2,44 °C`).
- **Como ler:** Observe o grande fosso vertical entre a curva azul de validação (`~3,05 °C`) e o baseline verde (`2,44 °C`) perto da base.
- **Insight:** Convnets 1D falham aqui porque o clima não é invariante à translação (manhã != noite) e o pooling destrói a ordem de recência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-04.svg

```text
Conv1D(8,24/12/6)+Pool: Train 3.68->2.37 | Val ~3.05–3.23 (WORSE than Dense & 2.44°C baseline)
```

### Figure 13.5 (p. 450, PDF 455) — MAE de treino e validação com modelo LSTM simples
- **O que mostra:** Épocas 2–10 de MAE para `LSTM(16) -> Dense(1)` (época 1 com `7,75` omitida pela escala): validação cai abaixo de `2,44 °C` para **`2,39 °C`** na época 5 (`Teste 2,55 °C`) antes de dar overfitting.
- **Como ler:** Veja a curva azul cruzar claramente abaixo do baseline verde de `2,44 °C` nas épocas 4–6 e voltar a subir após a época 6.
- **Insight:** Preservar causalidade e recência via recorrência entrega a primeira vitória real de ML sobre o bom senso — deixando o overfitting como próximo gargalo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-05.svg

```text
LSTM(16): Val MAE 2.59(ep2) -> 2.39(ep5, BEATS 2.44°C!) -> 2.47(ep10) | Test MAE 2.55°C
```

### Figure 13.6 (p. 451, PDF 456) — Uma rede recorrente: uma rede com um laço interno
- **O que mostra:** Diagrama minimalista de uma RNN recebendo `input_t`, emitindo `output_t` e realimentando `state_t = output_t` no próximo passo ao lado do pseudocódigo dos Listings 13.13–13.15.
- **Como ler:** Siga o fluxo vertical entrada->RNN->saída e o laço laranja de realimentação devolvendo a saída anterior como estado.
- **Insight:** Conceitualmente, uma RNN é apenas um laço `for` sobre os passos da sequência que reutiliza a saída anterior como estado (zerado entre amostras).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-06.svg

```text
input_t -> [ RNN ] -> output_t
             ^           |
             +--(state)--+
```

### Figure 13.7 (p. 454, PDF 459) — Uma RNN simples desenrolada no tempo
- **O que mostra:** Três passos consecutivos (`t-1`, `t`, `t+1`) compartilhando os mesmos pesos `(Wo, Uo, bo)` com `output_t = activation(Wo*input_t + Uo*state_t + bo)` propagando `State t -> State t+1`.
- **Como ler:** Acompanhe como cada célula combina a entrada inferior atual com o estado laranja horizontal vindo do passo anterior.
- **Insight:** Cada `output_t` acumula informação de `0..t`, motivo pelo qual apenas o último passo (`return_sequences=False`) costuma bastar em previsões muitos-para-um.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-07.svg

```text
in(t-1)->[Cell]->out(t-1) --state_t--> in(t)->[Cell]->out(t) --state_{t+1}--> in(t+1)->[Cell]
```

### Figure 13.8 (p. 457, PDF 462) — O ponto de partida de uma camada LSTM: uma SimpleRNN
- **O que mostra:** Célula SimpleRNN com pesos indexados por `o` (`Wo, Uo, bo`) ao lado da explicação do problema do gradiente evanescente em sequências longas.
- **Como ler:** Observe que existe apenas UM caminho de estado (`state_t`) da esquerda para a direita, submetendo sinais antigos a multiplicações e não linearidades repetidas.
- **Insight:** Como cada passo sobrescreve e multiplica `state_t`, gradientes de entradas distantes desaparecem — motivando a trilha de transporte da LSTM.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-08.svg

```text
state_t + input_t -> [act(Wo*in + Uo*state + bo)] -> output_t / state_{t+1}  (vanishes over long t!)
```

### Figure 13.9 (p. 457, PDF 462) — Indo de uma SimpleRNN para uma LSTM: adicionando a trilha de transporte
- **O que mostra:** Adiciona uma esteira paralela verde de transporte (`c_{t-1} -> c_t -> c_{t+1}`) acima da célula alimentando `Vo * c_t` em `output_t = activation(Wo*input_t + Uo*state_t + Vo*c_t + bo)`.
- **Como ler:** Siga a esteira verde superior contornando a célula não linear para que informação passada chegue intacta ao passo `t`.
- **Insight:** A trilha de transporte é o gêmeo temporal da conexão residual do Capítulo 9 — criando uma via aditiva para memória de longo alcance.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-09.svg

```text
Carry belt: c_{t-1} ========> c_t ========> c_{t+1}
                              | (Vo*c_t)
            state_t -> [LSTM Output Cell] -> state_{t+1}
```

### Figure 13.10 (p. 458, PDF 463) — Anatomia de uma LSTM
- **O que mostra:** Célula LSTM completa mostrando `Compute new carry (c_{t+1})` guiado pelos portões `i_t`, `f_t`, `k_t` (`c_{t+1} = i_t * k_t + c_t * f_t`) ao lado do alerta de Chollet contra super-interpretar nomes de portões.
- **Como ler:** Siga a linha verde de transporte entrando em `Compute new carry` à esquerda enquanto lê as quatro equações exatas dos Listings 13.20–13.21 à direita.
- **Insight:** Não decore folclore de portões — guarde apenas a função central da célula: reinjetar informação antiga em passos futuros para vencer o gradiente evanescente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-10.svg

```text
c_t -> [Compute new carry: c_{t+1} = i_t*k_t + c_t*f_t] -> c_{t+1}
state_t + in_t + c_t -> [output_t = act(Wo*in + Uo*st + Vo*c_t + bo)]
```

### Figure 13.11 (p. 462, PDF 467) — MAE de treino e validação com LSTM regularizada por dropout
- **O que mostra:** Curvas de 50 épocas para `LSTM(32, recurrent_dropout=0.25) -> Dropout(0.5) -> Dense(1)`: MAE de validação cai para **`2,27 °C`** (`-7%`) e fica plano após a época 20 (`Teste 2,45 °C`).
- **Como ler:** Note que a curva azul de validação fica abaixo da vermelha de treino (assinatura clássica de dropout forte!) e bem abaixo do baseline verde de `2,44 °C`.
- **Insight:** O dropout recorrente constante no tempo de Yarin Gal elimina o overfitting — ao custo de precisar de ~5× mais épocas e perder aceleração cuDNN na GPU.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-11.svg

```text
LSTM(32, r_drop=0.25)+Drop(0.5): Val MAE 2.36 -> 2.27 (ep16-26, -7%!) | Test MAE 2.45°C
```

### Figure 13.12 (p. 465, PDF 470) — MAE de treino e validação com rede GRU empilhada
- **O que mostra:** Curvas de 50 épocas para 2 camadas `GRU(32, recurrent_dropout=0.5)` empilhadas + `Dropout(0.5)`: validação atinge piso de `~2,25 °C` entre épocas 10–16 e entrega o melhor **MAE de teste do capítulo (`2,39 °C`, `-8,8%`)** antes de leve overfitting após a época 30.
- **Como ler:** Acompanhe o MAE de validação perto de `~2,25–2,29 °C` até a época 25 antes de subir lentamente até `~2,43 °C` na época 50.
- **Insight:** Empilhar camadas GRU traz ganho real porém modesto (`2,45 -> 2,39 °C`), sinalizando retornos decrescentes perto do teto físico de ~10%.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-12.svg

```text
2x GRU(32, r_drop=0.5)+Drop(0.5): Val MAE ~2.25 (ep10-16) -> 2.43 (ep50) | Test MAE 2.39°C (-8.8%!)
```

### Figure 13.13 (p. 467, PDF 472) — Como funciona uma camada RNN bidirecional
- **O que mostra:** Divide a entrada `a, b, c, d, e` em uma RNN Direta (`a..e`) e uma RNN Reversa (`e..a`), fundindo ambas (`concatenate` ou `add`) na saída — ao lado do porquê brilha em NLP mas piora a previsão climática.
- **Como ler:** Siga de baixo para cima da entrada -> dois ramos direcionais -> fusão -> saída e confira os cartões verde (NLP) vs. vermelho (clima) à direita.
- **Insight:** Bidirecionalidade só ajuda quando ler ao contrário traz informação útil (como em texto); no clima dominado pela recência, dobra a capacidade com um ramo inútil e acelera overfitting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-13.svg

```text
Input [a,b,c,d,e] -> {Forward RNN(a..e), Backward RNN(e..a)} -> Merge(concat/add) -> Output
```
