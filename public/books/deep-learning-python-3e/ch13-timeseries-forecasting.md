# DLWP3 Chapter 13: Timeseries forecasting

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 434–470 (PDF 439–475)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch13-timeseries-forecasting
- **Verification:** 9.5/10 (2026-12-31) · Ledger 52/58 extracted

> **Plain-language summary:** Timeseries modeling requires understanding temporal dynamics, periodicity, and causality: always split chronologically (val/test strictly newer than train), compute normalization statistics on train only, and benchmark against a common-sense baseline before adding complexity. Flattened Dense networks erase time and 1D convnets break when translation invariance fails or pooling destroys recency; Recurrent Neural Networks (LSTM and GRU) preserve temporal order and defeat vanishing gradients via a parallel carry track, reaching peak accuracy when regularized with time-constant `recurrent_dropout` and careful layer stacking—while financial markets remain an information-arbitrage dead end for public historical data.

## §13.1–13.4 · Timeseries Tasks, Multi-Scale Periodicity, Leak-Free Chronological Splits, `timeseries_dataset_from_array()` & Common-Sense Baseline (pp. 434–444)

> **Plain idea:** A timeseries is any sequence of measurements taken at regular intervals—supporting forecasting, unsupervised anomaly detection, classification (bot vs. human), and event/hotword detection ('Ok Google', 'Hey Alexa'). Before training any neural network on the 8-year Jena weather dataset, look for multi-scale periodicity, enforce strictly chronological train/val/test splits (`50% / 25% / 25%`), normalize using ONLY training timesteps, generate sliding windows on the fly with `timeseries_dataset_from_array()`, and measure the non-ML common-sense baseline ('tomorrow's temperature = right now': Val MAE `2.44 °C`, Test MAE `2.62 °C`).

Sec. 13.1 — Four Core Timeseries Tasks (pp. 434–435): Timeseries capture system dynamics—periodic cycles, trends, regular regimes, and sudden spikes—across nature (seismology, fish populations, weather) and human activity (web traffic, GDP, card transactions). Four main tasks: (1) **Forecasting** (predicting future values—electricity demand, revenue, weather); (2) **Anomaly detection** (flagging unusual events in continuous streams such as network intrusions or factory-line defects—typically **unsupervised**, because you rarely know in advance what anomalies look like); (3) **Classification** (assigning categorical labels to a trajectory, e.g. bot vs. human visitor); and (4) **Event detection** (identifying a specific expected event inside a continuous stream, e.g. audio hotword detection like 'Ok Google' or 'Hey Alexa').

Sec. 13.2 — Jena Weather Dataset, Multi-Scale Periodicity & Chronological Splits (pp. 435–439, Listings 13.1–13.5, Figs. 13.1–13.2): Recorded every 10 minutes (2009–2016) at the Max Planck Institute for Biogeochemistry in Jena, Germany (`420,551` lines, `Date Time` discarded + `14` numeric weather sensors: `p (mbar)`, `T (degC)` at column index `1`, `Tpot (K)`, `Tdew (degC)`, `rh (%)`, `VPmax`, `VPact`, `VPdef`, `sh`, `H2OC`, `rho`, `wv`, `max. wv`, `wd`). Plotting all 420k points reveals crisp **8-year yearly periodicity** (Fig. 13.1); zooming to the first `1,440` points (`10 days × 144 pts/day`, Fig. 13.2) reveals **daily cycles** (especially clear in days 7–10 of a cold winter period) alongside chaotic day-to-day swings. **Always look for periodicity** (daily, yearly, and weekly for human data!). **Chronological split law (p. 439):** use the first **50% train (`210,225`)**, next **25% val (`105,112`)**, and final **25% test (`105,114`)**—val and test MUST be strictly more recent than train because predicting the future from the past is often much harder than reversing time!

Sec. 13.3 — Train-Only Normalization & On-the-Fly Sliding Windows (pp. 439–443, Listings 13.6–13.8): Because features span wildly different scales (pressure `~1,000 mbar` vs. `H2OC ~3 mmol/mol`), compute `mean` and `std` STRICTLY on `raw_data[:num_train_samples]` and normalize all rows (`Listing 13.6`). Exact forecasting formulation: given **5 past days sampled hourly (`sampling_rate=6`, `sequence_length=120`)**, predict temperature **24 hours after the end of the sequence (`delay = sampling_rate * (sequence_length + 24 - 1) = 858` raw steps)**. Because consecutive windows overlap by 119/120 steps, materializing all windows in RAM would explode memory; instead `keras.utils.timeseries_dataset_from_array(raw_data[:-delay], targets=temperature[delay:], sampling_rate=6, sequence_length=120, shuffle=True, batch_size=256, start_index=..., end_index=...)` yields sliding windows lazily on the fly with batch shapes **`(256, 120, 14)`** and targets **`(256,)`** (Listing 13.8).

Sec. 13.4 — Common-Sense Non-ML Baseline (pp. 443–444, Listing 13.9): Always establish a simple, non-ML baseline first (just like predicting the 90% majority class in imbalanced classification). Because temperature is continuous and daily-periodic, predict that temperature 24h from now equals temperature right now: un-normalize the last input step's column 1 (`preds = samples[:, -1, 1] * std[1] + mean[1]`) and compute MAE (`np.mean(np.abs(preds - targets))`). Result: **Validation MAE = `2.44 °C`**, **Test MAE = `2.62 °C`**—our mandatory score to beat!

### Principle: Enforce Chronological Splits, Train-Only Scaling & A Common-Sense Baseline First
- **Rule:** In every forecasting task: (1) place validation and test strictly after training in time, (2) fit feature mean/std on training timesteps only, (3) stream overlapping windows lazily via `timeseries_dataset_from_array()`, and (4) measure a persistence/periodic non-ML baseline before building any neural network.
- **Rationale:** Randomly shuffling raw timesteps leaks future weather into training (inflating scores dramatically), while skipping the common-sense baseline hides when a neural model fails to beat a 1-line heuristic.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet categorizes forecasting, anomaly detection (typically unsupervised), classification, and event/hotword detection; parses Jena weather (`420,551` rows, 14 sensors, 2009–2016); highlights multi-scale periodicity (Figs. 13.1–13.2); mandates chronological `50/25/25` splits (`210,225 / 105,112 / 105,114`) and train-only normalization; explains `timeseries_dataset_from_array()` with `sampling_rate=6`, `sequence_length=120`, `delay=sampling_rate*(sequence_length+24-1)`; and computes the common-sense persistence baseline (`Val MAE 2.44 °C`, `Test MAE 2.62 °C`, pp. 434–444, Listings 13.1–13.9).

**What we infer:**
- Subtle boundary detail in Listing 13.7 (p. 442): passing `start_index=num_train_samples` immediately after `end_index=num_train_samples` leaves a tiny ~6-day (`delay=858` steps) target-window overlap at the split boundary, and passing `shuffle=True` to `val_dataset`/`test_dataset` is unnecessary for evaluation (though harmless when shuffling whole independent windows). In strict financial/production forecasting, add a `delay`-length embargo gap between splits and set `shuffle=False` on val/test! Also note MEAP V03 p. 435 says 'in the next chapter, you'll learn all about anomaly detection' (old outline leftover; Ch. 14 is Deep learning for text).

*Worked example reproduces Listings 13.6, 13.7, and 13.9 directly (verified on PDF pp. 444–449).*

### Worked Example (Created): Chronological Splits, `timeseries_dataset_from_array()`, and Common-Sense Persistence Baseline (Listings 13.6–13.9)
- **Scenario:** Prepare 420,551 Jena weather rows (14 features, 10-min intervals) to predict temperature +24h ahead from 5 past days sampled hourly, and measure the non-ML baseline MAE.
- **Implementation:** Compute train-only mean/std over the first 50% (`210,225` rows), create streaming datasets with `delay = 6 * (120 + 24 - 1) = 858`, and evaluate `preds = samples[:, -1, 1] * std[1] + mean[1]`.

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

- **Outcome:** Zero-copy streaming `(256, 120, 14)` batches with leak-free scaling and an ironclad `2.44 °C` val / `2.62 °C` test baseline.

### How to Apply
1. Plot both full-horizon and zoomed short-horizon curves to spot yearly, weekly, and daily periodicity.
2. Split indices chronologically (e.g., 50%/25%/25%) with optional embargo gap of `delay` steps so future targets never bleed into train.
3. Compute feature mean and standard deviation STRICTLY on the training slice before transforming val and test.
4. Verify the `delay` alignment formula on a 10-element toy array (`np.arange(10)`) just like Chollet (p. 441) before touching real data.
5. Compute a domain persistence/seasonal baseline MAE before writing a single Keras layer.
- **Where to use:** Any regular-interval forecasting dataset (energy load, retail sales, sensor telemetry, server traffic, weather).
- **When NOT to use:** Irregular event logs with erratic timestamps (first resample/aggregate into uniform bins or encode elapsed `dt` deltas explicitly) or adversarial efficient markets (Sec. 13.15).
- **Verification:** Inspect one un-normalized sample (`samples[0, -1, 1] * std[1] + mean[1]`) vs. `targets[0]` and confirm `targets[0]` equals the raw CSV temperature exactly 24 hours after the last timestep of `samples[0]`.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Shuffling raw timestamps before splitting train/val/test—allows the model to interpolate from future neighbors instead of forecasting forward.
- [Anti-pattern] Normalizing the full CSV before splitting—leaks future climate means/variances into training.
- [Anti-pattern] Comparing MSE loss directly to physical error without un-normalizing or tracking MAE in native units (°C).

### Links
- [undefined] **undefined/undefined**: Directly instantiates Chapter 5's rule of using strictly temporal validation splits whenever the future is predicted from the past.
- [undefined] **undefined/undefined**: Applies Chapter 4's scalar regression contract (unconstrained linear `Dense(1)`, MSE loss, MAE metric, train-only z-score normalization) to temporal sequences.

- **Search terms:** timeseries forecasting, anomaly detection, event detection, hotword detection, Jena weather dataset, chronological split, multi-scale periodicity, timeseries_dataset_from_array, delay formula, common-sense baseline MAE 2.44 2.62, séries temporais, divisão cronológica

---

## §13.5–13.9 · Why Dense & 1D ConvNets Fail on Weather vs. How RNNs, SimpleRNN & the LSTM Carry Track Work (pp. 444–459)

> **Plain idea:** Try cheap models first to justify complex ones: on Jena weather, a flattened Dense model (`Val MAE ~2.54–2.73 °C`) fails to beat the `2.44 °C` baseline because flattening erases time and SGD struggles to find a simple heuristic inside a huge hypothesis haystack; a 1D ConvNet (`Val MAE ~2.9–3.05 °C`) performs even worse because weather violates translation invariance (morning != night) and pooling destroys recency/order. A simple 16-unit `LSTM` immediately beats the baseline (`Val MAE 2.39 °C`, `Test MAE 2.55 °C`) because RNNs loop step by step keeping temporal state—and LSTM adds a parallel 'conveyor-belt' carry track (`c_t`) that defeats the vanishing gradient problem.

Sec. 13.5–13.6 — Why Cheap Dense & 1D ConvNet Models Lose to Common Sense (pp. 444–448, Listings 13.10–13.11, Figs. 13.3–13.4): Both models compile with `optimizer='adam'`, `loss='mse'` (chosen over MAE because MSE is smooth around zero for gradient descent!), and `metrics=['mae']`, trained 10 epochs. **(1) Dense (`Flatten -> Dense(16, relu) -> Dense(1)`, Fig. 13.3):** Val MAE hovers at `~2.54–2.73 °C` (worse than `2.44 °C`). Key deep lesson (p. 446): *even though the 1-line common-sense heuristic technically exists inside the two-layer Dense hypothesis space, gradient descent fails to find that needle in a haystack*—proving why architecture priors and feature engineering matter! **(2) 1D ConvNet (`Conv1D(8, 24) -> MaxPooling1D(2) -> Conv1D(8, 12) -> MaxPooling1D(2) -> Conv1D(8, 6) -> GlobalAveragePooling1D -> Dense(1)`, Fig. 13.4):** Val MAE degrades further to `~2.9–3.05 °C` for TWO exact reasons (p. 448): (a) weather does NOT satisfy translation invariance (morning follows different physical dynamics than night), and (b) **temporal order & recency matter enormously** (recent hours dominate tomorrow's forecast vs. 5 days ago), which `MaxPooling1D` and `GlobalAveragePooling1D` largely destroy! *(Footnote 2, p. 447: Keras has `Conv1D`, `SeparableConv1D`, and `Conv3D`, with no `SeparableConv3D` simply because Chollet hasn't implemented it.)*

Sec. 13.7–13.8 — First LSTM Win & How RNNs Work Under the Hood (pp. 449–454, Listings 13.12–13.15, Figs. 13.5–13.7): Replacing flattening/pooling with `layers.LSTM(16)` -> `layers.Dense(1)` (Listing 13.12, Fig. 13.5—omitting epoch 1's `7.75` training MAE to keep scale readable) drops validation MAE to **`2.39 °C`** and test MAE to **`2.55 °C`**, beating the baseline for the first time (though overfitting begins right after epoch 5). Unlike memoryless **feedforward networks**, an **RNN** processes a sequence `(timesteps, input_features)` via an internal `for` loop maintaining a `state_t` (reset to zeros between independent samples, Fig. 13.6). In NumPy (Listing 13.15, `timesteps=100, input_features=32, output_features=64`): `output_t = np.tanh(np.dot(W, input_t) + np.dot(U, state_t) + b); state_t = output_t`, unrolled over time in Fig. 13.7 where output `t` summarizes timesteps `0..t`.

Sec. 13.9 — Keras Recurrent API (`return_sequences`), Vanishing Gradients & LSTM Anatomy (pp. 454–459, Listings 13.16–13.21, Figs. 13.8–13.10): Keras `SimpleRNN`, `LSTM`, and `GRU` accept 3D batches `(batch_size, timesteps, input_features)`. Setting `shape=(None, num_features)` allows arbitrary variable-length sequences (Listing 13.16), though specifying a fixed `steps` enables clearer `model.summary()` shapes and unrolling optimizations. **`return_sequences`** toggles two output modes: `False` (default, Listing 13.17) returns only the final step `(batch_size, units)`; `True` (Listing 13.18) returns all steps `(batch_size, timesteps, units)`—**mandatory for every intermediate layer when stacking RNNs** (Listing 13.19). Why `SimpleRNN` fails in practice: the **vanishing gradient problem** (studied by Hochreiter, Schmidhuber, and Bengio in the early 1990s)—long-term dependencies cannot be learned across deep unrolled chains. **LSTM (Hochreiter & Schmidhuber, 1997)** solves this by adding a parallel **carry track (`c_t`)**—conceptually a conveyor belt (just like Ch. 9's residual connections!) allowing past information to ride intact across timesteps and modulate `output_t` via `Vo * c_t` (Figs. 13.8–13.9). Three SimpleRNN-like gates (`i_t`, `f_t`, `k_t`, Listing 13.20) update the carry via **`c_{t+1} = i_t * k_t + c_t * f_t`** (Listing 13.21, Fig. 13.10). **Chollet's pragmatic philosophy (p. 459):** do NOT over-interpret 'forget' vs. 'input' gate labels—end-to-end learned weights decide what each operation actually does; treat the cell simply as a hypothesis-space constraint whose sole job is reinjecting past information later to fight vanishing gradients.

### Principle: Match Sequence Architecture Priors to Causality & Translation Invariance
- **Rule:** Use MSE as a smooth gradient-descent loss while monitoring domain MAE; avoid flattening or pooling away temporal order when recency dominates; and default to `LSTM` or `GRU` (never `SimpleRNN`) so the carry track prevents vanishing gradients.
- **Rationale:** Even when a simple predictive rule lives inside a general Dense network's hypothesis space, SGD needs the right structural inductive bias (recurrent state + carry highway) to discover it reliably.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet tests Dense (`Flatten->Dense(16)->Dense(1)`, Listing 13.10, Fig. 13.3) and Conv1D (`Conv1D(8,24/12/6)+MaxPool1D+GlobalAvgPool1D`, Fig. 13.4) before LSTM (`LSTM(16)->Dense(1)`, Val `2.39 °C`, Test `2.55 °C`, Listing 13.12, Fig. 13.5); derives RNN loops & NumPy forward pass (Listings 13.13–13.15, Figs. 13.6–13.7); explains `return_sequences` & stacking (Listings 13.16–13.19); derives the LSTM carry track & `c_{t+1} = i_t*k_t + c_t*f_t` (Listings 13.20–13.21, Figs. 13.8–13.10); and cautions against over-interpreting gate names (pp. 444–459).

**What we infer:**
- MEAP V03 subtle code/print bugs verified visually on PDF pp. 454–460: (1) Listing 13.12 (p. 449) omits the `f` prefix in `print("Test MAE: {model.evaluate(test_dataset)[1]:.2f}")`; (2) Listing 13.15 (p. 453) writes `np.concatenate(successive_outputs, axis=0)` on 1D `(64,)` vectors—which yields shape `(6400,)` instead of `(100, 64)`! Use `np.stack(successive_outputs, axis=0)` to actually obtain `(timesteps, output_features)`; (3) Listing 13.18 (p. 455) prints `(120, 16)` omitting the leading batch dimension—actual Keras output shape is `(None, 120, 16)`; (4) All 3rd-edition listings compile with `optimizer='adam'` (upgraded from 2e's `rmsprop`).

*Worked example combines Listing 13.12 (first winning LSTM) and Listing 13.15 (with the `np.stack` fix) verified on PDF pp. 454–458.*

### Worked Example (Created): First Winning LSTM Model & Exact RNN Step Function in NumPy (Listings 13.12 & 13.15)
- **Scenario:** Beat the Jena `2.44 °C` validation / `2.62 °C` test baseline while understanding the exact recurrent loop and carry-track mechanics.
- **Implementation:** Wire `Input(shape=(120, 14)) -> LSTM(16) -> Dense(1)` compiled with `adam` + `mse` loss + `mae` metric, and inspect the underlying recurrent loop in NumPy.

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

- **Outcome:** First model to outperform the persistence baseline (`2.39 °C` val / `2.55 °C` test), immediately exposing overfitting after epoch 5 as the next target to fix.

### How to Apply
1. Start with a tiny Dense baseline and/or 1D ConvNet only to verify whether temporal order & non-stationarity actually require recurrence.
2. Compile regression sequence models with `loss='mse'` (smooth gradient near zero) and `metrics=['mae']` (interpretable physical units).
3. Replace `SimpleRNN` with `LSTM` or `GRU` for any sequence longer than ~10 timesteps.
4. Pass fixed `(steps, num_features)` when all sequences share length so `model.summary()` shows concrete shapes and unrolling stays available.
- **Where to use:** Causal sequences where temporal order and recency drive predictions (weather, sensor telemetry, demand forecasting, physiological signals).
- **When NOT to use:** Long-context NLP or massive multi-modal sequence datasets where Transformers (Ch. 15) parallelize across GPUs far better than sequential `for`-loop RNNs.
- **Verification:** Verify `LSTM(16)` beats your non-ML baseline MAE on BOTH validation and test splits before scaling width or stacking layers.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Using `SimpleRNN` on 120-step sequences—vanishing gradients erase early timesteps during backpropagation through time.
- [Anti-pattern] Stacking RNN layers without setting `return_sequences=True` on every intermediate recurrent layer (raises a rank-2 vs. rank-3 shape error).
- [Anti-pattern] Assuming a 1D ConvNet will match an RNN just because the data is 1D—always check translation invariance and whether pooling destroys recency.

### Links
- [undefined] **undefined/undefined**: Chollet explicitly compares LSTM's carry conveyor belt to Chapter 9's residual skip connections: both create an unimpeded gradient highway to defeat vanishing gradients.
- [undefined] **undefined/undefined**: The Dense model's failure to beat the naive baseline exemplifies Chapter 5's hypothesis-space lesson: capacity alone never replaces the right inductive bias.

- **Search terms:** Dense vs Conv1D vs LSTM, translation invariance weather, feedforward vs RNN, SimpleRNN NumPy loop, return_sequences, vanishing gradient problem, Hochreiter Schmidhuber Bengio, LSTM carry track conveyor belt, c_t+1 = i_t*k_t + c_t*f_t, MSE smooth around zero

---

## §13.10–13.15 · Advanced RNNs: Time-Constant Recurrent Dropout, cuDNN/Unrolling, Stacked GRUs, Bidirectional RNNs & Why Markets Resist ML (pp. 459–470)

> **Plain idea:** Three techniques push RNNs to their limit: (1) **Recurrent dropout** (Yarin Gal, 2015)—applying the *exact same* dropout mask at every timestep (`dropout` + `recurrent_dropout`) so error propagates cleanly through time (dropping Jena Val MAE to `2.27 °C`, Test `2.45 °C`, at the cost of disabling cuDNN GPU kernels unless unrolled for short sequences); (2) **Stacking recurrent layers** (`GRU`, Cho et al. 2014, with `return_sequences=True` on intermediate layers, reaching best Test MAE `2.39 °C`, an `8.8%` gain near the `~10%` single-station ceiling); and (3) **Bidirectional RNNs** (`layers.Bidirectional`)—the Swiss Army knife for NLP where direction doesn't matter, but harmful on recency-dominated weather! Finally, Chollet warns why applying forecasting ML to public stock/FX prices is a dead end: markets are information arbitrage, not stationary physics.

Sec. 13.11 — Yarin Gal's Time-Constant Recurrent Dropout & Runtime Performance (pp. 460–463, Listing 13.22, Fig. 13.11): Naive dropout applied before/inside an RNN with a fresh random mask at every timestep disrupts gradient error signals flowing back through time and hurts learning. In his 2015 PhD work (built directly into Keras!), **Yarin Gal** proved the right mechanism: apply a **temporally constant dropout mask** (the exact same dropped units at every timestep) to inputs (`dropout`) AND to inner recurrent gate activations (`recurrent_dropout`). Doubling width to `LSTM(32, recurrent_dropout=0.25)` + `Dropout(0.5)` (to regularize the final `Dense(1)`) and training 5x longer (`epochs=50`, because regularized models converge much more slowly!) eliminates overfitting for the first 20+ epochs (Fig. 13.11), hitting **Val MAE `2.27 °C`** (`-7%` vs. baseline) and **Test MAE `2.45 °C`** (`-6.5%`). **RNN Runtime Performance Box (pp. 462–463):** (a) Tiny RNNs are often faster on **multicore CPU than GPU** because small sequential matmuls in a `for` loop don't parallelize well; (b) Default Keras `LSTM`/`GRU` run fast NVIDIA **cuDNN kernels**, which do NOT support `recurrent_dropout`—adding `recurrent_dropout` falls back to regular TF/backend ops (`2–5×` slower on GPU despite identical FLOPs!); (c) Workaround for short sequences (`<= ~100` steps) with fixed `sequence_length` (no `None`!): pass **`unroll=True`** (`layers.LSTM(32, recurrent_dropout=0.2, unroll=True)`) to inline the `for` loop for graph optimization at higher RAM cost.

Sec. 13.12 — Stacking Recurrent Layers & Gated Recurrent Units (`GRU`, pp. 463–465, Listing 13.23, Fig. 13.12): Once overfitting is under control, Ch. 6's universal workflow says scale capacity until overfitting returns (e.g., Google Translate once stacked 7 huge LSTMs). Every intermediate stacked RNN layer MUST set `return_sequences=True`. Chollet swaps LSTM for **GRU (Gated Recurrent Unit, Cho et al. 2014)**—a streamlined, slightly cheaper variant of LSTM—in a 2-layer stack: `GRU(32, recurrent_dropout=0.5, return_sequences=True)` -> `GRU(32, recurrent_dropout=0.5)` -> `Dropout(0.5)` -> `Dense(1)` (`epochs=50`). Result (Fig. 13.12): **Test MAE `2.39 °C`** (**`8.8%` improvement** over the `2.62 °C` baseline)—the best score in Chapter 13, though showing diminishing returns past ~epoch 25–30.

Sec. 13.13 — Bidirectional RNNs: NLP Swiss Army Knife vs. Weather Failure (pp. 465–468, Listing 13.24, Fig. 13.13): RNNs are deeply order-sensitive. If you reverse Jena weather sequences (`samples[:, ::-1, :]`, newest first), an LSTM severely underperforms even the common-sense baseline because recent hours carry far more predictive signal than 5 days ago (and RNNs remember recent steps best). By contrast, in **natural language (text)**, word order matters, *but which direction you read does not*—a reversed-order RNN learns distinct yet equally useful representations (an implicit ensemble!). `layers.Bidirectional(layers.LSTM(16))` creates two independent RNN instances (chronological + reversed) and merges their outputs (`concatenate` or `add`, Fig. 13.13). On Jena weather (Listing 13.24), `Bidirectional(LSTM(16))` performs **worse** than plain `LSTM(16)` because the antichronological half contributes near-zero signal while doubling capacity and accelerating overfitting! On text, however, Bidirectional LSTMs were 2016 NLP SOTA prior to Transformers.

Sec. 13.14–13.15 — Single-Station Ceiling, Iteration & Why Markets Resist ML (pp. 468–470): Chollet notes a **~10% improvement ceiling** on Jena because predicting local weather without a wide geographic sensor grid hits a physical information limit. Always iterate empirically (tune units/dropout, learning rate/optimizer, multi-layer `Dense` regressor head, sequence length/sampling rate, feature engineering). **Critical Warning — Markets and Machine Learning (pp. 469–470):** Do NOT apply these forecasting models to stock prices or FX rates! Unlike physical phenomena (weather, power grids, foot traffic) where the past predicts the future, **past market performance does not predict future returns** ('looking in the rear-view mirror is a bad way to drive'). All trading is fundamentally **information arbitrage**—winning requires private/unique information or insights other participants lack; running public ML on public market data gives zero information advantage and is a dead end.

Why LSTM Units Double (`16 -> 32`) and Why Validation MAE Sits Below Training MAE (pp. 460–462, Fig. 13.11): Chollet explicitly explains doubling the LSTM size from 16 to 32 units in Listing 13.22: **thanks to dropout (`recurrent_dropout=0.25` plus `Dropout(0.5)`), the model no longer needs to rely on tiny network size for regularization**, allowing a twice-as-large, more expressive layer (which would immediately overfit without dropout). Furthermore, in Fig. 13.11 validation MAE sits noticeably below training MAE throughout training because **dropout is active during training (penalizing/raising training MAE) and turned off during validation/evaluation**.

### Principle: Regularize RNNs with Time-Constant Masks, Stack Only Past Overfit Control, and Match Directionality to Domain Physics
- **Rule:** Use `recurrent_dropout` (plus `Dropout` before `Dense`) and train longer when an RNN overfits; stack `GRU`/`LSTM` with `return_sequences=True` only once underfitting returns; reserve `Bidirectional` for symmetric-order domains like text; and never expect ML on public historical market prices to beat information arbitrage.
- **Rationale:** Every structural add-on (recurrent dropout, stacking, bidirectionality) trades speed, capacity, or temporal symmetry—each only helps when the domain's physical dynamics match its assumptions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet introduces Yarin Gal's (2015) time-constant `dropout`/`recurrent_dropout` (Val `2.27 °C`, Test `2.45 °C`, Listing 13.22, Fig. 13.11), explains CPU vs. GPU & cuDNN kernel fallback + `unroll=True` (pp. 462–463), stacks two `GRU` layers (Cho et al., 2014; Test `2.39 °C`, `-8.8%`, Listing 13.23, Fig. 13.12), explains why `Bidirectional` shines on NLP but fails on recency-dominated weather (Listing 13.24, Fig. 13.13), estimates the `~10%` single-station weather ceiling, and delivers the 'Markets and machine learning' information-arbitrage warning (pp. 459–470).

**What we infer:**
- MEAP V03 errata verified visually on PDF pp. 467–473: (1) Figs. 13.11–13.12 captions say 'Training and validation loss' while the plots actually graph MAE (and omit epochs 1–2 for scale); (2) Fig. 13.13 (p. 467) mislabels the top output arrow as 'Input data' (corrected to 'Merged Output Representation' in our SVG redraw); (3) p. 468 Sec. 13.14 bullet #2 still mentions 'RMSprop optimizer' (2e carryover; every Ch. 13 listing in 3e uses `adam`); (4) p. 466 cites 'ensembling in chapter 13' (2e numbering; moved later in 3e); (5) p. 462 has typos 'signifiant', 'NIVIDA', 'isn't support', and p. 463 'vworkflow'.

*Worked example reproduces Listing 13.23 (best-performing stacked dropout GRU) plus the `unroll=True` speedup option (verified on PDF pp. 468–469).*

### Worked Example (Created): Best Chapter 13 Model: Dropout-Regularized Stacked GRU (`Test MAE 2.39 °C`, Listing 13.23)
- **Scenario:** Scale capacity cleanly beyond single-layer `LSTM(32, recurrent_dropout=0.25)` (`Test MAE 2.45 °C`) to push Jena temperature forecasting to its best Chapter 13 score.
- **Implementation:** Stack two 32-unit `GRU` layers with `recurrent_dropout=0.5` (setting `return_sequences=True` on the first layer!), follow with `Dropout(0.5)` before `Dense(1)`, compile with `adam` + `mse`, train 50 epochs with `ModelCheckpoint`, and evaluate the best saved model.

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

- **Outcome:** Achieves `2.39 °C` Test MAE (`8.8%` improvement over `2.62 °C` baseline)—approaching the `~10%` single-station physical predictability limit.

### How to Apply
1. When an unregularized LSTM/GRU overfits quickly, add `recurrent_dropout` (0.2–0.5) plus `Dropout` before the output `Dense`, double capacity, and train 3–5× more epochs.
2. Benchmark CPU vs. GPU runtime for small RNNs; if `recurrent_dropout` causes a 2–5× cuDNN fallback slowdown on short fixed-length sequences (`<= ~100` steps), test `unroll=True`.
3. Once overfitting is tamed, test a 2-layer stacked `GRU` (`return_sequences=True` on layer 1) and check whether gains justify extra compute.
4. Test `Bidirectional` ONLY when reversed-order processing is meaningful (text/offline signal segmentation—NEVER causal live forecasting where recency dominates).
5. Before starting any financial forecasting project, ask: *what unique information advantage do we hold over market participants?* If none, stop.
- **Where to use:** Medium-length physical/operational timeseries where overfitting limits single-layer RNNs, and (for `Bidirectional`) NLP or full-sequence classification tasks.
- **When NOT to use:** Do not use `unroll=True` on long sequences (`>100` steps) or `None`-length inputs (memory blowup / unsupported); do not use `Bidirectional` on strictly causal recency-dominated forecasts; do not apply public-data RNNs to beat liquid stock/FX markets.
- **Verification:** Confirm regularized validation MAE stays below `2.30 °C` past epoch 20 without immediate divergence, and verify whether stacking or bidirectionality actually lowers held-out test MAE.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Applying a standard `Dropout` layer before an RNN expecting per-step randomness to regularize recurrence—only time-constant masks (`dropout` / `recurrent_dropout`) preserve temporal gradient flow.
- [Anti-pattern] Stopping a dropout-regularized RNN at 10 epochs—dropout slows convergence, so Chollet trains 5× longer (`50` epochs).
- [Anti-pattern] Adding `Bidirectional` blindly to a causal forecasting model—wastes half the capacity on the useless reversed direction and accelerates overfitting.
- [Anti-pattern] Building a stock-price predictor on public OHLCV history ignoring information arbitrage.

### Links
- [undefined] **undefined/undefined**: Applies Chapter 5's regularization loop (overfit first with `LSTM(16)`, regularize with `recurrent_dropout` + `Dropout(0.5)`, then scale capacity via stacked `GRU`) directly to sequence models.
- [undefined] **undefined/undefined**: Reinforces Chapter 6's Stage 1 warning that not all targets are predictable from inputs—specifically reiterating why stock price history lacks predictive information arbitrage.
- [undefined] **undefined/undefined**: Aligns with *AI Engineering*'s data-centric ceiling insight: once a single Jena station hits ~10% gain over baseline, better features/spatial sensors beat deeper architectures.

- **Search terms:** recurrent dropout, Yarin Gal 2015, time-constant dropout mask, cuDNN kernel fallback, unroll=True, stacked RNN, GRU Cho 2014, Bidirectional RNN, antichronological reversed sequence, single-station 10% ceiling, markets and machine learning information arbitrage, dropout recorrente

---

## All 13 Inspected Figures (Original Redraws)

### Figure 13.1 (p. 437, PDF 442) — Temperature over the full temporal range of the dataset (°C)
- **What it shows:** All 420,551 10-minute Jena temperature readings across 8 years (2009–2016) showing crisp annual seasonal oscillation overlaid with the chronological 50%/25%/25% train/val/test split.
- **How to read:** Count the 8 yearly summer/winter peaks and verify that validation (`105,112`) and test (`105,114`) sit strictly later in time than training (`210,225`).
- **Key insight:** Yearly periodicity is strong and predictable, while strict chronological splitting prevents future-to-past data leakage.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-01.svg

```text
Train 50% (0..210k) | Val 25% (210k..315k) | Test 25% (315k..420k) — 8 annual cycles (-20°C..+38°C)
```

### Figure 13.2 (p. 438, PDF 443) — Temperature over the first 10 days of the dataset (°C)
- **What it shows:** First 1,440 10-minute readings (`10 days × 144 pts/day`) from a cold winter stretch (`0 °C` down to `-23 °C`), revealing chaotic swings plus clear 24-hour daily cycles in days 7–10.
- **How to read:** Compare the erratic cold front in days 1–6 against the four sharp diurnal peaks in the shaded right region (steps 960–1440).
- **Key insight:** Daily-scale weather is far noisier than annual seasonality, justifying both a 24h persistence baseline and multi-day hourly lookback (`120` hours).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-02.svg

```text
Steps 0..1440 (10 days): chaotic drop to -23°C (day 6), then 4 clear 24h cycles (days 7..10)
```

### Figure 13.3 (p. 446, PDF 451) — Training and validation MAE with a densely connected network
- **What it shows:** 10-epoch MAE curves for `Flatten -> Dense(16, relu) -> Dense(1)`: training MAE drops to `~1.96 °C`, while validation MAE stays above the `2.44 °C` common-sense baseline (`~2.54–2.73 °C`).
- **How to read:** Notice the blue validation curve never drops below the dashed green `2.44 °C` naive baseline line.
- **Key insight:** Flattening erases temporal structure, and SGD fails to locate a simple heuristic inside an unconstrained hypothesis space.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-03.svg

```text
Dense(16): Train MAE 2.93->1.96 | Val MAE 2.57->2.54->2.69 (FAILS 2.44°C baseline)
```

### Figure 13.4 (p. 448, PDF 453) — Training and validation MAE with a 1D convnet
- **What it shows:** 10-epoch MAE curves for `Conv1D(8, 24/12/6) + MaxPooling1D + GlobalAveragePooling1D`: validation MAE stalls around `3.05–3.23 °C` (worse than Dense and far worse than `2.44 °C`).
- **How to read:** Compare the wide vertical gap between the blue validation curve (`~3.05 °C`) and the green naive baseline (`2.44 °C`) near the bottom.
- **Key insight:** 1D convnets fail here because weather lacks full translation invariance (morning != night) and pooling destroys recency order.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-04.svg

```text
Conv1D(8,24/12/6)+Pool: Train 3.68->2.37 | Val ~3.05–3.23 (WORSE than Dense & 2.44°C baseline)
```

### Figure 13.5 (p. 450, PDF 455) — Training and validation MAE with a simple LSTM model
- **What it shows:** Epochs 2–10 MAE for `LSTM(16) -> Dense(1)` (epoch 1 train MAE `7.75` omitted for scale): validation MAE dips below the `2.44 °C` baseline to **`2.39 °C`** at epoch 5 (`Test MAE 2.55 °C`) before overfitting.
- **How to read:** Watch the blue curve cross cleanly under the green `2.44 °C` baseline at epochs 4–6, then tick back up past epoch 6.
- **Key insight:** Preserving causality and recency via recurrence delivers the first genuine ML win over common sense—making overfitting the next clear bottleneck.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-05.svg

```text
LSTM(16): Val MAE 2.59(ep2) -> 2.39(ep5, BEATS 2.44°C!) -> 2.47(ep10) | Test MAE 2.55°C
```

### Figure 13.6 (p. 451, PDF 456) — A recurrent network: a network with a loop
- **What it shows:** Minimalist block diagram of an RNN taking `input_t`, emitting `output_t`, and feeding `state_t = output_t` back into itself across timesteps alongside Listings 13.13–13.15 pseudocode.
- **How to read:** Follow the vertical blue/green input->RNN->output flow and the orange recurrent feedback loop returning the prior output as state.
- **Key insight:** Conceptually, an RNN is simply a `for` loop over sequence timesteps that reuses its own previous output as state (resetting to zero between samples).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-06.svg

```text
input_t -> [ RNN ] -> output_t
             ^           |
             +--(state)--+
```

### Figure 13.7 (p. 454, PDF 459) — A simple RNN, unrolled over time
- **What it shows:** Three consecutive timesteps (`t-1`, `t`, `t+1`) sharing the exact same weights `(Wo, Uo, bo)` with `output_t = activation(Wo*input_t + Uo*state_t + bo)` passing `State t -> State t+1`.
- **How to read:** Trace how each cell combines the current bottom input with the horizontal orange state arriving from the previous timestep.
- **Key insight:** Each `output_t` accumulates information from `0..t`, which is why the final step alone (`return_sequences=False`) often suffices for many-to-one forecasting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-07.svg

```text
in(t-1)->[Cell]->out(t-1) --state_t--> in(t)->[Cell]->out(t) --state_{t+1}--> in(t+1)->[Cell]
```

### Figure 13.8 (p. 457, PDF 462) — The starting point of an LSTM layer: a SimpleRNN
- **What it shows:** SimpleRNN cell with output-indexed weights `(Wo, Uo, bo)` paired with why repeated multiplication causes the vanishing gradient problem across long sequences.
- **How to read:** Note that only ONE state pathway (`state_t`) flows left-to-right, forcing every old signal through repeated matrix multiplications and nonlinearities.
- **Key insight:** Because every timestep overwrites and multiplies `state_t`, gradients from distant past inputs vanish—motivating the LSTM carry track.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-08.svg

```text
state_t + input_t -> [act(Wo*in + Uo*state + bo)] -> output_t / state_{t+1}  (vanishes over long t!)
```

### Figure 13.9 (p. 457, PDF 462) — Going from a SimpleRNN to an LSTM: adding a carry track
- **What it shows:** Adds a green parallel conveyor-belt carry track (`c_{t-1} -> c_t -> c_{t+1}`) running above the cell and feeding `Vo * c_t` into `output_t = activation(Wo*input_t + Uo*state_t + Vo*c_t + bo)`.
- **How to read:** Follow the green top conveyor belt bypassing the heavy nonlinear cell so past information can jump off intact at timestep `t`.
- **Key insight:** The carry track is the temporal twin of Chapter 9's residual connection—providing an additive highway for long-range memory.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-09.svg

```text
Carry belt: c_{t-1} ========> c_t ========> c_{t+1}
                              | (Vo*c_t)
            state_t -> [LSTM Output Cell] -> state_{t+1}
```

### Figure 13.10 (p. 458, PDF 463) — Anatomy of an LSTM
- **What it shows:** Complete LSTM cell showing `Compute new carry (c_{t+1})` driven by gates `i_t`, `f_t`, `k_t` (`c_{t+1} = i_t * k_t + c_t * f_t`) alongside Chollet's warning not to over-anthropomorphize gate names.
- **How to read:** Trace the green carry line entering `Compute new carry` on the left while reading the four exact Listing 13.20–13.21 equations on the right.
- **Key insight:** Don't memorize gate folklore—just know the cell's core function: reinjecting past information at later timesteps to defeat vanishing gradients.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-10.svg

```text
c_t -> [Compute new carry: c_{t+1} = i_t*k_t + c_t*f_t] -> c_{t+1}
state_t + in_t + c_t -> [output_t = act(Wo*in + Uo*st + Vo*c_t + bo)]
```

### Figure 13.11 (p. 462, PDF 467) — Training and validation MAE with a dropout-regularized LSTM
- **What it shows:** 50-epoch curves for `LSTM(32, recurrent_dropout=0.25) -> Dropout(0.5) -> Dense(1)`: validation MAE drops to **`2.27 °C`** (`-7%` vs. baseline) and stays flat past epoch 20 (`Test MAE 2.45 °C`).
- **How to read:** Notice how the blue validation curve sits cleanly BELOW the red training curve (classic strong-dropout signature!) and well under the green `2.44 °C` baseline.
- **Key insight:** Yarin Gal's time-constant recurrent dropout defeats overfitting completely—at the cost of needing ~5× more epochs and losing cuDNN GPU acceleration.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-11.svg

```text
LSTM(32, r_drop=0.25)+Drop(0.5): Val MAE 2.36 -> 2.27 (ep16-26, -7%!) | Test MAE 2.45°C
```

### Figure 13.12 (p. 465, PDF 470) — Training and validation MAE with a stacked GRU network
- **What it shows:** 50-epoch curves for 2 stacked `GRU(32, recurrent_dropout=0.5)` layers + `Dropout(0.5)`: validation MAE bottoms around `~2.25 °C` near epochs 10–16 and yields the chapter's best **Test MAE of `2.39 °C` (`-8.8%`)** before mild late overfitting past epoch 30.
- **How to read:** Track validation MAE staying near `~2.25–2.29 °C` through epoch 25 before climbing slowly to `~2.43 °C` by epoch 50.
- **Key insight:** Stacking GRU layers adds a real but modest gain (`2.45 -> 2.39 °C`), signaling diminishing returns near the ~10% single-station physical ceiling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-12.svg

```text
2x GRU(32, r_drop=0.5)+Drop(0.5): Val MAE ~2.25 (ep10-16) -> 2.43 (ep50) | Test MAE 2.39°C (-8.8%!)
```

### Figure 13.13 (p. 467, PDF 472) — How a bidirectional RNN layer works
- **What it shows:** Splits input `a, b, c, d, e` into a chronological Forward RNN (`a..e`) and a reversed Backward RNN (`e..a`), merging both representations (`concatenate` or `add`) upward—paired with why it shines on NLP yet hurts weather forecasting.
- **How to read:** Trace bottom-to-top from input sequence -> dual directional branches -> merge -> output, then check the green (NLP) vs. red (weather) domain cards on the right.
- **Key insight:** Bidirectionality only helps when reversed-order reading is informative (like text); on recency-driven weather it doubles capacity with a useless branch and accelerates overfitting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-13-13.svg

```text
Input [a,b,c,d,e] -> {Forward RNN(a..e), Backward RNN(e..a)} -> Merge(concat/add) -> Output
```
