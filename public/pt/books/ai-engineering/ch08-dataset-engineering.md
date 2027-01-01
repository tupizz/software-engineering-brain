# AIE Capítulo 8: Engenharia de Datasets

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 363–404 (PDF 387–428)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch08-dataset-engineering
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 14/28 extracted

> **Resumo direto:** A qualidade de um modelo é limitada pelos seus dados de treinamento — razão pela qual o esforço em dados saltou de 2 contribuidores creditados no GPT-3 para 80+ no GPT-4 (11 pesquisadores seniores só no formato ChatML). A engenharia de datasets se apoia em três pilares: Qualidade (relevante, alinhado, consistente, bem formatado, suficientemente único e em conformidade — onde 1.000 exemplos curados do LIMA rivalizam com o GPT-4 em 43% dos casos e 10K do Yi vencem centenas de milhares ruidosos), Cobertura/Diversidade (mix por fase do Llama 3; Stack Exchange filtrado 3,83 superando wikiHow 3,49 e SE sem filtro 3,33; saltos do Flan-PaLM até 282 tarefas) e Quantidade (PEFT em bases fortes para poucos dados vs. full FT em modelos menores para muitos dados, medindo retornos decrescentes em subconjuntos de 25%/50%/100%). Quando a anotação humana trava ou não serve para fluxos nativos de IA como uso de APIs, entram síntese procedural, simulação e síntese por IA (Alpaca 52K, UltraChat, Instrução Reversa, 2,7M pares de código verificados do Llama 3.1 e Destilação) — com quatro riscos (qualidade, imitação superficial, colapso de modelo e linhagem obscura) — seguidas por processamento rigoroso: inspeção manual (regra dos 15 minutos), deduplicação (0,1% repetido 100x degrada 800M para 400M!), limpeza (+20% acurácia, -60% tokens na Databricks) e correspondência exata de formato entre treino e produção.

## §8.1 · IA Centrada em Dados e Curadoria: Qualidade, Cobertura, Quantidade, Aquisição e Anotação (pp. 363–380)

> **Ideia simples:** A IA centrada em dados trata o dataset — não apenas a arquitetura — como principal alavanca de desempenho. A curadoria equilibra três critérios como ingredientes culinários: Qualidade (6 atributos estritos — onde 1.000 exemplos limpos do LIMA rivalizam com GPT-4), Cobertura/Diversidade (refletindo uso real e escalando tarefas até 282+) e Quantidade (provando ganho em 50–100 exemplos e plotando curvas de 25%/50%/100% antes de grandes gastos com anotação).

**IA Centrada em Dados e Formatos por Tarefa:** A virada da **IA centrada em modelo** para **IA centrada em dados** (competição de Andrew Ng 2021, **DataComp** 2023/2024, **DataPerf**, **dcbench**) transformou times: o GPT-3 creditou **2 pessoas** em dados; o GPT-4 creditou **80 pessoas** (11 pesquisadores seniores só no ChatML!). Alinhe formato à fase: sequências puras (pré-treino contínuo), `(instrução, resposta)` (SFT), `(instrução, vencedora, perdedora)` (preferência) ou `((instrução, resposta), nota)` (reward model). Dados de **Chain-of-Thought** quase dobram a acurácia em raciocínio (Chun et al., 2024); dados de **uso de ferramentas** diferem de demonstrações humanas (humanos clicam em navegadores, agentes chamam APIs — o Llama 3 criou um **formato multi-mensagem** com cabeçalhos origem/destino). Curadoria também inclui *remover* exemplos ruins (ex.: respostas arrogantes que reescrevem texto sem pedido).

**Qualidade de Dados (Seis Critérios Essenciais):** Poucos dados limpos superam montanhas de dados ruidosos: **Yi (Young et al., 2024)** mostrou que **10K** instruções limpas vencem centenas de milhares ruidosas; **LIMA (Zhou et al., 2023)** ajustou Llama-65B com só **1.000** exemplos e empatou/venceu GPT-4 em **43%** dos casos. Os **6 critérios** são: (1) **Relevante**; (2) **Alinhado aos requisitos da tarefa** (mais amplo do que apenas *'acurado/correto'*, pois tarefas abertas podem exigir criatividade, concisão ou nota com justificativa e não apenas precisão factual única; p. 368); (3) **Consistente** entre anotadores (exige guia claro); (4) **Corretamente formatado** (sem HTML residual, espaços extras ou float salvo como inteiro); (5) **Suficientemente único** (evita viés e vazamento treino/teste); (6) **Em conformidade** legal e de privacidade (sem PII proibida).

**Cobertura/Diversidade e Mixes do Llama 3 (Tabela 8-1 e Figura 8-1):** Cubra uso real (prompts curtos e longos, erros de digitação, formatos, idiomas). O **mix do Llama 3 muda drasticamente por fase (Tabela 8-1)**: Pré-treino (`50%` geral EN, `25%` matemática/raciocínio, `17%` código, `8%` multilíngue — 42% código+matemática!), SFT (`52,66%` geral, `21,19%` mat., `14,89%` código, `8,14%` exames, `3,01%` multilíngue, `0,11%` contexto longo), Preferência (`81,99%` geral, `5,89%` mat., `6,93%` código, `5,19%` multilíngue — além de **annealing** com LR decrescente em código+matemática de alta qualidade). Em **Zhou et al. (2023, Figura 8-1)**, **Stack Exchange filtrado (alta qualidade + diverso) atingiu `3,83`**, superando **wikiHow (`3,49`)** e **Stack Exchange sem filtro (`3,33`)**.

**Quantidade, Ossificação, Curvas de Escala e Aquisição (Figuras 8-2, 8-3, 8-4):** O volume depende da **técnica** (PEFT: centenas–milhares; full FT: dezenas de milhares–milhões), **complexidade** e **força do modelo base** (bases maiores exigem *menos* exemplos no finetuning!). Atenção à **ossificação (Hernandez et al., 2021)**: com milhões de exemplos, pesos pré-treinados (sobretudo em modelos menores) podem resistir à adaptação. No **SNLI (Figura 8-2)**, com **100 exemplos** modelos avançados vencem (`~88%` vs. `~57%`), mas com **550K exemplos** todos convergem (`~89%–93%`) → **Regra: poucos dados → PEFT em base forte; muitos dados → full FT em base menor**. Sempre comece com **50–100 exemplos limpos**, plote curvas de **25%/50%/100% (Figura 8-3)** contra retornos decrescentes e amplie **diversidade de tarefas** (**Flan-PaLM, Figura 8-4**: saltos fortes de `9 → 282` tarefas, ganhos menores até `1.836`). Priorize o **data flywheel da própria aplicação**, audite licenças de fontes públicas (Hugging Face, Kaggle, Google Dataset Search, Data.gov, `lm-evaluation-harness` 400+ datasets) e invista pesado em **guias de anotação** (mesmos guias das avaliações do Cap. 4).

### Princípio: Otimize Qualidade e Diversidade Antes do Volume — Faça Piloto com 50–100 Exemplos e Plote Curvas de Escala
- **Regra:** Comece com 50–100 exemplos rigorosamente auditados cobrindo padrões reais diversos, use PEFT+base forte para poucos dados vs. full-FT+modelo menor para grandes volumes e meça ganho em 25%/50%/100% antes de financiar novas anotações.
- **Por que vale:** Curvas empíricas (LIMA, SNLI, Flan-PaLM) provam que dados limpos e diversos vencem 10x de volume ruidoso, e curvas de subconjuntos evitam gastar além do platô de retornos decrescentes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Nota salto GPT-3 (2 pessoas em dados) -> GPT-4 (80 pessoas, 11 no ChatML), define IA Centrada em Dados (Andrew Ng, DataComp, DataPerf, dcbench), CoT dobrando acurácia e formato multi-mensagem de ferramentas do Llama 3 (pp. 363–367).
- Define os 6 critérios de qualidade, cita Yi 10K e LIMA 1.000 (43% vs GPT-4), mixes por fase do Llama 3 (Tabela 8-1) + annealing e experimento 7B de Zhou et al. (3,83 vs 3,49 vs 3,33, Figura 8-1) (pp. 368–372).
- Explica ossificação, SNLI 100 vs 550K (Figura 8-2), regra piloto de 50–100 exemplos, warm-starts em 2 fases, curvas 25%/50%/100% (Figura 8-3), Flan-PaLM 9→282→1.836 tarefas (Figura 8-4), 10 portais públicos e desafio de guias de anotação do LinkedIn (pp. 372–380).

**Inferência:**
- Compartilhar exatamente o mesmo guia de anotação entre o conjunto de avaliação (Cap. 4) e o dataset de SFT evita desalinhamento entre métrica e treino.

*O piloto de 50 exemplos e a curva 25%/50%/100% operacionalizam o framework de Quantidade e Cobertura das Figuras 8-1..8-4.*

### Exemplo Prático (Criado): Piloto de Dataset Sob Orçamento e Checagem de Inclinação de Escala (Teto de US$ 10K)
- **Cenário:** Você dispõe de US$ 10.000 para anotação (US$ 2/exemplo = máximo de 5.000 exemplos) em QA de domínio e precisa decidir se anota todos ou para antes.
- **Implementação:** Anote 100 exemplos diversos primeiro com guia estrito dos 6 critérios -> confirme ganho no LoRA -> escale para 1.000 -> treine em 250/500/1.000 (25%/50%/100%) e plote a curva (Figura 8-3). Só gaste os US$ 8.000 restantes se a inclinação permanecer íngreme em vez de entrar em platô.

```text
for frac in [0.25, 0.50, 1.00]:
    score = eval_lora(dataset.sample(frac=frac))
# Steep slope (e.g. 64% -> 74% -> 82%): double data!
# Plateau     (e.g. 81% -> 82% -> 82.4%): stop buying labels; improve diversity/model!
```

- **Resultado:** Evita desperdiçar 80% do orçamento de anotação após o platô de retornos decrescentes maximizando qualidade × diversidade.

### Como Aplicar
1. Audite logs internos da aplicação (data flywheel) e fontes públicas (checando licenças de subfontes) primeiro.
2. Escreva guias claros de anotação compartilhados com os evals do Cap. 4 cumprindo os 6 critérios de qualidade.
3. Faça piloto com 50–100 exemplos, case PEFT+base forte (poucos dados) vs. full-FT+modelo menor (muitos dados) e verifique curvas 25%/50%/100%.
- **Onde usar:** Planejamento de orçamento para qualquer dataset de SFT, preferência ou reward model antes de contratar anotadores.
- **Quando NÃO usar:** Não confie cegamente em licenças comerciais de datasets públicos agregados sem auditar se subfontes têm uso restrito. Não contrate 50.000 anotações manuais antes de provar ganho real em um piloto de 50–100 exemplos.
- **Verificação:** Audite cada dataset contra os 6 critérios de qualidade (relevante, alinhado, consistente, formatado, único, em conformidade). Plote a inclinação das curvas de 25%/50%/100% antes de aprovar a próxima rodada de anotação.

### Trade-Offs e Erros Comuns
- **Dataset pequeno + base forte (PEFT) vs. Dataset grande + modelo menor (Full FT)?** Experimentos no SNLI (Figura 8-2) mostram bases fortes vencendo em 100 exemplos (88% vs. 57%), enquanto em 550K modelos pequenos convergem (~89–93%) rodando muito mais barato em produção — atento à ossificação.
- [Erro comum] Usar trajetórias humanas de navegação web direto como dados de treino para agentes que dispõem de APIs.
- [Erro comum] Assumir que mais volume sempre vence — dados diversos sem filtro (3,33) perderam para dados filtrados (3,83).

### Links
- [complements] **ai-engineering/evaluation-methodology**: Reaproveita diretamente as rubricas de anotação e critérios de avaliação do Capítulo 4 para definir dados alinhados e consistentes.

- **Termos de busca:** data-centric AI GPT-3 2 people GPT-4 80 people ChatML DataComp DataPerf dcbench CoT tool use multi-message Llama 3 LIMA 1000 Yi 10K 6 quality criteria Table 8-1 annealing Zhou 2023 3.83 3.49 3.33 Figure 8-1 ossification SNLI Figure 8-2 50 examples Figure 8-3 Flan-PaLM 282 1836 Figure 8-4 data flywheel LinkedIn annotation guidelines

---

## §8.2 · Aumento de Dados, Síntese por IA, Verificação, Colapso de Modelo e Destilação (pp. 380–396)

> **Ideia simples:** Aumento transforma dados reais; síntese gera dados artificiais — ampliando quantidade, cobertura de casos raros, qualidade (ex.: uso de ferramentas ou matemática complexa), privacidade (saúde/finanças) e destilação. A síntese por IA (Self-Instruct/Alpaca, UltraChat, Instrução Reversa, 2,7M pares de código verificados do Llama 3.1) brilha quando a verificação é programática, mas enfrenta quatro limites: controle de qualidade, imitação superficial, colapso de modelo e linhagem obscura.

**Aumento vs. Síntese e Cinco Motivações:** **Aumento** deriva novos exemplos de dados *reais*; **síntese** cria dados artificiais imitando propriedades reais (ex.: `Faker`/`Chance`). Cinco motivações: (1) **Quantidade** (eventos raros); (2) **Cobertura** (casos adversariais/classes raras — **TrueTeacher** gerou resumos inconsistentes; **Anthropic** Perez et al. 2022 sintetizou avaliações para **154 comportamentos**); (3) **Qualidade** (uso de APIs, matemática avançada, notas de preferência mais consistentes); (4) **Privacidade** (prontuários/sinistros sintéticos); (5) **Destilação de Modelos**.

**Síntese Tradicional (Regras/Templates, Perturbação, Simulação; Tabela 8-2):** (1) **Templates e geração procedural**: transações de cartão, gramáticas matemáticas (**AlphaGeometry** da DeepMind treinou com **100M** exemplos sintéticos). (2) **Transformações e trocas contra viés (Tabela 8-2)**: cortes/rotações do AlexNet; trocas contrafactuais de gênero/nomes (`She's a fantastic nurse` → `He's a fantastic nurse` / `She's a fantastic doctor`; `Mr. Alex Wang` → `Ms. Alexa Wang`; `Emily` → `Mohammed`); **Snap (2022)** sintetizou variações de pele/corpo/expressões. (3) **Perturbação**: *One Pixel Attack* enganou **67,97%** do CIFAR-10 e **16,04%** do ImageNet alterando 1 pixel; treinar com ruído (**ImageNet-C/P** 15 corrupções; **BERT** trocando **1,5%** dos tokens) aumenta robustez. (4) **Simulação**: **CARLA**, **SimulationCity**, robótica, desafio **Sim2Real** e simulação de sequências de ferramentas.

**Síntese por IA e Pipelines de Referência (Figura 8-5):** Abrange **simulação de APIs** (**StableToolBench**), **self-play** (bot Dota 2 da OpenAI jogando **180 anos/dia**, AlphaGo, negociação agente-cliente), **paráfrase** (**MetaMath** expandiu 15K para **~400K**), **tradução + back-translation** (idiomas com poucos recursos como quéchua/lao e código↔documentação no Llama 3), **síntese muito mais comum em pós-treino do que em pré-treino (p. 388)** — pois o pré-treino busca ensinar conhecimento factual novo difícil de sintetizar com precisão (além de exceções como o **Cosmopedia** de 25B tokens), enquanto o pós-treino apenas formata/alinha conhecimento existente e tem anotação manual muito mais cara e **juiz com ordem invertida** (NVIDIA 2024 exige consenso nas duas ordens contra viés de posição). **Síntese de instruções:** (a) **UltraChat** (30 tópicos × 30–50 subtópicos); (b) **Self-Instruct / Alpaca (Figura 8-5)** (175 sementes → **52.000** pares); (c) **Instrução Reversa** (sintetizar prompts a partir de textos longos humanos para evitar alucinação e permitir bootstrapping); (d) **Contexto longo sintético** (QA de trechos <8K emparelhado ao doc completo de 128K); (e) **Pipeline de 2,7M pares de código do Llama 3.1**: problemas → soluções CoT → testes unitários por IA → autocorreção via linter/testes (**~20%** corrigiram erros!) → tradução filtrada por testes → explicações filtradas por back-translation.

**Verificação, Quatro Limites dos Dados Sintéticos e Destilação:** Verifica-se via **execução funcional**, **verificadores de IA** (juízes 1–5, detectores de alucinação/real-vs-sintético/outliers) e **heurísticas Self-Instruct**. **Quatro limites críticos:** (1) **Controle de qualidade**; (2) **Imitação superficial** (Gudibande et al. 2023 — aluno copia estilo do professor mas alucina raciocínio); (3) **Colapso de Modelo** (Shumailov et al. 2023 / *Nature* 2024 — treino recursivo em dados sintéticos apaga caudas raras; **Gerstgrasser et al. 2024** mostram que misturar com dados reais evita colapso; **Nemotron-4 340B** usou **98%** sintéticos em 1 iteração; **Taori & Hashimoto 2023** mostram amplificação de viés); (4) **Linhagem obscura** (risco de copyright ou contaminação de benchmark herdado). **Destilação (Hinton et al., 2015):** **DistilBERT** (`-40%` tamanho, `97%` compreensão, `60%` mais rápido), **Alpaca** (`4%` do `text-davinci-003`), **BuzzFeed** (`-80%` custo com LoRA Flan-T5 — sempre cheque licenças proibindo destilação!). Com verificação rigorosa, um aluno pode até superar o professor (**Nemotron-4-340B** treinado com dados do **Mixtral-8x7B**).

### Princípio: Sintetize o Que Pode Verificar Programaticamente, Misture com Dados Reais Contra Colapso e Audite a Linhagem do Gerador
- **Regra:** Acompanhe todo pipeline de síntese com verificação automatizada (testes, parsers, back-translation ou juízes com ordem invertida), misture dados reais para evitar colapso e audite licença e contaminação do modelo professor.
- **Por que vale:** Dados sintéticos sem verificação amplificam vieses, geram imitação superficial e contaminação oculta, enquanto pipelines verificados por execução (como os 2,7M pares do Llama 3.1) escalam sinal de alta qualidade com segurança.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define aumento vs. síntese, 5 motivações (TrueTeacher, Anthropic 154 comportamentos), AlphaGeometry 100M, trocas contrafactuais (Tabela 8-2), One Pixel Attack (67,97% / 16,04%), ImageNet-C/P, BERT 1,5%, Snap 2022 e CARLA/Sim2Real (pp. 380–386).
- Detalha StableToolBench, Dota 2 (180 anos/dia), MetaMath (15K->400K), back-translation, Cosmopedia 25B, juiz NVIDIA com ordem invertida, UltraChat, Alpaca 175->52K (Figura 8-5), Instrução Reversa, contexto longo e pipeline de 2,7M código do Llama 3.1 (20% autocorrigidos) (pp. 386–391).
- Cobre verificação (4 heurísticas Self-Instruct), 4 limites (imitação superficial Gudibande, colapso Shumailov vs. mistura real Gerstgrasser, Nemotron-4 98%, amplificação de viés, linhagem obscura) e Destilação (DistilBERT, Alpaca 4%, BuzzFeed -80%, Nemotron-4 > Mixtral) (pp. 391–396).

**Inferência:**
- Ao gerar exemplos de saída longa (relatórios, redações, documentação), prefira Instrução Reversa à síntese direta para reduzir drasticamente alucinações.

*O portão de verificação abaixo combina o loop de autocorreção por execução do Llama 3.1 (p. 391) com o julgamento em ordem dupla da NVIDIA (p. 388).*

### Exemplo Prático (Criado): Síntese Verificada por Execução e Filtragem de Preferência com Ordem Invertida
- **Cenário:** Gerar 20.000 pares SFT de código/raciocínio e triplas de preferência sem imitação superficial, viés de posição ou colapso de modelo.
- **Implementação:** Gere problemas -> soluções CoT -> testes unitários -> rode parser/linter/testes; devolva erros para autocorreção (~20% recuperados como no Llama 3.1) e descarte falhas. Para preferências, julgue (A, B) E (B, A) mantendo apenas consenso unânime (NVIDIA 2024). Misture dados humanos reais (Gerstgrasser et al.) contra colapso.

```text
def verify_preference(prompt, a, b, judge):
    w1 = judge(prompt, first=a, second=b)
    w2 = judge(prompt, first=b, second=a)
    return w1 if w1 == w2 else None  # cancels first-position bias!
```

- **Resultado:** Produz dados de treino verificáveis e resistentes a viés em escala muito maior que anotação manual pura, protegidos contra colapso.

### Como Aplicar
1. Confirme que a licença do modelo gerador permite treino sintético/destilação antes de gerar tokens.
2. Prefira domínios verificáveis (parsers, testes, back-translation) ou Instrução Reversa sobre textos humanos longos.
3. Misture dados reais humanos, inverta ordem nos juízes de preferência e aplique filtros heurísticos do Self-Instruct.
- **Onde usar:** Escala de datasets de código/matemática/ferramentas, registros sintéticos em saúde/finanças, balanceamento contrafactual de viés e destilação para reduzir custos.
- **Quando NÃO usar:** Não destile saídas de um modelo proprietário cujos Termos de Uso proíbam treinar outros modelos. Não treine gerações sucessivas exclusivamente sobre dados sintéticos sem mesclar com dados reais.
- **Verificação:** Verifique os termos de licença do modelo gerador antes de iniciar qualquer síntese ou destilação. Meça a taxa de aprovação dos filtros e inspecione manualmente 50 exemplos sintéticos buscando imitação superficial ou raciocínio alucinado.

### Trade-Offs e Erros Comuns
- **Síntese direta vs. Instrução Reversa para tarefas de saída longa?** A síntese direta alucina mais quanto maior a resposta; a Instrução Reversa parte de textos humanos longos e sintetiza prompts curtos, cortando alucinações e preservando riqueza.
- [Erro comum] Aceitar julgamentos de preferência por IA em passada única sem inverter a ordem para cancelar viés de primeira posição.
- [Erro comum] Avaliar um modelo destilado em benchmarks possivelmente memorizados pelo modelo professor (contaminação silenciosa).

### Links
- [extends] **ai-engineering/finetuning**: Fornece o maquinário de síntese e destilação (Alpaca, BuzzFeed -80% custo, Nemotron-4) por trás do Caminho de Destilação do Cap. 7.

- **Termos de busca:** data augmentation data synthesis TrueTeacher Anthropic 154 behaviors AlphaGeometry 100M Table 8-2 One Pixel Attack 67.97% ImageNet-C BERT 1.5% Snap CARLA Sim2Real StableToolBench self-play Dota 2 180 years MetaMath back-translation Cosmopedia UltraChat Self-Instruct Alpaca 52000 Figure 8-5 reverse instruction Llama 3.1 2.7M 20% self-corrected Gudibande superficial imitation model collapse Shumailov Gerstgrasser Nemotron-4 98% obscure lineage distillation DistilBERT BuzzFeed 80%

---

## §8.3 · Pipeline de Processamento de Dados: Inspeção, Deduplicação, Limpeza/Filtragem e Formatação Exata (pp. 396–404)

> **Ideia simples:** Dados brutos precisam passar por quatro estágios disciplinados — ordenados para poupar computação, validados em amostras pequenas e NUNCA sobrescritos no local: (1) Inspecionar distribuições e olhar exemplos brutos por 15 minutos; (2) Deduplicar com rigor (repetir 0,1% dos dados 100x derruba um modelo de 800M ao nível de 400M!); (3) Limpar HTML/PII/toxicidade e filtrar linhas ruins ou de fadiga de anotador; (4) Formatar no template exato do modelo garantindo paridade absoluta entre treino e inferência.

**Três Regras de Ouro da Pipeline:** Como o processamento leva horas ou dias: (1) **Ordene etapas para economizar computação** (deduplique antes de limpar se limpeza for mais lenta, ou filtre qualidade antes de deduplicar se deduplicação for mais lenta); (2) **Faça sempre execuções piloto** antes de rodar no dataset inteiro; (3) **Nunca altere dados no local (in-place)** — preserve cópia imutável original contra bugs e para reúso.

**Etapa 1 — Inspecionar Dados (Figuras 8-6 e 8-7):** Analise origem, distribuições de tokens, comprimentos, tópicos, idiomas e concordância entre anotadores. **Peng et al. (2023, Figuras 8-6 e 8-7)** compararam GPT-4 vs. GPT-3 via **pares `(verbo, objeto direto)`** (`5.229` vs. `6.133` únicos) e **histograma logarítmico de comprimento de saída** (mostrando respostas mais longas e variadas do GPT-4). Nada substitui a **inspeção manual**: olhar dados brutos por **15 minutos** poupa horas — citando **Greg Brockman (OpenAI)**: *'Inspeção manual de dados tem provavelmente a maior relação valor/prestígio de qualquer atividade em ML.'*

**Etapa 2 — Deduplicar Dados (Tabela 8-3):** Duplicatas distorcem distribuições (na **Tabela 8-3**, triplicar `{item: pencil, color: red} -> $20` induz o modelo a achar itens vermelhos caros) e vazam exemplos entre treino e teste. Prova empírica da **Anthropic (Hernandez et al., 2022)**: repetir apenas **`0,1%` dos dados `100` vezes** degradou um modelo **800M** ao desempenho de um modelo **400M**, mesmo com **90%** dos tokens ainda únicos! Opere em nível de documento, intra-documento ou entre documentos via: (1) **Comparação par a par** (exata, n-grama, fuzzy, semântica); (2) **Hashing** (**MinHash**, **Bloom filter** — `datasketch`, `lazyNLP`); (3) **Redução de dimensionalidade + busca vetorial**. Bibliotecas: `dupeGuru`, `Dedupe`, `datasketch`, `TextDistance`, `TheFuzz`, `deduplicate-text-datasets`, `lazyNLP`.

**Etapas 3 e 4 — Limpar/Filtrar e Formatar (Tabela 8-4):** A **Databricks** elevou a acurácia em **`+20%`** e reduziu tokens de entrada em **`-60%`** apenas removendo tokens excedentes de Markdown e HTML! Remova PII/copyright/toxicidade e campos proibidos (`CEP`, `nome`, `gênero`). Atenção a heurísticas sutis: **Kern et al. (2024)** revelaram que anotações feitas na **segunda metade de uma sessão** têm qualidade inferior por fadiga/tédio do anotador! Sob restrição de compute, use **active learning**, **importance sampling** ou **data pruning** (Sorscher et al., 2022). Na **formatação**, respeite o **chat template** exato do modelo (Cap. 5) e simplifique prompts few-shot em pares enxutos (**Tabela 8-4**: `burger -->` / `edible`). **Regra crítica de paridade treino/produção:** se treinou com `'burger -->'`, enviar `'burger'`, `'Item: burger -->'` ou até `'burger --> '` (espaço extra no fim!) causa erros silenciosos!

### Princípio: Inspecione Manualmente por 15 Minutos, Deduplique Antes do Split, Remova Ruído de Formatação e Trave Paridade Exata de Prompt
- **Regra:** Nunca altere dados brutos in-place; deduplique (MinHash/Bloom/semântica) ANTES do split treino/validação/teste, remova HTML/PII/anotações de fadiga e valide paridade byte a byte de chat template e delimitadores entre treino e inferência.
- **Por que vale:** 0,1% repetido 100x reduz à metade a escala efetiva (800M→400M), Markdown/HTML sobrando custa 20% de acurácia e 60% de tokens, e um único espaço no final quebra o formato aprendido.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Lista 3 dicas de pipeline (ordem por compute, testes piloto, nunca editar in-place), cita Peng et al. (2023, Figuras 8-6 e 8-7), regra dos 15 minutos e citação de Greg Brockman (pp. 397–399).
- Apresenta tabela de viés por duplicatas (Tabela 8-3), estudo da Anthropic (0,1% × 100 -> 800M cai para 400M), 3 granularidades, 3 métodos (par-a-par, MinHash/Bloom, redução de dimensionalidade) e 7 bibliotecas incluindo lazyNLP (pp. 399–400).
- Cita limpeza HTML/Markdown da Databricks (+20% acurácia, -60% tokens), fadiga na segunda metade da sessão (Kern et al. 2024), data pruning (Sorscher et al. 2022), tabela de classificação de alimentos (Tabela 8-4) e bugs de espaço extra no delimitador (pp. 401–403).

**Inferência:**
- Compartilhe uma única função versionada de formatação entre o gerador de dataset de treino e o serviço de inferência em produção para impossibilitar divergência de espaços ou prefixos.

*O pipeline imutável e o teste de paridade abaixo codificam as regras de processamento, o achado de deduplicação da Anthropic e a armadilha do espaço extra (pp. 397–403).*

### Exemplo Prático (Criado): Deduplicação Sem Vazamento e Teste de Paridade de Chat Template Treino/Produção
- **Cenário:** Um dataset raspado de 200K avaliações tem tags HTML, 12% de duplicatas aproximadas e um espaço extra adicionado pelo wrapper de API em produção.
- **Implementação:** Mantenha arquivo bruto somente-leitura -> remova HTML/Markdown e PII -> deduplique via MinHash ANTES do split treino/teste -> inspecione 50 linhas manualmente (regra dos 15 min) -> passe gerador SFT e servidor de inferência pela mesma função `format_prompt()` testada contra espaços extras.

```text
def format_food_prompt(item: str) -> str:
    return f'{item.strip()} -->'  # shared by BOTH SFT dataset builder & prod inference!
assert format_food_prompt('burger') == 'burger -->'
assert not format_food_prompt('burger').endswith(' ')
```

- **Resultado:** Elimina vazamento treino/teste, sobe acurácia em +20% cortando 60% dos tokens e impede falhas silenciosas de formato em produção.

### Como Aplicar
1. Preserve dados brutos imutáveis, ordene etapas pelo menor custo computacional e teste scripts em fatias pequenas.
2. Plote distribuições (comprimentos, verbos-substantivos, notas por anotador) E inspecione linhas manualmente por 15 minutos.
3. Deduplique (MinHash/Bloom/semântica) ANTES do split, limpe HTML/PII/fadiga e compartilhe um formatador único de chat template entre treino e produção.
- **Onde usar:** Todo corpus bruto, raspado, anotado ou sintético antes de pré-treino, SFT ou finetuning de preferência.
- **Quando NÃO usar:** Não remova tags HTML ou Markdown se a tarefa-alvo for justamente gerar ou analisar HTML/Markdown. Não execute deduplicação fuzzy par-a-par O(N^2) em milhões de registros quando MinHash/Bloom escalam linearmente.
- **Verificação:** Calcule sobreposição exata e aproximada entre treino e validação/teste — deve ser 0%. Rode teste unitário garantindo que o prompt tokenizado na inferência seja idêntico byte a byte ao formato de treino.

### Trade-Offs e Erros Comuns
- **Deduplicação semântica par-a-par vs. MinHash / Bloom filter?** Comparação par-a-par pega paráfrases sutis mas explode em O(N^2); MinHash e Bloom filters escalam linearmente para milhões de documentos usando buckets.
- [Erro comum] Fazer split treino/teste ANTES de deduplicar — vazando duplicatas para o conjunto de teste e inflando artificialmente os evals.
- [Erro comum] Enviar um espaço extra (`'burger --> '`) ou prefixo (`'Item: burger -->'`) na inferência quando o treino usou `'burger -->'`.

### Links
- [extends] **ai-engineering/prompt-engineering**: Conecta-se diretamente aos chat templates e tokens especiais do Capítulo 5 que devem ser idênticos entre SFT e inferência.

- **Termos de busca:** data processing inspect data Figure 8-6 Figure 8-7 Peng 2023 verb noun response length 15 minutes Greg Brockman deduplicate Table 8-3 Anthropic 0.1% 100 times 800M 400M Hernandez 2022 MinHash Bloom filter lazyNLP datasketch clean filter Databricks HTML 20% 60% Kern 2024 annotator fatigue data pruning Sorscher format data chat template Table 8-4 trailing space

---

## Todas as 7 Figuras Inspecionadas (Redesenhos Originais)

### Figure 8-1 (p. 372, PDF 396) — Qualidade + Diversidade Supera Cada Uma Isoladamente (Zhou et al., 2023)
- **O que mostra:** Modelo 7B ajustado com 2.000 exemplos: Stack Exchange Filtrado (3,83) supera wikiHow (3,49) e Stack Exchange Sem Filtro (3,33).
- **Como ler:** Compare as alturas e barras de erro vermelhas dos três datasets de 2.000 exemplos da esquerda para a direita.
- **Insight:** Nem qualidade isolada (3,49) nem diversidade isolada (3,33) igualam qualidade + diversidade juntas (3,83).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-1.svg

```text
wikiHow(Qual,LowDiv): 3.49 | Unfiltered SE(LowQual,Div): 3.33 | Filtered SE(Qual+Div): 3.83 [WINNER]
```

### Figure 8-2 (p. 374, PDF 398) — Força do Modelo Base vs. Tamanho do Dataset no SNLI
- **O que mostra:** Com 100 exemplos (16 épocas), bases avançadas vencem com folga (88% vs. 57%); com 550K exemplos (1 época), todos os cinco convergem (~89–93%).
- **Como ler:** Compare a abertura com 100 exemplos (57%–88%) contra a convergência com 550K exemplos (~89%–93%).
- **Insight:** Poucos dados recompensam PEFT em bases fortes; grandes volumes permitem que modelos menores igualem modelos topo de linha.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-2.svg

```text
100 ex: ada 57% -> text-davinci-002 88%  |  550K ex: ada 89% .. text-davinci-002 93% (all converge)
```

### Figure 8-3 (p. 376, PDF 400) — Curva de Ganho de Desempenho vs. Tamanho do Dataset (Retornos Decrescentes)
- **O que mostra:** Ajustar em subconjuntos de 25%, 50% e 100% revela se você está na inclinação de alto ganho ou já no platô.
- **Como ler:** Observe a inclinação nas fatias de 25%, 50% e 100% para diferenciar a zona de alto retorno do platô.
- **Insight:** Retornos decrescentes fazem dobrar o dataset render muito no início e quase nada após o joelho da curva.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-3.svg

```text
Perf vs Examples: [Steep ROI (+10 pts/1K)] ---> [Knee] ---> [Plateau (+0.5 pts/doubling)]
```

### Figure 8-4 (p. 377, PDF 401) — Escala de Diversidade de Tarefas em Tarefas Retidas (Flan-PaLM, Chung et al., 2022)
- **O que mostra:** Nos modelos 8B, 62B e 540B, o desempenho sobe forte de 9 a 282 tarefas e segue crescendo gradualmente até 1.836.
- **Como ler:** Acompanhe as três curvas (8B, 62B, 540B) ao longo de 0, 9, 89, 282, 682 e 1.836 tarefas.
- **Insight:** Diversidade de tarefas gera fortes ganhos em tarefas inéditas até 282 tarefas em todas as escalas, seguindo até 1.836.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-4.svg

```text
Tasks 0->9->89->282->1836: 540B(49->58.6%), 62B(29->39.2%), 8B(7->22%) — steep knee at 282
```

### Figure 8-5 (p. 389, PDF 413) — Síntese de Instruções no Alpaca: Tarefa Semente para Tarefa Gerada
- **O que mostra:** 175 sementes humanas do Self-Instruct guiaram o text-davinci-003 para sintetizar 52.000 pares e destilar o Llama-7B (Alpaca).
- **Como ler:** Leia a tarefa semente humana à esquerda -> gerador GPT-3 ao centro -> tarefa sintética do Alpaca à direita.
- **Insight:** Um pequeno conjunto de 175 sementes humanas diversas pode gerar 52.000 pares de instrução via Self-Instruct.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-5.svg

```text
175 Self-Instruct Seeds -> text-davinci-003 -> 52,000 Alpaca (Instruction, Output) Pairs
```

### Figure 8-6 (p. 398, PDF 422) — Inspeção de Dados: Principais Pares (Verbo, Objeto Direto) (Peng et al., 2023)
- **O que mostra:** Comparar frequências verbo-substantivo entre GPT-4 (5.229 únicos) e GPT-3 (6.133 únicos) diagnostica riqueza lexical em dados e modelos.
- **Como ler:** Compare barras âmbar (GPT-4) vs. azuis (GPT-3) nos pares verbo-substantivo e os totais únicos à direita.
- **Insight:** Inspeção lexical quantitativa revela verbosidade, repetição e assinaturas de estilo em datasets e modelos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-6.svg

```text
Top Verb-Noun Pairs: (have,impact), (follow,step)... | Unique Pairs: GPT-4=5,229 vs GPT-3=6,133
```

### Figure 8-7 (p. 398, PDF 422) — Distribuição de Comprimento de Resposta: GPT-4 vs. GPT-3 (Peng et al., 2023)
- **O que mostra:** Histograma logarítmico de comprimento expondo respostas mais longas do GPT-4 e demonstrando como gráficos revelam outliers.
- **Como ler:** Compare barras âmbar (GPT-4) vs. azuis (GPT-3) em escala logarítmica de 0 a 500 tokens de saída.
- **Insight:** Plotar histogramas de comprimento expõe imediatamente diferenças de verbosidade, truncamentos e outliers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-7.svg

```text
Log Freq vs Output Tokens (0..500): GPT-4 sustains long tail to 450 tok; GPT-3 drops sharply >150 tok
```
