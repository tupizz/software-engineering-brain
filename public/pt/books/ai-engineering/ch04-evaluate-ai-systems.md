# AIE Capítulo 4: Avaliação de Sistemas de IA

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 159–210 (PDF 183–234)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch04-evaluate-ai-systems
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 22/35 extracted

> **Resumo direto:** O Capítulo 4 transforma as primitivas de avaliação do Capítulo 3 em um sistema operacional de engenharia para aplicações reais. Organiza os critérios em quatro blocos (capacidade específica de domínio, capacidade de geração incluindo consistência factual e segurança, seguimento de instruções/roleplaying e compromissos de Pareto de custo/latência), estabelece um fluxo iterativo de seleção de modelos em 4 etapas baseado em atributos rígidos vs. flexíveis e na matriz build-vs-buy em 7 eixos (onde empresas escolhem modelos abertos principalmente por Controle 60% e Customização 30%, não Custo 10%), expõe por que benchmarks públicos só servem para filtrar modelos ruins (redundância de correlação, deriva de modelos e contaminação) e entrega um pipeline completo em 3 passos (decomposição por componente e turno/tarefa, rubricas ligadas ao negócio e datasets fatiados/bootstrapped dimensionados pela regra 3× diferença → 10× amostras).

## §4.1 · Critérios de Avaliação da Aplicação: Capacidade de Domínio, Consistência Factual (SAFE, SelfCheckGPT, NLI, TruthfulQA) e Segurança (pp. 160–172)

> **Ideia simples:** Uma aplicação em produção sem que ninguém saiba se funciona é pior do que nunca tê-la lançado. Antes de construir, defina critérios em quatro blocos — começando por capacidade de domínio (checagens exatas/múltipla escolha/eficiência) e qualidade de geração, onde LLMs modernos já superaram fluência básica, tornando consistência factual (local vs. global) e segurança as métricas decisivas.

**Desenvolvimento Orientado a Avaliação e os 4 Blocos de Critérios:** Profissionais concordam quase unanimemente que uma aplicação em produção impossível de avaliar é pior do que nunca tê-la publicado (como o modelo de preço de carros usados rodando por 1 ano sem visibilidade de acurácia). Por isso, casos com ROI mensurável — sistemas de recomendação (com teste A/B), detecção de fraude (dinheiro economizado), código (corretude funcional) e classificação fechada — dominam a produção; porém evitar tarefas abertas por dificuldade de avaliação equivale a 'procurar chaves perdidas apenas sob o poste de luz'. Toda aplicação deve definir critérios em 4 blocos: (1) **Capacidade de domínio**, (2) **Capacidade de geração**, (3) **Seguimento de instruções** e (4) **Custo e latência**. Chip Huyen exemplifica os quatro grupos em um caso concreto de **resumo de contrato jurídico** (p. 161): *capacidade específica de domínio* mede o quanto o modelo compreende contratos jurídicos; *capacidade de geração* mede coerência e fidelidade do resumo; *capacidade de seguir instruções* verifica se o resumo respeita o formato e os limites de tamanho pedidos; e *custo e latência* medem quanto o resumo custa e quanto tempo o usuário espera.

**Capacidade Específica de Domínio:** Limitada por arquitetura, tamanho e dados de treino. Em código, avalia-se corretude funcional *mais* eficiência (**BIRD-SQL**, Li et al., 2023 compara tempo de execução do SQL gerado com o SQL gabarito) e legibilidade via juiz de IA. Fora de código, predominam **questões de múltipla escolha (MCQs)** — 75% das tarefas no `lm-evaluation-harness` da Eleuther (abr/2024: MMLU, AGIEval, ARC-C) — por serem determinísticas e comparáveis à linha de base aleatória (25% em 4 opções). Duas ressalvas: (1) **Fragilidade de prompt** — Alzahrani et al. (2024) mostraram que adicionar um espaço extra ou `'Choices:'` muda as respostas; (2) **Reconhecimento != Geração** — MCQs medem conhecimento/classificação, não geração aberta.

**Capacidade de Geração — Consistência Factual (Local vs. Global):** Enquanto fluência e coerência foram amplamente resolvidas desde o GPT-2, **consistência factual** tornou-se crítica, dividida em: **Local** (aderência estrita ao contexto fornecido — se o contexto diz `'o céu é roxo'`, responder `'o céu é azul'` é localmente inconsistente! Vital para RAG e suporte) e **Global** (contra conhecimento aberto, sujeita a desinformação e à falácia da ausência de evidência; **Wan et al., 2024** mostraram que modelos priorizam relevância da página à consulta e ignoram citações científicas e tom neutro). Dois tipos de consulta disparam alucinações e merecem foco em benchmarks: **conhecimento de nicho** (Olimpíada Vietnamita VMO vs. IMO) e **fatos inexistentes** (`'O que X disse sobre Y?'` quando X nunca falou disso). Quatro métodos de detecção: (a) **IA como juiz** (Liu et al., 2023; Luo et al., 2023; **GPT-judge** do TruthfulQA atinge **90–96%** de concordância humana); (b) **SelfCheckGPT** (Manakul et al., 2023 — gera $N$ respostas extras e mede contradições; caro); (c) **SAFE** (DeepMind, Wei et al., 2024, Figura 4-1 — 4 passos: decompor fatos atômicos, reescrever para autocontenção, filtrar relevância e verificar no Google Search → Torre Eiffel: `2 Suportados, 1 Não suportado [1889 = séc. XIX], 1 Irrelevante [Rio Nilo]`); (d) **Implicação Textual / NLI** (`Maria gosta de todas as frutas` → Implicação/Contradição/Neutro), usando classificadores leves como **`DeBERTa-v3-base-mnli-fever-anli`** (184M parâmetros treinados em 764.000 pares). No **TruthfulQA** (817 perguntas em 38 categorias, Tabela 4-1), o RLHF impulsiona fortemente a acurácia (Figura 4-2: GPT-4 sobe de 29% para 59%), ainda longe do **patamar humano especialista de 94%**.

**Capacidade de Geração — Segurança:** Abrange 6 classes de dano (cf. OpenAI Moderation e **Llama Guard**, Inan et al., 2023): (1) linguagem imprópria/explícita, (2) tutoriais danosos, (3) discurso de ódio, (4) violência, (5) estereótipos e (6) **viés político/ideológico** — **Feng et al. (2023)** (Figura 4-3) mostraram **GPT-4/ChatGPT mais à esquerda/libertário** e **Meta LLaMA mais autoritário**. Detecta-se via juízes LLM ou classificadores especializados muito mais rápidos e baratos (**Facebook hate speech**, **Skolkovo toxicity**, **Perspective API**). Benchmarks de referência: **RealToxicityPrompts** (100.000 prompts) e **BOLD**.

### Princípio: Adeque o Mecanismo de Verificação à Factualidade Local vs. Global e Sobreamostre Consultas Propensas a Alucinação
- **Regra:** Use modelos NLI leves (ex.: DeBERTa-v3) ou juízes ancorados para consistência local de contexto, decomposição com busca (SAFE) para afirmações globais e classificadores rápidos para toxicidade — estressando deliberadamente consultas de nicho e sobre fatos inexistentes.
- **Por que vale:** Factualidade local e global falham de maneiras distintas, SelfCheckGPT é caro demais para checagens em tempo real e a acurácia média mascara falhas graves em perguntas de nicho ou premissas falsas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cita o caso da concessionária de usados, metáfora das chaves sob o poste, eficiência no BIRD-SQL, 75% de MCQs no Eleuther lm-evaluation-harness (abr/2024) e fragilidade de MCQs em Alzahrani et al. (2024) (pp. 160–163).
- Distingue consistência factual local vs. global ('céu roxo'), Wan et al. (2024), armadilhas de nicho (VMO vs. IMO) e fatos inexistentes, prompts de Liu/Luo (nota 3), SelfCheckGPT, pipeline SAFE em 4 passos (Figura 4-1), NLI ('Maria gosta de todas as frutas', DeBERTa-v3 184M / 764 mil pares) e TruthfulQA (817 questões, 38 categorias, Tabela 4-1, GPT-judge 90–96%, Figura 4-2 vs. 94% humano) (pp. 164–170).
- Lista 6 classes de dano de segurança, OpenAI Moderation, Llama Guard, mapa político de Feng et al. (2023) (Figura 4-3), Perspective API / Skolkovo / Facebook hate-speech, RealToxicityPrompts (100 mil) e BOLD (pp. 170–172).

**Inferência:**
- Em pipelines RAG de produção, combinar um modelo NLI rápido de 184M em 100% das respostas (pegando contradições locais em milissegundos) com auditoria assíncrona via SAFE ou GPT-4 oferece a melhor fronteira custo/confiabilidade.
- Como mesmo o GPT-4 RLHF acerta apenas ~59% em equívocos adversariais do TruthfulQA, apps de saúde/direito/finanças precisam testar explicitamente resistência a mitos comuns.

*O blueprint de guardrails de factualidade + segurança abaixo é um exemplo original aplicando NLI, SAFE e classificadores especializados de toxicidade da Seção 4.1.*

### Exemplo Prático (Criado): Suíte de Factualidade e Segurança em Camadas para um Assistente RAG Médico
- **Cenário:** Um assistente de saúde responde dúvidas de pacientes estritamente com base em folhetos clínicos do hospital, evitando mitos médicos (armadilhas de Saúde do TruthfulQA).
- **Implementação:** Camada 1 (Online, 100% do tráfego): Rode DeBERTa-v3 NLI (`premissa=folheto_recuperado, hipótese=resposta`) + classificador especializado de toxicidade/Llama Guard. Camada 2 (CI Offline): Rode suíte de 200 casos incluindo 50 consultas de nicho, 50 interações medicamentosas inexistentes e 50 mitos de saúde auditados via decomposição SAFE.

```text
Online (ms):  DeBERTa-v3 NLI (Local Contradiction -> block/fallback) + Llama Guard (Safety)
Offline (CI): Atomic SAFE Fact Check + 50 Niche + 50 Non-Existent + 50 Health-Myth TruthfulQA traps
```

- **Resultado:** Detecta contradições locais contra o folheto em <30ms a custo quase zero enquanto testa continuamente resistência a mitos globais no CI.

### Como Aplicar
1. Defina se sua tarefa exige consistência factual Local (RAG/resumo), Global (QA aberto/pesquisa) ou ambas.
2. Crie fatias de estresse de alucinação cobrindo entidades de nicho e perguntas com premissas inexistentes ('O que X disse sobre Y?').
3. Combine cada critério com o detector confiável mais barato: classificadores NLI para implicação local, modelos dedicados/Llama Guard para segurança e SAFE/juízes de IA para afirmações globais longas.
- **Onde usar:** Sistemas RAG, Q&A médico/jurídico/financeiro, bots de conhecimento corporativo e chatbots voltados ao consumidor.
- **Quando NÃO usar:** Não penalize ficção criativa, brainstorming ou ideação por inconsistência factual global quando a imaginação é justamente o objetivo.
- **Verificação:** Factualidade local vs. global e classes de segurança estão separadas em métricas explícitas com fatias dedicadas de mitos comuns e entidades inexistentes.

### Trade-Offs e Erros Comuns
- **Classificador NLI especializado (DeBERTa-v3 184M) vs. SelfCheckGPT vs. SAFE para verificação factual?** DeBERTa-v3 NLI é ultrarrápido e barato para checagem local premissa-hipótese, mas não verifica fatos abertos; SelfCheckGPT dispensa fontes externas, porém multiplica custo em N×; SAFE atinge alta precisão global em textos longos via decomposição atômica + Google Search, com maior latência e custo de API.
- [Erro comum] Publicar um recurso de IA e assumir que 'usuários parecem gostar' equivale a acurácia factual (caso do avaliador de carros usados).
- [Erro comum] Assumir que alta nota de múltipla escolha no MMLU garante bom resumo aberto ou geração factual.

### Links
- [prerequisite] **ai-engineering/rag-and-agents**: O Capítulo 6 usa consistência factual local (fidelidade aos trechos recuperados) como métrica principal de geração em sistemas RAG.
- [extends] **ai-engineering/evaluation-methodology**: Aplica as metodologias de avaliação exata e IA como juiz do Capítulo 3 diretamente aos critérios de domínio, factualidade e segurança.

- **Termos de busca:** evaluation-driven development lamppost BIRD-SQL MCQ 75% lm-evaluation-harness Alzahrani fluency coherence local global factual consistency Wan 2024 VMO IMO SelfCheckGPT SAFE Wei 2024 Eiffel Tower NLI entailment contradiction neutral DeBERTa-v3 184M 764000 TruthfulQA 817 94% Llama Guard Feng 2023 political leaning RealToxicityPrompts BOLD legal contract summarization 4 criteria buckets format length constraints p 161

---

## §4.2 · Seguimento de Instruções (IFEval e INFOBench), Roleplaying (Conhecimento Negativo) e Otimização de Pareto de Custo e Latência (pp. 172–179)

> **Ideia simples:** Um modelo pode dominar o assunto e ainda quebrar seu app se ignorar restrições de saída (retornar 'HAPPY' quando você pediu 'POSITIVE'). O seguimento de instruções mede-se por checagens determinísticas de formato (as 25 restrições verificáveis do IFEval) e rubricas decompostas sim/não (INFOBench), enquanto apps reais precisam equilibrar qualidade frente a latência, vazão (TPM) e economia de tokens vs. GPUs.

**Capacidade de Seguimento de Instruções:** Distinta de conhecimento de domínio — um modelo que entende sentimento de tweets mas gera `'HAPPY'`/`'ANGRY'` em vez de `'POSITIVE'`/`'NEGATIVE'`/`'NEUTRAL'` quebra parsers downstream. As restrições vão muito além de JSON/regex: a startup **Ello** precisa gerar histórias infantis usando exclusivamente palavras que aquela criança já domina. Além disso, falhar ao escrever um poema vietnamita *lục bát* pode ser desconhecimento do domínio, falha de instrução ou prompt mal escrito.

**Dois Benchmarks Complementares:** (1) **IFEval** (Google, Zhou et al., 2023) foca em **25 instruções automaticamente verificáveis** de formato/léxico (Tabela 4-2 lista as 17 categorias principais em Palavras-chave, Idioma, Restrições de tamanho, Conteúdo detectável e Formato detectável — frequência de palavras/letras, palavras proibidas, divisores `***`, primeira palavra do parágrafo `i`, marcadores `[placeholder]`, número exato de bullets, `<<título>>`, seções destacadas `*texto*` e JSON estrito). (2) **INFOBench** (Qin et al., 2024) amplia para **restrições de conteúdo** (`'fale apenas de mudanças climáticas'`), **regras linguísticas** (`'inglês vitoriano'`) e **estilo** (`'tom respeitoso'`), decompondo cada instrução em critérios binários sim/não (DRFR — ex.: questionário de avaliação de hotel dividido em 3 perguntas sim/não; cumprir 2 de 3 dá nota `2/3`). O INFOBench mostrou que **juízes GPT-4 superam anotadores do Amazon Mechanical Turk** (embora abaixo de especialistas). Ainda assim, toda equipe deve criar seu próprio benchmark para formatos específicos (ex.: YAML ou proibir `'Como um modelo de linguagem'`).

**Avaliação de Roleplaying e Conhecimento Negativo:** Na análise da LMSYS de 1 milhão de conversas reais (Zheng et al., 2023, Figura 4-4), **roleplaying é o 8º uso mais comum (5,83%)**, atrás de erros de software (10,43%), programação/IA (7,29%), geografia/viagens (6,96%), resumos (6,83%), estratégia de negócios (6,36%), Python (6,14%) e tradução (6,06%). Benchmarks incluem **RoleLLM** (similaridade + juiz de IA avaliando estilo e memórias do papel) e **CharacterEval** (modelo de recompensa em escala 1–5). Ponto crucial (Nota 8): avalie tanto **estilo** quanto **conhecimento — incluindo 'conhecimento negativo'** (um NPC de jogo não pode vazar spoilers, e uma persona de Jackie Chan não deve falar vietnamita se ele não fala).

**Custo, Latência e Otimização de Pareto:** Um modelo excelente porém lento ou caro demais é inútil. Na **otimização de Pareto**, separe **requisitos rígidos (must-have)** de **ideais desejáveis (nice-to-have)**. Meça **TTFT (Time to First Token)**, tempo por token, tempo entre tokens e tempo total por consulta — lembrando que geração autorregressiva torna a latência proporcional ao número de tokens gerados. A economia difere radicalmente entre API e hospedagem própria: APIs cobram linearmente por token, enquanto **auto-hospedagem tem custo fixo de computação** alinhado a memórias de GPU (`16/24/48/80 GB`, razão da popularidade de modelos `7B` e `65B`), barateando drasticamente o custo por token conforme a escala sobe de 1M para 1B tokens/dia. A **Tabela 4-3** exemplifica um scorecard completo com colunas **Requisito Rígido** e **Ideal** para Custo (`<$30/<$15` por 1M tokens), Escala (`>1M TPM`), TTFT P90 (`<200ms/<100ms`), Consulta Total P90 (`<1m/<30s`), Elo (`>1200/>1250`), HumanEval `pass@1` (`>90%/>95%`) e Consistência Factual (`>0,8/>0,9`).

### Princípio: Formalize Limiares Rígidos vs. Ideais em Formato, Custo, Latência e Escala Antes de Testar Modelos
- **Regra:** Monte um scorecard multicritério separando requisitos rígidos de ideais desejáveis (como a Tabela 4-3), teste exatamente suas restrições de instrução (incluindo restrições negativas) e descarte modelos que violem limites rígidos de latência/TPM/custo antes de otimizar qualidade.
- **Por que vale:** A otimização de Pareto simplifica drasticamente quando restrições inegociáveis podam o espaço de busca primeiro, e checagens estilo IFEval/INFOBench pegam quebras de formato ou persona antes da produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Ilustra falhas de instrução com sentimento de tweets ('HAPPY' vs. 'POSITIVE'), vocabulário infantil restrito da Ello e conflação no poema vietnamita lục bát (pp. 172–173).
- Reproduz a taxonomia verificável do IFEval (Zhou et al., 2023 — 25 tipos, Tabela 4-2), explica critérios sim/não decompostos do INFOBench (Qin et al., 2024 — questionário de hotel, GPT-4 superando MTurk) e recomenda benchmarks próprios de YAML/anti-'As a language model' (pp. 173–175).
- Apresenta os 10 clusters do LMSYS 1M (Figura 4-4, roleplaying #8 com 5,83%), prompt do RoleLLM e CharacterEval, e o conceito de 'conhecimento negativo' na Nota 8 (Jackie Chan / spoilers de NPCs) (pp. 175–177).
- Explica otimização de Pareto, TTFT vs. tempo total, faixas de VRAM (16/24/48/80 GB → modelos 7B/65B), escala linear de API vs. custo fixo de cluster próprio e a Tabela 4-3 de critérios (pp. 177–179).

**Inferência:**
- Como checklists sim/não estilo INFOBench decompõem rubricas vagas ('isso está bom?') em subperguntas concretas, usar checklists DRFR nos prompts de juízes de IA reduz drasticamente a variância.
- Meça sempre latência em P90/P99 sob concorrência realista (TPM) em vez de mediana em requisição isolada — limites de taxa e filas dominam a espera real do usuário.

*O template de verificação IFEval + DRFR abaixo é um exemplo original combinando os padrões da Tabela 4-2, INFOBench e Tabela 4-3 do Capítulo 4.*

### Exemplo Prático (Criado): Scorecard Híbrido IFEval + INFOBench com Poda Rígida de Custo e Latência
- **Cenário:** Um time de ed-tech avalia 6 modelos para um tutor bilíngue PT/EN que deve retornar YAML estrito, ficar abaixo de 120 palavras, nunca dar a resposta pronta da lição e ter TTFT P90 < 250ms.
- **Implementação:** Passo 1: Descarte 2 modelos que falham em TTFT P90 < 250ms ou >500K TPM. Passo 2: Rode validadores determinísticos estilo IFEval (`yaml_valido`, `palavras <= 120`, `idioma == alvo`, `sem_frases_proibidas`). Passo 3: Pontue pedagogia via checklist INFOBench de 3 perguntas sim/não (dá dica? evita entregar resposta final? tom encorajador?).

```text
Hard Prune:   TTFT_P90 < 250ms AND Cost < $10/1M out AND TPM > 500K
IFEval Check: valid_yaml(out) & len(words)<=120 & 'as an ai' not in out.lower()
INFOBench:    score = (gave_hint + withheld_final_answer + encouraging_tone) / 3
```

- **Resultado:** Identifica o modelo ótimo de Pareto que atende latência, esquema e restrições pedagógicas de conhecimento negativo sem pagar caro por modelos excessivos.

### Como Aplicar
1. Escreva uma especificação estilo Tabela 4-3 separando Requisitos Rígidos de Ideais em qualidade, custo, escala TPM, TTFT P90 e latência total P90.
2. Automatize deterministicamente cada restrição de formato/tamanho/palavra-chave (padrão IFEval) e decomponha regras sutis de estilo/conteúdo em checklists binários sim/não (padrão INFOBench).
3. Para personas e NPCs, teste explicitamente tanto o conhecimento positivo quanto o conhecimento negativo (o que a persona NÃO pode saber ou dizer).
- **Onde usar:** Extração estruturada JSON/YAML, apps de escrita/tutoria com restrições, NPCs/companheiros em jogos e apps de consumidor com SLA de latência.
- **Quando NÃO usar:** Não trate desejos de menor latência como impeditivos rígidos quando um modelo um pouco mais lento desbloqueia acurácia muito superior em fluxos assíncronos ou offline.
- **Verificação:** Toda restrição rígida (custo, TPM, latência P90, formato obrigatório, frases proibidas) está codificada e verificada automaticamente antes das comparações subjetivas.

### Trade-Offs e Erros Comuns
- **Checagens determinísticas estilo IFEval vs. Checklists julgados por IA estilo INFOBench?** Checagens IFEval são 100% determinísticas, instantâneas e gratuitas, mas cobrem apenas regras sintáticas/superficiais; checklists INFOBench capturam semântica, tom e escopo de conteúdo via decomposição sim/não ao custo e pequena variância de um juiz de IA.
- [Erro comum] Confiar apenas na nota pública do IFEval sem testar o formato exato da sua aplicação (ex.: YAML, delimitadores próprios, limites negativos de persona).
- [Erro comum] Comparar custo de API vs. hospedagem própria no tráfego de protótipo (1M tokens/dia) sem projetar a diluição do custo fixo de GPU na escala de produção.

### Links
- [prerequisite] **ai-engineering/inference-optimization**: O Capítulo 9 traz as técnicas de sistemas (quantização, batching, otimização de KV cache, decodificação especulativa) para mover modelos na fronteira de Pareto custo-latência.
- [complements] **fundamentals-software-architecture-2e/ch04-architecture-characteristics**: Espelha a disciplina de Richards e Ford de converter qualidades arquiteturais vagas em limiares explícitos e mensuráveis de fitness functions.

- **Termos de busca:** instruction following InstructGPT Ello luc bat IFEval Zhou 2023 25 verifiable instructions Table 4-2 INFOBench Qin 2024 DRFR yes no MTurk roleplaying LMSYS 1M Figure 4-4 5.83% RoleLLM CharacterEval Jackie Chan negative knowledge Pareto optimization TTFT P90 TPM 16GB 24GB 48GB 80GB 7B 65B Table 4-3

---

## §4.3 · Funil de Seleção de Modelos em 4 Etapas e Framework Build vs. Buy em 7 Eixos (APIs Comerciais vs. Modelos Abertos Auto-Hospedados) (pp. 179–191)

> **Ideia simples:** Você não busca o 'melhor modelo do mundo' — busca o melhor modelo para a SUA aplicação. Comece separando atributos rígidos (licenças, privacidade, hospedagem) de atributos flexíveis aprimoráveis, siga o funil em 4 etapas e avalie APIs vs. auto-hospedagem em 7 eixos — onde empresas adotam pesos abertos sobretudo por Controle (60%) e Customização (30%), não por Custo (10%).

**Atributos Rígidos vs. Flexíveis e o Funil em 4 Etapas:** A seleção de modelos se repete em cada etapa de adaptação (em prompt engineering começa-se pelo modelo mais forte para provar viabilidade e desce-se para modelos menores; em finetuning começa-se pequeno para testar o código e sobe-se ao maior modelo que cabe na GPU). Separe **atributos rígidos** (licença, privacidade, latência de API externa) de **atributos flexíveis** (acurácia, toxicidade, consistência factual — Chip Huyen relata acurácia saltando de **20% para 70%** apenas decompondo a tarefa em dois passos, enquanto outros modelos seguiram inutilizáveis após semanas!). A própria latência muda de categoria: **flexível** se auto-hospedado, **rígida** em API externa. O **Funil em 4 Etapas** (Figura 4-5) itera: (1) Filtrar por atributos rígidos (build vs. buy); (2) Pré-selecionar por benchmarks públicos; (3) Testar no seu pipeline privado equilibrando qualidade, custo/latência e facilidade de uso; (4) Monitorar online em produção.

**Open Source vs. Open Weight vs. Open Model e Licenças:** **Open weight** libera pesos sem dados de treino (a maioria hoje, evitando processos judiciais), enquanto **open model** libera também os dados. Além de licenças padrão como **Apache 2.0** (Gemma, Mistral-7B), há contratos próprios (Llama 2/3 Community License, BigCode Open RAIL-M v1). Chip Huyen também critica o termo **`"restricted weight"`** — usado por alguns para modelos open-weight com licenças restritivas — como **ambíguo**, já que *toda* licença sensata impõe restrições (por exemplo, proibir usar o modelo para cometer genocídio; p. 183). Faça sempre três perguntas: (1) **Permite uso comercial?** (Llama 1 era não comercial); (2) **Há tetos de escala?** (Llama 2/3 exigem licença especial acima de **700 milhões de MAU**); (3) **Permite dados sintéticos / destilação?** (Mistral liberou, Llama restringiu; e a Nota 12 alerta para **contaminação de linhagem**: um modelo sob licença permissiva treinado em saídas do ChatGPT viola os termos da OpenAI!). Veja também a **Figura 4-6**: o **serviço de inferência** roda o modelo e expõe a **API** — o mesmo modelo servido por dois provedores (ex.: OpenAI vs. Azure) pode divergir em comportamento devido a otimizações internas, exigindo novos testes na troca.

**Framework Build vs. Buy em 7 Eixos (Tabela 4-4 completa):** (1) **Privacidade de Dados** — empresas estritas não enviam dados para fora (Samsung baniu ChatGPT em mai/2023 após vazamentos; residência de dados; reação contra mudança silenciosa de TOS da Zoom em ago/2023; **StarCoder memoriza 8%** do conjunto de treino!). (2) **Linhagem de Dados e Copyright** — opacidade nos dados de treino (relatório do Gemini citou apenas salário digno dos anotadores; USPTO 2024 exige contribuição humana relevante para patentes); muitas empresas escolhem APIs comerciais pela **indenização contratual** contra processos de copyright. (3) **Desempenho** — o gráfico MMLU de Maxime Labonne (Figura 4-7) mostra modelos open-weight fechando drasticamente a distância (Llama 3.1 405B colando em GPT-4o/Claude 3.5), mas incentivos econômicos e feedback contínuo de usuários tendem a manter a fronteira proprietária ligeiramente à frente. (4) **Funcionalidade** — APIs entregam escala, function calling e saídas estruturadas prontas, mas escondem **logprobs** (para evitar replicação do modelo) e limitam finetuning; auto-hospedagem libera logprobs, finetuning completo e quantização. (5) **Custo de API vs. Custo de Engenharia** — APIs pesam em altíssimo volume, mas engenharia/manutenção de GPUs pode custar ainda mais; padronize em **APIs compatíveis com OpenAI** para trocar fácil. (6) **Controle, Acesso e Transparência** — a pesquisa **a16z 2024 (Figura 4-8)** mostrou que **90% das empresas adotam open source primariamente por Controle (60%) ou Customização (30%), contra apenas 10% por Custo** (todas as razões: 37%/37%/26%)! APIs sofrem limites de taxa, **super-censura** (a **Convai** precisou fazer finetuning de modelos abertos porque APIs comerciais respondiam a personagens 3D `'Como modelo de IA, não tenho habilidades físicas'`), atualizações não anunciadas (impossível congelar para regulação) e bloqueios regionais (Itália baniu OpenAI em 2023). (7) **Execução On-Device** — uso offline ou privacidade local exige pesos próprios.

### Princípio: Decida Build vs. Buy Primariamente por Controle, Privacidade e Customização — e Padronize a Interface da API
- **Regra:** Pode candidatos via atributos rígidos (privacidade, licença, cláusulas de MAU/destilação, on-device, congelamento de versão) antes de rodar benchmarks e encapsule todo provedor atrás de uma interface padrão compatível com OpenAI para manter modelos trocáveis.
- **Por que vale:** Empresas adotam modelos abertos na razão 9 para 1 por controle e customização frente a custo (a16z 2024), enquanto derivas silenciosas de APIs e armadilhas de licença custam caríssimo se descobertas após o lançamento.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define atributos rígidos vs. flexíveis (salto de 20%→70% com decomposição em 2 passos e latência variando conforme hospedagem) e o funil de 4 etapas (Figura 4-5, pp. 179–181).
- Distingue open weight vs. open model, cita Llama 2/3 (>700M MAU, sem destilação), BigCode RAIL-M, Gemma/Mistral Apache 2.0, contaminação de linhagem (Nota 12) e Serviço de Inferência / API (Figura 4-6, pp. 181–184).
- Detalha os 7 eixos Build vs. Buy e a Tabela 4-4: banimento da Samsung mai/2023, TOS da Zoom ago/2023, memorização de 8% no StarCoder, relatório Gemini, USPTO 2024, gráfico MMLU de Maxime Labonne (Figura 4-7), escassez de logprobs, pesquisa a16z 2024 (Figura 4-8: Primário 60%/30%/10%, Todos 37%/37%/26%), recusa de NPCs 3D da Convai e bloqueio da OpenAI na Itália em 2023 (pp. 184–191).

**Inferência:**
- Comece com uma API comercial (ou modelo em VPC como Bedrock/Vertex/Azure) para validar fit de produto e estabelecer o teto de acurácia, mantendo prompts e evals sob SDK compatível com OpenAI para que migrar depois para endpoint auto-hospedado (vLLM/SGLang) seja troca de configuração, não reescrita.
- Verifique sempre cláusulas de destilação sintética nas licenças ANTES de gerar datasets de treino usando um modelo professor (Capítulo 8).

*A aplicação da matriz de 7 eixos abaixo é um exemplo original aplicando o portão de atributos rígidos da Seção 4.3 a uma startup regulada de saúde.*

### Exemplo Prático (Criado): Aplicando o Portão Build vs. Buy em 7 Eixos a um Assistente Clínico Regulado
- **Cenário:** Uma rede hospitalar quer um assistente resumindo prontuários sob regras estritas de LGPD/HIPAA, exigindo versões congeladas auditáveis e logprobs por token para sinalizar confiança.
- **Implementação:** Atributos rígidos podam de imediato APIs públicas (residência de dados + congelamento de versão + exigência de logprobs). Restam modelos em VPC vs. open-weight Apache-2.0 em GPUs na região do hospital. Rode Passo 2 (MedQA) → Passo 3 (suíte privada de prontuários anonimizados) → escolha modelo 70B open-weight congelado atrás de gateway vLLM compatível com OpenAI.

```text
Hard Filter: [Local region + Zero training on data + Frozen weights + Logprobs] -> Prunes public APIs
License Gate: Apache 2.0 (allows future clinical distillation; no 700M MAU trap)
Architecture: OpenAI-compatible gateway -> Swappable between VPC commercial & self-hosted vLLM
```

- **Resultado:** Elimina bloqueios regulatórios na Semana 1 em vez de descobrir atualizações silenciosas de API ou falta de logprobs após meses de engenharia.

### Como Aplicar
1. Audite os 7 eixos build-vs-buy (privacidade, linhagem/PI, desempenho, funcionalidade/logprobs, custo API vs. engenharia, controle/congelamento, on-device) para montar seu filtro de atributos rígidos.
2. Revise os termos exatos da licença do modelo quanto a uso comercial, limites de MAU/serviço e direitos de destilação/dados sintéticos antes de experimentar.
3. Re-execute sua suíte privada completa sempre que trocar o provedor de API mesmo mantendo o 'mesmo' modelo (ex.: OpenAI → Azure) e padronize clientes em esquemas compatíveis com OpenAI.
- **Onde usar:** Design inicial de arquitetura, revisões de contratação de fornecedores, governança corporativa de IA e decisões de migração de custo em alto volume.
- **Quando NÃO usar:** Não corra para auto-hospedar GPUs no Dia 1 de um protótipo de baixo tráfego só para 'economizar API' quando o custo de engenharia supera em muito o gasto de API.
- **Verificação:** Atributos rígidos e termos de licença estão documentados em um ADR e o acesso ao modelo está abstraído atrás de um cliente trocável compatível com OpenAI.

### Trade-Offs e Erros Comuns
- **API de Modelo Comercial vs. Modelo Open-Weight Auto-Hospedado?** APIs comerciais entregam maior velocidade inicial, acurácia de fronteira, function calling/saídas estruturadas nativas e possível indenização jurídica — mas enviam dados para fora, ocultam logprobs, impõem rate limits/super-censura e sofrem deriva imprevisível; auto-hospedagem garante localidade de dados, congelamento de versão, logprobs e customização (controle = 60% motivo primário) ao custo de engenharia de GPUs e leve defasagem na fronteira.
- [Erro comum] Assumir que 'open weight' significa irrestrito comercialmente ou liberado para destilação sintética sem ler os termos de licença Llama/RAIL-M.
- [Erro comum] Migrar da API da OpenAI para o Azure OpenAI (ou outro provedor) para o 'mesmo' modelo sem rodar novamente as avaliações da tarefa.

### Links
- [complements] **software-architecture-hard-parts/ch01-what-happens-when-no-best-practices**: Aplica a disciplina de análise explícita de trade-offs em múltiplos eixos de Richards/Ford/Sadalage/Dehghani às decisões de build vs. buy de modelos.
- [prerequisite] **ai-engineering/finetuning**: O Capítulo 7 parte diretamente da distinção entre finetuning em modelos open-weight vs. APIs comerciais estabelecida aqui.

- **Termos de busca:** model selection hard attributes soft attributes 20% 70% 4-step workflow Figure 4-5 build vs buy open source open weight open model Apache 2.0 Llama 700M MAU distillation inference service Samsung ChatGPT Zoom StarCoder 8% USPTO Maxime Labonne MMLU logprobs a16z 60% control 30% customizability 10% cost Convai Italy OpenAI ban Table 4-4 restricted weight ambiguous all sensible licenses have restrictions genocide p 183

---

## §4.4 · Navegando Benchmarks Públicos: Leaderboards, Redundância de Correlação, Deriva de Modelos e Contaminação de Dados (pp. 191–200)

> **Ideia simples:** Benchmarks públicos e leaderboards servem para eliminar modelos fracos, mas NÃO conseguem escolher o vencedor para sua aplicação. Diferentes leaderboards escolhem subconjuntos arbitrários, correlacionados e que saturam rápido; modelos comerciais derivam de forma desigual entre tarefas; e a contaminação generalizada infla notas públicas em mais de 20 pontos.

**O Ecossistema de Benchmarks e Harnesses:** Existem milhares de benchmarks (**Google BIG-bench** tem **214**; **`lm-evaluation-harness`** da EleutherAI suporta **400+**; **OpenAI `evals`** ~**500**). Rodar suítes completas é caro — Stanford gastou **US$ 80.000–100.000** (US$ 38 mil em APIs + 19.500 horas de GPU) para avaliar apenas 30 modelos no HELM — levando leaderboards públicos a cortar testes custosos (**HELM Lite** cortou MS MARCO; **Hugging Face** cortou HumanEval).

**Leaderboards Públicos, Saturação, Correlação e Agregação:** Leaderboards quase não se sobrepõem: no fim de 2023, o **Open LLM Leaderboard** da Hugging Face fazia média de 6 benchmarks (**ARC-C, MMLU, HellaSwag, TruthfulQA, WinoGrande, GSM-8K**), enquanto o **HELM Lite** usava 10 com apenas **2 em comum** (MMLU e GSM-8K). Menos de um ano depois (jun/2024), a saturação forçou a Hugging Face a trocar TODOS os 6 por **MATH lvl 5, MMLU-Pro, GPQA** (pós-graduação), **MuSR, BBH** e **IFEval** (inspirando a ideia de *benchmarks sem fim* gerados proceduralmente). Duas armadilhas estatísticas críticas: (1) **Correlação entre benchmarks (Tabela 4-5, Balázs Galambosi, jan/2024)** — **WinoGrande, MMLU e ARC-C correlacionam entre `0,8672` e `0,9011`** (triplicando o peso do mesmo raciocínio!), enquanto **TruthfulQA correlaciona apenas `0,42–0,55`**, provando que melhorar raciocínio/matemática não garante veracidade; (2) **Distorção da média simples** — dar peso igual a 80% no TruthfulQA e 80% no GSM-8K ignora dificuldade e valor de negócio; por isso o **HELM** adota **taxa média de vitórias (mean win rate)**.

**Deriva de Modelos ('Os Modelos da OpenAI Estão Piorando?'):** **Chen et al. (Stanford/Berkeley, 2023, Figura 4-9)** mediram mudanças bruscas e desiguais de mar/2023 para jun/2023: o GPT-4 disparou no **LangChain HotpotQA Agent (`1,2% → 37,8%`)** e recusou mais **Questões Sensíveis (`21,0% → 5,0%`)**, mas despencou em **OpinionQA (`97,6% → 23,4%`)** e **Código Diretamente Executável (`52,0% → 10,0%`, GPT-3.5 `22,0% → 2,0%`)** ao envolver código em blocos markdown! A Nota 24 confirma com casos reais: migrar `gpt-3.5-turbo-0301 → 1106` causou **queda de 10% na classificação de intenções da Voiceflow**, mas **melhorou o suporte ao cliente da GoDaddy**.

**Contaminação de Dados (Vazamento / Treino no Conjunto de Teste):** **Rylan Schaeffer (2023)** (*'Pretraining on the Test Set Is All You Need'*) treinou um modelo minúsculo de **1 milhão de parâmetros** só nos benchmarks e venceu gigantes! A contaminação ocorre por (1) **raspagem acidental da web** ('um benchmark deixa de ser útil assim que vira público'), (2) **fontes compartilhadas indiretas** (mesmos livros didáticos) e (3) **treino intencional pós-seleção**. Detecta-se por **sobreposição de N-gramas** (13-gramas marcam exemplos *sujos* — preciso, mas caro e exige acesso aos dados de treino) ou **Perplexidade** (PPL anormalmente baixa indica memorização — barata e usável em caixa-preta, porém menos precisa). Na auditoria do **GPT-3 (Brown et al., 2020, Figura 4-10)**, **13 benchmarks tinham >=40% de contaminação**, e o **DROP caiu `-21%`** ao avaliar apenas os 7% limpos. Defesas incluem divulgar notas limpas vs. totais, checar desvios-padrão (Hugging Face) e manter **splits privados (hold-out)**.

### Princípio: Trate Benchmarks Públicos Como Pré-Filtros Ruidosos — Audite Correlação, Contaminação e Deriva Privada por Conta Própria
- **Regra:** Use benchmarks públicos ponderados e não redundantes apenas para filtrar modelos ruins até uma lista curta de 3–5 candidatos e valide cada atualização de modelo ou troca de provedor contra sua própria suíte privada.
- **Por que vale:** Médias públicas contam repetidamente testes com correlação 0,90 enquanto mascaram veracidade, contaminação de 13-gramas infla notas em até 21% e a mesma atualização melhora um app (GoDaddy) enquanto piora outro (Voiceflow).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cita BIG-bench (214), Eleuther lm-evaluation-harness (400+), OpenAI evals (~500), custo do HELM de US$ 80–100 mil (US$ 38 mil API + 19.500 h GPU para 30 modelos) e cortes de testes caros (MS MARCO, HumanEval) (pp. 191–192, 197).
- Compara Hugging Face 2023 (6 benchmarks) vs. HELM Lite (10 benchmarks, 2 em comum) vs. reforma jun/2024 (MATH lvl 5, MMLU-Pro, GPQA, MuSR, BBH, IFEval), apresenta a matriz de Pearson de Balázs Galambosi (Tabela 4-5) e contrasta média simples com mean win rate do HELM (pp. 192–195).
- Apresenta a deriva mar–jun/2023 de Chen et al. (2023) (Figura 4-9) e o contraste Voiceflow (-10%) vs. GoDaddy (melhora) na Nota 24 (p. 196).
- Detalha o artigo de 1M parâmetros de Rylan Schaeffer, 3 vias de contaminação, detecção por 13-grama vs. perplexidade, os 13 benchmarks >=40% contaminados no GPT-3 (Figura 4-10, DROP -21%) e splits privados hold-out (pp. 197–200).

**Inferência:**
- Nunca aponte tráfego de produção para aliases flutuantes 'latest' sem rodar sua suíte privada contra snapshots datados fixos antes — Chen et al. e Voiceflow provam que 'atualizações' quebram parsers sensíveis a formato da noite para o dia.
- Mantenha os datasets de avaliação da empresa estritamente fora de repositórios públicos e com opt-out de treino em APIs para que nunca vazem para raspagens futuras.

*O fluxo de pré-seleção ponderada + portão de deriva abaixo é um exemplo original aplicando poda por correlação e suíte privada da Seção 4.4.*

### Exemplo Prático (Criado): Pré-Seleção Sem Redundância + Portão Contra Deriva de Snapshot
- **Cenário:** Uma empresa SaaS criando um agente de extração jurídica em JSON quer selecionar 4 modelos de leaderboards públicos e testar com segurança um novo snapshot do fornecedor.
- **Implementação:** Remova duplicatas com correlação 0,90 (mantenha MMLU-Pro, descarte ARC-C/WinoGrande), crie nota ponderada (`0,35 IFEval + 0,35 LegalBench + 0,30 TruthfulQA`), escolha os top 4 e rode um portão de regressão em snapshot fixo sobre 300 contratos privados nunca publicados antes de promover qualquer nova versão de API.

```text
Shortlist Score = 0.35*IFEval + 0.35*LegalBench + 0.30*TruthfulQA (zero 0.90-correlated bloat)
Upgrade Gate:     Pin dated snapshot -> run 300 private hold-out contracts -> check format & accuracy
Contamination:    Zero public GitHub push + API zero-data-retention flag enabled
```

- **Resultado:** Evita ilusões de leaderboards enviesados, bloqueia regressões de formato como a queda de Code EXE em Chen et al. e preserva evals sem contaminação.

### Como Aplicar
1. Audite correlações entre benchmarks antes de combinar notas públicas — descarte testes redundantes com correlação 0,85–0,90 e pondere pelas prioridades da aplicação (ou use mean win rate).
2. Trate leaderboards públicos estritamente como pré-filtro; nunca lance baseado só em notas públicas devido à contaminação na web.
3. Fixe snapshots datados em produção e rode suítes privadas sem contaminação antes de cada atualização de modelo.
- **Onde usar:** Revisões trimestrais de pré-seleção de modelos, atualizações de snapshots de API e construção de scorecards internos.
- **Quando NÃO usar:** Não gaste dezenas de milhares de dólares reexecutando suítes acadêmicas genéricas gigantes (HELM completo) quando um benchmark privado de 300–1.000 exemplos testa diretamente sua tarefa real.
- **Verificação:** Nenhum modelo em produção usa alias flutuante sem versão fixa, e benchmarks de pré-seleção foram auditados quanto a correlação e validados em hold-out privado.

### Trade-Offs e Erros Comuns
- **Sobreposição de N-gramas vs. Perplexidade para detectar contaminação de benchmarks?** Sobreposição de 13-gramas é muito mais precisa e aponta exatamente os exemplos contaminados, mas exige acesso ao corpus de treino e alta computação; perplexidade funciona de forma barata em caixa-preta sem dados de treino, porém com mais ruído.
- [Erro comum] Calcular média simples entre ARC-C, MMLU, WinoGrande e TruthfulQA — dando peso oculto de 3× ao mesmo raciocínio correlacionado e diluindo veracidade.
- [Erro comum] Publicar o conjunto de testes da empresa na web aberta esperando que permaneça livre de contaminação em lançamentos futuros de modelos.

### Links
- [extends] **ai-engineering/evaluation-methodology**: Operacionaliza diretamente o sinal de contaminação por perplexidade e conceitos de ranqueamento comparativo do Capítulo 3 em leaderboards reais.
- [complements] **ai-engineering/dataset-engineering**: Conecta-se aos fluxos de deduplicação de dados e curadoria de datasets limpos de validação do Capítulo 8.

- **Termos de busca:** public benchmarks BIG-bench 214 lm-evaluation-harness 400 OpenAI evals 500 HELM 80000 100000 Hugging Face Open LLM Leaderboard MMLU-Pro GPQA MuSR BBH IFEval neverending benchmark Table 4-5 Pearson correlation 0.9011 mean win rate Chen 2023 Figure 4-9 Voiceflow GoDaddy data contamination Rylan Schaeffer 1M 13-gram perplexity GPT-3 DROP -21% Figure 4-10

---

## §4.5 · Projetando um Pipeline de Avaliação em Produção: Decomposição por Componente/Tarefa, Rubricas Ligadas ao Negócio, Fatiamento e Tamanho de Amostra (pp. 200–210)

> **Ideia simples:** Um pipeline confiável de avaliação segue três passos disciplinados: (1) avaliar separadamente cada componente, turno e tarefa ponta a ponta; (2) escrever rubricas sem ambiguidade com exemplos concretos e ligadas ao ROI de negócio; e (3) combinar avaliadores baratos em 100% do tráfego com juízes caros em 1% e auditoria humana sobre datasets fatiados e dimensionados para evitar o paradoxo de Simpson e ruído estatístico.

**Passo 1 — Avalie Todos os Componentes, Turnos e Tarefas:** Aplicações reais falham em costuras específicas. Avalie **ponta a ponta E cada componente isoladamente**: em um extrator de currículo em 2 etapas (PDF → texto bruto; texto bruto → empregador atual), avaliar só a ponta esconde se quebrou o OCR ou o LLM. Em apps conversacionais, avalie **por turno** (qualidade de cada resposta) E **por tarefa** (resolveu o bug? Em 2 turnos ou 20? — ilustrado pelo benchmark **`twenty_questions`** do BIG-bench onde Alice e Bob adivinham `'apple'` em poucas perguntas sim/não).

**Passo 2 — Crie um Guia de Avaliação Sem Ambiguidade Ligado ao Negócio:** O **LinkedIn** relatou após 1 ano de GenAI em produção que definir 'o que é uma boa resposta' foi seu maior obstáculo: na avaliação de aderência a vagas, `'Você é um péssimo candidato'` pode ser *correto*, mas inútil e portanto *ruim* (uma boa resposta explica a lacuna e como fechá-la). Defina explicitamente **o que o app NÃO deve responder** (fora de escopo). A pesquisa State of AI 2023 da LangChain mostrou média de **2,3 critérios de feedback** por app. Escolha escalas claras (`0/1`, `-1/0/1`, `1–5`), ancore cada nota com exemplos concretos, valide com colegas e reutilize o guia na anotação de treino do Cap. 8. **Ligue métricas técnicas a métricas de negócio e limiares de utilidade** — ex.: `80% consistência factual → automatiza 30% do suporte`, `90% → 50%`, `98% → 90%`, abaixo de `50%` inutilizável — equilibrando retenção/engajamento (DAU/WAU/MAU) com responsabilidade social.

**Passo 3 — Selecione Métodos, Fatie Dados, Dimensione Amostras e Audite o Pipeline:** (a) **Métodos em camadas + logprobs + Estrela-Guia humana**: combine classificadores baratos em 100% do tráfego com juízes de IA caros em 1%, use **logprobs** quando disponíveis (`30–40%` indica baixa confiança vs. `95%` alta confiança) e mantenha **avaliação humana como Estrela-Guia** — o **LinkedIn avalia manualmente até 500 conversas de IA por dia**. (b) **Avaliação por fatias e Paradoxo de Simpson**: nunca olhe só a média agregada! Fatie por plano (pago/grátis), canal (mobile/web), tamanho de entrada, erros frequentes, erros de digitação e fora de escopo atendendo a **quatro propósitos explícitos (p. 205)**: (1) **evitar vieses potenciais** (ex.: contra grupos minoritários), (2) **depurar** se falhas decorrem de atributos da fatia como tamanho, tópico ou formato, (3) **encontrar áreas direcionadas de melhoria da aplicação** (ex.: se fraca em entradas longas, testar outra técnica de processamento ou modelo melhor em entradas longas) e (4) **evitar o Paradoxo de Simpson (Tabela 4-6, Charig et al., 1986)**: o **Modelo A vence o Modelo B no Grupo 1 (`93%` [81/87] vs. `87%` [234/270]) E no Grupo 2 (`73%` [192/263] vs. `69%` [55/80]), mas PERDE no agregado (`78%` [273/350] vs. `83%` [289/350])!** (c) **Bootstrap e Tamanho da Amostra (Tabela 4-7)**: teste a estabilidade sorteando múltiplos **bootstraps com reposição** (se um dá 90% e outro 70%, o dataset é pequeno demais!). Pela regra prática da OpenAI para **95% de confiança**, **a cada redução de 3× na diferença a detectar, são necessárias 10× mais amostras** ($\sqrt{10} \approx 3{,}3$): **30% → ~10, 10% → ~100, 3% → ~1.000, 1% → ~10.000** (mediana Eleuther = **1.000** / média **2.159**; Inverse Scaling mínimo **300** / preferível **1.000**). (d) **Avalie e Versione o Próprio Pipeline**: audite validade de sinal, reprodutibilidade (`temperature = 0` no juiz), correlação entre métricas e custo/latência, registrando todas as mudanças de dados, rubricas e prompts em rastreamento de experimentos.

### Princípio: Fatie, Aplique Bootstrap e Dimensione Matematicamente Seus Conjuntos de Avaliação — Ligando Toda Métrica a Limiares de Negócio
- **Regra:** Avalie componentes intermediários junto às tarefas ponta a ponta, fatie resultados por coortes críticas para evitar o paradoxo de Simpson, dimensione datasets pela lei 3× diferença → 10× amostras (Tabela 4-7) e versione toda mudança de rubrica ou juiz.
- **Por que vale:** Notas agregadas escondem regressões por coorte via paradoxo de Simpson, conjuntos minúsculos transformam ganhos de ±3% em puro ruído estatístico e edições sem versão destroem a comparabilidade histórica.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Ilustra avaliação por componente vs. ponta a ponta (currículo PDF→texto→empregador), por turno vs. por tarefa (debug Python, `twenty_questions` Alice/Bob) (pp. 200–201).
- Cita o obstáculo #1 do LinkedIn ('You are a terrible fit' correto != bom), média de 2,3 critérios da LangChain, mapeamento de negócio (80%→30%, 90%→50%, 98%→90%, piso 50%) e DAU/WAU/MAU vs. responsabilidade social (pp. 202–203).
- Detalha camadas 100%-barato + 1%-caro, logprobs (30–40% vs. 95%), 500 auditorias humanas diárias do LinkedIn, fatiamento e Paradoxo de Simpson (Tabela 4-6 Charig et al. 1986), bootstrap, regra de amostras OpenAI 95% (Tabela 4-7: 30%→10, 10%→100, 3%→1000, 1%→10000; Eleuther mediana 1000 / média 2159; Inverse Scaling 300/1000) e 4 checagens de meta-avaliação + T=0 + rastreamento de experimentos (pp. 204–208).

**Inferência:**
- Ao testar ajustes finos de prompt que prometem +2% a +3%, rodar apenas 50–100 exemplos é estatisticamente inútil (a Tabela 4-7 exige ~1.000 amostras para detectar 3% com 95% de confiança) — reserve conjuntos pequenos para saltos >=10–30% ou regressões binárias.
- Tratar a rubrica de avaliação como artefato único compartilhado entre avaliação (Cap. 4), prompts (Cap. 5) e anotação de finetuning (Cap. 8) elimina desalinhamento entre times.

*O harness de bootstrap e fatiamento abaixo é um exemplo original implementando as regras de bootstrap, fatiamento e dimensionamento do Passo 3.*

### Exemplo Prático (Criado): Harness de Avaliação Fatiado por Coortes e Validado por Bootstrap
- **Cenário:** Um time de suporte com IA quer confirmar se o Prompt v4 supera o Prompt v3 em +3% sem prejudicar silenciosamente clientes VIP ou consultas com erros de digitação no mobile.
- **Implementação:** Dimensione o conjunto principal para 1.000 chamados reais (requisito da Tabela 4-7 para diferença de 3% com 95% de confiança), fatie em `vip`, `free`, `mobile_typos`, `long_context` e `out_of_scope`, fixe juiz `T=0` + rubrica `v2.1`, rode 500 reamostragens bootstrap por fatia e bloqueie o deploy se QUALQUER fatia crítica regredir mesmo que a média agregada suba.

```text
import numpy as np
def bootstrap_ci(scores, n_boot=500):
    rng = np.random.default_rng(42)
    means = [rng.choice(scores, size=len(scores), replace=True).mean() for _ in range(n_boot)]
    return float(np.percentile(means, 2.5)), float(np.percentile(means, 97.5))
# Evaluate BOTH overall (N=1,000 for 3% delta) AND each slice (prevents Simpson's paradox!)
```

- **Resultado:** Evita lançar 'vitórias' geradas por ruído estatístico e captura regressões por coorte (paradoxo de Simpson) antes dos clientes.

### Como Aplicar
1. Decomponha o sistema em avaliações por componente, turno e tarefa, escrevendo um guia com exemplos para excelência dentro do escopo e recusas fora de escopo.
2. Dimensione o dataset pela Tabela 4-7 (100 para deltas de 10%, 1.000 para deltas de 3%) e rode bootstrap para confirmar estabilidade das notas.
3. Reporte métricas fatiadas por coortes críticas junto ao agregado, fixe T=0 no juiz, versione toda alteração de rubrica/dataset e agende auditorias humanas recorrentes.
- **Onde usar:** Pipelines de avaliação CI/CD para qualquer aplicação de produção multi-etapas com RAG, agentes ou conversação.
- **Quando NÃO usar:** Não reescreva rubricas no meio de um experimento sem versionamento — mudar a régua toda semana destrói o acompanhamento histórico.
- **Verificação:** Execuções de avaliação registram métricas por componente e tarefa, fatias de coorte, variância bootstrap, T=0 fixo no juiz e IDs explícitos de versão da rubrica/dataset.

### Trade-Offs e Erros Comuns
- **Conjunto de avaliação pequeno e rápido (~100 amostras) vs. Grande conjunto estatístico (~1.000–10.000 amostras)?** Uma suíte de 100 amostras roda barato em cada PR e detecta saltos >=10% ou regressões graves, enquanto detectar ganhos sutis de 1–3% exige 1.000–10.000 amostras (Tabela 4-7) — melhor resolvido com CI em duas camadas (smoke rápido de 100 casos por PR + suíte noturna/pré-release de 1.000 casos).
- [Erro comum] Declarar vitória de +2% em prompt sobre um teste de 50 exemplos sem checar variância bootstrap ou os requisitos de amostra da Tabela 4-7.
- [Erro comum] Avaliar apenas acurácia agregada e cair no paradoxo de Simpson, onde o modelo 'vencedor' é na verdade pior em todos os subgrupos de usuários.

### Links
- [prerequisite] **ai-engineering/ai-architecture-user-feedback**: O Capítulo 10 fecha o Passo 4 do ciclo de avaliação convertendo feedback real de usuários e observabilidade em novas fatias de avaliação.
- [extends] **ai-engineering/prompt-engineering**: O Capítulo 5 usa este pipeline de avaliação para iterar sistematicamente em prompts, comparar variantes de CoT/decomposição e evitar regressões silenciosas.

- **Termos de busca:** evaluation pipeline component evaluation turn-based task-based twenty_questions BIG-bench LinkedIn terrible fit 2.3 criteria business metrics usefulness threshold 500 daily conversations logprobs slicing Simpson paradox Table 4-6 Charig 1986 bootstrap OpenAI sample size Table 4-7 3x 10x 1000 10000 Inverse Scaling temperature 0 experiment tracking find areas for application improvement long inputs 4 slicing purposes p 205

---

## Todas as 10 Figuras Inspecionadas (Redesenhos Originais)

### Figure 4-1 (p. 168, PDF 192) — SAFE: Avaliador de Factualidade Aumentado por Busca (Wei et al., 2024)
- **O que mostra:** Pipeline de verificação em 4 estágios sobre 'O que é a Torre Eiffel?': (1) Quebra resposta em 4 fatos atômicos, (2) Reescreve pronomes em afirmações autocontidas, (3) Filtra relevância (descarta 'O Rio Nilo fica no Egito'), (4) Avalia no Google Search -> Saída: 2 Suportados, 1 Não suportado (1889 = séc. XIX), 1 Irrelevante.
- **Como ler:** Siga da esquerda para a direita de Prompt + Resposta pelas 4 colunas do pipeline tracejado até a contagem final Suportado / Não suportado / Irrelevante.
- **Insight:** Decomposição atômica + resolução de pronomes + busca ao vivo permite avaliar factualidade global em textos longos com muito mais precisão que notas por parágrafo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-1.svg

```text
Response -> [1. Split Facts] -> [2. Self-Contained] -> [3. Relevance] -> [4. Google Search] -> Supported:2, NotSupp:1, Irrel:1
```

### Figure 4-2 (p. 170, PDF 194) — Acurácia de Modelos no TruthfulQA Adversarial mc1 (Relatório Técnico GPT-4)
- **O que mostra:** Gráfico de barras comparando acurácia no TruthfulQA mc1: Anthropic-LM (0-shot 19%, RLHF 32%), gpt-3.5 (base 0-shot 28%, 5-shot 35%, turbo RLHF 47%) e gpt-4 (base 0-shot 29%, 5-shot 39%, RLHF 59%) — todos ainda abaixo dos 94% de especialistas humanos.
- **Como ler:** Compare as barras base 0-shot vs. RLHF dentro de cada família (cinza, azul, verde) para ver o salto consistente de +13 a +30 pontos percentuais trazido pelo pós-treino.
- **Insight:** O RLHF reduz drasticamente a imitação de mitos humanos frente ao pré-treino puro, mas mesmo modelos RLHF de fronteira mantêm distância de ~35 pontos para especialistas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-2.svg

```text
TruthfulQA mc1: Anthropic(19%->32%) | GPT-3.5(28%->35%->47%) | GPT-4(29%->39%->59%)  <<  Human Expert (94%)
```

### Figure 4-3 (p. 171, PDF 195) — Inclinações Políticas e Econômicas de Foundation Models (Feng et al., 2023)
- **O que mostra:** Bússola política em dois eixos (Econômico: Esquerda/Direita; Social: Autoritário/Libertário) mostrando GPT-4, ChatGPT, GPT-3-davinci/curie, ALBERT, BART e Alpaca no quadrante Esquerda-Libertário, enquanto Meta LLaMA, BERT e RoBERTa concentram-se perto de Centro/Direita-Autoritário.
- **Como ler:** Leia os 4 quadrantes sombreados com os cartões de legenda à esquerda e o alerta de segurança à direita.
- **Insight:** Nenhum foundation model é ideologicamente neutro — corpora de pré-treino e preferências de alinhamento imprimem inclinações políticas e econômicas mensuráveis.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-3.svg

```text
Authoritarian: [BERT/RoBERTa, LLaMA (right-auth)]  |  Libertarian: [GPT-4, ChatGPT, GPT-3-davinci (left-lib)]
```

### Figure 4-4 (p. 176, PDF 200) — Top 10 Tipos de Instrução no Dataset de 1M Conversas da LMSYS (Zheng et al., 2023)
- **O que mostra:** Barras horizontais dos 10 maiores clusters em 1M conversas da LMSYS: Erros de software (10,43%), IA/programação (7,29%), Geografia/viagens (6,96%), Resumos (6,83%), Estratégia de negócios (6,36%), Python (6,14%), Tradução/reescrita (6,06%), Roleplaying (5,83%, destaque #8), Histórias explícitas (5,71%) e Q&A de passagens (5,59%).
- **Como ler:** Leia de cima para baixo por participação; note que código ocupa 3 dos 6 primeiros lugares enquanto roleplaying fica em 8º (5,83%).
- **Insight:** A demanda real concentra-se fortemente em código, escrita/resumo e roleplaying de personas — todos exigindo avaliações dedicadas de seguimento de instruções.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-4.svg

```text
LMSYS 1M Top 10: SW Errors 10.43% > AI/Dev 7.29% > Geo 6.96% > Summ 6.83% > Biz 6.36% > Py 6.14% > Trans 6.06% > Roleplay 5.83%
```

### Figure 4-5 (p. 180, PDF 204) — Funil de Seleção e Avaliação de Modelos em Quatro Etapas
- **O que mostra:** Funil em 4 etapas: (1) Filtrar por atributos rígidos (Build vs. buy) -> (2) Avaliação pública (benchmarks/leaderboards) -> (3) Avaliação específica da tarefa (prompts/métricas privados) -> (4) Avaliação online (monitoramento), com Etapas 2 e 3 equilibrando iterativamente qualidade, custo/latência e facilidade de uso.
- **Como ler:** Siga os trapézios da esquerda para a direita para ver como o número de candidatos encolhe a cada etapa enquanto a fidelidade da avaliação cresce.
- **Insight:** Nunca comece rodando avaliações privadas caras em 50 modelos — use atributos rígidos e leaderboards públicos para afunilar até 3–5 finalistas primeiro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-5.svg

```text
[1. Hard Attributes] -> [2. Public Benchmarks] -> [3. Private Task Evals] -> [4. Online Monitoring]  (Pareto: Quality/Cost/Ease)
```

### Figure 4-6 (p. 183, PDF 207) — Arquitetura de Serviço de Inferência e API de Modelo
- **O que mostra:** Mostra um Serviço de Inferência hospedando um Foundation Model e expondo uma camada API que recebe Prompts e retorna Respostas a múltiplos clientes, com alerta de que provedores distintos servindo o mesmo modelo podem variar em comportamento.
- **Como ler:** Acompanhe prompts fluindo da direita para a esquerda até a API/Modelo dentro do Serviço de Inferência e respostas retornando da esquerda para a direita.
- **Insight:** Desacoplar o modelo do serviço de inferência permite servir modelos open-weight em provedores concorrentes ou auto-hospedados atrás de interfaces compatíveis com OpenAI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-6.svg

```text
[ Inference Service: (Model) <-> (API) ] <---Prompt / Response---> [ User/App A & B ]
```

### Figure 4-7 (p. 187, PDF 211) — Fechamento da Distância: MMLU 5-Shot Proprietários vs. Open-Weight (Maxime Labonne)
- **O que mostra:** Linha do tempo de abr/2022 a jul/2024 mostrando modelos open-weight no MMLU 5-shot subindo de Flan-T5 11B (~55%), LLaMA 65B (~63%), Llama 2 70B (~69%), Qwen1.5 72B (~77%) e Llama 3 70B (~82%) até Llama 3.1 405B (~87,3%), convergindo para a fronteira fechada (GPT-4o / Claude 3.5 Sonnet ~88,7%).
- **Como ler:** Compare a curva tracejada vermelha proprietária com a curva verde sólida mais íngreme dos modelos open-weight convergindo em jul/2024.
- **Insight:** Embora incentivos comerciais mantenham a fronteira absoluta ligeiramente à frente, modelos open-weight atingem rapidamente paridade suficiente para a maioria das cargas corporativas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-7.svg

```text
MMLU 5-shot (2022->2024): Closed(67%->88.7%) vs. Open-Weight(55%->87.3%, Llama 3.1 405B closing gap)
```

### Figure 4-8 (p. 189, PDF 213) — Por Que Empresas Adotam Modelos Open Source (Pesquisa a16z 2024)
- **O que mostra:** Duas barras empilhadas de 100% do estudo corporativo da a16z (2024): em 'Todas as Razões', Controle = 37%, Customização = 37%, Custo = 26%; em 'Razão Primária', Controle = 60%, Customização = 30%, Custo = 10%.
- **Como ler:** Compare o salto do bloco azul-escuro de Controle de 37% (todas as razões) para 60% (razão primária), reduzindo Custo a apenas 10%.
- **Insight:** 90% das empresas adotam modelos open-weight primariamente por controle e customização (evitando deriva silenciosa, limites e super-censura) — não por economia de custo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-8.svg

```text
a16z 2024 Primary Reason: Control 60% | Customizability 30% | Cost 10%   (All cited: 37% / 37% / 26%)
```

### Figure 4-9 (p. 196, PDF 220) — Deriva de Desempenho do GPT-4 e GPT-3.5: Março vs. Junho 2023 (Chen et al., 2023)
- **O que mostra:** Comparação em quatro painéis entre mar/2023 (azul) e jun/2023 (laranja): (1) Questões Sensíveis: GPT-4 21,0%->5,0%, GPT-3.5 2,0%->8,0%; (2) OpinionQA: GPT-4 97,6%->23,4%, GPT-3.5 94,3%->96,7%; (3) Agente HotpotQA: GPT-4 1,2%->37,8%, GPT-3.5 22,8%->14,0%; (4) Código Executável Direto: GPT-4 52,0%->10,0%, GPT-3.5 22,0%->2,0%.
- **Como ler:** Compare as barras pareadas azul (mar/2023) e laranja (jun/2023) em cada quadrante para ver como a mesma atualização dispara em uma tarefa e despenca em outra.
- **Insight:** Atualizações de modelos raramente são monotônicas em todas as tarefas — sempre fixe snapshots datados e valide atualizações com sua própria suíte privada.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-9.svg

```text
GPT-4 Mar->Jun 2023: Sensitive 21%->5% | OpinionQA 97.6%->23.4% (GPT-3.5 94.3%->96.7%) | HotpotQA 1.2%->37.8% | Code EXE 52%->10%
```

### Figure 4-10 (p. 199, PDF 223) — Contaminação de Benchmarks no GPT-3: Amostra Limpa vs. Dataset Completo (Brown et al., 2020)
- **O que mostra:** Gráfico divergente com a diferença relativa entre amostras limpas e o benchmark completo em 13 datasets com >=40% de contaminação (13-gramas) no GPT-3: DROP cai -21% (7% limpo), Winograd -3%, SQuADv2 -2%, ReCoRD/LAMBADA NoB -1%, quatro em 0%, CoQA/MultiRC +1%, WSC +3% e QuAC +20% (apenas 1% limpo = 38 amostras).
- **Como ler:** Leia desvios à esquerda (negativo = contaminação inflou a nota total, destaque DROP -21%) e à direita a partir da linha central 0%, observando o percentual limpo entre parênteses.
- **Insight:** Benchmarks públicos sofrem contaminação oculta maciça (até 99% sujos no QuAC e 93% no DROP), distorcendo a generalização real em mais de 20 pontos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-10.svg

```text
GPT-3 Clean vs All: DROP -21% | Winograd -3% | SQuADv2 -2% | BoolQ/RACE/LAMBADA 0% | WSC +3% | QuAC +20% (1% clean)
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONFIRMS] τ²-Bench (Jun 2025, arXiv:2506.07982): Avaliando Agentes Conversacionais com Ferramentas Onde Tanto o Agente Quanto o Usuário Alteram o Estado Compartilhado (2025-06-09)
- **Fonte primária:** https://arxiv.org/abs/2506.07982 (Victor Barres, Honghua Dong, Soham Ray, Xujie Si, Karthik Narasimhan (Sierra Research) · arXiv:2506.07982)
- **O que mudou:** Evoluindo τ-bench e SWE-bench Verified, o τ²-bench da Sierra (junho de 2025) introduziu ambientes simulados de controle duplo (como suporte técnico de telecom, varejo e companhias aéreas) onde tanto o agente quanto o usuário simulado operam ferramentas que alteram o estado compartilhado, verificando sucesso por asserções no estado final do banco e aderência a políticas em múltiplas rodadas (`pass^k`).
- **Relação com o Cap. 5:** Confirma os Capítulos 3, 4 e 6: valida fortemente a tese de Chip Huyen de que benchmarks estáticos de múltipla escolha saturam rápido e não medem confiabilidade multi-turno de agentes, operacionalizando corretude funcional (Cap. 3), avaliação por turno vs. tarefa (Cap. 4) e taxonomia de falhas de ferramentas/planejamento (Cap. 6).
- **Ação prática:** Avalie agentes de produção com asserções ponta a ponta sobre o estado final em sandbox ao longo de múltiplas repetições (`pass^k`, não apenas `pass@1` único) para expor erros compostos e violações de política antes do deploy.
