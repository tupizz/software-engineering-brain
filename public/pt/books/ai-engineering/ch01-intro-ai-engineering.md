# AIE Capítulo 1: Introdução à Construção de Aplicações de IA com Foundation Models

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 1–48 (PDF 25–72)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch01-intro-ai-engineering
- **Cobertura do Ledger:** 27 extracted, 21 merged, 0 skipped (48/48 accounted; pending Step 4 blind exam)

> **Resumo direto:** A IA pós-2020 é definida por escala: predição autossupervisionada do próximo token e pré-treinamento multimodal transformaram o ML especializado por tarefa em foundation models generalistas entregues via APIs de modelo como serviço. Isso derrubou a barreira de entrada e inverteu o fluxo de engenharia de Dados → Modelo → Produto para Produto → Dados → Modelo, deslocando a diferenciação real para a camada de Desenvolvimento de Aplicação (prompts, construção de contexto, interfaces e avaliação rigorosa de saídas abertas) e para a dura 'última milha' entre um demo de 80% feito em um fim de semana e um produto acima de 95% em produção.

## §1.1 · Modelos de Linguagem, Tokenização, Modelagem Autorregressiva vs. Mascarada e Autossupervisão (pp. 1–8)

> **Ideia simples:** Um modelo de linguagem prevê tokens usando padrões estatísticos aprendidos da linguagem — transformando qualquer sequência de texto em seus próprios rótulos de treino via autossupervisão. Eliminar o gargalo da rotulagem humana manual permitiu escalar modelos de milhões para centenas de bilhões de parâmetros, criando 'máquinas de completação' generativas de saída aberta.

A modelagem de linguagem codifica distribuições estatísticas sobre um ou mais idiomas — com raízes históricas na análise de frequência de letras (o conto de Sherlock Holmes de 1905 'A Aventura dos Homens Dançantes', deduzindo que o símbolo mais frequente era 'E') e na criptoanálise da Segunda Guerra e no artigo clássico de Claude Shannon de 1951, 'Prediction and Entropy of Printed English'. A unidade básica é o token (caractere, palavra ou subpalavra como '-tion'). O GPT-4 divide 'I can't wait to build awesome AI applications' em 9 tokens ('can't' vira 'can' e ''t'), tem média de ~3/4 de palavra por token (100 tokens ≈ 75 palavras) e vocabulário de 100.256 tokens (contra 32.000 do Mixtral 8x7B; caracteres Unicode fora do inglês podem consumir vários tokens). A tokenização usa subpalavras por três motivos: (1) preserva pedaços morfológicos significativos ('cooking' → 'cook' + 'ing'), (2) reduz o tamanho do vocabulário aumentando a eficiência e (3) lida com palavras inéditas ('chatgpting' → 'chatgpt' + 'ing').

Modelos de linguagem dividem-se em dois paradigmas. Modelos mascarados (como BERT, Devlin et al., 2018) preveem lacunas usando contexto bidirecional (antes e depois do espaço vazio), destacando-se em tarefas não generativas como classificação, sentimento e depuração de código. Modelos autorregressivos (causais) preveem apenas o próximo token a partir dos tokens anteriores, permitindo geração aberta contínua a partir de um vocabulário finito — origem do termo 'IA generativa' e significado padrão de 'modelo de linguagem' no livro. Como máquinas probabilísticas de completação ('To be or not to be' → ', that is the question.'), unificam tradução, resumo, classificação de spam, código e matemática, embora completar texto não equivalha a conversar até que o pós-treinamento alinhe o modelo.

Os modelos de linguagem lideraram a corrida de escala porque a autossupervisão rompeu o gargalo de rotulagem manual. Modelos supervisionados como a AlexNet (2012) usaram 1 milhão de imagens no ImageNet em 1.000 classes; a US$ 0,05 por imagem (o Amazon SageMaker Ground Truth cobrava US$ 0,08 abaixo de 50 mil imagens e US$ 0,02 acima de 1 milhão em set/2024), 1 milhão de rótulos custam US$ 50 mil (o dobro com dupla conferência) e escalar para 1 milhão de categorias custaria US$ 50 milhões — sem contar tradução de latim ou tomografias de câncer. Na autossupervisão (diferente do aprendizado não supervisionado, que não usa rótulos), cada sequência fornece seus próprios rótulos: 'I love street food.' gera 6 pares de treino delimitados pelos tokens especiais <BOS> e <EOS> (que ensina o modelo a parar de gerar, Tabela 1-1). Com texto abundante na web, 'grande' saltou de 117M parâmetros no GPT-1 (jun/2018) para 1,5B no GPT-2 (fev/2019) e 100B+ hoje — e modelos maiores exigem mais dados para saturar sua maior capacidade sem desperdiçar computação.

### Princípio: A Autossupervisão Destrava a Escala; a Completação Autorregressiva Unifica Tarefas
- **Regra:** Trate foundation models autorregressivos como motores probabilísticos de completação do próximo token governados por tokenização de subpalavras e marcadores de sequência (<BOS>/<EOS>), nunca como bancos determinísticos de regras.
- **Por que vale:** Entender taxas de tokenização, contexto unidirecional e completação probabilística explica imediatamente cobrança por token, inflação de custo fora do inglês, critério de parada e por que modelos base continuam perguntas em vez de respondê-las.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cita Sherlock Holmes ('A Aventura dos Homens Dançantes', 1905) e Claude Shannon ('Prediction and Entropy of Printed English', 1951) como bases históricas da modelagem estatística de linguagem (p. 3).
- Apresenta as estatísticas de tokenização do GPT-4 (~3/4 palavra/token, 100 tokens ≈ 75 palavras, vocabulário = 100.256 vs. 32.000 do Mixtral 8x7B) e três razões pelas quais tokens superam caracteres ou palavras (pp. 3–4).
- Distingue modelos mascarados (BERT, bidirecional) de autorregressivos/causais (unidirecional, generativo aberto), definindo autorregressivo como padrão do livro (pp. 4–5).
- Contrasta a economia da rotulagem supervisionada no ImageNet (US$ 0,05/imagem → US$ 50 mil para 1M imagens, US$ 50M para 1M categorias; SageMaker Ground Truth US$ 0,08 vs. US$ 0,02) com a predição autossupervisionada ('I love street food.' → 6 amostras com <BOS>/<EOS>, Tabela 1-1) e diferencia autossupervisão de aprendizado não supervisionado (pp. 6–8).
- Traça a escala de parâmetros: GPT-1 117M (jun/2018) → GPT-2 1,5B (fev/2019) → 100B+ hoje, explicando que modelos maiores precisam de mais dados para maximizar capacidade sem desperdiçar computação (p. 8).

**Inferência:**
- Como texto Unicode fora do inglês e strings técnicas fragmentam-se em mais subtokens por palavra, aplicações multilíngues e de código devem medir contagens reais de tokens em vez de confiar na heurística do inglês (100 tokens ≈ 75 palavras).
- Escolher um modelo mascarado somente-encoder (família BERT) ainda pode ser muito mais barato e rápido que um LLM autorregressivo quando a tarefa é estritamente classificação fechada ou extração de embeddings.

*O blueprint de auditoria de orçamento de tokens abaixo é um exemplo criado originalmente aplicando a taxa de tokenização e a distinção mascarado vs. autorregressivo de Chip Huyen a um pipeline de suporte multilíngue.*

### Exemplo Prático (Criado): Dimensionando Tipo de Modelo e Orçamento de Tokens em um Pipeline de Suporte
- **Cenário:** Uma plataforma SaaS processa 500 mil chamados multilíngues/mês exigindo (a) roteamento de spam/urgência e (b) geração de rascunho de resposta.
- **Implementação:** Use um encoder mascarado bidirecional leve (classe BERT) para triagem fechada de spam/urgência, reserve o LLM autorregressivo apenas para gerar rascunhos abertos e meça a expansão real do tokenizador em EN, PT-BR e japonês antes de estimar o custo de API.

```text
Step 1 (Triage - Closed Set):  BERT/RoBERTa Masked Encoder -> {spam, billing, bug, urgent} (<5ms, zero generation cost)
Step 2 (Reply - Open-Ended):   Autoregressive LLM conditioned on <BOS> + policy + ticket -> stops at <EOS>
Step 3 (Tokenizer Audit):      EN 100 words ~ 133 tokens | PT-BR 100 words ~ 165 tokens | JA 100 chars ~ 140+ tokens
```

- **Resultado:** Reduz o volume de tokens do LLM ao filtrar spam antes da geração e evita uma surpresa de 25–40% no orçamento causada por fragmentação de subtokens fora do inglês.

### Como Aplicar
1. Decida se a tarefa exige geração aberta (LM autorregressivo) ou compreensão/classificação bidirecional (LM mascarado ou encoder).
2. Meça contagens reais de tokens em amostras representativas de cada idioma usando o tokenizador exato do modelo, não contagem de palavras.
3. Verifique sequências de parada (<EOS> ou stop tokens customizados) para que completações autorregressivas terminem de forma limpa.
- **Onde usar:** Seleção inicial de arquitetura, estimativa de custos de API e diagnóstico de continuações ou truncamentos inesperados.
- **Quando NÃO usar:** Evite pagar latência e custo de LLM autorregressivo em classificação binária de alto volume quando um encoder mascarado pequeno ou classificador de ML clássico atinge a mesma acurácia.
- **Verificação:** Orçamentos de tokenização são validados em texto real nos idiomas de produção e condições de parada evitam completações descontroladas.

### Trade-Offs e Erros Comuns
- **LM Autorregressivo vs. LM Mascarado?** Modelos autorregressivos permitem geração aberta e flexibilidade zero-shot, enquanto modelos mascarados enxergam contexto à esquerda e à direita simultaneamente e seguem mais rápidos e baratos para classificação, rotulagem e embeddings.
- **Vocabulário maior vs. vocabulário menor na tokenização?** Vocabulários maiores (ex.: 100.256 do GPT-4 vs. 32.000 do Mixtral) comprimem texto em menos tokens por frase (reduzindo comprimento de sequência e passos de inferência), ao custo de matrizes maiores de embedding e projeção de saída.
- [Erro comum] Confundir aprendizado autossupervisionado (inferir rótulos da própria entrada) com aprendizado não supervisionado (sem rótulos).
- [Erro comum] Estimar custos de tokens multilíngues ou de código usando apenas o atalho do inglês (100 tokens ≈ 75 palavras).

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Conecta a visão de engenharia de Chip Huyen sobre tokenização e predição autorregressiva diretamente à implementação em Keras de tokenizadores de subpalavras e transformers causais em Chollet.
- [prerequisite] **ai-engineering/understanding-foundation-models**: O Capítulo 2 aprofunda cada mecanismo introduzido aqui — viés multilíngue de tokenização, arquitetura transformer, leis de escala, alinhamento pós-treino e amostragem probabilística.

- **Termos de busca:** language model tokenization subword GPT-4 100256 Mixtral 32000 Shannon entropy masked BERT autoregressive causal self-supervision BOS EOS ImageNet labeling cost GPT-1 117M GPT-2 1.5B

---

## §1.2 · Foundation Models Multimodais, Alavancas de Adaptação e os Três Impulsionadores da Engenharia de IA (pp. 8–16)

> **Ideia simples:** Estender LLMs autossupervisionados para imagens, áudio e vídeo transformou a IA dividida por modalidades em foundation models generalistas. Somado ao salto de investimentos corporativos e às APIs de modelo como serviço, isso criou a engenharia de IA: adaptar modelos pré-treinados via prompts, RAG e finetuning em vez de construir do zero.

Tradicionalmente, a pesquisa em IA vivia em silos por modalidade: PLN cuidava de texto (tradução, spam), visão computacional de imagens (detecção, classificação) e áudio de STT/TTS. Foundation models rompem esses silos ao condicionar a predição do próximo token conjuntamente em tokens de texto, imagem, vídeo, 3D ou até estruturas de proteínas (Figura 1-3). Modelos multimodais generativos são chamados de Large Multimodal Models (LMMs) — o livro usa 'foundation models' para englobar LLMs e LMMs. A autossupervisão estende-se além do texto por supervisão em linguagem natural: a OpenAI treinou o CLIP (2021) em 400 milhões de pares (imagem, texto) da web — 400× maior que o ImageNet sem rotulagem manual — criando um modelo de embeddings conjuntos (não generativo) que serve de base a LMMs como Flamingo, LLaVA e Gemini.

Foundation models também marcam a transição de modelos específicos por tarefa para modelos generalistas capazes de dezenas de tarefas de saída (ilustradas pelo benchmark Super-NaturalInstructions de Wang et al., 2022, cobrindo tradução, QA, execução de programas, sentimento, NER e resumo, Figura 1-4). Ainda assim, saídas prontas costumam pecar em tom de marca ou precisão factual (como descrições genéricas de produtos em e-commerce). Engenheiros de IA adaptam modelos por três alavancas centrais: (1) engenharia de prompts (instruções + exemplos), (2) geração aumentada por recuperação / RAG (conectar bases externas como avaliações de clientes) e (3) finetuning (treinar pesos adicionais) — trocando 1 milhão de exemplos e 6 meses por 10 exemplos e um fim de semana, mantendo o trade-off build-vs-buy pois modelos específicos menores podem ser mais rápidos e baratos.

Três fatores convergentes impulsionaram a engenharia de IA como uma das disciplinas de crescimento mais rápido: (1) Capacidades generalistas — automatizando comunicação, mídia, código e dados sintéticos; (2) Aumento de investimentos — o líder de pesquisa aplicada da Scribd relatou queda de duas ordens de grandeza no custo entre abr/2022 e abr/2023, o Goldman Sachs estimou US$ 100 bi nos EUA e US$ 200 bi globais até 2025 (1/9 dos US$ 900 bi gastos em escolas públicas nos EUA), a FactSet mostrou que menções a IA em teleconferências do S&P 500 triplicaram em um ano até 177 empresas (~1 em 3) no 2º tri de 2023 (Figura 1-5) e a WallStreetZen observou alta média de 4,6% nas ações vs. 2,4% das demais; e (3) Baixa barreira de entrada — APIs de modelo como serviço, uso em linguagem natural e geração de código permitem que qualquer pessoa crie apps. Em dois anos, quatro ferramentas open source de IA (AutoGPT, Stable Diffusion WebUI, LangChain, Ollama) superaram o Bitcoin em estrelas no GitHub aproximando-se de React e Vue (Figura 1-6), enquanto perfis no LinkedIn com termos de IA generativa cresceram 75% ao mês (ago/2023). No quadro 'Por que Engenharia de IA?' (p. 15), Chip Huyen explica preferir o termo a 'ML engineering' (não captura as especificidades de foundation models) e a sufixos 'Ops' (o foco é engenharia/adaptação, não só operação), respaldada por pesquisa com 20 praticantes.

### Princípio: Adapte Foundation Models Generalistas Antes de Construir do Zero
- **Regra:** Use foundation models prontos via APIs e suba as três alavancas de adaptação (engenharia de prompts → RAG → finetuning) antes de investir meses e milhões de rótulos em treinamento próprio.
- **Por que vale:** Foundation models reduzem o time-to-market de meses para dias mantendo a opção de migrar para modelos menores e específicos depois que o encaixe de produto e a economia unitária forem comprovados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define modelos multimodais e LMMs, explicando a supervisão em linguagem natural do CLIP em 400 milhões de pares (imagem, texto) (400× ImageNet) como base de embeddings não generativa para Flamingo, LLaVA e Gemini (pp. 9–10).
- Apresenta Super-NaturalInstructions (Wang et al., 2022) e o exemplo de descrições de produtos no varejo introduzindo prompt engineering, RAG e finetuning (pp. 10–12).
- Detalha os três catalisadores da engenharia de IA com números exatos: queda de 100× no custo na Scribd (abr/2022–abr/2023), Goldman Sachs US$ 100 bi EUA / US$ 200 bi global até 2025, FactSet 177 menções no S&P 500 no 2T23 (3× YoY), WallStreetZen +4,6% vs +2,4%, LinkedIn +75%/mês e 4 ferramentas open source superando o Bitcoin em <2 anos (pp. 12–15).
- Explica no quadro 'Why the Term AI Engineering?' por que escolheu o termo em vez de ML engineering ou MLOps/LLMOps após entrevistar 20 construtores (p. 15).

**Inferência:**
- Como as APIs de modelo como serviço democratizaram o acesso aos mesmos pesos de fronteira, a vantagem competitiva migra da posse do modelo bruto para contexto proprietário, integração de fluxo e disciplina de avaliação.
- Times devem observar a velocidade de projetos open source (como Ollama e LangChain) com critério: crescimento explosivo de estrelas no GitHub indica tração da comunidade, não necessariamente estabilidade em produção.

*A escada de adaptação de catálogo abaixo operacionaliza o cenário de descrições de produtos no varejo de Chip Huyen (pp. 10–11) em entregas concretas por etapa.*

### Exemplo Prático (Criado): Adaptação em Etapas de um Gerador de Descrições de Produtos no Varejo
- **Cenário:** Um varejista online precisa de descrições factuais e no tom da marca para 50 mil SKUs em vez de textos genéricos cheios de clichês.
- **Implementação:** Etapa 1: Engenharia de prompts com regras de tom de marca + 5 exemplos ouro. Etapa 2: RAG recuperando especificações verificadas do SKU e principais avaliações de clientes para ancorar fatos. Etapa 3: Finetuning de modelo menor apenas se custo de API ou aderência estrita de estilo em escala exigirem alterar pesos.

```text
Stage 1 (Weekend, 10 examples): Prompt Engineering -> brand tone + anti-cliche rules
Stage 2 (Week 2, DB hookup):    + RAG -> SKU specs + customer review snippets (factual grounding)
Stage 3 (Scale, 10k pairs):     + Finetuning -> distill into compact model for lower latency/cost
```

- **Resultado:** Entrega valor verificável em dias sem orçamento de rotulagem, adiando criação cara de dataset e finetuning até que o ROI seja medido.

### Como Aplicar
1. Verifique se uma API existente de foundation model (texto ou multimodal) já resolve >=60% da tarefa pronta para uso.
2. Aplique adaptação em ordem crescente de custo: engenharia de prompts primeiro, RAG para conhecimento externo/dinâmico em segundo e finetuning por último.
3. Separe backbones de embeddings (como modelos estilo CLIP) de LMMs generativos ao projetar busca ou indexação multimodal.
- **Onde usar:** Escopo de qualquer novo recurso de PLN, visão-linguagem ou multimodal antes de decidir entre adaptação via API e treinamento próprio.
- **Quando NÃO usar:** Evite foundation models generalistas grandes quando latência estrita abaixo de 10 ms na borda, pontuação tabular determinística ou tetos extremos de custo favorecem um modelo especializado compacto.
- **Verificação:** A adaptação inicia com benchmarks de prompt engineering e RAG antes de aprovar qualquer orçamento de treinamento de pesos.

### Trade-Offs e Erros Comuns
- **Adaptar um foundation model generalista vs. treinar um modelo específico por tarefa?** Adaptar um foundation model derruba drasticamente dados iniciais e prazo (10 exemplos e um fim de semana vs. 1 milhão de exemplos e 6 meses), enquanto um modelo específico menor pode entregar menor latência e custo unitário em alto volume estável.
- [Erro comum] Confundir modelos multimodais de embeddings como o CLIP com LMMs generativos — o CLIP produz vetores conjuntos, não texto aberto.
- [Erro comum] Pular direto para pré-treinamento ou finetuning antes de testar baselines de prompt engineering e RAG.

### Links
- [prerequisite] **ai-engineering/rag-and-agents**: O Capítulo 6 desenvolve a alavanca de construção de contexto via RAG apresentada aqui em busca híbrida, reranking, RAG multimodal e agentes com ferramentas.
- [prerequisite] **ai-engineering/finetuning**: O Capítulo 7 formaliza quando o finetuning com alteração de pesos supera ou complementa prompt engineering e RAG.

- **Termos de busca:** foundation models LMM multimodal CLIP 400M natural language supervision Super-NaturalInstructions prompt engineering RAG finetuning Scribd Goldman Sachs FactSet S&P 500 GitHub stars AutoGPT LangChain Ollama AI engineering term

---

## §1.3 · Oito Casos de Uso Comprovados de Foundation Models, Exposição Ocupacional e Padrões de Risco Corporativo (pp. 16–28)

> **Ideia simples:** Entre 50 entrevistas corporativas, mais de 100 estudos de caso e 205 repositórios open source no GitHub, a adoção de IA generativa concentra-se em 8 categorias sobrepostas — lideradas por programação, bots conversacionais, mídia e agregação de informação. Empresas implantam primeiro casos internos e de saída fechada porque são mais fáceis de avaliar e limitam o custo do erro.

Diferentes pesquisas segmentam a IA generativa de formas distintas: a AWS usa 3 pilares (experiência do cliente, produtividade de funcionários, otimização de processos); a pesquisa O'Reilly 2024 lista 8 categorias; a Deloitte classifica por captura de valor (redução de custos, eficiência, crescimento, inovação); e o Gartner (2.500 executivos, 2023) adiciona 'continuidade de negócio', citada por 7% que temem obsolescência sem IA. No impacto ocupacional, Eloundou et al. (2023, 'GPTs are GPTs') definiram tarefa exposta quando a IA reduz o tempo em >=50% — encontrando exposição próxima de 100% em intérpretes/tradutores, pesquisadores, escritores, matemáticos, contadores tributários, analistas quantitativos e designers web (15 profissões com 100% sob Human ζ, Tabela 1-2), contra 0% em cozinheiros, pedreiros e atletas.

Sintetizando 50 entrevistas corporativas, mais de 100 estudos de caso e 205 repositórios no GitHub (>=500 estrelas), Chip Huyen agrupa aplicações em 8 categorias sobrepostas (Tabela 1-3). Nos 205 projetos open source (Figura 1-7), Programação lidera com 30,4%, seguida por Bots conversacionais (26,5%), Produção de imagem e vídeo (12,7%), Agregação de informação (12,7%), Automação de fluxos (11,3%), Escrita (3,4%), Organização de dados (1,5%) e Educação (1,5%) — percentuais menores em escrita/dados/educação refletem foco comercial corporativo, não baixa demanda. De forma crucial, o relatório a16z Growth 2024 (Figura 1-8) confirma que empresas colocam em produção primeiro apps internos: Resumo de texto (62%) e Gestão de conhecimento interna (60%) lideram, seguidos por Atendimento ao cliente (59%), Marketing copy (53%), Desenvolvimento de software (53%) e Revisão contratual (45%), caindo para Chatbots externos (39%) e Algoritmos de recomendação (39%). Tarefas fechadas como classificação também dominam por serem mais fáceis de avaliar.

Evidências empíricas nas 8 categorias: (1) Programação — GitHub Copilot atingiu US$ 100M ARR em 2 anos; Magic (US$ 320M) e Anysphere (US$ 60M) captaram grandes rodadas em ago/2024; ferramentas especializadas cobrem extração (AgentGPT), NL-para-SQL (DB-GPT, SQL Chat, PandasAI), screenshot-para-UI, migração (GPT-Migrate), docs (Autodoc), testes (PentestGPT) e commits. A McKinsey (Figura 1-9) mediu redução de tempo de 45–50% em documentação, 35–45% em geração de código, 20–30% em refatoração, mas <10% em tarefas altamente complexas (com melhor desempenho em frontend do que backend). (2) Imagem e Vídeo — Midjourney alcançou US$ 200M ARR em 1,5 ano; metade dos 10 apps gratuitos de Gráficos e Design no iOS levava 'AI' no nome (dez/2023); marketing (~11% do orçamento empresarial) gera variações sazonais de anúncios. (3) Escrita — alta tolerância a rascunhos imperfeitos; estudo do MIT (Noy & Zhang, 2023, n=453) mostrou queda de 40% no tempo, +18% em qualidade, redução de disparidade entre profissionais e uso 2× maior em 2 semanas / 1,6× em 2 meses; riscos de abuso incluem guias falsos na Amazon e ~400 anúncios de 141 marcas em fazendas de conteúdo (uma gerando 1.200 artigos/dia, NewsGuard jun/2023). (4) Educação — distritos escolares reverteram proibições; a Duolingo (Pajak & Bicknell, 2022, Figura 1-10) mostrou que a IA atua menos no Estágio 1 (design curricular) e mais no Estágio 4 (personalização de lições); a ação da Chegg caiu de US$ 28 (nov/2022) para US$ 2 (set/2024). (5) Bots Conversacionais — suporte, copilotos de produto, simulações sociais (Park et al., 2023) e NPCs 3D inteligentes (Inworld, Convai). (6) Agregação de Informação — 74% dos usuários resumem informações (Salesforce 2023); o template 'Fast Breakdown' da Instacart transforma reuniões e Slack em fatos, dúvidas abertas e tarefas rastreadas. (7) Organização de Dados — busca visual (Google Photos), análise de dados e Processamento Inteligente de Documentos (IDP projetado a US$ 12,81 bi até 2030, CAGR de 32,9%). (8) Automação de Fluxos — agentes com ferramentas para reservas, faturamento, leads e rotulagem sintética (Caps. 6 e 8).

### Princípio: Sequencie Implantações Corporativas por Casos Internos e Verificáveis de Baixo Risco
- **Regra:** Inicie programas de IA em produção por tarefas internas, assistidas por rascunho ou de saída fechada onde humanos absorvem erros a baixo custo, antes de expor IA autônoma diretamente a clientes externos.
- **Por que vale:** Implantações internas constroem maturidade organizacional em avaliação, privacidade e conformidade enquanto limitam o raio de impacto reputacional e jurídico — refletindo a diferença empírica de 62% vs. 39% entre interno e externo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Resume as taxonomias AWS, O'Reilly 2024, Deloitte e Gartner (7% continuidade de negócio entre 2.500 executivos) e reproduz a Tabela 1-2 de exposição ocupacional de Eloundou et al. (2023) (pp. 16–17).
- Apresenta sua matriz de 8 categorias consumidor/empresa (Tabela 1-3), distribuição de 205 repositórios no GitHub (Figura 1-7) e barras de implantação interna vs. externa da a16z 2024 (Figura 1-8) (pp. 18–19).
- Reporta dados empíricos nas 8 áreas: Copilot US$ 100M ARR, ganhos de código da McKinsey (Figura 1-9), Midjourney US$ 200M ARR, estudo do MIT (-40% tempo, +18% qualidade), NewsGuard 1.200 artigos/dia, 4 estágios da Duolingo (Figura 1-10), Chegg US$ 28→US$ 2, Salesforce 74%, Instacart Fast Breakdown e IDP US$ 12,81 bi até 2030 com CAGR de 32,9% (pp. 20–28).

**Inferência:**
- Programação e escrita entregam retorno mais rápido que arquitetura backend complexa porque verificação automatizada (compiladores/testes) ou revisão humana de rascunhos captura erros a baixo custo.
- Times que avaliam um portfólio de ideias de IA devem pontuar tanto exposição (potencial de redução de tempo) quanto custo de verificação antes de financiar o desenvolvimento.

*O scorecard de priorização de portfólio corporativo abaixo é um exemplo criado originalmente traduzindo os achados de risco interno vs. externo e complexidade de tarefa de Chip Huyen em uma triagem concreta.*

### Exemplo Prático (Criado): Priorizando Três Pilotos Corporativos de IA por Risco e Verificabilidade
- **Cenário:** Uma seguradora média precisa escolher seu primeiro projeto de IA em produção entre: (A) assistente interno de resumo para analistas de sinistros, (B) chatbot externo autônomo de aconselhamento de apólices e (C) reescrita do motor legado de subscrição.
- **Implementação:** Classifique cada candidato pelos padrões empíricos de risco e complexidade de Chip Huyen: resumo interno (62% de adoção em produção, humano no ciclo) supera chatbot externo (39%, alto risco jurídico) e reescrita backend complexa (<10% de ganho na McKinsey).

```text
Pilot A (Internal Claims Summary):   Internal + Information Aggregation + Human Review -> SHIP FIRST (Phase 1)
Pilot B (External Policy Bot):       External + High Compliance Risk -> DEFER until evals + guardrails mature
Pilot C (Core Underwriting Rewrite): High-Complexity Backend (<10% gain) -> ASSIST ONLY (docs/tests first)
```

- **Resultado:** O Piloto A chega à produção em 6 semanas, estabelece o harness interno de avaliação e o dataset de uso, reduzindo o risco de automações externas futuras.

### Como Aplicar
1. Mapeie casos de uso candidatos nas 8 categorias de Chip Huyen e identifique se erros são facilmente detectados por humanos ou testes.
2. Favoreça tarefas internas ou de saída fechada na primeira implantação produtiva da organização.
3. Decomponha fluxos em múltiplos estágios (como a Duolingo fez nos Estágios 1–4) para que a IA assuma etapas de alta alavancagem (personalização, rascunhos, resumos) e humanos mantenham etapas de alto julgamento (currículo, arquitetura).
- **Onde usar:** Planejamento de roadmap corporativo de IA, triagem trimestral de casos de uso e alinhamento executivo de ROI.
- **Quando NÃO usar:** Não interprete baixa participação em repositórios open source (como 1,5% em Organização de Dados ou Educação) como sinal de baixo valor de negócio — software corporativo costuma ser proprietário.
- **Verificação:** Todo caso de uso financiado especifica sua superfície de risco (interno vs. externo), tolerância a erro e etapa de verificação humana.

### Trade-Offs e Erros Comuns
- **Apps internos de produtividade vs. automação externa voltada ao cliente?** Apps internos vão à produção mais rápido (60–62% vs. 39%) e constroem capacidade técnica com risco de conformidade limitado, enquanto apps externos desbloqueiam maior alavancagem de receita/custo ao preço de barras muito mais rígidas de confiabilidade e segurança.
- [Erro comum] Lançar um chatbot externo sem proteção como o primeiro projeto de IA da empresa antes de estabelecer fluxos internos de avaliação e conformidade.
- [Erro comum] Esperar ganho uniforme de 50% em sistemas backend distribuídos complexos onde a McKinsey mediu redução de tempo inferior a 10%.

### Links
- [extends] **ai-engineering/evaluate-ai-systems**: O Capítulo 4 transforma a tolerância a erros e a superfície de risco de cada caso de uso em critérios concretos de domínio, factualidade, latência e custo.
- [complements] **fundamentos-arq/thinking-architecturally**: Espelha o princípio do FSA2 de alinhar complexidade técnica a direcionadores reais de negócio em vez de perseguir modismos.

- **Termos de busca:** Eloundou GPTs are GPTs occupational exposure alpha beta zeta 8 use cases coding Copilot McKinsey Midjourney MIT writing Noy Zhang NewsGuard Duolingo Chegg Salesforce 74% Instacart Fast Breakdown IDP a16z internal external

---

## §1.4 · Planejando Aplicações de IA: Níveis de Risco, Papéis no Produto, Crawl-Walk-Run, Fossos, Última Milha e Manutenção (pp. 28–35)

> **Ideia simples:** Construir um demo impressionante com foundation models leva um fim de semana; entregar e manter um produto lucrativo leva meses. Um bom planejamento avalia urgência estratégica, define o papel exato da IA na UX e o estágio humano no ciclo (Crawl-Walk-Run), protege defensibilidade via flywheels de dados, fixa limiares objetivos de utilidade, orça o abismo da 'última milha' e prepara-se para queda rápida de preços e mudanças regulatórias.

A avaliação de casos de uso começa pela motivação estratégica em ordem decrescente de risco: (1) Ameaça existencial (concorrentes com IA tornam o negócio obsoleto — 7% na pesquisa Gartner 2023, comum em documentos, finanças, seguros e criação; exige capacidade própria em vez de terceirizar); (2) Oportunidade de lucro/produtividade (aquisição, retenção, suporte, pesquisa — frequentemente há ótimas opções prontas para comprar); e (3) P&D exploratório (evitar o destino de Kodak, Blockbuster e BlackBerry quando há fôlego, embora startups pequenas precisem proteger o foco). Em seguida, defina o papel da IA nos três eixos da Apple (p. 30): Crítica vs. Complementar (Face ID não funciona sem IA; Gmail funciona sem Smart Compose — recursos críticos exigem acurácia muito maior), Reativa vs. Proativa (chatbots reagem a pedidos e exigem baixa latência; alertas de trânsito proativos podem ser pré-computados, mas têm barra de qualidade maior pois erros não solicitados irritam) e Dinâmica vs. Estática (personalização contínua por feedback/memória vs. atualização periódica por versão).

A evolução com humanos no ciclo segue a escada Crawl-Walk-Run da Microsoft (2023): (1) Crawl — envolvimento humano obrigatório (IA sugere rascunhos para agentes humanos); (2) Walk — IA interage diretamente com funcionários internos; (3) Run — automação ampliada, incluindo interação direta com clientes externos quando as métricas comprovam prontidão (ex.: 95% de aceitação literal pelos agentes em chamados simples). Para produtos independentes, avalie defensibilidade contra obsolescência de 'wrappers' quando novos modelos absorvem camadas finas (como parsers simples de PDF). Entre os três fossos competitivos em IA — Tecnologia (comoditizada por modelos compartilhados), Distribuição (favorece gigantes como Google/Microsoft) e Dados — startups vencem chegando primeiro ao mercado para construir flywheels de dados de uso (mesmo sem treinar diretamente nos dados do usuário, telemetria de uso revela falhas), assim como Calendly, Mailchimp e Photoroom prosperaram em brechas ignoradas por gigantes.

Definir expectativas exige conectar métricas de negócio (% automatizado, volume, velocidade, economia de trabalho, satisfação) a limiares explícitos de utilidade em quatro grupos técnicos: qualidade, latência (TTFT — tempo até o primeiro token, TPOT — tempo por token de saída e latência total calibrada contra a linha de base humana, como SLA de 1 hora), custo por requisição e interpretabilidade/equidade. O planejamento de marcos deve prever o abismo da 'última milha': UltraChat (Ding et al., 2023) observou que 'ir de 0 a 60 é fácil, mas de 60 a 100 é extremamente desafiador', e o LinkedIn (2024) atingiu 80% da experiência desejada em 1 mês, mas precisou de mais 4 meses para ultrapassar 95% corrigindo alucinações e casos de borda. Por fim, Manutenção significa andar em um 'trem-bala': o custo de inferência por milhão de tokens no MMLU caiu ordens de grandeza entre 2022 e 2024 (Figura 1-11, Katrina Nguyen 2024), fazendo com que um modelo próprio hoje barato possa ficar caro em 3 meses após cortes de 50% nas APIs; trocar modelos em APIs padronizadas ainda exige versionamento e avaliações pelas peculiaridades de cada modelo; e mudanças regulatórias/de PI (custo de US$ 9 bi do GDPR, Ordem Executiva dos EUA de out/2023 sobre computação e risco de propriedade intelectual para estúdios) podem travar produtos da noite para o dia.

### Princípio: Planeje para a Última Milha (80%→95%) e para a Rápida Mudança de Modelos e Preços
- **Regra:** Defina limiares objetivos de utilidade antes de codar, escale autonomia via Crawl-Walk-Run, reserve 4× mais tempo para a última milha (80%→95%) do que para o protótipo inicial e mantenha integrações de modelos substituíveis atrás de pipelines de avaliação.
- **Por que vale:** Demos impressionantes induzem times a subestimar o esforço contra alucinações, enquanto a queda acelerada de preços de API e mudanças regulatórias punem lock-in prematuro ou lançamentos sem métricas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Define 3 níveis de risco (ameaça existencial, oportunidade de produtividade, P&D exploratório) e as 3 dimensões de UX da Apple: Crítica vs. Complementar, Reativa vs. Proativa, Dinâmica vs. Estática (pp. 29–30).
- Apresenta o framework Crawl-Walk-Run da Microsoft com o critério de 95% de aceitação literal por agentes humanos (p. 31).
- Analisa os 3 fossos competitivos (Tecnologia, Flywheel de Dados, Distribuição), risco de wrapper e precedentes de Calendly, Mailchimp e Photoroom (pp. 31–32).
- Define limiares de utilidade em qualidade, latência (TTFT, TPOT, latência total), custo e interpretabilidade/equidade (p. 33).
- Cita UltraChat (0→60 fácil vs. 60→100 difícil) e LinkedIn (2024: 1 mês para 80%, mais 4 meses para >95%) para o desafio da última milha (pp. 33–34).
- Mostra a queda acelerada no custo de inferência no MMLU 2022–2024 (Figura 1-11, Katrina Nguyen 2024) e alerta sobre risco de provedores, GDPR (US$ 9 bi), Ordem Executiva dos EUA de out/2023 e incerteza de PI (pp. 34–35).

**Inferência:**
- Nunca projete cronogramas lineares a partir de um protótipo de fim de semana — roadmaps executivos devem separar explicitamente o Marco 1 (baseline e harness de avaliação) do Marco 2 (confiabilidade na última milha).
- Como os custos de inferência via API caem rapidamente (Figura 1-11), times devem refazer análises de custo-benefício build-vs-buy trimestralmente em vez de tratar o ROI de hospedagem própria como permanente.

*O contrato de lançamento Crawl-Walk-Run abaixo é um exemplo criado originalmente traduzindo os limiares de utilidade e o achado de última milha do LinkedIn em portões de lançamento.*

### Exemplo Prático (Criado): Portões de Lançamento Crawl-Walk-Run para um Copiloto de Suporte
- **Cenário:** Um e-commerce quer que a IA automatize 60% dos chamados de suporte (SLA mediano humano atual = 52 minutos).
- **Implementação:** Classifique o recurso inicialmente como Reativo + Complementar, fixe limiares explícitos de utilidade (TTFT < 2s, custo < US$ 0,03/chamado, alucinação < 1%) e controle a autonomia por Crawl → Walk → Run registrando cada edição humana em um flywheel de dados.

```text
Phase 1 (Crawl, Weeks 1-4):  AI drafts replies for human agents only | Log edit distance & rejection reasons
Gate 1 -> 2:                 >=95% verbatim/minor-edit acceptance on top-5 simple intents + <1% policy error
Phase 2 (Walk, Weeks 5-10):  Internal employees query bot directly; simple external intents shadow-tested
Phase 3 (Run, Weeks 11-20):  Direct external replies for verified simple intents; complex tickets escalate to humans
```

- **Resultado:** Captura ganho imediato dos agentes no Mês 1, planeja honestamente os 4 meses da última milha e acumula rastros únicos de resolução que concorrentes não conseguem copiar.

### Como Aplicar
1. Classifique motivação estratégica (existencial vs. produtividade vs. P&D) e eixos de UX (crítica/complementar, reativa/proativa, dinâmica/estática).
2. Documente métricas de negócio mensuráveis e limiares técnicos de utilidade (qualidade, TTFT/TPOT/latência total, custo/requisição, equidade).
3. Avalie primeiro um modelo pronto para medir o quanto ele já cobre do limiar — cancele ou reduza escopo se o ROI não fechar.
4. Planeje portões Crawl-Walk-Run e mantenha versionamento de prompts e avaliações para trocar modelos em dias, não trimestres.
- **Onde usar:** Discovery de produto, PRDs, kickoffs de projetos de IA e revisões trimestrais de manutenção build-vs-buy.
- **Quando NÃO usar:** Dispense governança pesada de caso de negócio em spikes descartáveis de aprendizado ou hackathons de 1 dia feitos apenas para explorar capacidades.
- **Verificação:** O PRD declara explicitamente limiares de utilidade (qualidade, latência, custo), portões Crawl-Walk-Run e hipótese de defensibilidade além de um wrapper fino.

### Trade-Offs e Erros Comuns
- **UX de IA Reativa vs. Proativa?** Recursos reativos toleram qualidade moderada se forem rápidos e controlados pelo usuário, enquanto recursos proativos relaxam latência em tempo real (podem pré-computar), mas exigem precisão muito maior para não incomodar usuários.
- **Construir internamente agora vs. surfar a queda de preços de APIs de terceiros?** Construir internamente protege PI central e diferenciação existencial, mas preços de APIs caíram ordens de grandeza entre 2022 e 2024 — tornando infraestrutura própria prematura vulnerável à obsolescência econômica rápida.
- [Erro comum] Assumir que, porque 80% de qualidade levou 1 mês, 95% levará mais uma semana (ignorando a curva de 1 mês vs. 4 meses do LinkedIn).
- [Erro comum] Construir um produto isolado cujo único diferencial desaparece no dia em que os foundation models ganham suporte nativo (armadilha do wrapper fino).

### Links
- [extends] **ai-engineering/ai-architecture-user-feedback**: O Capítulo 10 transforma o conceito de flywheel de dados introduzido aqui em extração concreta de feedback conversacional e design de UX.
- [complements] **arch-hard-parts/no-best-practices**: Reforça o princípio do SAHP de que mudanças econômicas e de ecossistema exigem reavaliação contínua de trade-offs em vez de premissas estáticas.

- **Termos de busca:** planning AI applications critical complementary reactive proactive dynamic static Apple Crawl Walk Run Microsoft defensibility wrapper data flywheel usefulness threshold TTFT TPOT last mile UltraChat LinkedIn 80% 95% MMLU cost drop Katrina Nguyen GDPR Executive Order

---

## §1.5 · A Pilha de IA em 3 Camadas, Terminologia de Treinamento e Engenharia de IA vs. ML vs. Full-Stack (pp. 35–48)

> **Ideia simples:** Toda pilha de IA tem três camadas — Desenvolvimento de Aplicação, Desenvolvimento de Modelo e Infraestrutura — e times modernos começam pelo topo, descendo apenas quando necessário. Comparada ao ML tradicional, a engenharia de IA prioriza adaptação de modelos, serving autorregressivo intensivo em computação e avaliação aberta — invertendo Dados → Modelo → Produto para Produto → Dados → Modelo.

Empresas divergem nos títulos de cargo — algumas colocam engenharia de IA sob o guarda-chuva de ML (Figura 1-12: Robinhood, Meta, TikTok, Gusto, Scale AI), enquanto outras criam vagas próprias de AI Engineer (Figura 1-13: Notion, NVIDIA, Duolingo, St. Jude, WilmerHale, LinkedIn 17 dez 2023) —, mas o trabalho organiza-se em três camadas (Figura 1-14): (1) Desenvolvimento de Aplicação (topo — ponto de partida: interface de IA, engenharia de prompts, construção de contexto, avaliação), (2) Desenvolvimento de Modelo (meio: otimização de inferência, engenharia de datasets, modelagem e treinamento/finetuning, avaliação) e (3) Infraestrutura (base — mais estável: gestão de computação, gestão de dados, serving, monitoramento). A auditoria de Chip Huyen em mar/2024 com 920 repositórios de IA no GitHub (>=500 estrelas, Figura 1-15) confirma que, após Stable Diffusion (ago/2022) e ChatGPT (nov/2022), o crescimento explodiu em Aplicações e Engenharia de IA enquanto Infraestrutura cresceu de forma constante.

Princípios duradouros de ML permanecem válidos: mapear métricas de negócio para métricas técnicas, conduzir experimentação sistemática (agora em modelos, prompts, algoritmos de busca e amostragem), otimizar velocidade/custo e fechar loops de feedback em produção. Contudo, a engenharia de IA diverge do ML tradicional em três grandes eixos (pp. 39–40): (1) adaptar modelos pré-treinados em vez de treinar do zero (adaptação por prompts sem alterar pesos vs. finetuning alterando pesos), (2) operar modelos muito maiores com alta latência autorregressiva (10 ms/token = 1 segundo para 100 tokens contra a expectativa web de 100 ms, além de clusters de 1.000 GPUs em vez de 10) e (3) avaliar saídas abertas sem resposta única — agravado pela sensibilidade extrema a prompts, ilustrada no relatório técnico do Gemini (dez/2023, Tabela 1-5), onde o Gemini Ultra subiu de 83,7% (5-shot) para 90,04% (CoT@32), enquanto em 5-shot pareado o GPT-4 marcou 86,4% (e 87,29% em CoT@32).

Um quadro terminológico essencial (pp. 41–42) separa modificações de pesos: treinamento sempre altera pesos, mas nem toda alteração de pesos é treinamento (quantização altera valores sem treinar). Pré-treinamento inicia pesos aleatórios do zero e consome ~98% de computação e dados (como no InstructGPT); Finetuning continua o treino sobre pesos existentes (tipicamente por times de aplicação); Pós-treinamento é conceitualmente idêntico ao finetuning, mas geralmente designa o alinhamento feito pelos criadores antes do lançamento; e colocar exemplos no contexto é engenharia de prompts — nunca 'treinamento' ou 'finetuning'. Em Desenvolvimento de Modelo (Tabela 1-4), teoria de ML vira diferencial útil (não requisito bloqueador), engenharia de datasets migra de engenharia de features tabulares para deduplicação, tokenização, recuperação de contexto e controle de qualidade, e otimização de inferência fica ainda mais crítica. Em Desenvolvimento de Aplicação (Tabela 1-6), interfaces de IA (apps web com Streamlit/Gradio/Dash, extensões, bots em Slack/Discord/WhatsApp, plug-ins em VSCode/Shopify/M365, voz/RA/RV), prompt engineering e avaliação ganham destaque — aproximando a área da engenharia full-stack com SDKs JavaScript/TypeScript (LangChain.js, Transformers.js, OpenAI Node, Vercel AI SDK) e invertendo o fluxo de ML Tradicional (Dados → Modelo → Produto) para Engenharia de IA (Produto → Dados → Modelo, Figura 1-16, Shawn Wang 2023).

### Princípio: Comece em Desenvolvimento de Aplicação (Produto → Dados → Modelo) e Desça Só com Evidência
- **Regra:** Construa e valide a experiência do produto primeiro na camada de Desenvolvimento de Aplicação (interface, prompts, contexto, avaliação); desça para Desenvolvimento de Modelo (finetuning, inferência própria) e Infraestrutura somente quando gargalos medidos de qualidade, latência ou custo exigirem.
- **Por que vale:** Como foundation models compartilhados comoditizam a inteligência de base, iterar na camada de aplicação acelera o aprendizado de produto sem assumir precocemente custos de GPUs, datasets e serving próprio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Ilustra cargos unificados de ML+IA vs. cargos dedicados de AI Engineer no LinkedIn (17 dez 2023; Figuras 1-12 e 1-13, pp. 36–37).
- Define as 3 camadas da pilha de engenharia de IA (Figura 1-14) e apresenta a evolução de 920 repositórios de IA no GitHub (>=500 estrelas, mar/2024; Figura 1-15, pp. 37–39).
- Lista as 3 diferenças centrais entre engenharia de IA e ML tradicional, além do cálculo 10 ms/token → 1 s para 100 tokens vs. expectativa web de 100 ms (pp. 39–43).
- Esclarece pré-treinamento (~98% de computação/dados no InstructGPT), finetuning, pós-treinamento, quantização (mudança de peso sem treinamento) e por que prompts no contexto NÃO são treinamento (pp. 41–42).
- Resume as mudanças em Desenvolvimento de Modelo (Tabela 1-4), resultados MMLU sensíveis a prompts entre Gemini e GPT-4 (Tabela 1-5), mudanças em Desenvolvimento de Aplicação (Tabela 1-6), avanço do ecossistema JS/TS e a inversão Produto → Dados → Modelo (Figura 1-16, Shawn Wang 2023; pp. 43–47).

**Inferência:**
- Compare modelos concorrentes sempre sob protocolos de prompt equivalentes (ex.: ambos em 5-shot ou ambos em CoT@32) antes de declarar vencedores — caso contrário você mede engenharia de prompt, não capacidade do modelo.
- Times multifuncionais de IA precisam unir velocidade de produto full-stack (interfaces, UX em streaming, demos rápidos) com rigor de ML (fatias de avaliação, qualidade de dados, matemática de latência).

*O checklist de descida na pilha abaixo é um exemplo criado originalmente mostrando como um time full-stack desce pelas 3 camadas de Chip Huyen apenas quando métricas de avaliação exigem.*

### Exemplo Prático (Criado): Descendo as 3 Camadas da Pilha de IA Apenas por Gargalos Medidos
- **Cenário:** Um time full-stack constrói um verificador de cláusulas contratuais dentro do editor usando TypeScript e uma API comercial de LLM.
- **Implementação:** O Mês 1 opera estritamente na Camada 1 (Desenvolvimento de Aplicação: UX de extensão, prompts explícitos, RAG de cláusulas, suíte de avaliação pareada). O Mês 4 desce para a Camada 2 (Desenvolvimento de Modelo: curar dataset deduplicado + destilar/finetunar modelo menor) apenas após o uso provar que 2,4s de latência e US$ 18 mil/mês em API prejudicam retenção. O Mês 7 otimiza a Camada 3 (Infraestrutura: autoscaling de GPUs + monitoramento de serving).

```text
Layer 1 [Month 1 - Product First]: Extension UI + Prompts + Clause RAG + Eval Suite (JS/TS SDK, zero GPUs)
Layer 2 [Month 4 - Data & Model]:  Deduplicated Clause Dataset + Finetuned 8B Model (cuts latency 3x & API spend 70%)
Layer 3 [Month 7 - Infra Scale]:   vLLM Serving Cluster + TTFT/TPOT Telemetry + Cost/Drift Alerts
```

- **Resultado:** Valida disposição a pagar dos clientes antes de comprar GPUs e evita 6 meses de engenharia de infraestrutura desperdiçada antes do produto.

### Como Aplicar
1. Inicie todo novo recurso de IA na Camada 1 (Desenvolvimento de Aplicação): entregue uma interface enxuta, pipeline de prompt + contexto e harness de avaliação pareado.
2. Mantenha terminologia precisa com stakeholders: chame instruções no contexto de 'prompt engineering', atualização de pesos feita por você de 'finetuning' e alinhamento do provedor de 'pós-treinamento'.
3. Desça para a Camada 2 (engenharia de datasets, finetuning, otimização de inferência) e Camada 3 (serving próprio/GPUs) estritamente quando a Camada 1 estagnar em qualidade, latência ou custo unitário.
- **Onde usar:** Design organizacional (contratação de engenheiros de ML vs. IA full-stack), revisões técnicas de arquitetura e faseamento de orçamento.
- **Quando NÃO usar:** Não fique apenas na Camada 1 quando residência estrita de dados, throughput abaixo de 100 ms ou raciocínio proprietário já exigirem Camadas 2/3 desde o dia um.
- **Verificação:** Documentos de arquitetura posicionam explicitamente cada componente nas camadas de Aplicação, Modelo ou Infraestrutura e justificam gastos nas Camadas 2/3 com lacunas medidas na Camada 1.

### Trade-Offs e Erros Comuns
- **Contratar engenheiros full-stack vs. engenheiros de ML tradicionais para um time de IA?** Engenheiros full-stack destacam-se em transformar ideias em interfaces rápidas e loops de feedback (Produto → Dados → Modelo), enquanto engenheiros de ML tradicionais trazem domínio mais profundo de estatística de avaliação, qualidade de dados, finetuning e otimização de GPU/inferência — times fortes combinam ambos.
- [Erro comum] Dizer 'treinamos/fizemos finetuning no ChatGPT' quando apenas foram colocados exemplos ou documentos no contexto do prompt.
- [Erro comum] Comparar dois modelos em um benchmark usando protocolos de prompt diferentes (como 5-shot vs. CoT@32 na Tabela 1-5) e declarar superioridade de modelo.
- [Erro comum] Montar clusters próprios de GPUs e pipelines de anotação antes de validar demanda de usuários com um protótipo via API.

### Links
- [prerequisite] **ai-engineering/inference-optimization**: O Capítulo 9 aprofunda como resolver a lacuna entre 10 ms/token na geração autorregressiva e a expectativa web de 100 ms apresentada aqui.
- [complements] **pragmatic-programmer/tracer-bullets**: O fluxo Produto → Dados → Modelo espelha as Balas Traçantes do Programador Pragmático: entregue uma fatia ponta a ponta rapidamente para obter feedback real antes de investir pesado.

- **Termos de busca:** AI engineering stack three layers application development model development infrastructure 920 GitHub repos pre-training 98% InstructGPT finetuning post-training quantization Gemini Ultra CoT@32 90.04% GPT-4 86.4% 10ms token 100ms latency full-stack LangChain.js Vercel AI SDK Product Data Model Shawn Wang

---

## Todas as 16 Figuras Inspecionadas (Redesenhos Originais)

### Figure 1-1 (p. 3, PDF 27) — Exemplo de Tokenização de Subpalavras no GPT-4
- **O que mostra:** Visualiza como o GPT-4 divide a frase 'I can't wait to build awesome AI applications' em 9 tokens de subpalavras coloridos — quebrando 'can't' em dois tokens (' can' e ''t') — ao lado do vocabulário de 100.256 tokens do GPT-4 (~0,75 palavra/token) vs. 32.000 do Mixtral 8x7B.
- **Como ler:** Leia da esquerda para a direita nas 9 caixas numeradas para ver espaços iniciais e quebras de subpalavras ('can' + ''t') e consulte na barra inferior o tamanho de vocabulário e a razão palavra/token.
- **Insight:** Tokens são unidades de subpalavras e não palavras inteiras — equilibrando componentes com significado, vocabulário compacto e generalização para palavras inéditas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-1.svg

```text
[#1 I] [#2  can] [#3 't] [#4  wait] [#5  to] [#6  build] [#7  awesome] [#8  AI] [#9  applications]
9 tokens total · GPT-4 vocab = 100,256 (100 tokens ≈ 75 words) · Mixtral 8x7B = 32,000
```

### Figure 1-2 (p. 5, PDF 29) — Modelos de Linguagem Autorregressivos vs. Mascarados
- **O que mostra:** Contrasta um LM Autorregressivo (Causal) prevendo '[prediction]' ao final de 'Why does the chicken cross the [prediction]' usando apenas tokens anteriores contra um LM Mascarado (ex.: BERT) prevendo '[prediction]' no meio de 'Why does the [prediction] cross the road' usando contexto de ambos os lados.
- **Como ler:** Compare as setas de contexto: o painel superior autorregressivo alimenta apenas tokens anteriores à esquerda na predição, enquanto o painel inferior mascarado converge setas de ambos os lados para a lacuna.
- **Insight:** O condicionamento apenas à esquerda viabiliza geração sequencial aberta (padrão nos LLMs modernos), enquanto o condicionamento bidirecional segue forte em classificação não generativa e compreensão de código.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-2.svg

```text
Autoregressive LM: [Why does the chicken cross the] --(previous only)--> [prediction]
Masked LM (BERT):  [Why does the] --+--> [prediction] <--+-- [cross the road] (surrounding context)
```

### Figure 1-3 (p. 9, PDF 33) — Geração Multimodal do Próximo Token (LMM)
- **O que mostra:** Mostra um foundation model multimodal (LMM) recebendo tanto tokens de texto ('This is a') quanto tokens visuais (recortes de imagem de um filhote) como contexto conjunto para prever o próximo token ('Puppy').
- **Como ler:** Siga os dois fluxos de entrada da esquerda para a direita até o bloco central do Modelo Multimodal e depois a seta de saída até o próximo token previsto.
- **Insight:** Foundation models eliminam os silos tradicionais de PLN/visão/áudio convertendo múltiplas modalidades em fluxos unificados de tokens para predição do próximo token.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-3.svg

```text
[Text tokens: "This is a"] ----+--> [ Multimodal Model (LMM) ] --> [Next token: "Puppy"]
[Visual tokens: puppy image] --+
```

### Figure 1-4 (p. 11, PDF 35) — Taxonomia de Tarefas do Super-NaturalInstructions (Wang et al., 2022)
- **O que mostra:** Organiza a ampla variedade de tarefas de PLN avaliadas no benchmark Super-NaturalInstructions em seis clusters — Tradução e Linguagem, QA e Geração, Raciocínio e Código (incluindo Execução de Programas e Matemática), Classificação e Segurança, Extração e Estrutura (NER, Correferência) e Verificação e Edição.
- **Como ler:** Percorra os seis cartões de famílias de tarefas para ver como problemas que antes exigiam dezenas de pipelines especializados de ML agora são atendidos por um único foundation model generalista.
- **Insight:** Foundation models marcam a transição de modelos de tarefa única para modelos generalistas adaptáveis a centenas de tarefas distintas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-4.svg

```text
[Translation & Language] | [QA & Generation]   | [Reasoning & Code (Program Exec, Math)]
[Classification/Safety]  | [Extraction/NER]    | [Fact/Answer Verification & Editing]
-> Single general-purpose foundation model replaces dozens of isolated task models
```

### Figure 1-5 (p. 13, PDF 37) — Empresas do S&P 500 Citando 'IA' em Teleconferências de Resultados (3T18–2T23)
- **O que mostra:** Traça as contagens trimestrais da FactSet de empresas do S&P 500 citando 'AI' em teleconferências do 3T18 (46) ao 3T22 (53), seguidas pela disparada pós-ChatGPT no 4T22 (78), 1T23 (117) e 2T23 (177 — mais de 1 em cada 3 empresas do S&P 500, 3× o ano anterior).
- **Como ler:** Acompanhe a linha base azul oscilando entre 40 e 70 de 2018 até o 3T22 e observe os pontos âmbar disparando verticalmente até 177 no 2T23.
- **Insight:** O ChatGPT disparou uma inflexão estratégica e de capital imediata no nível executivo de grandes empresas, alimentando enorme demanda por engenharia de IA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-5.svg

```text
Mentions | 2018-Q3..2022-Q3: 40–70 (flat) --> Q4/22: 78 --> Q1/23: 117 --> Q2/23: 177 (3x YoY)
```

### Figure 1-6 (p. 15, PDF 39) — Crescimento de Estrelas no GitHub: Ferramentas de IA Open Source vs. Frameworks Clássicos
- **O que mostra:** Compara trajetórias de estrelas no GitHub (2012–2024) de quatro projetos open source de engenharia de IA (AutoGPT, Stable Diffusion WebUI, LangChain, Ollama) contra ícones consolidados (React, Vue, Bitcoin).
- **Como ler:** Compare as inclinações constantes de uma década de React, Vue e Bitcoin à esquerda com as curvas quase verticais de 2022–2024 dos quatro repositórios de IA superando o Bitcoin em menos de dois anos.
- **Insight:** Baixas barreiras de entrada via APIs de modelo como serviço e pesos abertos fizeram ferramentas de engenharia de IA crescer mais rápido do que qualquer onda anterior de software.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-6.svg

```text
2012..2022: React/Vue climb steadily to ~200K; Bitcoin to ~75K
2022..2024: AutoGPT (~166K), SD-WebUI (~139K), LangChain (~92K), Ollama (~87K) shoot past Bitcoin in <2 yrs
```

### Figure 1-7 (p. 19, PDF 43) — Distribuição de Casos de Uso em 205 Repositórios Open Source de IA
- **O que mostra:** Exibe a distribuição percentual exata em 205 aplicações de IA no GitHub (>=500 estrelas): Programação (30,4%), Bots conversacionais (26,5%), Produção de imagem e vídeo (12,7%), Agregação de informação (12,7%), Automação de fluxos (11,3%), Escrita (3,4%), Organização de dados (1,5%) e Educação (1,5%).
- **Como ler:** Leia de cima para baixo ordenado por participação: Programação e Bots conversacionais somam 56,9% dos apps open source, enquanto categorias corporativas (Escrita, Organização de dados, Educação) aparecem menores por serem em maioria proprietárias.
- **Insight:** A adoção open source concentra-se em código e chat voltados a desenvolvedores; baixa presença open source em áreas corporativas não significa baixa demanda comercial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-7.svg

```text
Coding 30.4% | Conv. bots 26.5% | Image/Video 12.7% | Info agg. 12.7% | Workflow 11.3% | Writing 3.4% | Data org 1.5% | Education 1.5%
```

### Figure 1-8 (p. 19, PDF 43) — Implantação Corporativa em Produção: Casos Internos vs. Externos (a16z 2024)
- **O que mostra:** Mostra o percentual de empresas que passaram do experimento à produção por caso de uso: Resumo de texto (62%) e Gestão de conhecimento interna (60%) à esquerda (interno); Atendimento (59%), Marketing copy (53%), Desenvolvimento de software (53%) e Revisão contratual (45%) no centro; Chatbot externo (39%) e Recomendação (39%) à direita (externo).
- **Como ler:** Percorra da esquerda para a direita nas três zonas coloridas (Interno azul → Assistido verde → Externo roxo) observando a queda contínua na disposição de ir à produção conforme sobe o risco externo.
- **Insight:** Empresas começam deliberadamente por aplicações internas para desenvolver competência em engenharia de IA contendo riscos de privacidade, conformidade e reputação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-8.svg

```text
INTERNAL: Summarization 62%, Enterprise KM 60% > MIDDLE: Support 59%, Marketing 53%, Dev 53%, Contracts 45% > EXTERNAL: Chatbot 39%, Recs 39%
```

### Figure 1-9 (p. 21, PDF 45) — Redução Média de Tempo em Tarefas de Programação com IA Generativa (McKinsey)
- **O que mostra:** Gráfico de barras das reduções de tempo medidas pela McKinsey em quatro categorias de engenharia de software: Documentação de código (45–50%), Geração de código (35–45%), Refatoração (20–30%) e Tarefas de alta complexidade (<10%).
- **Como ler:** Compare as barras azuis altas em trabalho rotineiro à esquerda contra a barra vermelha de <10% para tarefas de alta complexidade à direita.
- **Insight:** A IA generativa é um enorme multiplicador em tarefas bem delimitadas e verificáveis como documentação e código padrão, mas entrega retornos decrescentes conforme aumenta a complexidade arquitetural.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-9.svg

```text
Code documentation: 45-50% | Code generation: 35-45% | Code refactoring: 20-30% | High-complexity: <10%
```

### Figure 1-10 (p. 25, PDF 49) — Esforço Humano vs. IA nos Quatro Estágios de Criação de Cursos da Duolingo
- **O que mostra:** Gráfico de barras divergentes (Pajak & Bicknell, Duolingo 2022) mostrando a inversão entre esforço humano (esquerda, verde) e esforço de IA (direita, roxo) do Estágio 1: Design curricular (quase todo humano), Estágio 2: Criação de conteúdo bruto, Estágio 3: Criação de exercícios até o Estágio 4: Personalização de lições (quase todo IA).
- **Como ler:** Leia de cima para baixo na caixa central de estágios: as barras humanas encolhem progressivamente enquanto as barras de IA crescem simetricamente, atingindo o pico na personalização.
- **Insight:** Um bom design de produto com IA divide o fluxo em estágios — mantendo humanos no design estratégico e delegando personalização em escala à IA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-10.svg

```text
Human [##########] Stage 1: Curriculum design   [#         ] AI
Human [#######   ] Stage 2: Raw content         [####      ] AI
Human [####      ] Stage 3: Exercise creation   [#######   ] AI
Human [#         ] Stage 4: Personalization     [##########] AI
```

### Figure 1-11 (p. 34, PDF 58) — Desempenho no MMLU vs. Custo de Inferência ao Longo do Tempo (2022–2024)
- **O que mostra:** Gráfico de dispersão em escala logarítmica (Katrina Nguyen, 2024) do custo por milhão de tokens (US$ 0,1 a US$ 100) vs. acurácia MMLU (30%–90%) em 2022 (cinza: GPT-3 Curie/Davinci), 2023 (vermelho: Llama 2, Mistral 7B, GPT-3.5 Turbo, Claude 2, GPT-4) e 2024 (roxo: Gemini 1.0 Pro, Claude 3 Haiku/Sonnet/Opus, Mistral Large).
- **Como ler:** Siga a seta tracejada verde movendo-se para baixo e para a direita: modelos de 2023–2024 atingem acurácia MMLU muito superior (70–79%) a US$ 0,75–US$ 10/M tokens frente ao GPT-3 Davinci de 2022 (~44% a US$ 20–US$ 60/M tokens).
- **Insight:** Como o custo de inferência cai ordens de grandeza por unidade de inteligência a cada 12–18 meses, decisões build-vs-buy precisam ser revisitadas continuamente e arquiteturas devem permitir troca rápida de modelos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-11.svg

```text
Cost/1M (log): $60 (2022 Davinci, ~44% MMLU) --> $1.8 (2023 GPT-3.5, 70%) --> $0.75 (2024 Haiku, 75%) | Frontier: Opus/GPT-4 ~86-87%
```

### Figure 1-12 (p. 36, PDF 60) — Engenharia de IA Sob o Guarda-Chuva da Engenharia de ML
- **O que mostra:** Sintetiza vagas reais do LinkedIn (17 dez 2023) da Robinhood, Meta, TikTok, Gusto, Handshake, Apptio, Scale AI e GoFundMe mostrando como muitas empresas atribuem responsabilidades de IA generativa e LLMs diretamente aos times existentes de Engenharia de ML.
- **Como ler:** Observe os quatro cartões de cargos e a barra inferior destacando pedidos explícitos por OpenAI API, Hugging Face, LangChain e Llama-2 ao lado de competências tradicionais de ML.
- **Insight:** A engenharia de IA evoluiu organicamente da engenharia de ML, criando grande sobreposição em que engenheiros de ML ampliam seu repertório para adaptação de foundation models.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-12.svg

```text
[Existing ML Team Umbrella] -> Senior ML Eng (GenAI) | ML Eng (LLM) | SWE AI Systems | ML/AI Ops
```

### Figure 1-13 (p. 37, PDF 61) — Descrições de Cargo Dedicadas e Independentes de Engenharia de IA
- **O que mostra:** Sintetiza vagas do LinkedIn (17 dez 2023) da Figure, Notion, NVIDIA, Duolingo, Booz Allen, WilmerHale, St. Jude, Storm6 e Western Asset demonstrando organizações criando trilhas próprias de 'AI Engineer' separadas dos times clássicos de ML.
- **Como ler:** Percorra os quatro cartões abrangendo tecnologia, advocacia (WilmerHale), saúde (St. Jude) e finanças (Western Asset) para ver o alcance dos cargos dedicados além do Vale do Silício.
- **Insight:** Como foundation models desacoplam construir aplicações de treinar do zero, engenheiros sem histórico tradicional de ML conseguem ingressar e liderar trilhas dedicadas de Engenharia de IA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-13.svg

```text
[Dedicated AI Engineer Track] -> Principal AI Eng | AI Engineer | Sr GenAI SWE | Lead AI Eng (Tech, Legal, Health, Finance)
```

### Figure 1-14 (p. 38, PDF 62) — As Três Camadas da Pilha de Engenharia de IA
- **O que mostra:** Empilha as três camadas arquiteturais de qualquer sistema de IA com suas responsabilidades exatas: Desenvolvimento de Aplicação (interface de IA, engenharia de prompts, construção de contexto, avaliação), Desenvolvimento de Modelo (otimização de inferência, engenharia de datasets, modelagem e treinamento, avaliação) e Infraestrutura (gestão de computação, gestão de dados, serving, monitoramento).
- **Como ler:** Leia de cima para baixo na ordem real de construção: comece em Desenvolvimento de Aplicação (vermelho), note que Avaliação atravessa as camadas de Aplicação e Modelo, e desça para Desenvolvimento de Modelo (âmbar) e Infraestrutura (azul) apenas quando necessário.
- **Insight:** A avaliação é a espinha transversal entre desenvolvimento de aplicação e de modelo, enquanto a Infraestrutura permanece a camada mais estável entre eras.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-14.svg

```text
[1. Application Development] -> AI interface | Prompt eng | Context construction | Evaluation
[2. Model Development]       -> Inference opt | Dataset eng | Modeling & training | Evaluation
[3. Infrastructure]          -> Compute mgmt | Data mgmt | Serving | Monitoring
```

### Figure 1-15 (p. 38, PDF 62) — Contagem Acumulada de Repositórios Open Source de IA por Categoria (n = 920)
- **O que mostra:** Gráfico de área empilhada de 920 repositórios de IA no GitHub (>=500 estrelas, mar/2024) de 2015 a 2024 segmentados em Infraestrutura, Desenvolvimento de modelo, Repositório de modelos, Engenharia de IA e Aplicações — anotado com TensorFlow (2015-11), paper Transformers (2017-06), hf/transformers (2018-10), GPT-3 (2020-06), Stable Diffusion (2022-08) e ChatGPT (2022-11).
- **Como ler:** Acompanhe a linha do tempo da esquerda para a direita e observe a expansão vertical massiva em roxo (Aplicações) e vermelho (Engenharia de IA) logo após Stable Diffusion e ChatGPT, enquanto a faixa azul inferior de Infraestrutura cresce de forma bem mais moderada.
- **Insight:** Foundation models detonaram uma explosão de ferramentas na camada de aplicação e adaptação mantendo relativamente estáveis os fundamentos da infraestrutura de ML.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-15.svg

```text
2015-2022: Steady growth in Infra + Model Dev
2022-11 (ChatGPT) -> 2024: Vertical surge in Applications + AI Engineering + Model Repos (920 total)
```

### Figure 1-16 (p. 47, PDF 71) — Fluxo de Engenharia de ML Tradicional vs. Engenharia de IA Moderna
- **O que mostra:** Contrasta o fluxo sequencial da Engenharia de ML Tradicional (Dados → Modelo → Produto) contra a Engenharia de IA Moderna (Produto → Dados → Modelo), recriado de 'The Rise of the AI Engineer' (Shawn Wang, 2023).
- **Como ler:** Compare a linha superior (investir em coleta de dados e treino antes de os usuários verem o produto) com a linha inferior destacada (entregar um protótipo de produto primeiro com modelos prontos e só investir em dados proprietários e modelos próprios após comprovar tração).
- **Insight:** O fluxo moderno de IA recompensa iteração rápida de produto full-stack e traz engenheiros de IA diretamente para decisões de produto em vez de isolá-los em pipelines offline de treinamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-16.svg

```text
Traditional ML Engineering: [1. Data]    --> [2. Model] --> [3. Product]
Modern AI Engineering:      [1. Product] --> [2. Data]  --> [3. Model]
```
