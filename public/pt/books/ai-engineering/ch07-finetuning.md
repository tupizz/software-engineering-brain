# AIE Capítulo 7: Finetuning

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 307–362 (PDF 331–386)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch07-finetuning
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 34/44 extracted

> **Resumo direto:** O finetuning adapta um foundation model atualizando parte ou todos os seus pesos — complementando, e não substituindo, prompting e RAG. Como o RAG resolve falhas de informação/atualidade ('RAG é para fatos') enquanto o finetuning resolve falhas comportamentais, de estilo ou sintaxe/DSL ('finetuning é para forma'), equipes devem esgotar prompting sistemático e RAG simples (BM25) antes de assumir custos de dados, engenharia de ML e hospedagem. O finetuning completo esbarra em severos gargalos de memória de GPU (pesos + ativações + gradientes + estados do otimizador Adam = 56 GB+ já em um modelo 7B FP16 antes das ativações), motivando duas famílias de técnicas: quantização/precisão reduzida (BF16/FP16/INT8/NF4/BitNet b1.58, AMP, QAT) e PEFT — dominado por >10x pelo LoRA (W' = W + (α/r)AB), que não adiciona latência quando mesclado, reduz armazenamento multi-tenant em 98,6% no multi-LoRA e, combinado a NF4 4 bits + otimizadores paginados no QLoRA, ajusta modelos de 65B em uma única GPU de 48 GB. A fusão de modelos (média linear, aritmética de tarefas, SLERP, poda TIES/DARE, empilhamento de camadas / upcycling MoE / escalonamento em profundidade SOLAR) cria modelos multitarefa sem esquecimento catastrófico nem GPUs.

## §7.1 · Visão Geral do Finetuning: Transfer Learning e as Quatro Famílias de Pós-Treinamento (pp. 307–311)

> **Ideia simples:** Finetuning é transfer learning baseado em pesos: em vez de treinar um modelo especializado do zero com milhões de exemplos, você parte de um foundation model pré- ou pós-treinado e desbloqueia ou direciona capacidades com centenas a milhares de exemplos em quatro modalidades — pré-treinamento contínuo, finetuning supervisionado/infilling, finetuning de preferência e extensão de contexto longo.

**Transfer Learning e Eficiência Amostral:** Introduzido por **Bozinovski & Fulgosi (1976)**, o **transfer learning** reutiliza conhecimento de tarefas abundantes em dados para acelerar tarefas com poucos dados — marco clássico no sistema multilíngue do **Google (Johnson et al., 2016)**, que traduziu português→espanhol em zero-shot transferindo PT–EN e EN–ES. Isso eleva radicalmente a **eficiência amostral**: QA jurídico do zero exige milhões de exemplos, enquanto finetuning pode precisar de poucas centenas. O artigo **InstructGPT (OpenAI, 2022)** vê o finetuning como *desbloquear capacidades já presentes no modelo base* difíceis de acessar só por prompts. Diferencie finetuning de pesos da **transferência baseada em features** (extrair embeddings congelados, como backbones ImageNet ou adicionar uma cabeça classificadora sobre um LLM).

**Quatro Formas de Finetuning:** Como qualquer treino pós-pré-treinamento é finetuning, há quatro famílias: (1) **Pré-treinamento contínuo (auto-supervisionado)** em textos não rotulados baratos do domínio (ex.: corpus jurídico ou livros em vietnamita); (2) **Finetuning Supervisionado (SFT / Instruction FT)** em pares `(instrução, resposta)` abertos ou fechados, incluindo **infilling finetuning** (preencher lacunas para edição de texto e depuração de código, mesmo em modelos autorregressivos); (3) **Finetuning de Preferência** com RL/DPO em triplas `(instrução, resposta vencedora, resposta perdedora)`; (4) **Finetuning de Contexto Longo**, ajustando embeddings posicionais (mais difícil e sujeito a degradar sequências curtas).

**Estudo de Caso — Pipeline Code Llama (Rozière et al., 2024, Figura 7-1):** A partir dos modelos **Llama 2 (7B, 13B, 34B)**, a Meta treinou **500B tokens** de código/infilling (infilling em 7B e 13B) e ramificou em: (a) **extensão de contexto longo (20B tokens)** ampliando de **4.096 → 16.384 tokens** para gerar o **Code Llama**, seguido por **5B tokens** de SFT de instrução para o **Code Llama-Instruct**; e (b) **100B tokens** de Python + **20B tokens** de contexto longo para o **Code Llama-Python**. Em aplicações, quase sempre vale partir de um modelo já pós-treinado próximo ao domínio.

### Princípio: Parta do Checkpoint Pós-Treinado Mais Próximo da Tarefa e Escolha a Modalidade Certa para a Lacuna
- **Regra:** Use pré-treinamento contínuo só para lacunas massivas de domínio/idioma, SFT/infilling para instruções e formato, preferência para tom/segurança e evite extensão própria de contexto longo quando houver modelos base com contexto nativo.
- **Por que vale:** O finetuning desbloqueia conhecimento latente; partir de um modelo mais alinhado reduz drasticamente a necessidade de dados e evita regressões como perda em contextos curtos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Traça transfer learning a Bozinovski & Fulgosi (1976) e à tradução multilíngue PT->ES zero-shot do Google (Johnson et al., 2016), cita InstructGPT (2022) e contrasta finetuning de pesos com transferência baseada em features (ImageNet) (pp. 308–309).
- Distingue pré-treinamento contínuo, SFT (incluindo infilling em bases autorregressivas), finetuning de preferência e contexto longo (ajuste de embeddings posicionais e risco de degradação em sequências curtas) (pp. 309–310).
- Detalha as etapas de tokens do Code Llama a partir do Llama 2 (7B/13B/34B): 500B código+infilling, 100B Python, 20B contexto longo (4.096->16.384) e 5B SFT de instrução (Figura 7-1, pp. 310–311).

**Inferência:**
- Escolher um checkpoint base já especializado e ajustado para instruções multiplica a eficiência amostral antes mesmo de anotar o primeiro exemplo proprietário.

*O seletor de estágio abaixo traduz o pipeline do Code Llama (Figura 7-1) em um fluxo prático de escolha de modelo base e etapa.*

### Exemplo Prático (Criado): Escolhendo o Checkpoint Base e Estágio de Finetuning Certos (Padrão Code Llama)
- **Cenário:** Uma equipe de dev-tools quer um assistente de autocompletar + revisão de código com arquivos de 16K tokens em uma linguagem JVM de nicho.
- **Implementação:** Parta de um modelo de código já com contexto longo e instruction-tuned (evitando cirurgia em embeddings posicionais), rode pré-treino contínuo nos repositórios internos só se faltar fluência sintática, e aplique infilling SFT + instruction SFT em revisões curadas.

```text
Base(16K Code-Instruct) -> [If missing language: Continued Pre-Training (unlabeled code)] -> Infilling SFT (fill-in-the-middle) -> Instruction SFT (review pairs) -> Eval (short + long context)
```

- **Resultado:** Reduz o dataset anotado de milhões para poucos milhares de exemplos evitando regressões em sequências curtas.

### Como Aplicar
1. Escolha o checkpoint pós-treinado mais próximo do seu domínio e janela de contexto.
2. Selecione o estágio mínimo: pré-treino contínuo -> SFT/infilling -> preferência.
3. Valide benchmarks da tarefa-alvo e de sequências curtas após qualquer extensão de contexto.
- **Onde usar:** Assistentes de código, editores com infilling, resumo em idiomas menos comuns e classificadores corporativos.
- **Quando NÃO usar:** Não faça pré-treinamento contínuo se um modelo pós-treinado open-weight já domina seu idioma e domínio. Não tente finetuning caseiro de contexto longo sem bateria de testes de regressão em sequências curtas.
- **Verificação:** Verifique se já existe checkpoint pós-treinado compatível com sua janela de contexto e domínio antes de planejar treino multiestágio. Ao aplicar finetuning de contexto longo, rode benchmarks de regressão em sequências curtas.

### Trade-Offs e Erros Comuns
- **Finetuning de pesos vs. transferência baseada em features (embeddings congelados + cabeça)?** Transferência por features é barata para classificação/recuperação pura, enquanto finetuning de pesos é indispensável para geração aberta, infilling ou aderência a instruções.
- [Erro comum] Confundir transferência baseada em features (embeddings congelados + classificador) com finetuning de pesos.
- [Erro comum] Assumir que modelos pré-treinados autorregressivos não podem passar por infilling finetuning.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Apoia-se no pré-treino Transformer e codificações posicionais do DLWP3 Cap. 15 para explicar pós-treinamento e contexto longo.

- **Termos de busca:** transfer learning Bozinovski Fulgosi 1976 Google multilingual translation Johnson 2016 sample efficiency InstructGPT feature-based transfer continued pre-training SFT infilling finetuning preference finetuning long-context finetuning Code Llama Figure 7-1 4096 16384

---

## §7.2 · Quando Fazer Finetuning vs. Prompting vs. RAG: Fatos vs. Forma e o Fluxo de Adaptação em 5 Passos (pp. 311–319)

> **Ideia simples:** Finetuning é para forma (comportamento, tom, dialetos SQL raros, DSLs proprietárias, mitigação de viés, destilação para modelos pequenos e rápidos); RAG é para fatos (conhecimento privado ou atualizado). Como modelos generalistas superam rapidamente modelos customizados caríssimos (GPT-4 venceu o BloombergGPT de US$ 1,3M–2,6M em zero-shot) e o finetuning pode degradar outras tarefas, comece sempre por prompting sistemático e RAG simples com BM25.

**Motivos Legítimos para Finetuning:** (1) **Qualidade em tarefas específicas e formatos/dialetos raros** (dialetos SQL incomuns, consultas de clientes, JSON/YAML estrito, DSLs/parsing semântico); (2) **Mitigação de viés** (Wang & Russakovsky 2023; Garimella et al. 2022 reduziram vieses de gênero e raça em modelos BERT ajustando em textos escritos por mulheres e autores africanos); (3) **Destilação para modelos pequenos e rápidos** — o **Grammarly** ajustou o **Flan-T5** com apenas **82.000 pares `(instrução, saída)`** superando uma variante do GPT-3 em edição sendo **60x menor**; (4) **Superar o limite de exemplos da janela de contexto (Figura 7-2)**: o prompt caching reduziu a vantagem de economia de tokens, mas prompts ainda têm teto de contexto enquanto o finetuning aceita exemplos ilimitados.

**Motivos para NÃO Fazer Finetuning e o Alerta BloombergGPT:** (1) **Degradação em outras tarefas** (*alignment tax*, Bai et al. 2020): ajustar um modelo de e-commerce só em `alterar pedidos` pode estragar `recomendações` e `feedback geral`; (2) **Alto custo contínuo**: anotação especializada, talento de ML, infraestrutura de inferência (Cap. 9) e obsolescência diante de novos modelos base; (3) **Prompting malfeito disfarçado de necessidade de finetuning** (instruções vagas, métricas ruins ou desejo do time de aprender a técnica); (4) **Caso BloombergGPT vs. GPT-4 (Tabela 7-1)**: em março/2023, o BloombergGPT (50B) consumiu **1,3 milhão de horas de GPU A100 (~US$ 1,3M–2,6M só de computação)**, mas no mesmo mês o **GPT-4-0314 (zero-shot)** o superou amplamente (**FiQA F1 ponderado: `87,15` vs. `75,07`**; **ConvFinQA: `76,48` vs. `43,41`**).

**Finetuning vs. RAG — 'Finetuning é para Forma, RAG é para Fatos' (Tabela 7-2 e Figura 7-3):** Falhas de **informação** (dados privados ou eventos pós-corte como o 11º álbum da Taylor Swift) pedem **RAG**. Em **Ovadia et al. (2024, Tabela 7-2)** sobre eventos atuais, **Base + RAG venceu todas as variantes de finetuning — inclusive Finetuned + RAG** nos três modelos 7B (`Mistral-7B`: `0,875` vs. `0,830`; `Llama 2-7B`: `0,585` vs. `0,520`; `Orca 2-7B`: `0,876` vs. `0,826`). No MMLU, combinar RAG + finetuning melhorou sobre RAG puro só em **43%** dos casos (não melhorou em **57%**). Já falhas **comportamentais** (especificação técnica sem o detalhamento desejado, HTML inválido, DSL rara) pedem **finetuning** (Llama 3.1: *'pós-treinamento deve alinhar o modelo a saber o que sabe, não injetar conhecimento'*). Dados ruins no finetuning *aumentam* alucinações.

**Fluxo de Adaptação em 5 Passos (Figura 7-3, inspirado na OpenAI 2023):** Construa a pipeline de avaliação primeiro (Cap. 4), depois siga: **(1)** Prompting sistemático e versionado; **(2)** Adicionar **1 a 50** exemplos few-shot; **(3)** Se faltar informação, começar com **RAG lexical simples (BM25)**; **(4a)** Persistindo erro factual, avançar para RAG híbrido/vetorial (complexidade na *inferência*); **(4b)** Persistindo erro de forma/comportamento/segurança, fazer finetuning (complexidade no *desenvolvimento*, inferência inalterada); **(5)** Combinar RAG + finetuning apenas se os evals comprovarem ganho.

### Princípio: RAG é para Fatos, Finetuning é para Forma — Esgote Prompting e BM25 Primeiro
- **Regra:** Diagnostique se a falha é factual/de atualidade (resolva com BM25 -> RAG híbrido) ou de estilo/formato/destilação (resolva com finetuning), e nunca faça finetuning antes de ter experimentos sistemáticos de prompt e pipeline de avaliação.
- **Por que vale:** Evidências empíricas (BloombergGPT vs. GPT-4; Ovadia et al. 2024) mostram que finetuning é ruim para injetar fatos voláteis, tem manutenção cara e pode degradar tarefas não incluídas nos dados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cita Flan-T5 do Grammarly (60x menor que variante GPT-3 com 82.000 exemplos), mitigação de viés (Garimella et al. 2022) e impacto do prompt caching sobre a Figura 7-2 (pp. 312, 315–316).
- Apresenta BloombergGPT (US$ 1,3M–2,6M, 1,3M horas A100) vs. GPT-4-0314 na Tabela 7-1, e Ovadia et al. (2024) na Tabela 7-2 além da divisão 43% vs. 57% no MMLU (pp. 314–318).
- Formula 'finetuning é para forma, RAG é para fatos', cita princípio do Llama 3.1 e detalha o fluxo de adaptação em 5 passos (Figura 7-3, pp. 317–319).

**Inferência:**
- Defina previamente na política de manutenção qual margem de ganho de um novo modelo base justifica abandonar o modelo finetuned.

*A triagem abaixo operacionaliza o critério 'RAG é para fatos, finetuning é para forma' da Figura 7-3.*

### Exemplo Prático (Criado): Matriz de Triagem: Prompting vs. RAG BM25 vs. Finetuning (Fatos vs. Forma)
- **Cenário:** Um chatbot corporativo alucina preços atuais E falha ao gerar esquemas YAML proprietários válidos.
- **Implementação:** Resolva via fluxo de 5 passos: (1) refine prompt + 10 exemplos YAML; (2) adicione RAG BM25 sobre tabelas de preços vivas (resolvendo falhas factuais primeiro, como em Ovadia et al.); (3) faça finetuning APENAS se falhas de sintaxe YAML persistirem após saída estruturada e prompting.

```text
Step 1: Prompt + Eval Pipeline -> Step 2: 1-50 Few-Shot -> Step 3: BM25 RAG (Facts) -> Step 4a: Hybrid RAG | Step 4b: Finetune (Form/DSL) -> Step 5: Combine ONLY if Eval(FT+RAG) > Eval(Base+RAG)
```

- **Resultado:** Resolve erros factuais rapidamente sem overhead de treino e evita a armadilha dos 57% do MMLU onde FT+RAG não supera Base+RAG.

### Como Aplicar
1. Monte a pipeline de avaliação primeiro e rode experimentos versionados de prompt + 1–50 exemplos.
2. Classifique falhas restantes em lacunas de informação/atualidade vs. comportamento/estilo/DSL.
3. Resolva fatos com BM25 -> RAG híbrido; reserve finetuning para forma/formato/destilação/viés verificando regressão em outras tarefas.
- **Onde usar:** Revisões arquiteturais decidindo entre prompting, RAG, destilação (Flan-T5 60x menor do Grammarly) ou finetuning de domínio.
- **Quando NÃO usar:** Não faça finetuning para memorizar catálogos mutáveis, notícias ou registros privados por usuário — use RAG. Não faça finetuning em uma única subtarefa se o mesmo modelo continuar atendendo outras categorias sem incluí-las no dataset.
- **Verificação:** Audite logs de erro classificando a % de falhas factuais vs. comportamentais antes de escolher entre RAG e finetuning. Inclua testes de regressão para TODAS as tarefas existentes (não só a tarefa-alvo) ao avaliar um checkpoint ajustado.

### Trade-Offs e Erros Comuns
- **RAG vetorial complexo vs. Finetuning?** RAG vetorial adiciona componentes, latência e custo de banco vetorial na inferência, enquanto finetuning move a complexidade para desenvolvimento e manutenção offline mantendo a inferência simples.
- [Erro comum] Pular para finetuning após testes improvisados de prompt sem métricas definidas.
- [Erro comum] Assumir que 'RAG + Finetuned' sempre supera 'RAG + Base' — Ovadia et al. mostraram que Base+RAG venceu em 57% do MMLU e nos três modelos de eventos atuais.

### Links
- [complements] **ai-engineering/rag-and-agents**: Conecta diretamente a mecânica de RAG BM25/híbrido do Capítulo 6 com as evidências empíricas (Tabela 7-2) de quando RAG supera finetuning.

- **Termos de busca:** when to finetune RAG vs finetuning facts vs form Grammarly Flan-T5 60x 82000 bias mitigation BloombergGPT Table 7-1 GPT-4-0314 FiQA ConvFinQA Ovadia 2024 Table 7-2 MMLU 43% 57% alignment tax semantic parsing prompt caching Figure 7-2 Figure 7-3

---

## §7.3 · Gargalos de Memória, Matemática de Memória, Formatos de Ponto Flutuante e Quantização (pp. 319–332)

> **Ideia simples:** O finetuning consome muito mais memória de GPU que a inferência porque a retropropagação armazena pesos, ativações, gradientes e estados do otimizador Adam para cada parâmetro treinável. Calcular a memória antecipadamente (Inferência ≈ N×M×1,2; Treino = pesos + ativações + gradientes + otimizador) explica por que quantização (FP32→BF16/FP16→INT8/INT4/BitNet b1.58), gradient checkpointing e PEFT são indispensáveis.

**Retropropagação e Parâmetros Treináveis vs. Congelados (Figura 7-4):** A inferência executa apenas o **forward pass**. O treinamento adiciona o **backward pass**: (1) calcula a **perda (loss)**; (2) calcula **1 gradiente** por parâmetro *treinável* (parâmetros congelados não precisam de gradiente); (3) atualiza pesos com o **otimizador**: **SGD puro = 0 estados**, **Momentum = 1 estado**, **Adam = 2 estados** por parâmetro treinável. Assim, no Adam, cada parâmetro treinável exige **3 valores extras** (1 gradiente + 2 estados)!

**Fórmulas de Memória e Gradient Checkpointing (Figura 7-5):** Seja $N$ o número de parâmetros e $M$ os bytes por parâmetro. **Inferência:** pesos = $N \times M$; com ~20% de overhead para ativações e cache KV (crescendo linearmente com tamanho de sequência e batch), $\text{Memória de Inferência} \approx N \times M \times 1{,}2$. Ex.: **13B em 16 bits (2 bytes)** → $26\text{ GB}$ pesos, total $\approx \mathbf{31{,}2\text{ GB}}$ (não cabe numa GPU de 24 GB!); **70B em 16 bits** = **140 GB** só de pesos. **Treinamento:** $\text{pesos} + \text{ativações} + \text{gradientes} + \text{estados do otimizador}$. Ex. (13B, Adam, 2 bytes): **full FT (13B treináveis)** → $13\text{B} \times 3 \times 2 = \mathbf{78\text{ GB}}$; com **1B treináveis** → apenas **6 GB**! Pior: armazenar ativações pode **ofuscar o tamanho dos pesos** — **Korthikanti et al. (2022, Figura 7-5)** mostraram memória baseline de **105–163 GB/GPU** em modelos Megatron 22B–1T (estourando a A100 de 80 GB). O **gradient checkpointing (recomputação de ativações)** descarta ativações e as recalcula no backward pass, reduzindo a memória para **55–59 GB** ao custo de mais tempo de computação.

**Formatos de Ponto Flutuante: Faixa vs. Precisão (Figura 7-6 e Tabela 7-3):** Floats IEEE 754 usam **1 bit de sinal** + **bits de faixa (expoente)** + **bits de precisão (mantissa)**: **FP64** (8 bytes), **FP32** (4 bytes: 1+8+23, faixa `1e-38` a `3e+38`), **FP16** (2 bytes: 1+5+10, faixa `6e-8` a `65.504`), **BF16** (2 bytes, Google TPU: 1+8+7, mesma faixa do FP32!) e **TF32** (**19 bits** [!], NVIDIA GPU: 1+8+10). A **Tabela 7-3** ilustra o trade-off: `1234,56789` vira `1235,0` em FP16 (`0,035%` de erro) vs. `1232,0` em BF16 (`0,208%`), porém valores acima de `65.504` como `123456,789` estouram para **`INF` em FP16** mantendo-se finitos (`123392,0`) em BF16! **Armadilha de produção:** sempre carregue o modelo no formato nativo — carregar **Llama 2** (e **Llama 3.1**) treinados em BF16 usando FP16 degradou silenciosamente a qualidade em dezenas de equipes.

**Quantização (PTQ vs. QAT / Precisão Mista e BitNet b1.58, Tabela 7-4):** Estritamente, quantização converte para inteiros (INT8/INT4), mas na prática cobre toda redução de precisão (incluindo minifloats FP8/FP4). Quantiza-se muito mais **pesos** que ativações (impacto mais estável na acurácia). **PTQ (Post-Training Quantization)** domina inferência (`LLM.int8()`, QLoRA 4 bits, mistura 2/4 bits da Apple com média **3,5 bits/peso**, NVIDIA Blackwell FP4). No limite de 1 bit (`BinaryConnect`, `Xnor-Net` comprada pela Apple por ~US$ 200M, `BitNet`), o **BitNet b1.58 (Ma et al., 2024, Tabela 7-4)** iguala ou supera o Llama 2 16-bit até 3,9B (**3B média: `50,2` vs. `49,7`**; **3,9B: `51,2`**). **Dois Motivos Pelos Quais Menor Precisão Acelera a Computação (p. 330):** (1) menor uso de memória permite **tamanhos de batch maiores** (mais entradas em paralelo) e (2) **aritmética bit a bit mais rápida** (somar dois números bit a bit a $t$ ns/bit leva **`16t` ns** em 16 bits vs. **`32t` ns** em 32 bits, embora conversões de formato possam reduzir parte do ganho). No treinamento, **QAT (Quantization-Aware Training)** simula baixa precisão durante treino de alta precisão (evita queda do PTQ mas não acelera o treino; **LLM-QAT** quantiza pesos/ativações para 4 bits mantendo embeddings em 16 bits). Treinar direto em baixa precisão (ex.: **Character.AI 2024** integralmente em INT8) é mais delicado pelo acúmulo de erros na retropropagação — por isso **Automatic Mixed Precision (AMP)** mantém pesos-mestre/perda em precisão alta e demais operações em 16/8 bits.

### Princípio: Calcule o Orçamento de Memória Antes de Provisionar Hardware e Respeite o Formato Numérico Nativo do Modelo
- **Regra:** Estime VRAM de inferência como N*M*1,2 e de treino como Pesos + Ativações + Treináveis*(1+EstadosOtimizador)*M; ative gradient checkpointing + AMP/BF16 (nunca carregue checkpoints BF16 em FP16) antes de adicionar GPUs.
- **Por que vale:** Ativações e estados do Adam facilmente consomem 4x–6x o tamanho dos pesos (causando CUDA OOM), enquanto overflow de FP16 (>65.504 -> INF) corrompe silenciosamente modelos treinados em BF16.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Explica forward/backward pass (Figura 7-4), estados SGD (0) / Momentum (1) / Adam (2), fórmula N*M*1,2 (13B = 31,2 GB; 70B = 140 GB pesos), matemática de treino (13B Adam = 78 GB vs. 1B treinável = 6 GB) e Korthikanti et al. (2022, Figura 7-5) (pp. 320–325).
- Detalha layouts FP64/FP32/FP16/BF16/TF32 (19 bits!) (Figura 7-6), tabela de conversão (Tabela 7-3) e bug de carregar Llama 2/3.1 BF16 em FP16 (pp. 325–328).
- Cobre PTQ vs. QAT vs. AMP, LLM.int8(), 3,5 bits/peso da Apple, NVIDIA Blackwell 4-bit, BitNet b1.58 vs. Llama 2 (Tabela 7-4), treino INT8 da Character.AI e LLM-QAT (pp. 328–332).

**Inferência:**
- Como a conversão de formato adiciona computação, sempre meça latência real após quantizar — menos bits não garantem menor latência se o hardware não tiver kernels nativos.

*A calculadora de VRAM abaixo codifica as fórmulas exatas de inferência (`N*M*1,2`) e treino com Adam das pp. 322–325.*

### Exemplo Prático (Criado): Calculadora de VRAM: Inferência vs. Full Finetuning para Modelos 7B, 13B e 70B
- **Cenário:** Verificar se um modelo 13B BF16 cabe em uma GPU de 24 GB para inferência ou em uma A100 de 80 GB para full finetuning com Adam.
- **Implementação:** Pesos 13B em 16 bits = 26 GB -> Inferência = 26 * 1,2 = 31,2 GB (não cabe em 24 GB; precisa INT8 = 15,6 GB ou INT4 = 7,8 GB!). Full Adam = 13B * 3 * 2 = 78 GB -> 26 + 78 = 104 GB ANTES das ativações (estoura A100 de 80 GB; baixar treináveis para 1B derruba para 6 GB!).

```text
def vram_gb(params_b, trainable_b, bytes_per_val=2, opt_states=2):
    weights = params_b * bytes_per_val
    infer_total = weights * 1.2
    grad_opt = trainable_b * (1 + opt_states) * bytes_per_val
    return {'infer_gb': infer_total, 'train_no_act_gb': weights + grad_opt}
# vram_gb(13, 13) -> {'infer_gb': 31.2, 'train_no_act_gb': 104.0}
# vram_gb(7, 7)   -> {'infer_gb': 16.8, 'train_no_act_gb': 56.0}
```

- **Resultado:** Evita surpresas de CUDA OOM antes de alocar GPUs e quantifica exatamente a economia de quantização e PEFT.

### Como Aplicar
1. Calcule pesos (N*M), inferência (~N*M*1,2) e gradientes+otimizador (Treináveis*(1+estados)*M).
2. Confirme o dtype nativo (BF16 vs FP16) para evitar overflow >65.504 -> INF.
3. Ative gradient checkpointing + AMP/PTQ para caber no limite de VRAM da GPU.
- **Onde usar:** Dimensionamento de GPUs em nuvem, depuração de CUDA OOM e avaliação de compressão PTQ/QAT/BitNet.
- **Quando NÃO usar:** Não carregue pesos treinados em BF16 usando FP16 em GPUs com suporte a BF16; verifique limites numéricos contra overflow para INF. Não espere que QAT reduza tempo de treino — QAT adiciona overhead de simulação para proteger a qualidade na *inferência*.
- **Verificação:** Confirme que o dtype do model card (`bfloat16` vs `float16`) coincide com o `torch_dtype` do carregador antes de rodar benchmarks ou treino. Meça pico de VRAM com gradient checkpointing ligado vs. desligado antes de alocar clusters multi-GPU.

### Trade-Offs e Erros Comuns
- **FP16 vs. BF16 vs. quantização INT4?** FP16 tem maior precisão (10 bits) mas estoura acima de 65.504; BF16 preserva a faixa do FP32 (8 bits expoente) com menor precisão (7 bits); INT4/NF4/BitNet b1.58 reduzem VRAM em 4x–10x ao custo de overhead de conversão e maior sensibilidade.
- [Erro comum] Dimensionar GPUs de treino olhando só o tamanho dos pesos (14 GB no 7B FP16) e esquecendo 42 GB de Adam/gradientes mais ativações.
- [Erro comum] Assumir que TF32 usa 32 bits (na verdade tem 19 bits: 1 sinal + 8 faixa + 10 precisão).

### Links
- [prerequisite] **ai-engineering/inference-optimization**: Prepara diretamente a matemática de cache KV, gargalos de largura de banda e quantização na inferência do Capítulo 9.

- **Termos de busca:** memory bottlenecks backpropagation forward pass backward pass Figure 7-4 SGD Momentum Adam memory math N*M*1.2 31.2 GB 78 GB gradient checkpointing activation recomputation Korthikanti 2022 Figure 7-5 FP32 FP16 BF16 TF32 19 bits Figure 7-6 Table 7-3 INF Llama 2 quantization PTQ QAT AMP BitNet b1.58 Table 7-4 Character.AI INT8

---

## §7.4 · Finetuning Eficiente em Parâmetros (PEFT): Adaptadores, Soft Prompts, LoRA, Multi-LoRA e QLoRA (pp. 332–347)

> **Ideia simples:** O finetuning completo exige 56 GB+ (mais ativações) já em modelos 7B, e o parcial exige atualizar ~25% dos pesos. O PEFT reduz parâmetros treináveis em ordens de grandeza — liderado com folga pelo LoRA, que fatora deltas em matrizes pequenas A e B mescláveis com latência zero na inferência, reduz em 98,6% o armazenamento multi-tenant e, com quantização NF4 4 bits no QLoRA, ajusta modelos 65B em uma única GPU de 48 GB.

**Full vs. Partial FT vs. Origens do PEFT (Figuras 7-7 e 7-8):** Num modelo **7B FP16**, pesos = 14 GB + gradientes/Adam (`7B × 3 × 2`) = 42 GB → **56 GB** *antes das ativações* (acima de GPUs de 12–48 GB; **CPU offloading** como DeepSpeed ajuda). O **finetuning parcial** é ineficiente: **Houlsby et al. (2019, Figura 7-7)** mostraram que o BERT-Large precisa atualizar **~25%** dos parâmetros para igualar o full FT no GLUE. Inserindo **dois adaptadores gargalo** (down-project → não-linearidade → up-project + skip residual, **Figura 7-8**) por bloco congelado, Houlsby ficou a **0,4%** do full FT usando só **3%** dos parâmetros treináveis — ao custo de maior *latência na inferência*. Métodos PEFT também são **eficientes em amostras** (poucos milhares de exemplos).

**Duas Famílias de PEFT e Adoção Prática (Figuras 7-9 e 7-10):** (1) **Baseados em adaptadores (aditivos)**: adaptadores Houlsby, **LoRA** (Hu et al., 2021), **BitFit**, **IA3** (batching misto multitarefa), **LongLoRA** (extensão de contexto). (2) **Baseados em soft prompts (Figura 7-9)**: vetores contínuos treináveis pré-anexados aos hard prompts — **prefix-tuning** (em *todas* as camadas), **P-Tuning** e **prompt tuning** (só na *entrada*). A auditoria de Chip Huyen em **1.000+ issues do `huggingface/peft` (out/2024, Figura 7-10)** confirma domínio absoluto do **LoRA (>10x)** (~720 vs. QLoRA ~68, prompt tuning ~33, P-Tuning ~29, prefix-tuning ~23).

**Mecânica do LoRA, Dimensão Intrínseca e Configuração (Figura 7-11 e Tabela 7-5):** O LoRA fatora o delta da matriz $W \in \mathbb{R}^{n \times m}$ em $A \in \mathbb{R}^{n \times r}$ e $B \in \mathbb{R}^{r \times m}$, mesclando $W' = W + \frac{\alpha}{r} W_{AB}$ com **latência zero na inferência** (ex.: matriz $9 \times 9$ cai de 81 para 18 parâmetros com $r=1$). No **GPT-3 175B**, LoRA igualou/superou full FT com apenas **~4,7M parâmetros treináveis (0,0027%)**! **Por que funciona:** o pré-treinamento comprime a **dimensão intrínseca** do modelo (modelos maiores têm dimensão intrínseca ainda menor — Li et al. 2018; Aghajanyan et al. 2020; Hu et al. 2021). Pré-treino low-rank (`ReLoRA`, `GaLore`) ainda não escalou para 100B+. **Escolha de matrizes e rank (Tabela 7-5):** Com orçamento de **18M parâmetros** no GPT-3 175B, aplicar LoRA nas **4 matrizes de atenção** $(W_q, W_k, W_v, W_o)$ com **$r=2$** venceu rank maior em menos matrizes (**WikiSQL `73,7`**, **MultiNLI `91,7`**); com 2 matrizes, escolha **$W_q, W_v$**. Relatos empíricos (Databricks 2023; Fomenko et al. 2024) mostram grande ganho adicional aplicando LoRA também nas camadas **feedforward (MLP)**. Ranks pequenos **$r \in [4, 64]$** bastam na maioria dos casos (ratio típico **$\alpha : r$ entre `1:8` e `8:1`**).

**Multi-LoRA Serving e QLoRA (Figura 7-12, Tabelas 7-6 e 7-7):** Servir um único modelo mescla $A,B$ em $W'$ (zero latência extra). Para **multi-LoRA (Figura 7-12)**, manter adaptadores separados reduz 100 modelos de clientes (`4096×4096`, $r=8$) de **`1,68B` para `23,3M` parâmetros (-98,6%)** com troca instantânea (usado pela **Apple 2024** no iPhone sobre base 3B). **Por que QLoRA vence em memória (Tabela 7-6):** adaptadores LoRA ocupam quase nada (`6,55 MB` vs. `26 GB` no Llama 2-13B; `37,7 MB` vs. `350 GB` no GPT-3-175B); o ganho real vem de quantizar os **pesos base**. O **QLoRA (Dettmers et al., 2023)** armazena pesos em **4-bit NormalFloat (NF4)**, dequantiza para **BF16** no cálculo e usa **otimizadores paginados** (CPU↔GPU), treinando um **modelo 65B em uma única GPU de 48 GB** — gerando o **Guanaco 65B (Elo `1022 ± 1`)** e **33B (`992 ± 1`)** acima do **ChatGPT (`966 ± 1`)** na **Tabela 7-7**, ao custo de treino mais lento pelo overhead de NF4.

### Princípio: Use LoRA em Todas as Matrizes de Atenção e Feedforward Como Padrão Antes do Finetuning Completo
- **Regra:** Comece com LoRA (r=8..32 em Wq/Wk/Wv/Wo + FFN) ou QLoRA (NF4 + otimizadores paginados) sob limite de VRAM; mescle os pesos offline para modelo único (latência zero) ou mantenha separados para multi-LoRA.
- **Por que vale:** Distribuir o orçamento de parâmetros em mais matrizes com rank menor vence concentrar rank alto em uma matriz (Tabela 7-5), e quantizar os pesos base (QLoRA) economiza muito mais que encolher adaptadores já minúsculos (Tabela 7-6).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Calcula full FT 7B FP16 = 56 GB antes das ativações, cita DeepSpeed offloading, Houlsby et al. (2019) FT parcial (~25%) vs. adaptadores (0,4% de diferença usando 3%, Figuras 7-7 e 7-8), IA3, BitFit, LongLoRA, soft prompts (Figura 7-9) e auditoria do huggingface/peft (Figura 7-10) (pp. 332–338).
- Deriva LoRA W' = W + (α/r)W_AB (Figura 7-11), 4,7M (0,0027%) no GPT-3, dimensão intrínseca, Tabela 7-5 (18M parâmetros), ganho FFN da Databricks, r∈[4,64], Raschka r=256 e razão α:r ∈ [1:8, 8:1] (pp. 338–343).
- Calcula armazenamento multi-LoRA de 100 clientes (1,68B -> 23,3M, Figura 7-12), adaptadores 3B da Apple, Tabela 7-6 e QLoRA NF4 + otimizadores paginados + Elo Guanaco (Tabela 7-7) (pp. 343–347).

**Inferência:**
- Só migre de LoRA para full finetuning com milhares+ de exemplos de alta qualidade, orçamento multi-GPU e evidência clara de saturação do LoRA nos evals.

*O exemplo abaixo reproduz o cálculo de 18M do GPT-3 (p. 342) e a matemática de 100 clientes multi-LoRA (p. 344).*

### Exemplo Prático (Criado): Dimensionando Matrizes LoRA, Serving Multi-LoRA (100 Clientes) e QLoRA em 1 GPU de 48 GB
- **Cenário:** Servir 100 modelos 13B–65B customizados por cliente mantendo o treino dentro do orçamento de uma única GPU.
- **Implementação:** Distribua o orçamento LoRA nas 4 projeções de atenção + FFN (Tabela 7-5). Mantenha adaptadores separados para 100 clientes: 23,3M vs. 1,68B mesclados (-98,6%). Para treinar 65B em 48 GB, use QLoRA NF4 + otimizadores paginados (Guanaco 65B = 41 GB, Elo 1022 > ChatGPT 966).

```text
# Single 4096x4096 matrix, r=8, 100 customers:
merged_100 = 100 * (4096 * 4096)              # 1,677,721,600 (1.68B)
multi_lora = (4096*4096) + 100*(4096*8*2)     #    23,330,816 (23.3M, -98.6%!)
# GPT-3 175B (96 layers, d=12288), r=2 across Wq,Wk,Wv,Wo:
gpt3_lora  = 96 * 4 * (12288 * 2 * 2)         #    18,874,368 (~18.9M = 0.01%)
```

- **Resultado:** Reduz armazenamento multi-tenant em 98,6% e cabe finetuning de 65B em uma única GPU de 48 GB sem perder qualidade.

### Como Aplicar
1. Comece com LoRA (r=8..32, α:r entre 1:8 e 8:1) em Wq, Wk, Wv, Wo + FFN.
2. Adicione QLoRA (NF4 + BF16 + otimizadores paginados) quando a VRAM dos pesos base for o gargalo.
3. Mescle (A, B) em W' offline para latência zero em modelo único, ou mantenha separados para multi-LoRA.
- **Onde usar:** Customização em GPU única, datasets pequenos, adaptadores on-device (Apple 3B) e LLMs SaaS multi-tenant.
- **Quando NÃO usar:** Não use QLoRA se já tiver VRAM sobrando e quiser máxima velocidade de treino — quantização/dequantização NF4 aumenta o tempo de treinamento. Não espere que LoRA supere sempre o full finetuning em datasets massivos (centenas de milhares/milhões) com grande mudança de domínio.
- **Verificação:** Verifique se os adaptadores LoRA foram mesclados antes do deploy de modelo único para garantir zero latência extra. Confirme que os módulos-alvo incluem todas as projeções de atenção e camadas lineares FFN quando a VRAM permitir.

### Trade-Offs e Erros Comuns
- **LoRA mesclado vs. Multi-LoRA separado, e LoRA vs. QLoRA?** Mesclar dá latência extra zero para 1 modelo; adaptadores separados economizam 98,6% em 100 clientes com leve latência. QLoRA derruba a VRAM (65B em 48 GB) ao custo de treino mais lento pelo NF4.
- [Erro comum] Tentar reduzir rank do LoRA de r=16 para r=2 só para economizar VRAM — a Tabela 7-6 mostra que o adaptador ocupa <0,03% da VRAM; quantize os pesos base.
- [Erro comum] Aplicar LoRA apenas em Wq com rank alto em vez de distribuir o mesmo orçamento entre Wq, Wk, Wv, Wo e camadas FFN.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Aplica fatoração de baixo posto diretamente às projeções de atenção multi-cabeça e FFN do DLWP3 Cap. 15.

- **Termos de busca:** PEFT full finetuning 56 GB CPU offloading DeepSpeed partial finetuning 25% Houlsby 2019 3% 0.4% Figure 7-7 Figure 7-8 BitFit IA3 LongLoRA soft prompts prefix-tuning P-Tuning prompt tuning Figure 7-9 huggingface peft Figure 7-10 LoRA Figure 7-11 intrinsic dimension ReLoRA GaLore Table 7-5 multi-LoRA Figure 7-12 23.3M Apple 3B QLoRA NF4 paged optimizers Table 7-6 Guanaco Elo Table 7-7

---

## §7.5 · Fusão de Modelos e Finetuning Multitarefa: Soma, SLERP, TIES/DARE, Empilhamento e Concatenação (pp. 347–357)

> **Ideia simples:** A fusão de modelos combina parâmetros de vários modelos offline — muitas vezes sem GPUs — em um único checkpoint com capacidade multitarefa, tamanho compacto para dispositivos ou aprendizado federado a 1x o custo de inferência (diferente do ensembling, que custa Nx). Há três famílias principais: Soma (média linear, aritmética de tarefas, SLERP, poda TIES/DARE), Empilhamento de Camadas (frankenmerging, upcycling MoE, escalonamento em profundidade SOLAR) e Concatenação.

**Por Que Fundir Modelos? Multitarefa, On-Device, Federado e Diferença para Ensembling (Figura 7-13):** O finetuning multitarefa *simultâneo* exige mais dados/treino, enquanto o *sequencial* sofre **esquecimento catastrófico** (Kirkpatrick et al., 2016). A fusão permite ajustar tarefas em **paralelo** e combinar depois — ideal também para memória limitada em dispositivos (celulares, carros, robôs) e **aprendizado federado** (McMahan et al., 2016). Diferente do **ensembling** (combina *saídas* de $N$ modelos pagando $N\times$ o custo de inferência), o **model merging** mistura *parâmetros* em 1 modelo com **1× o custo de inferência** (Figura 7-13). Três famílias (**Figura 7-14**): **Soma**, **Empilhamento de Camadas** e **Concatenação**.

**Abordagem 1 — Soma (Combinação Linear, Task Vectors, SLERP, TIES e DARE; Figuras 7-15, 7-16, 7-17):** (a) **Combinação linear**: $\text{Merge}(A,B) = \frac{w_A A + w_B B}{w_A + w_B}$ (média exata na Figura 7-15; **Model Soups** Wortsman et al. 2022; **Git Re-Basin** Ainsworth et al. 2022 para alinhamento). Subtrair o modelo base gera um **task vector** (parâmetros delta), habilitando **aritmética de tarefas (Ilharco et al., 2022)**: somar habilidades ou *subtrair* comportamentos indesejados (vieses, reconhecimento facial). (b) **SLERP (Figura 7-16)**: interpola ao longo do arco geodésico mais curto numa esfera (fator `0,5` = ponto médio; 2 vetores por vez, aplicável sequencialmente). (c) **Poda de deltas redundantes (Figura 7-17)**: **TIES-Merging** (*TrIm, Elect Sign, and merge*, Yadav et al. 2023) mostrou que manter apenas o **top 20%** do task vector (zerando 80% de volta ao base) preserva a performance e elimina interferência entre modelos; **DARE** (*Drop And REscale*, Yu et al. 2023) segue lógica similar — crucial ao fundir muitos modelos (melhora *qualidade*, não esparsidade).

**Abordagem 2 — Empilhamento / Frankenmerging / Upcycling MoE / Escalonamento em Profundidade (Figuras 7-18 e 7-19):** Empilha camadas de um ou mais modelos — normalmente exigindo **finetuning adicional** para cicatrizar emendas. Marcos: (1) **Goliath-120B** (72 de 80 camadas de Xwin + Euryale); (2) **Sparse Upcycling para MoE (Komatsuzaki et al., 2022, Figura 7-18)**: copia Attention/LayerNorm de um modelo denso, duplica o MLP em $E$ especialistas, adiciona roteador do zero e continua treinando (superando MoE do zero; **Mixture-of-Agents** da Together AI uniu 6 modelos abertos rivalizando com GPT-4o); (3) **Depthwise Scaling — SOLAR 10.7B (Kim et al., 2023, Figura 7-19)**: duplica modelo 7B de 32 camadas, remove/soma 16 camadas (`32 × 2 - 16 = 48 camadas`) e aplica pré-treinamento contínuo.

**Abordagem 3 — Concatenação (Figura 7-20):** Concatena parâmetros lado a lado (ex.: dois adaptadores LoRA de ranks $r_1$ e $r_2$ viram rank $r_1 + r_2$). Em geral **não recomendada**, pois não reduz memória frente a servir os modelos separados.

### Princípio: Pode Deltas Redundantes (TIES/DARE) Antes de Somar Modelos da Mesma Base e Cicatrize Camadas Empilhadas com Treino Contínuo
- **Regra:** Prefira TIES/DARE ou SLERP à média ingênua ao fundir 2+ modelos/adaptadores da mesma base; reserve empilhamento (upcycling MoE, depthwise scaling) para quando houver orçamento de finetuning de cicatrização; evite concatenação.
- **Por que vale:** 80% das atualizações de finetuning são deltas pequenos que geram interferência de sinal na soma ingênua, enquanto camadas empilhadas criam descontinuidades nas junções.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Contrasta FT simultâneo, sequencial (esquecimento catastrófico), aprendizado federado, deploy on-device e ensembling vs. fusão (Figuras 7-13 e 7-14) (pp. 347–350).
- Deriva combinação linear (Figura 7-15), Model Soups, aritmética de tarefas, Git Re-Basin, SLERP (Figura 7-16) e curva top-20% TIES/DARE (Figura 7-17) (pp. 350–354).
- Detalha Goliath-120B, Sparse Upcycling MoE (Figura 7-18), Mixture-of-Agents, SOLAR 10.7B depthwise scaling (Figura 7-19) e concatenação LoRA (Figura 7-20) (pp. 354–357).

**Inferência:**
- Como fusões por soma dispensam GPUs, varra pesos de interpolação SLERP/TIES diretamente na suíte de validação para achar o checkpoint multitarefa ideal a custo mínimo.

*A receita abaixo operacionaliza TIES-Merging e aritmética de tarefas (Figuras 7-15..7-17) para composição multitarefa de LoRA.*

### Exemplo Prático (Criado): Finetuning Multitarefa Paralelo + TIES-Merging Sem Esquecimento Catastrófico
- **Cenário:** Combinar três adaptadores da mesma base (SQL, suporte, extração JSON) em um único modelo on-device sem pagar 3x de ensembling nem sofrer esquecimento sequencial.
- **Implementação:** Ajuste cada adaptador em paralelo sobre a base compartilhada -> extraia task vectors (delta = FT - Base) -> pode os 80% menores deltas via TIES (mantendo top 20%, Figura 7-17) -> resolva conflitos de sinal e some na CPU (sem GPU) -> avalie as 3 tarefas + segurança.

```text
TaskVector_i = W_ft_i - W_base
Pruned_i     = keep_top_k_percent(TaskVector_i, k=20)
W_merged     = W_base + elect_sign_and_average(Pruned_1, Pruned_2, Pruned_3)
```

- **Resultado:** Entrega custo/memória 1x na inferência com forte desempenho nas 3 habilidades e zero esquecimento catastrófico sequencial.

### Como Aplicar
1. Treine checkpoints separados da mesma base em paralelo (evitando esquecimento sequencial).
2. Use SLERP para 2 modelos ou TIES/DARE (podando 80% dos deltas redundantes) para 3+ modelos na CPU.
3. Use empilhamento (upcycling MoE / depthwise scaling SOLAR) apenas com orçamento para treino de cicatrização.
- **Onde usar:** Consolidação multitarefa, deploy on-device, aprendizado federado, subtração de tarefas (remoção de viés) e upscaling MoE/profundidade.
- **Quando NÃO usar:** Não concatene adaptadores LoRA esperando economizar memória — o total de parâmetros é somado. Não coloque um modelo empilhado (frankenmerge) em produção sem finetuning de cicatrização e avaliação completa.
- **Verificação:** Avalie o modelo fundido em TODAS as tarefas constituintes e em benchmarks de segurança fora do domínio. Confirme que os checkpoints compartilham a mesma base antes de aplicar fusão linear/SLERP/TIES.

### Trade-Offs e Erros Comuns
- **Ensembling vs. Soma vs. Empilhamento vs. Concatenação?** Ensembling custa N× na inferência; Soma (Linear/SLERP/TIES/DARE) dá custo 1× sem GPU; Empilhamento cria modelos MoE/SOLAR maiores mas exige FT de cicatrização; Concatenação não economiza memória.
- [Erro comum] Achar que a poda TIES/DARE torna o modelo final esparso ou mais rápido na inferência — ela apenas reseta deltas ao peso base para evitar interferência.
- [Erro comum] Fazer média linear ingênua de modelos com escalas de parâmetros muito diferentes sem reescalar antes.

### Links
- [complements] **arch-hard-parts/ch01-what-happens-when-there-are-no-best-practices**: Espelha a análise multidimensional de trade-offs do SAHP Cap. 1 entre latência, memória e custo de treino.

- **Termos de busca:** model merging multi-task finetuning catastrophic forgetting Kirkpatrick federated learning ensembling vs merging Figure 7-13 Figure 7-14 linear combination Model Soups Figure 7-15 task vectors task arithmetic Git Re-Basin SLERP Figure 7-16 TIES-Merging DARE top 20% Figure 7-17 layer stacking frankenmerging Goliath-120B Sparse Upcycling MoE Figure 7-18 Mixture-of-Agents SOLAR 10.7B depthwise scaling Figure 7-19 concatenation Figure 7-20

---

## §7.6 · Táticas de Finetuning: Caminhos de Progressão vs. Destilação, Frameworks e Hiperparâmetros (pp. 357–362)

> **Ideia simples:** Executar o finetuning em si é a parte fácil; disciplina nos experimentos e leitura das curvas de perda evitam desperdiçar horas de GPU. Siga o Caminho de Progressão (modelo mais barato para validar código → médio para dados → melhor para teto → varredura preço/desempenho) ou Caminho de Destilação, escolha API vs. framework (LLaMA-Factory, unsloth, Axolotl, PEFT, LitGPT, DeepSpeed) e ajuste quatro botões essenciais: taxa de aprendizado, batch/acumulação de gradientes, épocas e prompt loss weight (padrão 10%).

**Dois Caminhos Práticos de Desenvolvimento (Boas Práticas OpenAI):** (1) **Caminho de Progressão:** Passo 1: valide código e salvamento de checkpoints no **modelo mais barato e rápido** (evitando perder 8 horas de treino por pasta inexistente); Passo 2: valide os **dados** num **modelo intermediário** (se a perda não cair com mais dados, há problema no dataset); Passo 3: teste o teto no **melhor modelo**; Passo 4: treine todos os candidatos para mapear a **fronteira preço/desempenho**. (2) **Caminho de Destilação:** Passo 1: ajuste o **modelo mais forte** num dataset pequeno; Passo 2: gere mais dados sintéticos com ele; Passo 3: treine um **modelo menor e barato** nesses dados.

**Escolha de Método e Framework:** Comece com **LoRA** antes do full FT — especialmente com poucas centenas de exemplos (onde full FT pode nem superar LoRA) ou multi-tenant. **APIs de finetuning** são rápidas, mas limitam modelos base e hiperparâmetros. **Frameworks open-source**: **LLaMA-Factory, unsloth, Hugging Face PEFT, Axolotl, LitGPT** (catálogo atualizado em *Llama Police*). **Treinamento distribuído multi-máquina**: **DeepSpeed, PyTorch Distributed, ColossalAI**.

**Quatro Hiperparâmetros Essenciais e Diagnóstico pela Curva de Perda:** (1) **Learning Rate (`1e-7` a `1e-3`)**: regra prática = **LR final do pré-treino × `0,1` a `1,0`**. Diagnóstico: *loss oscilando muito* → LR alto demais; *loss caindo muito devagar* → LR baixo demais. Aumente até o limite de estabilidade e use **learning rate schedules**. (2) **Batch Size e Acumulação de Gradientes**: batch `< 8` gera atualizações instáveis; quando a VRAM limitar o micro-batch, use **gradient accumulation** (acumula gradientes por vários micro-batches antes de atualizar pesos). (3) **Número de Épocas**: datasets de milhões usam **1–2 épocas**; de milhares podem melhorar por **4–10 épocas**. Se *train loss cai mas val loss sobe* → **overfitting**, reduza épocas! (4) **Prompt Loss Weight (padrão `10%`)**: peso dos tokens do prompt na perda (`100%` = igual à resposta; `0%` = só resposta; **`10%`** = aprende majoritariamente das respostas, pois os prompts vêm do usuário na inferência).

### Princípio: Valide Código em Modelos Baratos, Dados em Modelos Médios e Diagnostique Cada Treino pelas Curvas de Perda
- **Regra:** Faça um smoke test de 5 minutos salvando checkpoint no modelo mais barato primeiro, garanta batch efetivo >= 8 via gradient accumulation, use prompt loss weight padrão de 10% e pare épocas assim que a val loss subir.
- **Por que vale:** Validar código e dados em etapas separadas evita queimar GPUs caras com bugs ou datasets quebrados, e as curvas de perda diagnosticam LR instável e overfitting na hora.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Detalha Caminho de Progressão (4 passos, + relato da pasta inexistente após 8h) e Destilação (3 passos), APIs vs. frameworks (LLaMA-Factory, unsloth, PEFT, Axolotl, LitGPT, DeepSpeed, PyTorch Distributed, ColossalAI) (pp. 357–359).
- Especifica LR 1e-7..1e-3 (0,1–1x LR final do pré-treino), schedules, batch <8 + gradient accumulation, épocas (1–2 milhões vs. 4–10 milhares) e prompt loss weight padrão 10% (pp. 359–361).

**Inferência:**
- Registre sempre o batch efetivo (`micro_batch × grad_accum × num_gpus`) junto do LR ao comparar experimentos em hardwares distintos.

*O checklist abaixo implementa o Caminho de Progressão da OpenAI e as quatro regras de hiperparâmetros das pp. 357–361.*

### Exemplo Prático (Criado): Execução em Progressão Segura e Diagnóstico de Hiperparâmetros pelas Curvas de Perda
- **Cenário:** Ajustar um modelo 7B com 5.000 pares de instrução em uma GPU de 24 GB onde micro-batch=2 causa oscilações bruscas na perda.
- **Implementação:** Rode smoke test de 10 passos + salvamento de checkpoint num modelo 1B -> configure micro_batch=2 com gradient_accumulation_steps=8 (batch efetivo=16 >= 8) -> LR = 0,2 * LR_final_pretreino com cosine schedule, prompt_loss_weight=0,10, até 6 épocas parando se val loss subir.

```text
effective_batch = micro_batch(2) * grad_accum(8) * gpus(1)  # = 16 (>= 8)
# Loss diagnosis:
#   fluctuating loss         -> lower LR
#   flat/slow loss           -> raise LR
#   train down & val UP      -> overfitting -> reduce epochs
#   prompt_loss_weight = 0.10 (default: learn mostly from responses)
```

- **Resultado:** Evita falhas de checkpoint após 8h, estabiliza atualizações em GPU pequena via acumulação de gradientes e impede overfitting.

### Como Aplicar
1. Siga Caminho de Progressão (barato para código -> médio para dados -> melhor para teto -> fronteira preço/desempenho) ou Destilação.
2. Escolha API (rápido) vs. framework aberto (LLaMA-Factory/unsloth/Axolotl/PEFT/LitGPT; DeepSpeed/PyTorch Distributed/ColossalAI).
3. Ajuste LR (1e-7..1e-3), batch efetivo >= 8 (gradient accumulation), épocas (1–2 grandes / 4–10 pequenos) e prompt loss weight (10%).
- **Onde usar:** Todo experimento de finetuning supervisionado ou LoRA antes de rodar jobs longos em GPU.
- **Quando NÃO usar:** Não dispare um treino noturno de 70B antes de testar carga de dados, avaliação e salvamento de checkpoint num modelo pequeno. Não configure prompt loss weight em 100% com system prompts repetitivos, para evitar memorização desnecessária do prompt.
- **Verificação:** Teste escrita e retomada de checkpoint em um smoke test de 10 passos antes do treino completo. Inspecione curvas de train loss e validation loss a cada época para confirmar convergência sem overfitting.

### Trade-Offs e Erros Comuns
- **API de Finetuning vs. Framework Open-Source Próprio?** APIs reduzem setup para protótipos mas limitam modelos base e ajustes; frameworks abertos (Axolotl, unsloth, LLaMA-Factory, DeepSpeed) dão controle total ao custo de provisionar GPUs.
- [Erro comum] Treinar com batch efetivo de 2 ou 4 por limite de VRAM sem ativar gradient accumulation, causando perda instável.
- [Erro comum] Rodar 10 épocas num dataset grande sem monitorar a divergência da perda de validação.

### Links
- [prerequisite] **ai-engineering/dataset-engineering**: Conecta a conclusão do Cap. 7 ('finetuning é fácil; obter bons dados é difícil') diretamente à engenharia de datasets do Cap. 8.

- **Termos de busca:** finetuning tactics progression path distillation path finetuning API LLaMA-Factory unsloth PEFT Axolotl LitGPT Llama Police DeepSpeed PyTorch Distributed ColossalAI learning rate 1e-7 1e-3 LR schedule batch size 8 gradient accumulation Ako epochs 1-2 4-10 overfitting prompt loss weight 10%

---

## Todas as 20 Figuras Inspecionadas (Redesenhos Originais)

### Figure 7-1 (p. 311, PDF 335) — Pipeline Multiestágio de Finetuning do Code Llama (Rozière et al., 2024)
- **O que mostra:** Llama 2 (7B/13B/34B) ramifica por 500B tokens de código+infilling, 100B Python, 20B de contexto longo (4K→16K) e 5B de SFT de instrução.
- **Como ler:** Leia a Figura 7-1 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-1) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-1.svg

```text
Llama 2 (7B/13B/34B) -> Code+Infilling(500B) -> [Long-Ctx(20B)->Code Llama -> Instruct(5B)->CL-Instruct | Python(100B)->Long-Ctx(20B)->CL-Python]
```

### Figure 7-2 (p. 316, PDF 340) — Prompting Few-Shot vs. Finetuning em Exemplos
- **O que mostra:** Finetuning incorpora exemplos ilimitados nos pesos permitindo prompts curtos; prompt caching reduz a diferença de custo, mas a janela de contexto ainda limita exemplos no prompt.
- **Como ler:** Leia a Figura 7-2 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-2) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-2.svg

```text
[Figure 7-2 — see SVG /media/figures/ai-engineering/fig-7-2.svg]
```

### Figure 7-3 (p. 318, PDF 342) — Fluxos de Desenvolvimento: Prompting, RAG e Finetuning
- **O que mostra:** Comece com prompting + exemplos, adicione busca simples BM25, depois ramifique para RAG complexo (fatos) ou finetuning (forma) e combine só com ganho validado.
- **Como ler:** Leia a Figura 7-3 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-3) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-3.svg

```text
Prompt -> Add Examples (1-50) -> Simple RAG (BM25) -> [Complex RAG (Facts) | Finetune (Form)] -> RAG + Finetuned Model
```

### Figure 7-4 (p. 322, PDF 346) — Forward Pass e Backward Pass de uma Rede Neural Simples
- **O que mostra:** Inferência executa apenas ativações forward; treinamento executa retropropagação armazenando 1 gradiente e 0–2 estados do otimizador por parâmetro treinável.
- **Como ler:** Leia a Figura 7-4 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-4) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-4.svg

```text
[Figure 7-4 — see SVG /media/figures/ai-engineering/fig-7-4.svg]
```

### Figure 7-5 (p. 325, PDF 349) — Memória de Ativações Ofusca Memória de Pesos (Korthikanti et al., 2022)
- **O que mostra:** Memória baseline por GPU em modelos 22B–1T chega a 105–163 GB (acima da A100 de 80 GB); recomputação seletiva de ativações reduz para 55–59 GB.
- **Como ler:** Leia a Figura 7-5 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-5) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-5.svg

```text
[Figure 7-5 — see SVG /media/figures/ai-engineering/fig-7-5.svg]
```

### Figure 7-6 (p. 327, PDF 351) — Formatos Numéricos de Ponto Flutuante: FP32, FP16, BF16 e TF32
- **O que mostra:** Comparação dos bits de sinal, expoente (faixa) e mantissa (precisão) — destacando a faixa FP32 do BF16 e o layout de 19 bits do TF32.
- **Como ler:** Leia a Figura 7-6 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-6) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-6.svg

```text
FP32: 1s+8e+23m | FP16: 1s+5e+10m (max 65504) | BF16: 1s+8e+7m (FP32 range) | TF32: 1s+8e+10m (19 bits)
```

### Figure 7-7 (p. 334, PDF 358) — Adaptadores vs. Finetuning Parcial no GLUE (Houlsby et al., 2019)
- **O que mostra:** Finetuning parcial das camadas superiores precisa de ~25% dos parâmetros, enquanto adaptadores ficam a 0,4% do full FT usando só 3%.
- **Como ler:** Leia a Figura 7-7 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-7) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-7.svg

```text
[Figure 7-7 — see SVG /media/figures/ai-engineering/fig-7-7.svg]
```

### Figure 7-8 (p. 335, PDF 359) — Adaptadores Gargalo de Houlsby em um Bloco Transformer
- **O que mostra:** Dois módulos gargalo treináveis (projeção redutora → não-linearidade → projeção expansora + skip residual) por camada Transformer congelada.
- **Como ler:** Leia a Figura 7-8 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-8) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-8.svg

```text
[Figure 7-8 — see SVG /media/figures/ai-engineering/fig-7-8.svg]
```

### Figure 7-9 (p. 337, PDF 361) — Combinando Hard Prompts e Soft Prompts Treináveis
- **O que mostra:** Vetores contínuos de soft prompt otimizados por retropropagação são pré-anexados aos embeddings de hard prompts antes das camadas congeladas.
- **Como ler:** Leia a Figura 7-9 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-9) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-9.svg

```text
[Figure 7-9 — see SVG /media/figures/ai-engineering/fig-7-9.svg]
```

### Figure 7-10 (p. 338, PDF 362) — Popularidade de Métodos PEFT: Issues Abertas em huggingface/peft (Out/2024)
- **O que mostra:** Em 1.000+ issues, LoRA (~720) supera QLoRA (~68), prompt tuning (~33), P-Tuning (~29) e prefix-tuning (~23) em mais de 10x.
- **Como ler:** Leia a Figura 7-10 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-10) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-10.svg

```text
[Figure 7-10 — see SVG /media/figures/ai-engineering/fig-7-10.svg]
```

### Figure 7-11 (p. 339, PDF 363) — Adaptação de Baixo Posto LoRA: W' = W + (α/r)AB
- **O que mostra:** Mantém W congelada; atualiza apenas A (n×r) e B (r×m) de baixo posto e mescla em W' com latência extra zero na inferência.
- **Como ler:** Leia a Figura 7-11 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-11) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-11.svg

```text
W_frozen (n x m) + (alpha/r) * [A (n x r) * B (r x m)] -> W' (n x m, 0 extra latency when merged)
```

### Figure 7-12 (p. 344, PDF 368) — Serving Multi-LoRA com Matriz Base W Compartilhada
- **O que mostra:** Manter adaptadores (A_i, B_i) separados reduz o armazenamento de 100 clientes de 1,68B para 23,3M parâmetros (-98,6%) com troca ágil.
- **Como ler:** Leia a Figura 7-12 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-12) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-12.svg

```text
1 Shared Base W (16.8M) + 100 LoRA Adapters (65.5K each) = 23.3M params vs. 1.68B merged (-98.6%)
```

### Figure 7-13 (p. 349, PDF 373) — Ensembling vs. Fusão de Modelos (Model Merging)
- **O que mostra:** Ensembling executa todos os modelos por consulta combinando saídas (3x custo); merging combina pesos offline num único checkpoint de custo 1x.
- **Como ler:** Leia a Figura 7-13 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-13) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-13.svg

```text
[Figure 7-13 — see SVG /media/figures/ai-engineering/fig-7-13.svg]
```

### Figure 7-14 (p. 350, PDF 374) — Três Abordagens de Fusão: Soma, Empilhamento de Camadas e Concatenação
- **O que mostra:** Soma preserva o tamanho sem GPUs; empilhamento aumenta profundidade (exige FT de cicatrização); concatenação alarga camadas sem economizar memória.
- **Como ler:** Leia a Figura 7-14 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-14) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-14.svg

```text
[Figure 7-14 — see SVG /media/figures/ai-engineering/fig-7-14.svg]
```

### Figure 7-15 (p. 351, PDF 375) — Combinação Linear: Média Elemento a Elemento de Parâmetros
- **O que mostra:** Exemplo numérico exato da média de duas camadas com wA = wB = 1 (base de Model Soups, média federada e aritmética de tarefas).
- **Como ler:** Leia a Figura 7-15 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-15) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-15.svg

```text
[Figure 7-15 — see SVG /media/figures/ai-engineering/fig-7-15.svg]
```

### Figure 7-16 (p. 353, PDF 377) — Interpolação Linear Esférica (SLERP)
- **O que mostra:** Interpola dois vetores de parâmetros t1 e t2 ao longo do menor arco geodésico na esfera; fator 0,5 seleciona o ponto médio m.
- **Como ler:** Leia a Figura 7-16 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-16) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-16.svg

```text
[Figure 7-16 — see SVG /media/figures/ai-engineering/fig-7-16.svg]
```

### Figure 7-17 (p. 353, PDF 377) — TIES-Merging: Mantendo o Top-K% dos Parâmetros do Task Vector (Yadav et al., 2023)
- **O que mostra:** Manter apenas os 20% maiores deltas de finetuning iguala a performance de 100% eliminando interferência cruzada na fusão.
- **Como ler:** Leia a Figura 7-17 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-17) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-17.svg

```text
[Figure 7-17 — see SVG /media/figures/ai-engineering/fig-7-17.svg]
```

### Figure 7-18 (p. 355, PDF 379) — Sparse Upcycling: Checkpoint Denso para Mixture-of-Experts (Komatsuzaki et al., 2022)
- **O que mostra:** Copia Attention e LayerNorm de um modelo denso, replica o MLP em E especialistas, adiciona roteador novo e continua treinando.
- **Como ler:** Leia a Figura 7-18 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-18) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-18.svg

```text
Dense Block (LN->Attn->LN->MLP) -> Copy LN/Attn + Duplicate MLP x E + Fresh Router -> Upcycled MoE Block
```

### Figure 7-19 (p. 356, PDF 380) — Escalonamento em Profundidade: 7B de 32 Camadas para SOLAR 10.7B de 48 Camadas
- **O que mostra:** Duplica checkpoint de 32 camadas, remove/mescla 16 camadas na junção (32×2 − 16 = 48) e cicatriza com pré-treinamento contínuo.
- **Como ler:** Leia a Figura 7-19 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-19) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-19.svg

```text
32L 7B -> Copy -> Drop/Merge 16 seam layers -> Stack 24 + 24 = 48L -> Continued Pre-Training -> SOLAR 10.7B
```

### Figure 7-20 (p. 356, PDF 380) — Fusão de Adaptadores LoRA por Concatenação (Rank r1 + r2)
- **O que mostra:** Concatenar dois adaptadores LoRA gera um adaptador de rank r1 + r2 cujo total de parâmetros equivale à soma dos dois.
- **Como ler:** Leia a Figura 7-20 da esquerda para a direita (ou de cima para baixo em gráficos/camadas) acompanhando as setas e valores numéricos.
- **Insight:** Âncora visual do Capítulo 7 (Figura 7-20) preservando todos os rótulos, fórmulas e números exatos do livro original.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-20.svg

```text
[Figure 7-20 — see SVG /media/figures/ai-engineering/fig-7-20.svg]
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Hugging Face TRL v1.21.0 (Dez 2026): Treinadores Nativos GRPO/RLVR, Geração de Rollouts com vLLM e Integração Eficiente com LoRA/QLoRA (2026-12-29)
- **Fonte primária:** https://github.com/huggingface/trl/releases/tag/v1.21.0 (Hugging Face TRL Maintainers · Hugging Face TRL Official GitHub Release v1.21.0)
- **O que mudou:** Entre 2025 e 2026 (até o TRL v1.21.0 em dez 2026), o Hugging Face TRL padronizou o pós-treino integrando `GRPOTrainer`, `DPOTrainer`, `SFTTrainer`, geração de rollouts acelerada por vLLM e adaptadores PEFT/QLoRA nativos — tornando o finetuning via RL com recompensas verificáveis acessível em clusters multi-GPU modestos.
- **Relação com o Cap. 5:** Atualiza os Capítulos 7 e 8: preserva a matemática de memória, os trade-offs de rank do LoRA/QLoRA e a árvore RAG-antes-de-finetuning do Cap. 7, expandindo o pós-treino PEFT acessível além de SFT e DPO para incluir GRPO online com funções de recompensa programáticas.
- **Ação prática:** Quando existir um oráculo programático verificável (schema JSON, execução SQL, testes unitários) e prompting/RAG saturarem, combine QLoRA/LoRA com GRPO no TRL antes de investir em caros datasets humanos de preferência.
