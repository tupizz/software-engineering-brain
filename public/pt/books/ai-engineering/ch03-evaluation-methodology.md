# AIE Capítulo 3: Metodologia de Avaliação

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 113–158 (PDF 137–182)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch03-evaluation-methodology
- **Verificação:** 10/10 (2027-01-01) · Ledger 21/41 extracted

> **Resumo direto:** Avaliar foundation models de saída aberta é o gargalo mais difícil e com menos ferramentas da engenharia de IA — e ainda assim todo investimento posterior (prompting, RAG, finetuning, agentes) depende de desenvolvimento orientado a avaliação. O Capítulo 3 constrói os quatro pilares metodológicos de avaliação a partir dos primeiros princípios: (1) Métricas de modelagem de linguagem (Entropia, Entropia Cruzada, BPC/BPB e Perplexidade — úteis em pré-treino, contaminação e deduplicação, mas distorcidas pelo colapso de entropia no pós-treino), (2) Avaliação exata (corretude funcional como HumanEval pass@k, correspondência exata, similaridade lexical como BLEU/ROUGE/CIDEr e similaridade semântica com embeddings como cosseno/BERTScore/CLIP), (3) IA como Juiz (pontuação escalável e auditável com 85% de concordância humana, limitada por variância do sistema prompt+modelo+amostragem, ambiguidade de critérios e vieses de auto-favorecimento/posição/verbosidade) e (4) Avaliação comparativa (disputas par-a-par agregadas via Elo/Bradley-Terry/TrueSkill, sujeitas a escala quadrática de pares, não-transitividade, prompts ruidosos e cegueira entre desempenho relativo e absoluto).

## §3.1 · Por Que Avaliar Foundation Models É Difícil: Desenvolvimento Orientado a Avaliação, Saturação de Benchmarks e Atraso de Ferramentas (pp. 113–118)

> **Ideia simples:** Sem avaliação rigorosa, times de IA voam às cegas — arriscando falhas públicas caras como o chatbot da Air Canada que inventou uma política de desconto por luto. Contudo, foundation models quebram o teste clássico de ML porque suas saídas são abertas, seus internos são opacos, benchmarks públicos saturam rápido e as ferramentas de avaliação ainda ficam atrás de todas as outras categorias de engenharia de IA.

Chip Huyen define o **desenvolvimento orientado a avaliação (evaluation-driven development)** — inspirado no TDD — como a disciplina de estabelecer critérios de avaliação ANTES de construir a aplicação de IA. Sem avaliação confiável, times não sabem se uma troca de modelo, ajuste de prompt ou pipeline RAG melhorou a qualidade ou introduziu regressões silenciosas — exemplificado pela Air Canada sendo condenada em fevereiro de 2024 a honrar um desconto fictício de tarifa de luto alucinado por seu chatbot de atendimento.

Quatro fatores estruturais tornam avaliar foundation models muito mais difícil que ML tradicional: (1) **Mais inteligência implica avaliação mais difícil** — tarefas clássicas (spam, churn binário) têm rótulo único, enquanto tarefas abertas (resumir balanços, resolver matemática multi-etapas, escrever código) admitem múltiplas respostas válidas e falhas sutis. O medalhista Fields Terence Tao resumiu isso ao testar o OpenAI o1, comparando-o a um 'estudante de pós-graduação medíocre, mas não completamente incompetente' — exigindo especialistas apenas para detectar erros sutis. (2) **Saídas abertas sem gabarito único** — um LLM produz prosa fluente que pode ser factualmente falsa ou fora do contrato. (3) **Modelos caixa-preta e dados opacos** — APIs ocultam pesos, corpus de treino e atualizações silenciosas, dificultando separar raciocínio real de memorização. (4) **Saturação rápida de benchmarks** — benchmarks públicos perdem poder discriminatório rapidamente: GLUE (2018) saturou em apenas um ano e deu lugar ao SuperGLUE (2019), NaturalInstructions (2021) ao Super-NaturalInstructions (2022) e MMLU (2020) ao MMLU-Pro (2024) (expandido de 4 para 10 alternativas e questões mais difíceis). Como destacam David Balduzzi e pesquisadores da Anthropic, avaliar capacidades amplas que ainda não sabemos especificar formalmente permanece um problema científico aberto.

Os dados de ecossistema confirmam urgência e imaturidade simultâneas. Chang et al. (2023) registraram uma explosão exponencial de artigos sobre avaliação de LLMs após o ChatGPT — de 0 em 2020, 3 em 2021, 3 em 2022 e 2 em jan/2023 para 33+ artigos/mês em jun/2023 (~35/mês, Figura 3-1). Repositórios open source de avaliação entre os top 1.000 de IA no GitHub (>=500 estrelas) também cresceram exponencialmente para 40+ no início de 2024 e 50+ em mai/2024 (Figura 3-2). Ainda assim, na comparação entre categorias desse mesmo top 1.000 (Figura 3-3), **Evals fica em último lugar (~40 repositórios)** — atrás de Agent (~44), AI interface (~45), Prompt engineering (~47), Inference optimization (~49), AI orchestration (~78) e Modeling & training (~121, 3× maior que evals).

### Princípio: Pratique Desenvolvimento Orientado a Avaliação Antes de Otimizar Modelos ou Prompts
- **Regra:** Defina datasets de avaliação específicos da tarefa e critérios de falha antes de iterar em prompts, RAG ou seleção de modelos — nunca dependa apenas de testes informais ('vibe checks') ou leaderboards públicos saturados.
- **Por que vale:** Falhas em saídas abertas se escondem atrás de prosa fluente (como no chatbot da Air Canada), benchmarks públicos saturam rápido (GLUE→SuperGLUE, MMLU→MMLU-Pro) e ferramentas de avaliação ficam 3× atrás de modelagem — exigindo construção intencional de evals de domínio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Introduz o desenvolvimento orientado a avaliação (análogo ao TDD) e cita a condenação da Air Canada em fev/2024 pelo desconto de luto inventado pelo chatbot (pp. 113–114).
- Cita Terence Tao comparando o GPT-o1 a um 'estudante de pós-graduação medíocre, mas não completamente incompetente' para ilustrar por que modelos mais capazes exigem avaliação especializada (p. 114).
- Documenta a saturação de benchmarks (GLUE [2018]→SuperGLUE [2019], NaturalInstructions [2021]→Super-NaturalInstructions [2022], MMLU [2020]→MMLU-Pro [2024]) e cita Balduzzi / Anthropic sobre avaliar inteligência geral difícil de definir (pp. 115–116).
- Apresenta o salto de artigos em Chang et al. (2023) (Figura 3-1: 2/mês jan/2023 → 33+/mês jun/2023), repositórios open source de eval no top 1.000 GitHub (Figura 3-2: 40+ → 50+ em mai/2024) e ranking de categorias com Evals em último (~40 vs. Modeling & training ~121, Figura 3-3) (pp. 116–118).

**Inferência:**
- Como ferramentas open source de avaliação ainda formam a menor categoria da pilha de IA (Figura 3-3), times devem montar harnesses leves combinando checagens determinísticas, juízes de IA e auditorias humanas em vez de esperar um framework único pronto.
- Benchmarks saturados como o MMLU original ainda servem como teste de sanidade contra regressões catastróficas, mas nunca para escolher entre modelos de fronteira.

*O checklist de lançamento orientado a avaliação abaixo é um fluxo original traduzindo o princípio de desenvolvimento orientado a avaliação de Chip Huyen para um assistente de políticas de atendimento.*

### Exemplo Prático (Criado): Portão de Avaliação para Assistente de Políticas (Prevenindo uma Falha Estilo Air Canada)
- **Cenário:** Um time de suporte aéreo quer lançar um chatbot para responder políticas de reembolso, bagagem e tarifa de luto antes mesmo de escrever prompts ou escolher um LLM.
- **Implementação:** Crie primeiro uma suíte de 120 casos-ouro: 60 consultas padrão de política, 30 casos limítrofes (luto/médico/clima) e 30 armadilhas adversariais de invenção de política exigindo recusa explícita ou citação da cláusula exata.

```text
Step 0 (Before Prompting): Build 120-case eval suite (standard + edge + policy-invention traps)
Gate 1 (Deterministic):    100% valid policy clause ID cited; 0 unauthorized discount promises
Gate 2 (AI Judge + Audit): Faithfulness against policy doc >= 98%, spot-checked by legal team
Ship Rule:                 No model or prompt change ships unless all 30 trap cases pass 100%
```

- **Resultado:** Cada ajuste de prompt, troca de retriever RAG ou atualização de modelo passa por um portão objetivo contra alucinações com risco jurídico antes de chegar aos clientes.

### Como Aplicar
1. Escreva métricas explícitas de sucesso e modos inaceitáveis de falha (jurídico, factual, formato, latência) antes de desenhar prompts ou escolher modelo.
2. Cure fatias de teste específicas do domínio refletindo a dificuldade real de produção em vez de depender só de benchmarks públicos saturados como GLUE ou MMLU original.
3. Versione e renove continuamente as suítes de avaliação sempre que modelos saturarem os testes atuais ou surgirem novas falhas em produção.
- **Onde usar:** Toda aplicação de IA em produção, especialmente fluxos voltados a clientes, regulados ou de alta responsabilidade jurídica.
- **Quando NÃO usar:** Não construa um harness pesado de várias semanas para um protótipo descartável de 2 horas antes de validar o valor básico do produto.
- **Verificação:** Existe um dataset de avaliação versionado e específico da tarefa com portões automatizados de aprovação/falha antes da otimização de prompts ou modelos.

### Trade-Offs e Erros Comuns
- **Benchmarks públicos padronizados vs. Evals privados customizados de domínio?** Benchmarks públicos (MMLU-Pro, HumanEval) são gratuitos e comparáveis entre fornecedores, mas sofrem contaminação e saturação rápida; evals privados de domínio preveem fielmente risco e satisfação em produção, mas exigem curadoria inicial e manutenção contínua.
- [Erro comum] Lançar um chatbot para clientes após testar manualmente 5–10 prompts ('vibe-check') sem suíte automatizada de regressão.
- [Erro comum] Escolher entre modelos de fronteira usando benchmarks saturados (ex.: MMLU original ou GLUE) cujas notas se aglomeram dentro da margem de ruído.

### Links
- [prerequisite] **ai-engineering/evaluate-ai-systems**: O Capítulo 4 operacionaliza esses desafios de avaliação em critérios concretos, fluxos de seleção de modelos e um pipeline de avaliação em 3 passos.
- [complements] **working-effectively-legacy-code/ch02-working-with-feedback**: O desenvolvimento orientado a avaliação espelha diretamente os testes de caracterização de Feathers antes de alterar sistemas opacos.

- **Termos de busca:** evaluation-driven development TDD Air Canada bereavement fare Terence Tao GPT-o1 mediocre graduate student benchmark saturation GLUE SuperGLUE NaturalInstructions MMLU MMLU-Pro Balduzzi Anthropic Chang 2023 GitHub top 1000 AI repos evals lag 40 vs 121

---

## §3.2 · Métricas Teórico-Informacionais de Modelagem de Linguagem: Entropia, Entropia Cruzada, BPC/BPB e Perplexidade (pp. 118–125)

> **Ideia simples:** A entropia mede quanta informação (incerteza) um idioma carrega por token; a entropia cruzada mede quão difícil é para um modelo prever esse idioma; BPC/BPB normalizam entre tokenizadores diferentes; e a perplexidade exponencia a entropia cruzada num 'fator de ramificação efetivo' intuitivo. Todas são ligadas matematicamente — mas o pós-treino quebra a perplexidade bruta como métrica de qualidade.

Todas as quatro métricas centrais de modelagem de linguagem — entropia, entropia cruzada, bits por caractere/byte (BPC/BPB) e perplexidade — são transformações matemáticas exatas umas das outras. A **Entropia** (Claude Shannon, 1951) quantifica a informação média (ou bits binários mínimos por token) necessária para codificar a distribuição verdadeira $P$: $H(P) = -\sum_x P(x)\log_2 P(x)$. No exemplo do quadrado (Figura 3-4): uma linguagem de 2 tokens (superior/inferior, $P=1/2$) tem $H=1$ bit/token, enquanto uma de 4 tokens (quatro quadrantes, $P=1/4$) carrega mais informação por token e tem $H=2$ bits/token.

A **Entropia Cruzada** mede quão difícil é para um modelo com distribuição aprendida $Q$ prever texto da distribuição real $P$: $H(P, Q) = -\sum_x P(x)\log_2 Q(x) = H(P) + D_{KL}(P \parallel Q)$, onde $D_{KL} \ge 0$ (zero somente se $Q=P$). Ponto fundamental: **a entropia cruzada é assimétrica**, ou seja, $H(P, Q) \neq H(Q, P)$ — a entropia cruzada de $Q$ em relação a $P$ difere da entropia cruzada de $P$ em relação a $Q$. Logo $H(P,Q) \ge H(P)$: nenhum modelo supera a entropia intrínseca do idioma. Como modelos usam tokenizadores diferentes, bits/token brutos não são comparáveis entre vocabulários distintos. **BPC (Bits-per-Character)** divide a entropia cruzada pela média de caracteres por token: no cálculo exato da autora (p. 121), se a entropia cruzada é de **6 bits/token** e cada token tem em média **2 caracteres/token**, então **$BPC = 6 / 2 = 3$ bits/caractere**. Ainda assim, o BPC varia conforme o **esquema de codificação de caracteres** — no **ASCII**, cada caractere usa **7 bits**, enquanto no **UTF-8** um caractere pode usar entre **8 e 32 bits**. Para padronizar entre codificações, usa-se **BPB (Bits-per-Byte)**, quantos bits o modelo precisa para representar um byte do texto original: continuando o exemplo exato, com $BPC = 3$ bits/caractere e ASCII usando $7\text{ bits} = \frac{7}{8}\text{ byte}$ por caractere, **$BPB = 3 / (7/8) = 24/7 \approx 3{,}43$ bits/byte**. Isso dá uma **interpretação direta de compressão**: ao representar cada byte original (8 bits) com apenas $3{,}43$ bits ($3{,}43 / 8 \approx 42{,}9\%$), o modelo consegue **comprimir o texto original de treino para menos da metade do seu tamanho original**.

A **Perplexidade** é a exponencial da entropia cruzada: $PPL(P, Q) = 2^{H(P, Q)}$ quando medida em **bits** ($\log_2$) ou $e^{H(P, Q)}$ quando medida em **nats** ($\ln$, padrão no PyTorch e TensorFlow pois $d(\ln x)/dx = 1/x$). Para uma sequência $x_1, \dots, x_N$, $PPL = (\prod_{i=1}^N 1/P(x_i \mid x_{<i}))^{1/N}$. Intuitivamente, indica o número efetivo de opções igualmente prováveis ao prever o próximo token: na linguagem de 2 tokens, $PPL = 2^1 = 2$; na de 4 tokens, $PPL = 2^2 = 4$. Reportar perplexidade evita a confusão entre bits e nats.

**Interpretação, Limites e Casos de Uso da Perplexidade:** Cinco regras práticas: (1) **Mais dados e modelos maiores reduzem a perplexidade** — a Tabela 3-1 mostra queda monotônica no GPT-2 de 117M até 1542M em todos os 10 datasets (ex.: LAMBADA cai de 35,13 para 8,63; WikiText2 de 29,41 para 18,34; 1BW de 75,20 para 42,16). (2) **Textos mais estruturados/previsíveis têm menor perplexidade**. (3) **Vocabulários maiores tendem a elevar a perplexidade por token** e **contextos mais longos a reduzem** — compare apenas sob mesmo dataset, vocabulário e janela de contexto (ou converta para BPB). (4) **O pós-treino (SFT e RLHF) invalida a perplexidade como proxy de qualidade**: o alinhamento afunila a distribuição para um estilo específico de assistente (colapso de entropia), podendo *aumentar* a perplexidade em texto geral enquanto melhora drasticamente a utilidade prática. Da mesma forma, a **quantização** — reduzir a precisão numérica e o consumo de memória do modelo — **também pode alterar a perplexidade de maneiras inesperadas** (p. 124). (5) **Usos operacionais valiosos**: detecção de **contaminação de dados** (perplexidade anormalmente baixa em texto memorizado), **deduplicação**, **detecção de anomalias** e **detecção de texto gerado por IA**.

### Princípio: Use BPB para Comparar Pré-Treino Entre Tokenizadores, Nunca Perplexidade para Assistentes Pós-Treinados
- **Regra:** Normalize a entropia cruzada para Bits-per-Byte (BPB) ao comparar modelos com tokenizadores diferentes no pré-treino e migre de perplexidade para avaliação de tarefa/juiz após SFT ou RLHF.
- **Por que vale:** A perplexidade bruta depende do tamanho do vocabulário e contexto e é distorcida pelo colapso de entropia do pós-treino, enquanto BPB é invariante ao tokenizador e a perplexidade segue ideal para diagnósticos de contaminação e deduplicação.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define Entropia (citando Shannon 1951 n. 7), Entropia Cruzada H(P,Q) = H(P) + D_KL(P||Q) destacando a assimetria H(P,Q) != H(Q,P), BPC/BPB com o cálculo exato (6 bits/token, 2 caracteres/token → BPC = 6/2 = 3 bits/caractere; ASCII 7 bits = 7/8 byte vs. UTF-8 8–32 bits → BPB = 3/(7/8) = 24/7 ≈ 3,43 bits/byte, comprimindo o texto para menos da metade [~42,9%] do tamanho original) e Perplexidade em bits (2^H) vs. nats (e^H no PyTorch/TensorFlow) (pp. 119–122).
- Ilustra entropia e perplexidade pelas linguagens de posição no quadrado de 2 tokens (1 bit, PPL=2) vs. 4 tokens (2 bits, PPL=4) (Figura 3-4, p. 120).
- Apresenta a tabela completa de perplexidade/acurácia do GPT-2 (117M, 345M, 762M, 1542M) em 10 datasets (Tabela 3-1, p. 124) e detalha ressalvas (vocabulário, contexto, colapso de entropia no pós-treino e alterações inesperadas por quantização na p. 124) mais usos em contaminação, deduplicação e detecção de anomalias/texto de IA (pp. 122–125).

**Inferência:**
- Ao avaliar se um checkpoint base open-weights adere a um corpus proprietário (ex.: português jurídico brasileiro ou COBOL) antes de investir em pré-treino contínuo ou finetuning, calcular BPB entre tokenizadores candidatos oferece um diagnóstico rápido sem rótulos.
- Monitorar picos súbitos de perplexidade em prompts recebidos em produção pode atuar como sinal leve de fora-de-distribuição (OOD) ou anomalia de injeção de prompt.

*O trecho Python diagnóstico abaixo é uma implementação original das fórmulas exatas de BPB e Perplexidade das pp. 119–122 de Chip Huyen.*

### Exemplo Prático (Criado): Comparação Justa por BPB Entre Tokenizadores e Diagnóstico de Contaminação
- **Cenário:** Um time de ML compara dois modelos base com tokenizadores diferentes (Modelo A: 32K vocabulário, Modelo B: 128K) em um corpus privado de 10MB e quer medir compressão justa e checar vazamento de dados.
- **Implementação:** Converta perdas de entropia cruzada em log natural do PyTorch (nats) para bits (`loss_nats / ln(2)`), calcule a Perplexidade exata (`exp(loss_nats)`) e normalize pelo total de bytes UTF-8 (`total_bits / total_utf8_bytes`) para obter BPB independente do tokenizador.

```text
import math

def lm_metrics(loss_nats_per_tok: float, avg_chars_per_tok: float, bits_per_char_encoding: int = 7):
    ce_bits = loss_nats_per_tok / math.log(2)          # bits/token
    ppl = math.exp(loss_nats_per_tok)                  # == 2 ** ce_bits
    bpc = ce_bits / avg_chars_per_tok                  # bits/character
    bpb = bpc / (bits_per_char_encoding / 8.0)         # bits/byte
    compression_ratio = bpb / 8.0                      # fraction of original 8-bit byte
    return {"ce_bits": round(ce_bits, 3), "ppl": round(ppl, 2), "bpc": round(bpc, 3), "bpb": round(bpb, 2), "compressed_pct": round(compression_ratio * 100, 1)}

# Book worked check (p. 121): CE = 6 bits/token, avg 2 chars/token -> BPC = 6/2 = 3 bits/char
# ASCII = 7 bits = 7/8 byte -> BPB = 3 / (7/8) = 24/7 ~= 3.43 bits/byte (3.43/8 ~= 42.9%, <50% of original size!)
```

- **Resultado:** Elimina a distorção do tamanho do vocabulário ao comparar Modelo A vs. Modelo B e sinaliza parágrafos com PPL suspeitamente baixa para revisão de contaminação.

### Como Aplicar
1. Verifique se seu framework emite entropia cruzada em nats (PyTorch/TF, base e) ou bits (base 2) antes de calcular a perplexidade.
2. Normalize a entropia cruzada para BPC ou BPB sempre que comparar modelos com tokenizadores ou tamanhos de vocabulário diferentes.
3. Restrinja comparações por perplexidade a modelos base pré-treinados ou diagnósticos de anomalia/contaminação — nunca use perplexidade para ranquear modelos de chat pós-treinados (SFT/RLHF).
- **Onde usar:** Monitoramento de checkpoints de pré-treino, triagem de aderência de modelos base ao domínio, checagem de contaminação de benchmarks e deduplicação de corpus.
- **Quando NÃO usar:** Não use perplexidade para avaliar seguimento de instruções, segurança, raciocínio ou assistentes pós-treinados — menor perplexidade não equivale a resposta mais útil.
- **Verificação:** Avaliações entre modelos declaram explicitamente a base (bits vs. nats), janela de contexto e BPB normalizado por tokenizador em vez de perplexidade bruta isolada.

### Trade-Offs e Erros Comuns
- **Perplexidade bruta vs. Bits-per-Byte (BPB) para comparar foundation models?** A perplexidade tem interpretação intuitiva de 'opções efetivas de próximo token' e evita ambiguidade bits vs. nats, mas quebra entre tokenizadores diferentes; BPB exige normalização por bytes, porém permite comparações estritamente justas entre tokenizadores e idiomas.
- [Erro comum] Comparar perplexidade bruta por token entre um Llama-2 de 32K vocabulário e um Llama-3 de 128K como se medissem a mesma unidade.
- [Erro comum] Rejeitar um checkpoint SFT/RLHF apenas porque sua perplexidade em texto geral subiu em relação ao modelo base.

### Links
- [extends] **ai-engineering/understanding-foundation-models**: Conecta-se diretamente ao objetivo de pré-treino, tokenizadores e afunilamento de distribuição (colapso de entropia) do Capítulo 2.
- [complements] **deep-learning-python-3e/ch15-language-models-transformers**: Complementa a implementação de perda de entropia cruzada categórica para modelagem de linguagem autorregressiva no Capítulo 15 do DLWP3.

- **Termos de busca:** entropy Shannon 1951 cross entropy KL divergence H(P,Q) BPC BPB bits per byte 3.43 perplexity PPL 2^H e^H nat bit PyTorch TensorFlow GPT-2 Table 3-1 LAMBADA WikiText2 post-training entropy collapse contamination deduplication AI text detection asymmetric H(P,Q) != H(Q,P) 6 bits/token 2 characters BPC=3 ASCII 7 bits UTF-8 8-32 bits 24/7 42.9% compression less than half quantization

---

## §3.3 · Avaliação Exata: Corretude Funcional (pass@k), Correspondência Exata, Similaridade Lexical vs. Semântica e Embeddings Multimodais (pp. 125–136)

> **Ideia simples:** Sempre que uma tarefa pode ser executada e verificada (código, SQL, bots de jogos, otimização de energia), corretude funcional (como pass@k) é o padrão-ouro. Quando não pode ser executada, compara-se a saída contra dados de referência via correspondência exata, sobreposição lexical (BLEU/ROUGE/CIDEr — rápida mas cega ao significado) ou similaridade semântica com embeddings densos de texto e multimodais (similaridade de cosseno, BERTScore, CLIP).

**Avaliação Exata vs. Subjetiva (p. 125):** Antes de detalhar métricas, Chip Huyen traça a fronteira entre **avaliação exata** e **avaliação subjetiva**. A **avaliação exata** produz um julgamento determinístico e sem ambiguidade — por exemplo, numa questão de múltipla escolha cujo gabarito é A, marcar B é inequivocamente errado, assim como testes unitários e correspondência exata. A **avaliação subjetiva** varia conforme o avaliador: corrigir uma redação muda entre corretores e até a mesma pessoa em momentos diferentes pode dar notas distintas (embora rubricas claras tornem a correção mais próxima do exato). Crucialmente, **IA como juiz (Seção 3.4) é subjetiva**, pois o veredito muda conforme o modelo juiz e o prompt. **1. Corretude Funcional (Padrão-Ouro Quando Verificável):** Executa a saída da IA em um ambiente real para testar se cumpre o objetivo. Geração de código é o caso canônico: **HumanEval** da OpenAI (Chen et al., 2021) fornece uma docstring Python (`has_close_elements(numbers: List[float], threshold: float) -> bool`) e testes unitários (`def check(candidate):` com 7 `assert`s, pp. 126–127), e **MBPP** cobre Python básico. Mede-se com **pass@k**: geram-se $k$ soluções por problema; resolve-se o problema se *qualquer* das $k$ amostras passar em todos os testes (`pass@1 <= pass@3 <= pass@10`; ex.: 5 de 10 resolvidos com $k=3$ resulta em `pass@3 = 50%`). Além de código, benchmarks SQL (**Spider**, **BIRD-SQL**, **WikiSQL**) validam execução em bancos reais, bots de jogos (Tetris) usam pontuação e agendadores medem economia de energia — embora, como observa a Nota 11, avaliar uma etapa parcial (um lance de xadrez) seja muito mais difícil que avaliar o resultado final.

**2. Medidas de Similaridade Contra Dados de Referência:** Quando não há execução direta (tradução, resumo, QA aberto), compara-se a saída a pares `(entrada, respostas de referência)` (`ground truths` / respostas canônicas; métricas baseadas em referência vs. sem referência). **Gargalo de Geração de Dados de Referência (pp. 127–128):** A avaliação baseada em referência fica limitada por quanto e quão rápido se consegue gerar dados de referência. Referências criadas por humanos tratam o desempenho humano como padrão-ouro, mas são caras e lentas — levando muitos times a gerar referências sintéticas com IA e aplicar revisão humana (muito mais leve do que escrever do zero). Existem quatro mecanismos: julgamento por avaliador (Seção 3.4), **Correspondência Exata**, **Similaridade Lexical** e **Similaridade Semântica**. A **Correspondência Exata** é binária (0 ou 1) e só funciona para respostas curtas e rígidas. Flexibilizar para **contenção de substring** (aceitar qualquer saída que contenha a referência) cria falsos positivos perigosos: na pergunta `'Em que ano nasceu Anne Frank?'` (nascida em **12 de junho de 1929**, referência **`1929`**), se o modelo responder **`'September 12, 1929'`**, a resposta contém `'1929'` e é **aceita erroneamente** mesmo estando factualmente errada (pp. 129–130)! A **Similaridade Lexical** mede sobreposição superficial em `[0, 1]` usando **casamento aproximado de strings (fuzzy matching / distância de edição)** com quatro operações: **deleção** (`brad -> bad`), **inserção** (`bad -> bard`), **substituição** (`bad -> bed`) e **transposição** (trocar duas letras adjacentes, ex.: `mats -> mast` — contada como **1 edição** no Damerau-Levenshtein ou **2 edições**: uma deleção + uma inserção no Levenshtein padrão; pp. 130–131); além de **sobreposição de n-gramas**, **BLEU**, **ROUGE**, **METEOR++**, **TER** e **CIDEr**. São baratas e determinísticas, mas falham em significado e qualidade das referências: (a) **Figura 3-5 (Fuyu)** — a legenda exata `'A nighttime view of Big Ben and the Houses of Parliament.'` recebeu **CIDEr 0,4** porque as 5 referências genéricas só falavam de 'clock tower'; (b) **Achado do WMT 2023 sobre referências ruins (Freitag et al., 2023, p. 131)** — os organizadores descobriram **muitas traduções de referência humanas ruins** no dataset, motivo central pelo qual **métricas sem referência (reference-free)** se tornaram fortes concorrentes das métricas baseadas em referência em correlação com julgamento humano; e (c) **HumanEval (Chen et al., 2021)** provou que BLEU atribui notas parecidas a códigos corretos e incorretos.

**3. Similaridade Semântica e Embeddings:** Mapeia textos em vetores numéricos densos (**embeddings**) que capturam significado, comparando $A$ e $B$ pela **Similaridade de Cosseno**: $\text{cos}(A, B) = \frac{A \cdot B}{\|A\|\|B\|} \in [-1, 1]$ (**`+1`** = embeddings idênticos, **`-1`** = embeddings opostos; p. 133), onde $A \cdot B$ é o produto escalar e $\|A\| = \sqrt{\sum_i A_i^2}$ é a **norma Euclidiana ($L_2$)** (ex.: para $A = [0{,}11, 0{,}02, 0{,}54]$, $\|A\| = \sqrt{0{,}11^2 + 0{,}02^2 + 0{,}54^2}$; p. 133). **Por que entra em Avaliação Exata mas tem lado subjetivo (p. 133):** Chip Huyen destaca explicitamente que a escolha do algoritmo de embedding é subjetiva (algoritmos diferentes geram embeddings distintos), **porém, dados dois embeddings fixos, a similaridade de cosseno entre eles é calculada de forma exata/determinística**. Métricas dedicadas incluem **BERTScore** (similaridade contextual por token) e **MoverScore** (Word Mover's Distance). A Tabela 3-2 lista dimensões padrão de mercado: **BERT-base = 768**, **BERT-large = 1.024**, **CLIP = 512/512**, **OpenAI `text-embedding-3-small` = 1.536**, **OpenAI `text-embedding-3-large` = 3.072**, **Cohere `embed-english-v3.0` = 1.024** e **Cohere `embed-english-light-v3.0` = 384** — ranqueados no **MTEB** (Massive Text Embedding Benchmark). **Embeddings multimodais conjuntos** ampliam isso para múltiplas modalidades: o **CLIP** (Radford et al., 2021, Figura 3-6) projeta texto ($W_t$) e imagem ($W_v$) no mesmo espaço de 512 dimensões via similaridade de cosseno; **ULIP** une nuvens 3D + imagem + texto; e o **ImageBind** da Meta alinha 6 modalidades (imagem, texto, áudio, profundidade, térmico e IMU). Ressalva essencial: a qualidade da similaridade semântica é limitada pelo modelo de embedding — embeddings fracos perdem negações, números e contradições factuais sutis.

### Princípio: Prefira Execução Funcional à Sobreposição Lexical e Nunca Confie em Métricas Lexicais para Significado Aberto
- **Regra:** Use testes funcionais executáveis (pass@k, execução SQL, validadores de esquema) sempre que possível; recorra a similaridade semântica por embeddings ou juízes de IA — não a BLEU/ROUGE/CIDEr — quando respostas válidas admitirem múltiplas formulações.
- **Por que vale:** Métricas lexicais punem saídas factualmente superiores que usam palavras diferentes (legenda do Big Ben do Fuyu levando CIDEr 0,4) e premiam código sintaticamente parecido mas quebrado (falha do BLEU no HumanEval).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Percorre o problema exato `has_close_elements` e os 7 `assert`s do HumanEval, define `pass@k` (5/10 com k=3 = 50%, pass@1 <= pass@3 <= pass@10) e cita MBPP, Spider, BIRD-SQL, WikiSQL, bots de Tetris e otimização de energia (pp. 126–127, n. 11).
- Define avaliação exata vs. subjetiva (p. 125; IA como juiz é subjetiva), explica o gargalo de geração de dados de referência (humano caro vs. sintético por IA + revisão humana, pp. 127–128), contrasta Correspondência Exata e o contraexemplo de substring de Anne Frank (nascida em 12/06/1929, ref `'1929'` aceitando falsamente `'September 12, 1929'`, pp. 129–130), lista as 4 operações de edição incluindo transposição (`mats -> mast`, 1 vs. 2 edições, pp. 130–131), detalha Fuyu Big Ben CIDEr=0,4 (Figura 3-5), cita referências humanas ruins no WMT 2023 tornando métricas sem referência competitivas (Freitag et al., 2023, p. 131) e aponta a falha do BLEU no HumanEval (pp. 127–133).
- Define a Similaridade de Cosseno e a norma Euclidiana L2 explícita ||A|| = sqrt(sum(A_i^2)) (exemplo [0,11, 0,02, 0,54]), explica por que similaridade semântica entra em avaliação exata apesar da escolha subjetiva do embedding (exata dados dois embeddings fixos, p. 133), BERTScore, MoverScore, Tabela 3-2 de Embeddings (BERT 768/1024, CLIP 512/512, OpenAI 1536/3072, Cohere 1024/384), MTEB, arquitetura de projeção dupla do CLIP (Figura 3-6, W_t e W_v), ULIP e ImageBind (pp. 133–136).

**Inferência:**
- Em sistemas reais, verificação funcional e avaliação semântica/por juiz funcionam em camadas: rode asserções determinísticas baratas primeiro (esquema JSON, execução SQL, testes em sandbox) e reserve similaridade semântica ou juízes de IA para a prosa aberta restante.
- Como a similaridade de cosseno em embeddings pode pontuar frases opostas ('aprovado' vs. 'não aprovado') acima de 0,85, nunca confie apenas em cosseno para verificação factual ou de políticas — combine com NLI ou um juiz de IA.

*O script de avaliação em camadas abaixo é um exemplo original combinando os padrões de pass@k, normalização de correspondência exata e similaridade de cosseno do Capítulo 3.*

### Exemplo Prático (Criado): Avaliação Exata em Camadas: Execução SQL (pass@k) Antes de Pontuação Semântica
- **Cenário:** Um copiloto analítico converte perguntas financeiras em linguagem natural em consultas SQL e uma explicação executiva de 2 frases.
- **Implementação:** Avalie o SQL por corretude funcional (execute em banco de teste somente leitura e compare as tabelas retornadas com pass@1 e pass@3 — nunca BLEU sobre o texto SQL!) e avalie o resumo de 2 frases por similaridade semântica + checagem factual.

```text
# Layer 1: Functional Correctness (SQL execution, inspired by Spider/BIRD-SQL)
def eval_sql_pass_at_k(candidates, gold_rows, db):
    return any(db.execute(sql).fetchall() == gold_rows for sql in candidates)

# Layer 2: Semantic Similarity (cosine on normalized embeddings)
import numpy as np
def cosine_sim(a, b):
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))
```

- **Resultado:** Consultas SQL equivalentes (ordem de `JOIN`, aliases, CTE vs. subconsulta) pontuam com 100% de precisão na execução funcional em vez de sofrerem penalização falsa por BLEU ou string exata.

### Como Aplicar
1. Identifique cada parte da saída com oráculo executável (testes unitários, execução SQL, esquema JSON, verificador matemático) e avalie funcionalmente primeiro.
2. Ao usar correspondência exata para respostas curtas fechadas, restrinja estritamente o formato de saída (ou extraia o token canônico) para que formulações como 'Ela nasceu em 1929' não gerem zeros falsos.
3. Para texto aberto ou saídas multimodais sem oráculo executável, escolha embeddings bem posicionados no MTEB ou família CLIP (combinando com juízes de IA quando negação/factualidade importar) em vez de BLEU/ROUGE.
- **Onde usar:** Assistentes de código, pipelines texto-para-SQL, extração estruturada, benchmarks de recuperação RAG e pareamento imagem-texto.
- **Quando NÃO usar:** Não use BLEU, ROUGE ou CIDEr como portão de resumo ou legenda criativa/rica em entidades onde maior especificidade diverge de legendas de referência genéricas.
- **Verificação:** Artefatos executáveis rodam em sandbox isolado para pass@k funcional e checagens de texto baseadas em referência evitam métricas lexicais não calibradas.

### Trade-Offs e Erros Comuns
- **Métricas lexicais (BLEU/ROUGE) vs. Embeddings semânticos (BERTScore/Cosseno) vs. Testes funcionais?** Testes funcionais são 100% fiéis ao sucesso da tarefa, mas exigem sandboxes executáveis e suítes de testes; métricas lexicais rodam em microssegundos mas são cegas a paráfrases e especificidade (Fuyu CIDEr 0,4); embeddings semânticos lidam bem com paráfrases a baixo custo, mas podem ignorar negações e inversões factuais sutis.
- [Erro comum] Avaliar código Python ou SQL gerado com BLEU ou similaridade de string em vez de executá-lo contra casos de teste ou um banco de dados.
- [Erro comum] Tratar alta similaridade de cosseno (>0,85) entre resposta candidata e referência como prova de equivalência factual sem checar negações ou exatidão numérica.

### Links
- [prerequisite] **ai-engineering/rag-and-agents**: O Capítulo 6 reutiliza diretamente embeddings densos, seleção via MTEB e similaridade de cosseno como motor de recuperação em arquiteturas RAG.
- [complements] **deep-learning-python-3e/ch14-text-classification**: Conecta-se à explicação fundamental de embeddings aprendidos e semântica vetorial no Capítulo 14 do DLWP3.

- **Termos de busca:** exact evaluation functional correctness HumanEval has_close_elements pass@k MBPP Spider BIRD-SQL WikiSQL exact match Anne Frank 1929 lexical similarity Levenshtein n-gram BLEU ROUGE METEOR TER CIDEr Fuyu Big Ben 0.4 WMT 2023 semantic similarity cosine BERTScore MoverScore embeddings Table 3-2 MTEB CLIP ULIP ImageBind exact vs subjective evaluation reference bottleneck Anne Frank September 12 1929 substring containment transposition Damerau-Levenshtein mats mast WMT 2023 Freitag bad references reference-free L2 Euclidean norm sqrt(sum(A_i^2)) 0.11 0.02 0.54

---

## §3.4 · IA como Juiz: Modos, Design de Rubricas, Variância do Sistema Acoplado, Ambiguidade de Critérios, Vieses Sistemáticos e Juízes Especializados (pp. 136–148)

> **Ideia simples:** Usar um LLM para avaliar as saídas de outro LLM virou padrão de indústria (58% na pesquisa da LangChain, 85% de concordância humana no MT-Bench) por ser rápido, dispensar referências e explicar sua decisão. Porém, um juiz de IA é um sistema acoplado (prompt + modelo + amostragem) sujeito a não-determinismo, divergências silenciosas de critérios entre ferramentas e fortes vieses de auto-favorecimento, posição e verbosidade.

**Por Que IA como Juiz Dominou a Indústria:** Frente à avaliação humana (lenta, cara e difícil de escalar) e métricas lexicais (rígidas e dependentes de referência), juízes de IA são rápidos, baratos, flexíveis a rubricas customizadas, funcionam **sem dados de referência** e entregam **justificativas auditáveis em linguagem natural** junto à nota (Figura 3-7: GPT-4 dá `4,5/5` listando explicitamente Pontos Fortes — Clareza, Evidência, Concisão — e Áreas de Melhoria — Fluxo). No relatório **State of AI da LangChain (2023)**, **58%** das avaliações na plataforma já eram feitas por juízes de IA (p. 137). Estudos confirmam forte alinhamento humano: **Zheng et al. (2023, MT-Bench)** mediram **85%** de concordância do GPT-4 com humanos — acima dos **81%** de concordância humano-humano — e o **AlpacaEval** reportou **correlação de Spearman de 0,98** com o Chatbot Arena.

**Como Usar IA como Juiz (3 Modos, 3 Elementos do Prompt e Hierarquia de Escalas):** Há três modos distintos (pp. 138–139): (1) **Pontual / autocontido** `(Pergunta, Resposta) -> Nota` (sem referência); (2) **Baseado em referência** `(Pergunta, Referência, Resposta) -> Nota`; e (3) **Comparação par-a-par** `(Pergunta, Resposta A, Resposta B) -> Vencedor`, que alimenta **três fluxos principais**: gerar **dados de preferência para alinhamento no pós-treino**, **seleção em test-time compute** (escolher a melhor amostra gerada) e **ranqueamento comparativo de modelos**. A Tabela 3-3 cataloga critérios embutidos não padronizados (Azure AI Studio, MLflow.metrics, LangChain Criteria Evaluation, Ragas). **Três Elementos Formais de um Prompt de Juiz (p. 140):** Todo prompt de juiz deve explicitar: (1) **Tarefa (Task)** (o que avaliar), (2) **Critérios (Criteria)** (instruções detalhadas + exemplos calibrados com justificativa, como no prompt de relevância do Azure AI Studio) e (3) **Sistema de pontuação (Scoring system)** — escolhendo entre **classificação** (ex.: `bom/ruim`, `relevante/irrelevante/neutro`), **numérico discreto** (ex.: `1–5`) ou **numérico contínuo** (ex.: `0–1`). **Hierarquia Empírica dos Sistemas de Pontuação (p. 140):** Como modelos de linguagem lidam melhor com texto do que com números: (a) **classificação supera pontuação numérica**; (b) entre sistemas numéricos, **discreto supera contínuo**; e (c) **intervalos discretos mais amplos degradam o desempenho** (a faixa discreta típica recomendada é **1 a 5**). Incluir exemplos few-shot ancorados por nota e justificativa eleva ainda mais a qualidade.

**Limitações e Vieses Sistemáticos (Armadilhas de Produção):** Chip Huyen destaca que um juiz de IA NÃO é apenas um modelo — é um **sistema acoplado = Template de Prompt + Modelo + Configurações de Amostragem** (Figura 3-8); alterar qualquer um dos três cria outro juiz. Cinco limitações exigem mitigação: (1) **Inconsistência (não-determinismo)** — entradas idênticas geram notas variáveis; **Zheng et al. (2023)** mostraram que incluir exemplos de avaliação (few-shot) no prompt elevou a consistência do GPT-4 de **65% para 77,5%**, mas alertaram que alta consistência não implica alta acurácia e que prompts mais longos **quadruplicaram (4×)** o gasto de API. (2) **Ambiguidade de Critérios Entre Ferramentas (Tabela 3-4)** — nunca confie em nomes opacos de métricas! Para o mesmo rótulo `'Faithfulness'`, o **MLflow** pede nota `1–5`, o **Ragas** decompõe afirmações em `0 ou 1` e o **LlamaIndex** usa `YES/NO` binário instruindo explicitamente `'Answer YES if any of the context supports the information, even if most of the context is unrelated'` (Tabela 3-4, p. 143). (3) **Custo e Latência** — mitigue via **amostragem (spot-checking)** ou avaliação assíncrona offline. (4) **Vieses Sistemáticos**: (a) **Auto-viés (self-bias)** — Zheng et al. (2023) mediram **GPT-4 favorecendo suas próprias respostas em +10%** e **Claude-v1 em +25%**; (b) **Viés de posição** — juízes LLM favorecem sistematicamente a **primeira** opção em comparações par-a-par (enquanto humanos tendem ao viés de recência na segunda) — mitigue invertendo a ordem A/B; (c) **Viés de verbosidade** — **Wu & Aji (2023)** mostraram que tanto GPT-4 quanto Claude-1 preferem respostas mais longas (**~100 palavras**) com erros factuais em vez de respostas mais curtas e corretas (**~50 palavras**) (p. 145), e **Saito et al. (2023)** observaram que, quando uma resposta tem o dobro do tamanho, o juiz quase sempre escolhe a maior.

**Quais Modelos Podem Atuar Como Juízes? (Mais Forte vs. Mesmo Modelo vs. Juízes Especializados Menores, pp. 145–148):** Três arquiteturas equilibram precisão, custo e independência: (1) **Modelo de fronteira mais forte** (ex.: GPT-4 avaliando 1% do tráfego de um modelo interno barato ou rodando em segundo plano) — alta confiabilidade zero-shot, mas enfrenta **dois desafios estruturais fundamentais (p. 146)**: (a) **o modelo mais forte fica sem nenhum juiz elegível**, e (b) **é necessário um método alternativo de avaliação para determinar qual modelo é o mais forte antes**. (2) **Mesmo modelo / autoavaliação (self-critique / self-ask)** — útil para testes de sanidade e autorrevisão (ex.: detectar `10+3=30` -> corrigir para `13`), apesar do auto-viés. (3) **Juízes menores especializados** — como julgar costuma ser mais fácil do que gerar, modelos compactos treinados em rubricas e escalas específicas rivalizam com generalistas gigantes dividindo-se em **três categorias formais de juízes especializados (pp. 147–148)**: (i) **Modelo de recompensa (Reward model)** — entrada `(prompt, resposta)` -> nota escalar (ex.: **Google Cappy**, 2023, leve com `360M` parâmetros, saída em `[0, 1]`); (ii) **Juiz baseado em referência (Reference-based judge)** — avalia a saída frente a referências: **BLEURT** (Sellam et al., 2020) recebe `(resposta candidata, resposta de referência)` -> nota de similaridade (faixa arbitrária confusa entre `-2,5` e `1,0`, n. 21), enquanto **Prometheus** (Kim et al., 2023) recebe a quádrupla `(prompt, resposta gerada, resposta de referência, rubrica de pontuação)` -> nota `1–5` assumindo que a referência vale `5`; (iii) **Modelo de preferência (Preference model)** — entrada `(prompt, resposta 1, resposta 2)` -> vencedor preferido + justificativa: **PandaLM** (Wang et al., 2023, Figura 3-9 comparando Bloom vs. LLaMA em `'With a little give in them'`, gerando também explicação e uma **resposta de referência**) e **JudgeLM** (Zhu et al., 2023).

### Princípio: Trate Todo Juiz de IA Como um Sistema Versionado e Audite-o Contra Gabarito Humano para Vieses
- **Regra:** Sempre inspecione e versione o prompt exato, o modelo e a amostragem do juiz; inverta a ordem A/B para anular viés de posição, evite julgar um modelo com a própria família quando possível, controle verbosidade e calibre continuamente contra auditorias humanas.
- **Por que vale:** Métricas embutidas opacas implementam escalas incompatíveis silenciosamente (Tabela 3-4), e juízes não calibrados distorcem rankings em +10% a +25% por auto-viés, viés de posição e verbosidade.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cita relatório State of AI 2023 da LangChain (58% das avaliações na plataforma feitas por juízes de IA), Zheng et al. MT-Bench (85% concordância GPT-4/humanos vs. 81% humano/humano), AlpacaEval (correlação 0,98) e o exemplo de explicação 4,5/5 do GPT-4 (Figura 3-7) (pp. 137–138).
- Distingue 3 modos de julgamento (pontual, baseado em referência, par-a-par — alimentando alinhamento no pós-treino, seleção em test-time compute e ranqueamento comparativo), lista critérios nativos (Tabela 3-3), especifica os 3 elementos formais do prompt de juiz (Tarefa, Critérios, Sistema de pontuação) e apresenta a hierarquia empírica de escalas (classificação > numérica; discreta > contínua; faixas discretas maiores degradam o desempenho; faixa típica 1–5) (pp. 138–140).
- Modela o juiz como Prompt + Modelo + Amostragem (Figura 3-8), documenta inconsistência (65% → 77,5% a 4× o custo), expõe definições incompatíveis de Faithfulness em MLflow/Ragas/LlamaIndex (Tabela 3-4) e quantifica auto-viés (GPT-4 +10%, Claude-v1 +25%), viés de primeira posição vs. recência humana e viés de verbosidade (Wu & Aji 2023, Saito et al. 2023) (pp. 141–145).
- Analisa juízes mais fortes (destacando os dois desafios estruturais na p. 146: o modelo mais forte fica sem juiz elegível e exige-se método alternativo para definir qual é o mais forte), autocrítica e as 3 categorias de juízes especializados com I/O exato: Modelo de recompensa (Google Cappy 360M, (prompt, resposta) -> [0,1]), Juiz baseado em referência (BLEURT -2,5..1,0; Prometheus quádrupla -> 1–5 assumindo ref=5) e Modelo de preferência (PandaLM Figura 3-9 + JudgeLM, (prompt, resp1, resp2) -> vencedor + justificativa [+ referência]) (pp. 145–148).

**Inferência:**
- Usar um juiz de outro fornecedor (ex.: Claude julgando OpenAI/Llama, ou um juiz Prometheus/PandaLM ajustado no seu próprio conjunto rotulado) neutraliza diretamente o auto-viés de família e reduz custos.
- Armazene sempre a justificativa textual bruta do juiz junto à nota na telemetria — revisores humanos validam 20 justificativas em minutos e detectam deriva de rubrica imediatamente.

*O protocolo de juiz par-a-par sem viés de posição abaixo é uma implementação original combinando inversão A/B, CoT antes do veredito e auditoria humana do Capítulo 3.*

### Exemplo Prático (Criado): Juiz Par-a-Par Sem Viés de Posição com Rubrica Versionada e Calibração Humana
- **Cenário:** Um time de produto compara o Prompt Candidato v2 contra o Prompt de Produção v1 em 200 consultas de suporte usando um juiz de IA.
- **Implementação:** Fixe modelo do juiz + versão do prompt `judge-v1.3` + `T=0`, exija justificativa breve antes do veredito (`A`, `B` ou `EMPATE`), rode cada par duas vezes (`(v1, v2)` e `(v2, v1)`), declare vencedor apenas se ambas as ordens concordarem (caso contrário `EMPATE`) e faça especialistas avaliarem às cegas 30 pares estratificados para verificar >85% de concordância.

```text
def debiased_pairwise(q, ans_1, ans_2, judge):
    v_ab = judge(q, first=ans_1, second=ans_2)  # returns 'FIRST' | 'SECOND' | 'TIE'
    v_ba = judge(q, first=ans_2, second=ans_1)
    if v_ab == 'FIRST'  and v_ba == 'SECOND': return 'ANS_1'
    if v_ab == 'SECOND' and v_ba == 'FIRST':  return 'ANS_2'
    return 'TIE'  # cancels position bias automatically!
```

- **Resultado:** Elimina viés de primeira posição, gera notas reproduzíveis e versionadas e flagra manipulação por verbosidade na auditoria humana de 30 amostras.

### Como Aplicar
1. Inspecione e versione no repositório o template exato do prompt, snapshot do modelo e parâmetros de amostragem — nunca trate o nome de métrica pronta de uma biblioteca como padronizado.
2. Desenhe rubricas discretas de classificação ou escalas 1–5 ancoradas com explicação CoT antes da nota e inverta a ordem A/B em avaliações par-a-par.
3. Calibre cada novo juiz em uma fatia validada por humanos (medindo precisão/revocação ou taxa de concordância) e agende auditorias humanas periódicas em produção.
- **Onde usar:** Pontuação de qualidade aberta (fundamentação, tom, utilidade, relevância), portões de regressão de prompts/RAG e escala de avaliação offline além da capacidade humana.
- **Quando NÃO usar:** Não use juiz de IA onde uma checagem determinística basta (validade JSON, testes unitários, regex, execução SQL), nem como único aval de segurança em domínios críticos sem supervisão humana.
- **Verificação:** Prompt, modelo e amostragem do juiz estão versionados, a ordem A/B é invertida em execuções par-a-par e a concordância humano-juiz é medida em um conjunto de calibração.

### Trade-Offs e Erros Comuns
- **Juiz generalista de fronteira (GPT-4/Claude) vs. Juiz especializado via finetuning (Prometheus/PandaLM/Cappy)?** Juízes de fronteira dispensam treino e se adaptam instantaneamente via prompt, mas trazem alto custo de API, latência, restrições de privacidade e auto-viés na mesma família; juízes especializados rodam ordens de grandeza mais baratos e rápidos em hardware privado com concordância comparável, ao custo de curar rubricas de treino e manter o modelo.
- [Erro comum] Assumir que 'Faithfulness' no MLflow, Ragas e LlamaIndex calcula a mesma métrica ou escala (a Tabela 3-4 prova que usam 1–5, 0/1 e YES/NO com prompts distintos).
- [Erro comum] Comparar seu prompt no GPT-4 contra um prompt no Claude usando o GPT-4 como único juiz sem inversão de ordem (somando +10% de auto-viés ao viés de primeira posição).

### Links
- [prerequisite] **ai-engineering/evaluate-ai-systems**: O Capítulo 4 aplica juízes de IA à verificação factual (SAFE, SelfCheckGPT) e os integra em um pipeline completo de avaliação em 3 passos.
- [extends] **ai-engineering/prompt-engineering**: As técnicas de instruções explícitas, chain-of-thought e saída estruturada do Capítulo 5 determinam diretamente se um juiz de IA pontua de forma consistente.

- **Termos de busca:** AI as a judge LLM-as-a-judge LangChain 58% Zheng MT-Bench 85% 81% AlpacaEval 0.98 pointwise reference-based pairwise Azure AI Studio MLflow LangChain Ragas LlamaIndex Faithfulness Table 3-3 Table 3-4 coupled system 65% 77.5% self-bias 10% 25% position bias verbosity Wu Aji Saito Cappy 360M BLEURT Prometheus PandaLM JudgeLM Auto-J LangChain 2023 test-time compute Task Criteria Scoring system classification > numerical discrete > continuous 1-5 Wu Aji 100 words 50 words LlamaIndex YES if any part strongest model no eligible judge reward model reference-based judge preference model Prometheus 4-tuple

---

## §3.5 · Avaliação Comparativa e Algoritmos de Ranqueamento: Preferências Lado a Lado, Elo vs. Bradley-Terry/TrueSkill e Limites de Escala (pp. 148–158)

> **Ideia simples:** Humanos e juízes de IA são muito mais consistentes dizendo 'Resposta A é melhor que B' do que dando notas absolutas de 1 a 10. A avaliação comparativa coleta vitórias par-a-par (como o LMSYS Chatbot Arena e a interface lado a lado do ChatGPT) e converte em rankings globais via Elo, Bradley-Terry ou TrueSkill — mas o crescimento quadrático de pares, não-transitividade, prompts ruidosos e cegueira quanto à qualidade absoluta significam que rankings comparativos nunca provam prontidão para produção sozinhos.

**Por Que Avaliação Comparativa e Como Ela Difere de Teste A/B:** Pioneira em LLMs pela Anthropic (2021) e popularizada pelo **LMSYS Chatbot Arena** e interfaces em produção como a **comparação lado a lado do ChatGPT** (Figura 3-10: `'write code to write this dictionary into json'`), a avaliação comparativa pede ao avaliador que escolha entre duas saídas anonimizadas para o mesmo prompt (`A >> B`, `B >> A` ou empate). Chip Huyen alerta que **nem toda pergunta deve ser decidida por preferência** — questões científicas/factuais (`'Há ligação entre radiação de celular e tumores cerebrais?'`) e problemas de matemática que o usuário não sabe resolver exigem corretude, não votação; preferência funciona melhor quando a IA atua como estagiário/assistente em tarefas que o usuário já sabe avaliar. Ela também diferencia de **testes A/B**: no teste A/B cada usuário vê apenas *uma* saída por vez; na avaliação comparativa vê múltiplas saídas simultaneamente para gerar partidas par-a-par (Tabela 3-5 traz o histórico de partidas; Tabela 3-6 exibe 10 pares entre 5 modelos com 1.000 partidas cada — evidenciando não-transitividade real: Modelo 1 vence Modelo 2 em 90% e Modelo 2 vence Modelo 5 em 80%, mas Modelo 1 vence Modelo 5 em apenas 10%!).

**De Vitórias Par-a-Par a Rankings (Elo → Bradley-Terry → TrueSkill):** Três algoritmos transformam partidas em rankings globais: (1) **Sistema Elo** (xadrez) — calcula probabilidade esperada $E_A = 1 / (1 + 10^{(R_B - R_A)/400})$ e atualiza após cada partida. Falha crítica para IA: Elo **depende da ordem das partidas** (reprocessar os mesmos dados em outra ordem altera o ranking!), pois assume habilidade mutável ao longo do tempo, enquanto um checkpoint congelado tem habilidade fixa. (2) **Modelo Bradley-Terry** — adotado pelo LMSYS Chatbot Arena para corrigir essa dependência de ordem. Estima forças latentes $\beta_i$ simultaneamente via máxima verossimilhança em todo o histórico ($P(i \succ j) = e^{\beta_i}/(e^{\beta_i}+e^{\beta_j})$), produzindo notas **independentes da ordem** com intervalos de confiança via bootstrap; o LMSYS reescala para formato estilo Elo (`nota * 400 + 1000`, ancorado em `Llama-13b = 800`). (3) **TrueSkill** (Microsoft/Xbox) — modela a habilidade como distribuição gaussiana $(\mu, \sigma)$, capturando incerteza e disputas multi-jogador.

**Três Desafios Estruturais da Avaliação Comparativa:** (1) **Gargalo de Escala e Não-Transitividade** — pares crescem quadraticamente como $N(N-1)/2$. Em jan/2024, o LMSYS avaliou **57 modelos** (**1.596 pares**) com **244.000 comparações** — média de apenas **153 partidas por par**, amostra minúscula diante da diversidade de tarefas! Os algoritmos assumem **transitividade** ($A \succ B$ e $B \succ C \Rightarrow A \succ C$), mas **Boubdir et al.**, **Balduzzi et al.** e **Munos et al.** mostraram que preferências humanas sobre IA frequentemente violam transitividade. Além disso, incluir um modelo novo ou privado exige disputar contra modelos existentes (podendo reordenar todo o ranking). **Mitigação de escala (p. 153):** substituir pareamento aleatório uniforme por **algoritmos de pareamento que reduzem incerteza (uncertainty-reducing matching)** — parar de enfrentar pares já decididos com alta confiança e amostrar partidas que reduzam ao máximo a incerteza do ranking global. (2) **Falta de Padronização e Qualidade dos Prompts** — uma auditoria de **33.000 prompts do Chatbot Arena** encontrou **180 'hi'/'hello' triviais (0,55%)** e **44 repetições da mesma charada**, além de voluntários generalistas não checarem fatos nem refletirem fluxos corporativos de RAG (mitigado por filtragem de prompts difíceis ou leaderboards privados com especialistas como a Scale). (3) **De Desempenho Comparativo para Desempenho Absoluto (p. 155)** — saber que o Modelo `B` vence o Modelo `A` NUNCA diz se `B` é bom o suficiente para produção, pois **todos os três cenários continuam válidos**: (i) **Modelo B é bom e Modelo A é ruim**; (ii) **tanto A quanto B são ruins**; ou (iii) **tanto A quanto B são bons**. Da mesma forma, se A resolve 70% dos chamados e B vence A em 51% custando 2× mais, a taxa de vitória relativa não basta para a análise custo-benefício. **Por Que a Avaliação Comparativa Tem Futuro Forte (3 Razões, pp. 155–156):** Apesar das limitações, ela permanece vital porque: (a) **comparar pares continua mais fácil do que dar notas absolutas mesmo quando modelos superam escritores humanos** (o artigo do Llama 2, Touvron et al., 2023 mostrou que anotadores ainda diferenciam duas respostas acima da própria capacidade de escrita); (b) **nunca satura** conforme surgem modelos cada vez mais fortes (diferente de benchmarks estáticos que chegam a 100%); e (c) **é mais difícil de burlar (game)** do que benchmarks com gabarito fixo, pois não existe conjunto estático de referências para memorizar — complementando benchmarks offline e testes A/B online.

### Princípio: Use Rankings Comparativos (Bradley-Terry) para Pré-Selecionar Candidatos, Nunca Como Prova de Prontidão Absoluta
- **Regra:** Calcule notas Bradley-Terry independentes da ordem em prompts difíceis e representativos do domínio para filtrar candidatos — e depois valide o lançamento em produção com limiares absolutos de acurácia e segurança da tarefa.
- **Por que vale:** Taxas de vitória par-a-par (70% vs. 51%) medem apenas superioridade relativa sobre um par, enquanto o Elo sofre dependência de ordem e arenas abertas são diluídas por prompts triviais ('hi/hello', charadas repetidas).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Traça a avaliação comparativa à Anthropic (2021) e ao LMSYS Chatbot Arena, contrasta com testes A/B e exibe a UI lado a lado do ChatGPT (Figura 3-10, p. 149).
- Ilustra históricos de partidas (Tabela 3-5, p. 150) e 10 taxas de vitória par-a-par entre 5 modelos com 1.000 partidas cada (Tabela 3-6, p. 151), explicando Elo, a migração do LMSYS para Bradley-Terry (`×400 + 1000`, `Llama-13b = 800`) e o TrueSkill da Microsoft (pp. 150–152).
- Quantifica escalabilidade (LMSYS jan/2024: 57 modelos = 1.596 pares, 244.000 comparações = 153/par) e algoritmos de pareamento redutores de incerteza (p. 153), cita Boubdir/Balduzzi/Munos sobre não-transitividade, relata a auditoria de 33.000 prompts (180 'hi/hello' = 0,55%, 44 charadas), lista os 3 cenários válidos quando B > A (B bom/A ruim; ambos ruins; ambos bons, p. 155) com o caso 70% vs. 51%, e apresenta 3 razões para o futuro forte da avaliação comparativa (mais fácil que pontual mesmo acima de humanos [Llama 2], nunca satura, mais difícil de burlar; pp. 152–156).

**Inferência:**
- Ao conduzir uma disputa interna lado a lado entre 4–6 modelos ou prompts candidatos, registre tanto o vencedor par-a-par QUANTO uma caixa binária 'A resposta vencedora está realmente pronta para ir ao ar?' — fechando a brecha entre relativo e absoluto na mesma passada humana.
- Consulte sempre filtros por categoria no LMSYS (Coding, Hard Prompts, Controle de Estilo) em vez do ranking geral agregado ao pré-selecionar modelos.

*O fluxo híbrido Bradley-Terry + limiar absoluto abaixo é uma receita original sintetizando a mecânica de ranqueamento e as ressalvas da Seção 3.5.*

### Exemplo Prático (Criado): Arena Privada Interna com Ranking Bradley-Terry + Portão Absoluto de Lançamento
- **Cenário:** Um time corporativo quer escolher o melhor modelo entre 5 candidatos (3 modelos de API + 2 Llama privados ajustados) para redação tributária brasileira.
- **Implementação:** Cure 250 prompts tributários reais e difíceis (zero 'oi/olá'), execute disputas lado a lado anonimizadas (5 modelos = apenas 10 pares, ~150 partidas/par com advogados + juiz de IA de outra família com ordem invertida), ajuste notas Bradley-Terry independentes da ordem com IC 95% via bootstrap E exija que toda resposta vencedora passe no portão absoluto de acurácia jurídica (>=95% de fidelidade de citação).

```text
5 models -> C(5,2) = 10 pairs (manageable vs. 57 models = 1,596 pairs)
Step 1: Fit Bradley-Terry MLE (order-independent, rescaled *400 + 1000) + bootstrap 95% CI
Step 2: Require Absolute Ship Gate: Top-ranked model must pass >=95% citation accuracy
        (Prevents shipping a model that 'wins 70% of matches' yet still fails 30% of real cases!)
```

- **Resultado:** Gera um ranking interno estatisticamente confiável para modelos privados garantindo que o modelo #1 realmente cumpra o padrão jurídico de produção.

### Como Aplicar
1. Filtre leaderboards públicos por prompts difíceis e pela fatia do seu domínio — use-os apenas para montar uma lista curta de 3–5 modelos, não para decisão final.
2. Para comparações internas par-a-par, use Bradley-Terry (máxima verossimilhança + IC por bootstrap) em vez de Elo sequencial para que as notas não dependam da ordem das partidas.
3. Combine todo sinal de vitória comparativa com uma barra absoluta de qualidade (ex.: taxa de acerto funcional ou taxa de 'pronto para lançar') para nunca publicar o menos pior entre modelos quebrados.
- **Onde usar:** Pré-seleção de modelos candidatos, avaliação de diferenças subjetivas de UX/estilo de escrita e coleta de datasets de preferência humana para RLHF/DPO.
- **Quando NÃO usar:** Não use leaderboards comparativos para dezenas de iterações rápidas de prompt (explosão quadrática de pares) nem quando a questão central for conformidade regulatória ou limiar absoluto de segurança.
- **Verificação:** Avaliações comparativas usam Bradley-Terry independente de ordem com intervalos de confiança em prompts curados do domínio e vêm pareadas com limiares absolutos de produção.

### Trade-Offs e Erros Comuns
- **Elo vs. Bradley-Terry vs. TrueSkill para agregar comparações par-a-par?** Elo é simples de atualizar online, mas gera notas dependentes da ordem que distorcem benchmarks de LLMs estáticos; Bradley-Terry ajusta força estacionária sem depender da ordem com ICs por bootstrap (padrão LMSYS); TrueSkill modela nativamente incerteza (σ) e disputas múltiplas com maior complexidade.
- [Erro comum] Escolher o modelo #1 geral do Chatbot Arena público sem testar em prompts do seu domínio (ignorando diluição por 'hi/hello' e viés de estilo).
- [Erro comum] Declarar prontidão para produção só porque o Modelo A venceu o Modelo B em 70% das vezes sem medir a taxa absoluta de falhas.

### Links
- [extends] **ai-engineering/evaluate-ai-systems**: O Capítulo 4 usa leaderboards comparativos públicos como Passo 1 da seleção de modelos e exige benchmarks absolutos privados da tarefa nos Passos 2–4.
- [complements] **ai-engineering/understanding-foundation-models**: Conecta-se diretamente à coleta de dados de preferência para RLHF/DPO do Capítulo 2, que depende exatamente do mesmo sinal de preferência comparativa par-a-par.

- **Termos de busca:** comparative evaluation pairwise Anthropic 2021 LMSYS Chatbot Arena side-by-side ChatGPT A/B testing Table 3-5 Table 3-6 Elo order-dependent Bradley-Terry MLE 400 1000 Llama-13b 800 TrueSkill scalability 57 models 1596 pairs 244000 153 transitivity Boubdir Balduzzi Munos 33000 prompts 180 hi hello 44 Sally sisters riddle Scale SEAL relative vs absolute 70% 51% uncertainty-reducing matching stop matching decided pairs both bad both good B good A bad Llama 2 Touvron 2023 never saturates harder to game

---

## Todas as 10 Figuras Inspecionadas (Redesenhos Originais)

### Figure 3-1 (p. 116, PDF 140) — Artigos Publicados sobre Avaliação de LLMs ao Longo do Tempo (Chang et al., 2023)
- **O que mostra:** Gráfico de linha e área mostrando a explosão exponencial de artigos sobre avaliação de LLMs após o ChatGPT: 0 em 2020, 3 em 2021, 3 em 2022, 2 em jan/2023, subindo mensalmente para 7 (fev), 12 (mar), 15 (abr), 22 (mai) e 33+ (~35/mês) em jun/2023+.
- **Como ler:** Observe o ponto de inflexão após 23.01 (jan/2023), onde a produção mensal salta >16× em cinco meses.
- **Insight:** A avaliação passou rapidamente de tópico secundário a uma das frentes de pesquisa que mais crescem na engenharia de IA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-1.svg

```text
LLM Eval Papers: 2020(0) -> 2021(3) -> 2022(3) -> 23.01(2) -> 23.02(7) -> 23.03(12) -> 23.04(15) -> 23.05(22) -> 23.06+(33+)
```

### Figure 3-2 (p. 117, PDF 141) — Repositórios Open Source de Avaliação de IA Acumulados (Top 1.000 Repos de IA)
- **O que mostra:** Curva acumulada de repositórios open source de avaliação entre os top 1.000 repos de IA no GitHub (>=500 estrelas) de 2016 a 2024, acelerando após 2022 para 40+ no início de 2024 (e 50+ em mai/2024).
- **Como ler:** Leia da esquerda para a direita de 2016 a 2024 e observe a inclinação pós-2022 acompanhando a onda de adoção corporativa do ChatGPT.
- **Insight:** Apesar da criação acelerada recente, o ecossistema open source de avaliação continua jovem e fragmentado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-2.svg

```text
Cumulative OSS Eval Repos (top 1000 AI): 2016(0) -> 2020(5) -> 2022(14) -> 2023(29) -> 2024(42+, >50 by May 2024)
```

### Figure 3-3 (p. 118, PDF 142) — Contagem de Ferramentas Open Source de IA por Categoria (Top 1.000 Repos)
- **O que mostra:** Comparação em barras horizontais de 7 categorias no top 1.000 GitHub de IA: Modeling & training (~121) > AI orchestration (~78) > Inference optimization (~49) > Prompt engineering (~47) > AI interface (~45) > Agent (~44) > Evals (~40, menor).
- **Como ler:** Compare a barra vermelha inferior (Evals, ~40) diretamente com Modeling & training (~121, 3× maior) e AI orchestration (~78, ~2× maior).
- **Insight:** Avaliação é a camada mais crítica e menos equipada da pilha de engenharia de IA — impedindo times de depender apenas de bibliotecas prontas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-3.svg

```text
Top 1000 AI Repos: Modeling(121) > Orchestration(78) > Inference(49) > Prompting(47) > Interface(45) > Agent(44) > Evals(40)
```

### Figure 3-4 (p. 120, PDF 144) — Intuição de Entropia e Perplexidade: Linguagens de Posição de 2 vs. 4 Tokens
- **O que mostra:** Comparação lado a lado de duas linguagens de posição no quadrado: (a) linguagem de 2 tokens (superior/inferior) com Entropia H = 1 bit e PPL = 2^1 = 2; (b) linguagem de 4 tokens (4 quadrantes) carregando mais informação por token com Entropia H = 2 bits e PPL = 2^2 = 4.
- **Como ler:** Compare o cartão esquerdo (menos tokens = menos informação = mais fácil prever) com o direito (vocabulário dobrado = +1 bit de entropia = 2× perplexidade).
- **Insight:** Maior entropia significa simultaneamente que cada token carrega mais informação E que prever o próximo token tem maior incerteza (maior perplexidade).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-4.svg

```text
(a) [1 upper | 2 lower] -> H=1 bit, PPL=2   vs.   (b) [1|2 / 3|4] -> H=2 bits, PPL=4
```

### Figure 3-5 (p. 132, PDF 156) — Por Que Métricas Lexicais de Referência Penalizam Saídas Corretas (Exemplo Fuyu Big Ben)
- **O que mostra:** Contrasta a legenda factualmente exata e específica do Fuyu ('A nighttime view of Big Ben and the Houses of Parliament.') com 5 legendas genéricas de referência que só citam 'clock tower' e tráfego — resultando em nota CIDEr falsamente baixa de 0,4.
- **Como ler:** Compare o cartão verde superior (entidades nomeadas do Fuyu) com a lista central de referências (sem 'Big Ben' nem 'Parliament') para entender a queda do CIDEr para 0,4.
- **Insight:** Métricas lexicais baseadas em referência punem rotineiramente modelos MAIS precisos e específicos do que legendas humanas genéricas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-5.svg

```text
Fuyu: 'Big Ben & Houses of Parliament' vs. 5 generic 'clock tower' refs -> CIDEr = 0.4 (False penalty!)
```

### Figure 3-6 (p. 136, PDF 160) — Arquitetura de Embedding Multimodal Conjunto do CLIP (Radford et al., 2021)
- **O que mostra:** Pipeline de dois ramos projetando texto ('Happy hippie hamster' → Encoder de Texto → vetor D_t × W_t [D_e × D_t]) e imagem (foto do hamster → Encoder de Imagem → vetor D_v × W_v [D_e × D_v]) em um espaço compartilhado de 512 dimensões comparado por Similaridade de Cosseno.
- **Como ler:** Acompanhe o ramo superior roxo de texto e o inferior verde de visão da esquerda para a direita até convergirem no bloco dourado de Similaridade de Cosseno.
- **Insight:** As matrizes de projeção linear W_t e W_v unem modalidades distintas em uma única geometria semântica, viabilizando avaliação e recuperação cross-modal diretas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-6.svg

```text
Text -> TextEnc -> *W_t --\
                           +--> Cosine Similarity [-1, +1]
Image -> ImgEnc -> *W_v --/
```

### Figure 3-7 (p. 138, PDF 162) — IA como Juiz: Nota Numérica Auditável + Justificativa Estruturada
- **O que mostra:** Ilustra o GPT-4 avaliando um parágrafo sobre BLEU vs. corretude funcional no HumanEval: retorna Nota 4,5/5 acompanhada de Pontos Fortes (Clareza, Evidência, Concisão) e Áreas de Melhoria (Fluxo).
- **Como ler:** Leia o cartão superior do prompt pedindo nota 1–5 com explicação e inspecione a saída verde inferior mostrando como a justificativa torna o 4,5/5 auditável.
- **Insight:** Diferente de métricas numéricas opacas, juízes de IA emitem explicações em linguagem natural que humanos podem auditar e depurar rapidamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-7.svg

```text
Prompt(paragraph, 'score 1-5 + explain') -> GPT-4 Judge -> Score: 4.5/5 + Strengths(Clarity,Evidence,Conciseness) + Improve(Flow)
```

### Figure 3-8 (p. 141, PDF 165) — Anatomia de um Sistema de Juiz de IA (Template de Prompt + Modelo + Amostragem)
- **O que mostra:** Diagrama de sistema mostrando o Objeto a Avaliar `(Pergunta, Resposta)` entrando na caixa tracejada do Sistema Juiz composta por Template de Prompt + Prompt Final → Modelo (`GPT-4`) → Nota.
- **Como ler:** Observe a fronteira tracejada envolvendo TANTO o template de prompt quanto o modelo, além do aviso inferior: mudar prompt, modelo ou amostragem cria outro juiz.
- **Insight:** Nunca trate um juiz de IA apenas como um nome de modelo — versione todo o sistema acoplado (template de prompt, snapshot do modelo e amostragem).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-8.svg

```text
(Question, Answer) -> [ Prompt Template -> Final Prompt -> Model (GPT-4) + Sampling ] -> Score
```

### Figure 3-9 (p. 148, PDF 172) — Modelo de Preferência Especializado: Julgamento Par-a-Par do PandaLM (Wang et al., 2023)
- **O que mostra:** Mostra o PandaLM recebendo instrução humana + entrada ('With a little give in them') mais Resposta 1 (Bloom) e Resposta 2 (LLaMA), elegendo a Resposta 2 como vencedora, explicando o motivo e gerando uma resposta de referência.
- **Como ler:** Siga de cima para baixo de Instrução+Entrada → dois cartões candidatos (LLaMA marcado Vencedor) → julgamento, justificativa e referência sintetizada do PandaLM.
- **Insight:** Modelos pequenos especializados como o PandaLM (7B) fazem julgamento par-a-par, explicam decisões e propõem referências por uma fração do custo do GPT-4.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-9.svg

```text
Instruction('With a little give in them') -> [Resp 1: Bloom] vs [Resp 2: LLaMA *] -> PandaLM: Winner=2 + Rationale + Reference
```

### Figure 3-10 (p. 149, PDF 173) — Avaliação Comparativa Lado a Lado em Produção (Interface do ChatGPT)
- **O que mostra:** Reconstrói a interface de preferência lado a lado do ChatGPT em `'write code to write this dictionary into json'`, apresentando Resposta 1 e Resposta 2 simultaneamente para coletar vitórias par-a-par.
- **Como ler:** Compare os dois cartões de resposta lado a lado e leia na barra inferior a distinção frente a testes A/B (1 saída/usuário vs. 2 saídas simultâneas alimentando Elo/Bradley-Terry).
- **Insight:** Embutir comparações lado a lado diretamente no produto ao vivo converte tráfego orgânico em datasets contínuos de preferência par-a-par.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-3-10.svg

```text
User('write dict to json') -> [ Response 1 (Model A) | Response 2 (Model B) ] -> Pairwise Win -> Elo / Bradley-Terry
```
