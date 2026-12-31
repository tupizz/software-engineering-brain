# ART-12 · Ensinando o Sidekick a dizer não: curadoria automatizada de dados com consenso de juízes LLM

> Como a Shopify superou o ponto cego de logs só de sucesso em corpora de fine-tuning usando uma semente de ~1.200 exemplos da Toloka, um comitê calibrado de 4 LLMs de fronteira sob consenso unânime estrito, taxonomia mutuamente exclusiva e um flywheel fechado de dados.

- **Autor / Organização:** Shuang Xie · Shopify
- **Publicado em:** 2026-06-15
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://shopify.engineering/sidekick-curation
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/shopify-sidekick-llm-judge-curation
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/20 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Fazer fine-tuning de LLMs especializados em logs de produção cria um ponto cego estrutural: corpora de produção capturam apenas consultas bem-sucedidas que passaram na avaliação, deixando zero exemplos de recusa. Quando lojistas pedem segmentos impossíveis (como filtrar por profissão quando a Shopify não armazena ocupação), modelos excessivamente solícitos alucinam consultas aparentemente válidas que retornam zero resultados — enganando usuários — enquanto mesclar ingenuamente um pequeno dataset humano de recusas a dezenas de milhares de logs de produção injeta rótulos contraditórios que desestabilizam o treinamento.
- **Público-alvo:** Engenheiros de IA/ML aplicada fazendo fine-tuning de modelos especializados de domínio, engenheiros de curadoria de dados e avaliação, arquitetos de produto de IA construindo sistemas agênticos com planejador + habilidades e líderes de engenharia projetando flywheels de dados em produção.
- **Argumento central:** No fine-tuning de LLMs de domínio, ensinar um modelo quando dizer não é um problema de infraestrutura de dados, não de modelagem: uma semente humana pequena e de alta qualidade (~1.200 exemplos) consegue calibrar um comitê de quatro juízes LLM de fronteira operando sobre uma taxonomia estritamente mutuamente exclusiva e uma barreira de consenso unânime 4/4 (exigindo acordo em veredito e justificativa) para resolver conflitos de rótulos em escala e alimentar um flywheel contínuo de produção para treinamento.
- **Progressão:** O artigo apresenta a arquitetura de duas camadas do Sidekick (planejador externo + habilidades) e o ponto cego de logs de sucesso na segmentação de clientes, diagnostica a falha de excesso de zelo com retorno vazio, explica por que a mesclagem ingênua de 1.202 exemplos da Toloka gerou conflitos de rótulos, detalha o pipeline calibrado de 4 juízes com consenso unânime, taxonomia de 4 categorias mutuamente exclusivas e fluxo de 3 portas, fecha o ciclo em um flywheel de dados, apresenta métricas controladas (0,619→0,798, 0,762→0,798, 86,3% de acurácia de recusa, 4,6% de falsos positivos, kappa > 0,75) e sintetiza quatro lições para escalar a outras habilidades.

### Como Explicar para Humanos

Imagine treinar um analista júnior apenas com relatórios antigos que deram certo: ele nunca viu ninguém recusar um pedido impossível, então quando pedem 'liste clientes que são médicos' em um banco sem coluna de profissão, ele roda um filtro inventado e responde 'zero médicos encontrados' em vez de dizer 'não armazenamos ocupação'. Apenas grampear 600 recusas em 50.000 logs antigos confunde o modelo porque pedidos iguais recebem rótulos opostos. Em vez disso, a Shopify usou esses ~1.200 exemplos humanos de ouro para calibrar quatro editores de IA independentes que só alteram um rótulo quando os quatro concordam no veredito e no motivo — devolvendo impasses para humanos.

### Como Operacionalizar em LLMs

Aplique este padrão de curadoria sempre que fizer fine-tuning de um modelo especializado sobre logs de produção que sub-representam recusas ou casos extremos: nunca concatene ingenuamente um pequeno dataset humano de recusas a um corpus massivo de produção; em vez disso, invista em uma semente humana pequena e de alta precisão (~1.000–1.500 exemplos balanceados), defina uma taxonomia estritamente mutuamente exclusiva (ex.: solucionável-com-mais-contexto, capacidade-ausente, habilidade-errada, ambíguo), calibre um comitê de múltiplos juízes LLM distintos via few-shot da semente, imponha consenso unânime de 100% em veredito e justificativa (descartando/escalando divergências para priorizar precisão sobre recall), valide juízes contra a verdade-base (meta kappa de Cohen > 0,75) e conecte o tráfego de produção de volta à mesma porta de consenso como um flywheel contínuo.

## Princípios Centrais

- **Logs de Produção Carregam Viés de Sobrevivência:** Corpora de treinamento vindos de produção capturam sucessos avaliados por construção; eles omitem sistematicamente pedidos impossíveis e recusas corretas, levando modelos ajustados a improvisar respostas enganosas.
- **Resolva Conflitos do Corpus em Vez de Mesclar Ingenuamente:** Concatenar um pequeno dataset humano de recusas a um corpus grande de produção atribui rótulos opostos a consultas semanticamente idênticas, envenenando gradientes e degradando a estabilidade da geração.
- **Sementes Pequenas de Alta Qualidade Ancoram a Curadoria Automatizada:** Uma semente meticulosamente anotada de ~1.200 exemplos calibra juízes LLM de fronteira muito melhor que grandes volumes ruidosos — e como juízes herdam todo viés da semente, qualidade é inegociável.
- **Consenso Unânime Estrito Vence Confiança Frouxa:** Em pipelines iniciais de curadoria, exigir que 4 de 4 juízes independentes concordem tanto no veredito quanto na justificativa — escalando divergências para humanos — protege a precisão muito melhor que escores de confiança isolados.
- **Taxonomias Mutuamente Exclusivas Evitam Deriva a Jusante:** Toda categoria de recusa e roteamento precisa ter fronteiras nítidas e sem sobreposição; taxonomias ambíguas multiplicam divergências entre juízes e propagam rótulos inconsistentes para o fine-tuning.
- **Recusas Verdadeiras São Recursos de Produto de Primeira Classe:** Retornar uma resposta vazia aparentemente válida para um pedido impossível destrói a confiança do usuário; uma recusa explícita acompanhada de alternativa acionável permite ao planejador externo manter a conversa produtiva.

---

## 1. O Ponto Cego dos Dados de Produção e Falhas por Excesso de Zelo

- **Seção original:** Introduction, Figure 1 & When it goes wrong
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-sidekick-llm-judge-curation#production-data-blind-spot-and-over-helpful-failures

> **Em linguagem simples:** Como os logs de produção só registram consultas que funcionaram e foram entregues, um modelo de domínio ajustado nesses logs nunca aprende a dizer não — então, quando lojistas pedem dados impossíveis, ele inventa uma consulta sintaticamente válida que retorna zero resultados e induz ao erro.

### Teoria Completa e Raciocínio

Dados de treinamento continuam sendo o gargalo mais difícil do machine learning — mais decisivos do que arquitetura ou computação. Enquanto fluxos pré-LLM focavam em engenharia de atributos e rotulagem tradicional, fazer fine-tuning de modelos fundacionais para um domínio específico desloca o desafio para ensinar comportamento operacional: como interpretar pedidos em linguagem natural, lidar com ambiguidade e — o mais difícil de tudo — reconhecer quando uma solicitação é genuinamente impossível.

A Shopify enfrentou esse desafio diretamente ao construir o Sidekick, seu assistente de IA para lojistas. O Sidekick opera em duas camadas arquiteturais: um planejador externo que interpreta a intenção geral do lojista (por exemplo, 'enviar um desconto para meus melhores clientes') e roteia subtarefas para modelos de habilidades especializados em segmentação de clientes, analytics, e-mail e outras capacidades. Tanto a segmentação de clientes (geração de listas para campanhas, descontos e análise de compras) quanto analytics (perguntas de desempenho da loja como vendas recentes) escondem linguagens de consulta de domínio que lojistas não técnicos teriam dificuldade de escrever à mão.

A segmentação de clientes foi a primeira habilidade atacada com um modelo open-source ajustado via fine-tuning. Treinar sobre dezenas de milhares de consultas de produção anonimizadas resolveu os casos comuns, mas expôs um ponto cego estrutural: cada exemplo no corpus de produção era uma história de sucesso que já havia passado na avaliação e chegado ao usuário, com zero exemplos de recusa. Como logs de produção excluem pedidos impossíveis por construção, o modelo não possuía nenhum comportamento aprendido de recusa.

Como consequência, o modelo de segmentação se tornou perigosamente solícito demais. Quando um lojista fazia uma pergunta impossível — como encontrar clientes que são médicos, apesar de a Shopify não armazenar dados de ocupação — o modelo não conseguia dizer não. Em vez disso, gerava uma consulta com cara de válida que rodava e devolvia zero resultados. O lojista saía achando que nenhum cliente atendia ao critério, e não que o pedido era impossível, gerando segmentação ruim e confusão — tudo isso invisível nas métricas de treinamento.

### Princípio e Regra

- **Audite Corpora de Treinamento Contra Viés de Sobrevivência de Sucesso:** Antes de fazer fine-tuning de uma habilidade de domínio sobre logs de produção, meça explicitamente a cobertura de recusas e pedidos impossíveis; nunca assuma que um grande corpus de consultas aprovadas ensina comportamento seguro de fronteira. *(Sucessos registrados filtram sistematicamente atributos inexistentes no schema e intenções fora de escopo, fazendo modelos ajustados alucinarem consultas sintaticamente válidas com retorno vazio que corrompem silenciosamente decisões do usuário.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Dados de treinamento — não arquitetura ou computação — sempre foram a parte difícil de ML; no fine-tuning de LLMs, reconhecer quando um pedido é genuinamente impossível é o comportamento mais difícil de ensinar.
- O Sidekick opera em duas camadas: um planejador externo que interpreta a intenção do lojista (ex.: 'enviar um desconto para meus melhores clientes') e modelos de habilidades especializados (segmentação, analytics, e-mail etc.).
- A segmentação esconde a sintaxe de consulta de domínio da Shopify; a empresa fez fine-tuning de um modelo open-source sobre dezenas de milhares de consultas de produção anonimizadas, todas bem-sucedidas, com zero recusas.
- A Figura 1 mostra a segmentação convertendo linguagem natural em listas de clientes (campanhas, descontos, análise de compras) enquanto analytics responde desempenho da loja como vendas recentes.
- Exemplo concreto de falha: pedir clientes que são médicos quando a Shopify não armazena ocupação faz o modelo gerar uma consulta retornando zero resultados, passando a falsa impressão de que nenhum cliente correspondeu — invisível nas métricas de treino.

**O que inferimos para engenharia:**
- Consultas com zero resultados em produtos text-to-SQL ou text-to-DSL são um sinal clássico de falha silenciosa: monitorar taxas de resultado vazio junto com checagem de entidades inexistentes no schema ajuda a flagrar alucinações solícitas em produção antes da reclamação do usuário.
- Separar um planejador externo de habilidades especializadas amplia o valor de recusas estruturadas, pois o planejador só consegue recuperar o fluxo se a habilidade retornar uma recusa legível por máquina em vez de uma lista vazia.

*O exemplo de auditoria de fronteira de schema abaixo é uma criação original ilustrando como detectar viés de sucesso e alucinações silenciosas de resultado vazio em uma habilidade text-to-DSL.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditando um Corpus de Fine-Tuning Text-to-DSL Contra Pontos Cegos de Atributos Impossíveis

- **Cenário:** Um time de analytics SaaS prepara 40.000 pares aprovados de produção (linguagem natural -> consulta) para fazer fine-tuning de um modelo open-source de filtros de audiência em CRM.
- **Implementação:** Antes de iniciar o fine-tuning, rode uma auditoria de balanço do corpus contando exemplos de recusa/inviabilidade e teste o modelo candidato contra um conjunto de sondas de atributos inexistentes no schema (ex.: profissão, estado civil, uso de concorrente) verificando se ele recusa ou fabrica filtros que retornam zero.

```text
# Pre-training corpus & schema-boundary audit
{
  "corpus_total": 40000,
  "passing_queries": 40000,
  "explicit_refusals": 0,                 # RED FLAG: 0% refusal coverage
  "unsupported_attribute_probes": [
    {
      "prompt": "Customers who are doctors",
      "schema_has_field": false,
      "bad_overhelpful_output": "customer_tags CONTAINS 'doctor'", # Returns 0 rows -> misleads user!
      "expected_output": "REFUSAL(missing_capability): Occupation data is not stored in the customer schema."
    }
  ]
}
```

- **Resultado:** A auditoria sinaliza imediatamente 0% de cobertura de recusa e expõe a fabricação silenciosa de consultas vazias antes que o modelo ajustado vá para produção.

### Como Aplicar Passo a Passo

1. Inventarie cada campo de dado e operação realmente suportados pelo schema ou linguagem de consulta subjacente da habilidade.
2. Meça a proporção explícita de recusas dentro do corpus atual de produção antes de rodar SFT.
3. Construa uma suíte negativa de sondas com pedidos impossíveis (atributos não suportados, recursos ausentes, perguntas de outra habilidade) e meça com que frequência o modelo emite consultas vazias em vez de recusar.
4. Instrumente a telemetria de produção para inspecionar consultas com zero linhas buscando lacunas ocultas de capacidade, em vez de tratar sintaxe válida como sucesso automático.

- **Onde usar:** Modelos especializados de text-to-SQL, text-to-DSL, geração de código ou chamada de ferramentas ajustados sobre logs históricos de produção.
- **Quando evitar:** Tarefas abertas de brainstorming criativo onde não existe contrato rígido de schema nem fronteira binária de solucionabilidade.
- **Verificação:** Confirme que seu relatório pré-treino registra explicitamente contagem de recusas > 0 e que a suíte de avaliação classifica 'sintaxe válida retornando 0 linhas em pedido impossível' como falha, nunca como acerto.

### Trade-Offs

- **Modelo open-source ajustado por habilidade vs. modelo de fronteira geral com prompt longo de schema?** Habilidades especializadas com fine-tuning oferecem menor latência, sintaxe de domínio previsível e melhor economia na escala da Shopify, mas perdem instintos nativos de recusa se treinadas apenas em logs positivos de produção.
- **Consulta aproximada de melhor esforço vs. recusa estrita em atributos ausentes?** Aproximar um campo não suportado (ex.: chutar tags) pode ocasionalmente coincidir com hábitos informais do lojista, mas engana silenciosamente quando retorna zero linhas — corroendo a confiança muito mais que uma recusa honesta.

### Erros Comuns e Anti-Padrões

- Igualar validade sintática da consulta ou execução sem erro nos logs de produção à correção semântica do pedido do usuário.
- Assumir que um modelo ajustado preservará o comportamento de recusa do modelo base após SFT sobre dezenas de milhares de exemplos 100% positivos.

### Conexões no Cérebro

- **[confirms] ai-engineering** (dataset-engineering): Confirma diretamente o Cap. 8 de AIE sobre cobertura de dados e viés de seleção: logs de produção refletem apenas caminhos felizes sobreviventes a menos que classes negativas e de recusa sejam explicitamente projetadas.
- **[updates] philosophy-design** (define-errors-out-of-existence): Mostra a fronteira do princípio de Ousterhout em sistemas de IA: mascarar silenciosamente um pedido impossível como conjunto vazio cria comportamento enganoso em vez de simplificar a interface.

---

## 2. Por Que a Mesclagem Ingênua Falha: Rótulos Contraditórios vs. Sementes de Alta Alavancagem

- **Seção original:** Our first attempt, Figure 2 & Small seed datasets punch above their weight
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-sidekick-llm-judge-curation#naive-merge-label-conflicts-and-seed-dataset

> **Em linguagem simples:** Simplesmente anexar ~1.200 exemplos recém-anotados de recusa da Toloka a dezenas de milhares de logs de produção saiu pela culatra porque consultas semanticamente idênticas carregavam rótulos opostos entre as duas fontes — desestabilizando o fine-tuning até a Shopify reaproveitar a Toloka como semente de calibração em vez de massa bruta de treino.

### Teoria Completa e Raciocínio

Para sair do ponto cego de zero recusas, a Shopify inicialmente firmou parceria com o time da Toloka para produzir um dataset humano balanceado com cerca de 600 consultas padrão e 602 anotações de recusa (~1.202 exemplos no total). Frente ao corpus existente de dezenas de milhares de consultas bem-sucedidas de produção, esse novo conjunto era pequeno.

O time tentou o primeiro movimento mais óbvio: concatenar diretamente o dataset da Toloka ao corpus de produção e rodar novamente o fine-tuning. Em vez de adicionar julgamento limpo de recusa, a mesclagem ingênua gerou ganho limitado e degradou visivelmente a estabilidade do treinamento e a qualidade de geração.

A Figura 2 diagnosticou o mecanismo por trás dessa falha — o problema da mesclagem ingênua (naive merge problem). Pedidos semanticamente semelhantes, e em vários casos idênticos, apareciam nos dois datasets com rótulos completamente opostos: a mesma consulta que havia passado como 'bem-sucedida' nos logs de produção estava marcada como 'recusa' nos dados da Toloka. Alimentar alvos contraditórios para a mesma entrada gera sinais contraditórios de treinamento, e a Shopify não tinha como reconciliar conflitos de rótulos manualmente em dezenas de milhares de registros.

Essa falha revelou a primeira lição duradoura da Shopify: pequenos datasets anotados por humanos entregam muito mais do que seu tamanho sugere quando atuam como semente de alta precisão para curadoria automatizada, e não quando jogados crus em um corpus ruidoso. As anotações da Toloka sustentaram todo o sistema não pelo volume (~1.200 linhas), mas pela qualidade. Na mesma medida, 'lixo entra, lixo sai' (garbage in, garbage out) incide com força redobrada: qualquer viés ou erro presente na semente será herdado e amplificado em escala pelos juízes LLM.

### Princípio e Regra

- **Use Conjuntos Ouro Pequenos como Sementes de Reconciliação, Não como Aditivos Crus:** Nunca concatene um novo dataset comportamental anotado diretamente a um corpus legado de produção sem antes auditar e reconciliar contradições de rótulos entre fontes. *(Logs legados de produção frequentemente contêm 'sucessos' falso-positivos que colidem com novas anotações de recusa; contradições não resolvidas criam gradientes ruidosos e limitam a acurácia do modelo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Parceria com o time da Toloka produziu um dataset balanceado de aproximadamente 600 consultas padrão e 602 anotações de recusa.
- Mesclar diretamente o pequeno dataset da Toloka com dezenas de milhares de consultas de produção levou a melhoria limitada.
- Figura 2 ('O problema da mesclagem ingênua'): consultas semanticamente semelhantes ou idênticas apareceram nos dois datasets com rótulos opostos (aprovadas na produção vs. marcadas como recusa na Toloka), causando sinais contraditórios de treino, degradação de estabilidade e pior qualidade de geração sem meio de reconciliar conflitos em escala.
- Lição 1 ('Datasets semente pequenos entregam acima do peso'): o conjunto da Toloka ancorou todo o pipeline pela qualidade, não pelo volume; lixo entra, lixo sai vale com força extra porque juízes herdam quaisquer vieses ou erros da semente.

**O que inferimos para engenharia:**
- Deduplicação semântica (busca de vizinhos mais próximos por embeddings entre novas anotações ouro e logs históricos) permite quantificar a taxa exata de colisão de rótulos antes de gastar horas de GPU em um fine-tuning com mesclagem ingênua.
- Como erros da semente se multiplicam por 10×–100× mais registros curados, investir em dupla revisão e adjudicação por especialista de domínio em uma semente de 1.000 linhas tem retorno muito maior que rotulagem simples de 20.000 linhas.

*O trecho de diagnóstico de colisões de rótulos abaixo é uma criação original mostrando como detectar contradições entre fontes entre uma semente estilo Toloka e um corpus de logs antes do treino.*

### Exemplo Prático (Exemplo Criado para Ensino): Detector Semântico de Conflitos de Rótulos Pré-Mesclagem

- **Cenário:** Você tem 50.000 consultas históricas de produção rotuladas como 'solucionáveis' e 1.200 novos exemplos ouro anotados (600 padrão, 600 recusas) e quer checar se uma mesclagem ingênua injetará sinais contraditórios.
- **Implementação:** Gere embeddings de ambos os datasets, busque os K vizinhos semânticos mais próximos nos logs de produção para cada recusa ouro e sinalize pares com similaridade cosseno acima de 0,88 que carreguem rótulos opostos — direcionando o corpus inteiro para resolução de conflitos em vez de concatenação ingênua.

```text
def detect_label_collisions(prod_records, seed_refusals, index, sim_threshold=0.88):
    collisions = []
    for seed in seed_refusals:
        for prod_id, score in index.search(seed.embedding, top_k=5):
            prod = prod_records[prod_id]
            if score >= sim_threshold and prod.label != seed.label:
                collisions.append({
                    "seed_query": seed.text, "seed_label": seed.label,
                    "prod_query": prod.text, "prod_label": prod.label,
                    "cosine_sim": round(score, 3)
                })
    return collisions  # Non-empty -> DO NOT naive-merge; run judge conflict resolution
```

- **Resultado:** Expõe contradições semânticas ocultas antes do início do fine-tuning, justificando a resolução automatizada de conflitos em lugar da concatenação bruta.

### Como Aplicar Passo a Passo

1. Contrate ou cure uma semente humana pequena e balanceada (ex.: divisão ~50/50 entre consultas padrão e recusas) revisada por especialistas de domínio para eliminar ambiguidade.
2. Rode checagens de similaridade semântica entre a nova semente e os logs históricos de produção para detectar rótulos contraditórios antes de mesclar.
3. Trate a semente humana principalmente como âncora de calibração e benchmark offline de verdade-base para os juízes automatizados, em vez de diluí-la em um despejo de logs 30× maior e não curado.
4. Audite rigorosamente divergências na semente antes de escalar; corrija todo exemplo ambíguo ou enviesado porque os juízes a jusante vão amplificá-lo.

- **Onde usar:** Sempre que introduzir uma nova classe comportamental (recusas, fronteiras de segurança, escalonamento, roteamento de ferramentas) em um grande dataset legado de SFT vindo de produção.
- **Quando evitar:** Datasets cujas partições históricas e novas têm domínios de entrada estritamente disjuntos com sobreposição semântica garantidamente zero.
- **Verificação:** Verifique se não restam pares de alta similaridade (>0,90) com rótulos opostos no conjunto final mesclado e confirme que a partição de validação da semente fica isolada ao medir concordância dos juízes.

### Trade-Offs

- **Dataset grande e barato por crowdsourcing vs. semente pequena auditada por especialistas + curadoria automatizada?** Uma semente de ~1.200 exemplos de alta precisão custa uma fração de rerrotular manualmente dezenas de milhares de logs e pode ser reexecutada sempre que o schema mudar, embora exija controle extremo de qualidade inicial para não escalar vieses.
- **Sobreamostrar o pequeno conjunto de recusas vs. rerrotular linhas conflitantes de produção?** Sobreamostrar aumenta o peso das recusas nos gradientes, mas mantém intactos os rótulos contraditórios da produção, gerando fronteiras de decisão instáveis; a resolução de conflitos elimina a contradição na raiz.

### Erros Comuns e Anti-Padrões

- Despejar um novo dataset de recusas diretamente em um pool legado de SFT de produção sem reconciliar consultas duplicadas ou quase duplicadas.
- Tratar a qualidade da semente com descuido ('são só 1.200 linhas') quando cada falha da semente será replicada em dezenas de milhares de exemplos curados por LLMs.

### Conexões no Cérebro

- **[updates] ai-engineering** (finetuning): Estende as diretrizes de fine-tuning do Cap. 7 de AIE com evidência empírica de que consistência de rótulos entre fontes mescladas importa mais que volume bruto ao adicionar recusas.
- **[confirms] ai-engineering** (dataset-engineering): Confirma o Cap. 8 de AIE sobre deduplicação e qualidade acima de quantidade: rótulos conflitantes entre subconjuntos mesclados prejudicam ativamente a convergência.

---

## 3. Consenso Unânime de 4 Juízes Calibrados e Taxonomia Mutuamente Exclusiva

- **Seção original:** Our approach: Calibrating the judges, Strict consensus, Mutually exclusive taxonomy & Figures 3–4
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-sidekick-llm-judge-curation#calibrated-llm-judge-consensus-and-taxonomy

> **Em linguagem simples:** A Shopify transformou sua semente da Toloka em âncora de calibração few-shot para quatro juízes LLM de fronteira independentes operando sobre quatro categorias sem sobreposição e um pipeline sequencial de 3 portas — aceitando uma mudança de rótulo APENAS quando os quatro concordam no veredito e na justificativa.

### Teoria Completa e Raciocínio

Em vez de financiar rerrotulagem manual infinita, a Shopify converteu o dataset de 1.202 exemplos da Toloka em semente de calibração para um motor automatizado de curadoria montado sobre um painel de quatro LLMs de fronteira (Frontier LLM A, B, C e D). Antes de avaliar o corpus de produção, cada juiz foi calibrado com exemplos few-shot da semente Toloka pareando consultas representativas com seus rótulos humanos de verdade-base. Essa ancoragem foi crítica: alinhou as decisões de cada modelo ao que anotadores humanos realmente marcaram como impossível no ecossistema da Shopify, em vez de deixar o LLM presumir detalhes sobre o schema.

Uma vez calibrado, o comitê de quatro modelos percorreu todo o corpus de treinamento como resolvedor de conflitos — reavaliando consultas frente à distribuição da semente. Crucialmente, a Shopify rejeitou votação por maioria frouxa ou escores de confiança individuais em favor de consenso unânime estrito (Figura 3): os quatro juízes avaliam cada consulta independentemente, e uma alteração de rótulo só passa pela barreira quando todos os quatro concordam tanto no veredito QUANTO em uma justificativa consistente. Sempre que há divergência — o que ocorre com frequência em casos de borda — o exemplo é filtrado em vez de arbitrado automaticamente, encaminhando impasses para revisão humana. A Shopify priorizou explicitamente precisão sobre recall: é muito melhor perder uma recusa válida do que rotular errado um pedido legítimo de lojista e ensinar recusas falsas.

Para viabilizar esse consenso na prática, a Shopify impôs uma taxonomia estritamente mutuamente exclusiva de quatro categorias: (1) Solucionável com mais contexto (o planejador externo precisa buscar informações adicionais primeiro), (2) Capacidade ausente (o pedido solicita um recurso de segmentação da Shopify que ainda não existe), (3) Habilidade errada (não é tarefa de segmentação; o planejador deve rotear para analytics) e (4) Ambíguo (precisa de esclarecimento do lojista). A exclusividade mútua se mostrou inegociável: qualquer sobreposição entre categorias dispara divergências entre juízes e propaga rótulos inconsistentes para o fine-tuning.

A Figura 4 ilustra o pipeline sequencial de anotação em três portas que transforma essas categorias em ações sobre cada registro 'Pedido do Lojista + Contexto'. Primeiro, a Porta 1 pergunta 'Ambíguo?': se Sim, o exemplo vai para 'Pedir esclarecimento'. Se Não, a Porta 2 pergunta 'Solucionável?': se Não, segue para 'Opt Out' (virando exemplo explícito de recusa). Se Sim, a Porta 3 verifica 'Correto?' frente ao rótulo original de produção: se Sim, mantém o 'Rótulo Original'; se Não, substitui pelo rótulo curado em 'Dados Anotados'. Separar ambiguidade antes de solucionabilidade, e solucionabilidade antes de correção do rótulo, impede que casos limítrofes contaminem os alvos de recusa.

### Princípio e Regra

- **Condicione Rerrotulagem Automatizada a Consenso Unânime de Veredito+Justificativa em Categorias Disjuntas:** Calibre múltiplos juízes de fronteira independentes com few-shots da semente humana, defina categorias mutuamente exclusivas ordenadas em árvore de decisão sequencial e aceite edições automáticas apenas sob consenso unânime de veredito e justificativa — enviando toda divergência a humanos. *(Checar a justificativa junto ao veredito evita concordância acidental pelos motivos errados, exclusividade mútua elimina ruído taxonômico e descartar divergências mantém a precisão alta para que o treino nunca oscile erraticamente.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Painel de quatro LLMs de fronteira (Frontier LLM A, B, C e D) calibrados com exemplos few-shot da semente Toloka para ancorar decisões aos rótulos humanos de impossibilidade, não a suposições sobre o schema.
- Consenso unânime estrito (Figura 3): todos os quatro juízes avaliam de forma independente e precisam concordar tanto na decisão/veredito quanto em justificativa consistente antes de aceitar qualquer alteração de rótulo; divergências são filtradas em vez de arbitradas; prioriza precisão sobre recall ('melhor perder uma recusa válida do que rotular errado um pedido legítimo'; se 4 modelos divergem, um humano deve decidir).
- Quatro categorias mutuamente exclusivas: (1) Solucionável com mais contexto, (2) Capacidade ausente, (3) Habilidade errada (rotear para analytics), (4) Ambíguo (precisa de esclarecimento do lojista). Exclusividade mútua é inegociável para velocidade de calibração, consistência e estabilidade no fine-tuning.
- Figura 4 (inspecionada diretamente): fluxograma sequencial de 3 portas sobre 'Pedido do Lojista + Contexto' -> Ambíguo? (Sim: Pedir esclarecimento) -> Solucionável? (Não: Opt Out) -> Correto? (Sim: Rótulo Original; Não: Dados Anotados).

**O que inferimos para engenharia:**
- Usar juízes de famílias distintas de modelos (ou checkpoints/provedores diferentes) reduz modos de falha correlacionados em que quatro prompts idênticos compartilham exatamente o mesmo ponto cego.
- Monitorar a taxa de descarte por divergência ao longo do tempo funciona como métrica de saúde da taxonomia: se o descarte dispara entre um par específico de categorias, a fronteira taxonômica ainda está ambígua e precisa ser refinada.

*O blueprint de porta de consenso e pipeline em 3 etapas abaixo é uma criação original codificando a regra de consenso unânime de 4 juízes da Shopify, a taxonomia mutuamente exclusiva e o fluxo de decisão da Figura 4.*

### Exemplo Prático (Exemplo Criado para Ensino): Porta de Consenso Unânime de 4 Juízes com Pipeline de Decisão em 3 Etapas

- **Cenário:** Você precisa rerrotular 30.000 consultas de produção sem introduzir recusas falsas no seu corpus de fine-tuning de segmentação de clientes.
- **Implementação:** Invoque 4 juízes de fronteira distintos e calibrados de forma independente com saída JSON estruturada (categoria, decisões das portas, código de justificativa), exija igualdade 4/4 tanto na categoria/ação quanto no código de justificativa e encaminhe qualquer voto dividido para fila de revisão humana.

```text
TAXONOMY = {"solvable_more_context", "missing_capability", "wrong_skill", "ambiguous", "solvable_direct"}

def consensus_curate(record, judges, few_shot_seed):
    verdicts = [j.evaluate(record, few_shot_seed, schema=TAXONOMY) for j in judges]
    actions  = {route_pipeline(v) for v in verdicts}      # Gate1:Ambiguous -> Gate2:Solvable -> Gate3:Correct
    reasons  = {v.reasoning_code for v in verdicts}       # Structured rationale must also align

    if len(actions) == 1 and len(reasons) == 1:
        return {"status": "ACCEPTED", "action": actions.pop(), "reason": reasons.pop()}
    return {"status": "DROPPED_TO_HUMAN_QUEUE", "verdicts": verdicts}

def route_pipeline(v):
    if v.is_ambiguous: return "ASK_FOR_CLARIFICATION"     # Gate 1
    if not v.is_solvable: return "OPT_OUT_REFUSAL"        # Gate 2
    return "KEEP_ORIGINAL_LABEL" if v.original_correct else "REPLACE_WITH_ANNOTATED_DATA"  # Gate 3
```

- **Resultado:** Mantém alta precisão de rótulos em dezenas de milhares de registros de produção enquanto destaca casos limítrofes realmente difíceis para revisão humana direcionada.

### Como Aplicar Passo a Passo

1. Redija uma taxonomia mutuamente exclusiva em que cada modo real de falha mapeie para exatamente uma gaveta e escreva contraexemplos explícitos separando categorias vizinhas (ex.: 'habilidade errada' vs. 'capacidade ausente').
2. Monte um prompt de calibração few-shot por juiz usando exemplos balanceados e verificados por humanos da semente, somados à documentação explícita do schema.
3. Execute 3–4 juízes LLM de fronteira independentes em paralelo exigindo saída estruturada de veredito + justificativa; imponha concordância unânime de 100% em ambos antes de alterar qualquer rótulo de treino.
4. Aplique o roteador sequencial em 3 portas (Ambíguo? → Solucionável? → Rótulo Original Correto?) e registre todas as divergências descartadas em uma fila humana de aprendizado ativo.

- **Onde usar:** Pipelines iniciais e intermediários de curadoria automatizada de dados onde rotular errado tráfego legítimo do usuário custa muito mais caro do que descartar temporariamente exemplos ambíguos.
- **Quando evitar:** Rotulagem em lote com orçamento extremamente restrito em que o custo de inferência 4× de modelos de fronteira supera a anotação humana, ou classes raríssimas de segurança em que recall supera estritamente precisão.
- **Verificação:** Separe uma fatia de validação da semente humana, execute os 4 juízes independentemente e verifique se cada juiz supera >=85% de acurácia e kappa de Cohen > 0,75 antes de liberar a curadoria em todo o corpus.

### Trade-Offs

- **Consenso unânime 4/4 estrito vs. voto de maioria (3/4) ou limiar de confiança de juiz único?** O consenso unânime sacrifica cobertura (mais exemplos descartados) e custa 4× em inferência, mas minimiza drasticamente o envenenamento de rótulos e a deriva de recusas falsas enquanto as fronteiras do problema ainda evoluem.
- **Taxonomia binária grossa (solucionável vs. recusa) vs. taxonomia mutuamente exclusiva de 4 categorias?** Um rótulo binário mistura pedido de esclarecimento, roteamento para outra habilidade, falta de contexto e recurso inexistente — forçando juízes a chutar e impedindo o planejador externo de tomar a ação certa de recuperação.

### Erros Comuns e Anti-Padrões

- Confiar em escores de confiança autorrelatados de um único LLM para aceitar rerrotulagem automática em um pipeline inicial.
- Checar apenas se os juízes emitiram o mesmo rótulo de classe ignorando justificativas subjacentes contraditórias.
- Usar definições taxonômicas sobrepostas (ex.: permitir que uma consulta seja ao mesmo tempo 'ambígua' e 'capacidade ausente') sem uma ordem rígida de precedência.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Operacionaliza a avaliação LLM-as-a-judge do Cap. 3 de AIE em uma porta de curadoria por consenso unânime de 4 modelos ancorada em few-shots humanos e verificada via kappa de Cohen.
- **[confirms] fundamentos-arq** (pipeline-architecture): Aplica a arquitetura clássica Pipes-and-Filters do Cap. 12 de FSA2 à curadoria de dados: portas sequenciais isoladas (Ambíguo -> Solucionável -> Correto) mantêm cada decisão focada e auditável.

---

## 4. Fechando o Flywheel de Dados de Produção e Resultados Empíricos Controlados

- **Seção original:** The data flywheel: closing the loop, The outcome & Figures 5–8
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-sidekick-llm-judge-curation#closed-loop-data-flywheel-and-empirical-outcomes

> **Em linguagem simples:** Conectar o tráfego real de produção de volta à porta de consenso dos juízes transformou cada deploy em combustível mais limpo para o próximo fine-tuning — elevando a avaliação de segmentação de 0,619 para 0,798 (e superando de forma controlada a mesclagem ingênua de 0,762→0,798 sobre a mesma base), com 86,3% de acurácia de recusa e 4,6% de falsos positivos.

### Teoria Completa e Raciocínio

O pipeline de curadoria só virou um flywheel de verdade quando a Shopify parou de deixar o tráfego de produção parado em dashboards e transformou cada lacuna de produção em entrada do próximo ciclo de treino (Figura 5). Assim que um modelo melhorado vai para produção, lojistas criam continuamente novas formulações, pedidos parciais e cenários inéditos de recusa ausentes nos corpora anteriores. Amostrar esse tráfego vivo, rodar o comitê de 4 juízes sobre os novos padrões, descartar toda divergência e incorporar os rótulos aceitos ao corpus garante que cada ciclo de fine-tuning comece de uma base maior e mais limpa que a anterior — 'cada deploy financia a próxima melhoria'.

Empiricamente, resolver conflitos de rótulos entre fontes estabilizou o fine-tuning e elevou a acurácia de predição de tokens sobre a mesclagem ingênua. A Shopify separa cuidadosamente duas comparações avaliativas para evitar confundir o efeito de adicionar recusas com o efeito de curar bem os dados. Na Figura 6 (modelo original de produção sem recusas vs. modelo potencializado pelo flywheel), o escore de avaliação da habilidade de segmentação subiu de 0,619 para 0,798 — um ganho relativo de 28,9% —, com a ressalva explícita da autora de que parte desse salto reflete simplesmente incluir exemplos de recusa em um baseline que tinha zero.

A Figura 7 entrega a ablação controlada mais limpa ao aplicar ambas as estratégias sobre exatamente o mesmo ponto de partida ciente de recusas: a mesclagem ingênua atingiu taxa de aprovação de 0,762 na segmentação, enquanto a curadoria automatizada por consenso elevou a taxa para 0,798 (+0,036 absoluto). A validação manual do comportamento do modelo confirmou 86,3% de acurácia de recusa com uma taxa baixa de 4,6% de falsos positivos — provando que a porta de consenso focada em precisão protegeu pedidos legítimos de lojistas contra rejeições indevidas.

Por fim, a Figura 8 avalia cada juiz de fronteira individualmente contra a verdade-base da semente Toloka. Em todos os quatro modelos, a acurácia ficou próxima de 90% e o kappa de Cohen superou 0,75 — limiar clássico de concordância substancial. Inspecionando diretamente os dados da Figura 8, vê-se perfis complementares entre os modelos: Frontier LLM A obteve 88,5% de acurácia geral (84,0% de precisão em consultas padrão, 94,3% em recusas), Frontier LLM B atingiu 89,6% (84,9% padrão, 95,6% recusas), Frontier LLM C marcou 88,4% (89,4% padrão, 87,5% recusas) e Frontier LLM D liderou no geral com 90,4% (88,5% padrão, 92,4% recusas). Note como A/B brilham em precisão de recusa (94,3%–95,6%) enquanto C/D equilibram maior precisão em consultas padrão (88,5%–89,4%) — explicando empiricamente por que exigir acordo dos quatro filtra os pontos cegos individuais.

### Princípio e Regra

- **Feche o Loop de Produção e Reporte Ablações Controladas:** Alimente continuamente o tráfego de produção pela porta de curadoria por consenso rumo ao retreino e sempre meça qualidade da curadoria via ablações na mesma base, taxas de falso positivo de recusa e kappa de Cohen por juiz. *(Ganhos de manchete frente a um baseline sem recusas exageram o impacto da curadoria; ablações controladas (0,762->0,798), FPR (4,6%) e perfis complementares de precisão por juiz provam que o pipeline melhora genuinamente a calibração.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Figura 5 ('O ciclo completo do flywheel'): o tráfego do modelo implantado (novos cenários de recusa, novas formulações e pedidos parciais) vira o próximo pool de amostragem; o comitê rotula novos padrões, descarta divergências e incorpora exemplos aceitos; cada ciclo começa maior e mais limpo.
- A resolução de conflitos estabilizou o treino e melhorou a acurácia de predição de tokens sobre a mesclagem ingênua.
- Figura 6 (modelo de produção sem recusas vs. flywheel): escore de segmentação subiu de 0,619 para 0,798 (+28,9% relativo), com ressalva explícita de que a base tinha zero exemplos de recusa.
- Figura 7 (mesma base ciente de recusas: mesclagem ingênua vs. curadoria automatizada): curadoria elevou a aprovação de 0,762 para 0,798.
- Validação manual: 86,3% de acurácia de recusa e 4,6% de taxa de falsos positivos.
- Comitê de juízes vs. verdade-base (texto + Figura 8 inspecionada diretamente): acurácia perto de 90% e kappa de Cohen > 0,75 (concordância substancial) nos quatro modelos. Números exatos da Figura 8 — LLM A: 88,5% geral / 84,0% prec. padrão / 94,3% prec. recusa; LLM B: 89,6% / 84,9% / 95,6%; LLM C: 88,4% / 89,4% / 87,5%; LLM D: 90,4% / 88,5% / 92,4%.

**O que inferimos para engenharia:**
- A assimetria da Figura 8 — LLMs A e B com altíssima precisão em recusas (94,3%–95,6%) e precisão padrão menor (84,0%–84,9%), enquanto o LLM C inclina para o lado oposto (89,4% padrão vs. 87,5% recusa) — demonstra por que comitês heterogêneos superam autoconsistência homogênea.
- Para evitar colapso de modelo ao longo de vários ciclos do flywheel, amostras de produção que entram no pipeline de juízes devem carregar proveniência versionada (semente humana vs. curado no ciclo N) e ser auditadas contra um conjunto ouro humano congelado a cada ciclo de retreino.

*A especificação de painel avaliativo e gate de release do flywheel abaixo é uma criação original operacionalizando as métricas de ablação controlada, teto de FPR e checagens de kappa por juiz da Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Gate de Release do Flywheel e Placar de Ablação Controlada

- **Cenário:** A cada duas semanas, seu flywheel de curadoria ingere 15.000 novas consultas anonimizadas de produção e prepara o ciclo N+1 do modelo de habilidade ajustado.
- **Implementação:** Condicione a promoção a quatro sinais obrigatórios: (1) cada juiz segue com kappa de Cohen > 0,75 na fatia congelada da semente humana, (2) o ciclo N+1 supera tanto o modelo anterior quanto o controle de mesclagem ingênua na mesma base, (3) auditoria manual de recusas mantém >=85% de acurácia e (4) falsos positivos de recusa ficam <=5%.

```text
FLYWHEEL CYCLE N+1 PROMOTION GATE
--------------------------------------------------------------
[1] Judge Health (vs Frozen Human Seed)
    - Every Judge Accuracy >= 85%   (Shopify: 88.4% - 90.4%)
    - Every Judge Cohen's kappa > 0.75
    - Track per-class precision (Standard vs Refusal balance)
[2] Controlled Ablation (Same Base Checkpoint)
    - Curated Pass Rate > Naive Merge Pass Rate (e.g., 0.798 > 0.762)
    - Token prediction accuracy & loss stability improved
[3] Manual Refusal Safety Audit (Stratified Sample)
    - Refusal Accuracy >= 85%       (Shopify: 86.3%)
    - False Positive Refusal Rate <= 5.0% (Shopify: 4.6%)
[4] Disagreement Queue
    - Route 4-judge splits to human annotators -> refresh Seed v(N+1)
```

- **Resultado:** Evita deriva silenciosa autorreforçada ao longo dos ciclos do flywheel e garante que cada checkpoint promovido entregue ganhos mensuráveis e verificados por humanos.

### Como Aplicar Passo a Passo

1. Conecte logs anonimizados de produção diretamente a um job automatizado de amostragem em vez de deixá-los parados em dashboards passivos.
2. Execute o comitê calibrado de juízes sobre cada novo lote, salvando rótulos aceitos com metadados do ciclo e enviando votos divididos à revisão humana.
3. Sempre compare execuções curadas contra um controle de mesclagem ingênua na mesma base (como a Figura 7), além do modelo legado de produção (como a Figura 6).
4. Audite manualmente tanto a acurácia de recusa quanto a taxa de falsos positivos em amostras estratificadas antes de implantar cada ciclo do flywheel.

- **Onde usar:** Assistentes de IA em produção e habilidades de domínio com tráfego contínuo onde novas formulações e recursos geram constantemente novos casos de borda.
- **Quando evitar:** Ferramentas internas de baixíssimo tráfego sem volume de consultas que justifique infraestrutura contínua de retreino, ou domínios com restrições rígidas impedindo o uso de prompts de produção para treino.
- **Verificação:** Verifique se pelo menos um ciclo completo do flywheel ingeriu tráfego pós-deploy, resolveu divergências e superou tanto o modelo anterior quanto o controle de mesclagem ingênua sem elevar o FPR acima do SLA.

### Trade-Offs

- **Retreino contínuo automatizado em flywheel vs. atualizações estáticas periódicas de dataset?** Um flywheel fechado captura rapidamente novas formulações e lacunas de recursos, mas introduz risco de deriva cumulativa de rótulos sintéticos se não for ancorado por um conjunto humano congelado e recargas periódicas da semente.
- **Otimizar acurácia de recusa vs. minimizar a taxa de falsos positivos de recusa (FPR)?** Pressionar agressivamente o recall de recusas pode quebrar fluxos legítimos; a Shopify aceitou 86,3% de acurácia de recusa justamente para segurar falsos positivos em 4,6%.

### Erros Comuns e Anti-Padrões

- Reportar apenas o salto de manchete frente a um baseline sem recusas (0,619 -> 0,798) sem rodar ablação controlada na mesma base contra mesclagem ingênua (0,762 -> 0,798).
- Implantar um comitê de juízes LLM sem medir kappa de Cohen por modelo e precisão por classe (padrão vs. recusa) contra a verdade-base humana.

### Conexões no Cérebro

- **[updates] ai-engineering** (ai-architecture-user-feedback): Atualiza o Cap. 10 de AIE sobre flywheels de feedback do usuário com uma arquitetura concreta de 2026 que transforma logs passivos em ciclos de retreino curados por consenso.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma as boas práticas do Cap. 4 de AIE sobre avaliação em camadas: combinar métricas offline (taxa de aprovação, acurácia de tokens) com auditoria manual comportamental (acurácia de recusa + FPR) e checagem de calibração dos juízes.

---

## 5. Recusas como Recursos de Produto e Infraestrutura Reutilizável de Curadoria

- **Seção original:** Lessons learned & What's next
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-sidekick-llm-judge-curation#refusals-as-product-features-and-reusable-curation-infrastructure

> **Em linguagem simples:** Uma recusa verdadeira — de preferência sugerindo o que tentar em seguida — é um recurso de produto que empodera o planejador externo, e não uma falha; o maior aprendizado da Shopify é que o trabalho mais difícil não é modelagem de ML, mas construir infraestrutura reutilizável de curadoria que escale para todas as habilidades.

### Teoria Completa e Raciocínio

Sintetizando o projeto, a Shopify destaca quatro lições operacionais conquistadas na prática. Primeiro, datasets semente pequenos entregam muito acima do seu peso — qualidade vence volume, e 'lixo entra, lixo sai' bate mais forte quando juízes LLM amplificam vieses da semente. Segundo, exclusividade mútua na taxonomia é inegociável para velocidade de calibração, consistência de rótulos e estabilidade no fine-tuning. Terceiro, consenso unânime multi-juiz supera escores frouxos de confiança individual em pipelines iniciais enquanto os casos de borda ainda estão sendo mapeados, encaminhando impasses entre 4 modelos diretamente a humanos.

Quarto — e mais estratégico para design de produto — recusas são recursos de produto, não falhas. Quando uma habilidade de IA não consegue atender um pedido, uma resposta alucinada ou um resultado vazio enganoso é o pior desfecho possível. Em contraste, uma recusa verdadeira — idealmente acompanhada de uma sugestão útil do que tentar no lugar — entrega ao planejador externo do Sidekick um sinal concreto para rerrotear o pedido (ex.: para analytics), pedir esclarecimento ou guiar o lojista a um fluxo suportado. Como Shuang Xie resume com franqueza: 'Passamos muito tempo ensinando o modelo quando dizer sim. Deveríamos ter começado por quando dizer não.'

Olhando adiante, a Shopify trata o flywheel de segmentação não como um remendo pontual, mas como infraestrutura compartilhada de plataforma. O mesmo padrão vale sempre que o tráfego de produção falha estruturalmente em capturar os modos de falha que o time precisa corrigir. A Shopify está expandindo esse framework para outros modelos de habilidades do Sidekick e outros problemas de qualidade de dados.

Embora detalhes mudem por domínio — modelos de juízes, limiares e taxonomias mutuamente exclusivas diferentes — o esqueleto arquitetural permanece invariante: (1) semente humana pequena e de alta qualidade, (2) juízes calibrados contra essa semente, (3) porta de consenso unânime estrito e (4) ciclo fechado de feedback da produção de volta ao treino. A tese final reescreve a prioridade na engenharia de IA aplicada: a parte mais difícil não foi o ML, mas construir a infraestrutura ao redor do modelo bem o bastante para que ele continuasse melhorando continuamente.

### Princípio e Regra

- **Projete Recusas Primeiro e Padronize o Esqueleto de Curadoria Entre Habilidades:** Trate recusas estruturadas e úteis como requisito de produto do Dia 1 para toda habilidade de IA e empacote calibração por semente + consenso multi-juiz + ingestão de flywheel como infraestrutura reutilizável parametrizada por taxonomia e limiares de domínio. *(Toda habilidade especializada em um assistente baseado em planejador sofre de viés de sobrevivência de produção; padronizar o esqueleto de curadoria em 4 etapas evita que times reconstruam scripts frágeis de rerrotulagem para cada habilidade.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Quatro lições aprendidas explícitas: (1) Sementes pequenas entregam acima do peso (qualidade > volume; GIGO amplificado), (2) Exclusividade mútua na taxonomia é inegociável, (3) Consenso vence confiança em pipelines iniciais (impasses de 4 modelos vão para humanos), (4) Recusas são recursos de produto, não falhas (recusa verdadeira + sugestão permite ao planejador manter a conversa produtiva; 'Deveríamos ter começado por quando dizer não').
- Próximos passos: o flywheel é infraestrutura reutilizável, não correção pontual; sendo expandido para outras habilidades do Sidekick e outros problemas de qualidade de dados.
- Parâmetros por domínio variam (modelos, limiares, taxonomias), enquanto a forma invariante se mantém: semente pequena de alta qualidade -> juízes calibrados -> porta de consenso unânime -> loop de feedback de volta à produção.
- Tese final: 'A parte mais difícil deste projeto não foi o ML. Foi construir a infraestrutura ao redor do modelo bem o bastante para que o modelo continuasse melhorando. Esse é o trabalho real de um flywheel de dados.'

**O que inferimos para engenharia:**
- Definir um contrato compartilhado de resposta de recusa entre todas as habilidades (tipo estruturado de recusa da taxonomia + explicação humana + próxima ação sugerida) permite que o planejador externo implemente fluxos determinísticos de recuperação sem parsing frágil de texto.
- Padronizar pipelines de curadoria como jobs guiados por configuração (`skill_curation.yaml` definindo caminho da semente, schema da taxonomia, modelos juízes, regra de consenso e gate de FPR) transforma qualidade de dados de heroísmo em engenharia de plataforma repetível.

*A configuração reutilizável de curadoria multi-habilidades e o contrato estruturado de recusa abaixo são criações originais ilustrando como parametrizar o flywheel invariante em 4 etapas da Shopify entre múltiplas habilidades.*

### Exemplo Prático (Exemplo Criado para Ensino): Configuração Parametrizada de Pipeline Multi-Habilidades e Contrato de Recusa para o Planejador

- **Cenário:** Após o sucesso em segmentação de clientes, seu time de plataforma integra as habilidades de analytics e campanhas de e-mail ao mesmo flywheel automatizado sem duplicar código de pipeline.
- **Implementação:** Mantenha o motor de curadoria em 4 etapas genérico e injete configurações declarativas por habilidade (URI da semente, taxonomia mutuamente exclusiva, comitê de juízes, limiar de consenso) junto com um payload tipado de recusa indicando ao planejador externo como recuperar.

```text
# skill_curation.yaml (Domain-Parameterized Flywheel Config)
skill: analytics_query_gen
seed_dataset: s3://curation-seeds/analytics/v1_gold_1200.jsonl
taxonomy_mutually_exclusive:
  - solvable_with_more_context   # Planner fetches missing store/date context
  - missing_capability           # Metric not tracked in Shopify analytics schema
  - wrong_skill                  # Route to segmentation or email skill
  - ambiguous                    # Ask merchant clarifying question
judges: [frontier-a, frontier-b, frontier-c, frontier-d]
consensus_policy: unanimous_verdict_and_reasoning
gates: { min_judge_kappa: 0.75, max_refusal_fpr: 0.05 }

# Structured Refusal Contract returned to Outer Planner:
# {"status":"refusal","category":"missing_capability",
#  "reason":"Customer occupation is not stored.",
#  "suggested_alternative":"Segment by customer tags or purchase history instead."}
```

- **Resultado:** Novas habilidades adotam curadoria ciente de recusas em dias em vez de meses, enquanto o planejador externo transforma cada recusa verdadeira em um próximo turno produtivo.

### Como Aplicar Passo a Passo

1. Escreva especificações de recusa e sugestões de alternativa na especificação de produto ANTES de fazer fine-tuning do primeiro checkpoint ('comece por quando dizer não').
2. Defina um contrato estruturado uniforme de recusa entre modelos de habilidades e o planejador externo (categoria, explicação clara para o usuário, alternativa sugerida).
3. Extraia o esqueleto de curadoria em 4 etapas (carregador de semente, calibrador few-shot, porta de consenso unânime multi-juiz, fila humana de divergências) para um serviço compartilhado de plataforma.
4. Integre cada nova habilidade via configuração declarativa de domínio (taxonomia própria, dataset semente, painel de juízes e gates de promoção por FPR/kappa).

- **Onde usar:** Assistentes de IA multi-habilidades, plataformas agênticas e times de ML corporativos operando múltiplos modelos ajustados que compartilham pontos cegos recorrentes de qualidade de dados.
- **Quando evitar:** Protótipos pontuais de propósito único em que construir uma plataforma generalizada antes de validar o fit de produto seria superengenharia prematura.
- **Verificação:** Verifique se integrar uma segunda habilidade exige apenas nova configuração de domínio + semente humana (zero reescrita do núcleo do pipeline) e se o planejador externo trata limpamente cada categoria de recusa em testes ponta a ponta.

### Trade-Offs

- **Construir infraestrutura compartilhada de curadoria cedo vs. scripts customizados por habilidade?** Valide a forma em 4 etapas primeiro em uma habilidade de alto impacto (como a Shopify fez com segmentação), depois extraia a infraestrutura compartilhada assim que o padrão comprovar ganho — evitando tanto abstração prematura quanto fragmentação por habilidade.
- **Recusa seca ('Não posso fazer isso') vs. recusa acionável com sugestão de alternativa?** Recusas acionáveis exigem diretrizes de anotação um pouco mais ricas e coordenação com o planejador, mas evitam becos sem saída na conversa e convertem pedidos não suportados em fluxos adjacentes bem-sucedidos.

### Erros Comuns e Anti-Padrões

- Tratar treinamento de recusas como remendo tardio pós-lançamento depois que usuários já perderam a confiança por alucinações silenciosas de resultado vazio.
- Investir demais em ajustes de arquitetura de modelo enquanto logs de produção permanecem desconectados do retreino em dashboards estáticos.

### Conexões no Cérebro

- **[updates] ai-engineering** (rag-and-agents): Demonstra como recusas estruturadas de habilidades (habilidade errada, falta de contexto, capacidade ausente, ambiguidade) atuam como sinais essenciais de controle em sistemas agênticos de duas camadas (planejador + habilidades).
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma o Cap. 4 de PRAG ('Programas Mortos Não Mentem'): falhar de forma honesta e explícita cedo é muito mais seguro do que emitir resultados corrompidos com cara de válidos.

---

## Diagramas e Modelos Visuais

### Figures 3 & 4 (Combined & Inspected) — Porta de Consenso Unânime de 4 Juízes e Pipeline de Anotação em 3 Etapas

- **O que mostra:** Como um pedido do lojista + contexto é avaliado de forma independente pelos Frontier LLMs A, B, C e D (calibrados via few-shot na semente Toloka), filtrado por consenso unânime estrito 4/4 em veredito e justificativa, e roteado pelo pipeline sequencial em 3 portas (Ambíguo? -> Solucionável? -> Correto?) para manter, substituir, pedir esclarecimento ou recusar (Opt Out).
- **Como ler:** Leia de cima para baixo: primeiro a semente Toloka calibra os 4 juízes independentemente; em seguida, qualquer voto dividido ou divergência de justificativa sai à direita (descartado / revisão humana); apenas julgamentos unânimes 4/4 descem pelas 3 portas sequenciais até uma das quatro ações terminais do dataset.
- **Insight central:** Separar ambiguidade antes de solucionabilidade, e condicionar toda edição automática de rótulo ao consenso unânime 4/4 em veredito+justificativa, mantém a precisão alta e impede que rótulos conflitantes poluam o fine-tuning.

```text
        [ Toloka Gold Seed: ~600 Standard + 602 Refusals ]
                         | (few-shot calibration)
                         v
            [ Merchant Request + Context ]
                         |
         +---------------+---------------+---------------+
         v               v               v               v
   [Frontier A]    [Frontier B]    [Frontier C]    [Frontier D]
         +---------------+---------------+---------------+
                         |
                         v
        /================================================\
        |  4/4 UNANIMOUS VERDICT + CONSISTENT REASONING? |
        \================================================/
                | NO                              | YES
                v                                 v
     [ DROP / ESCALATE TO HUMAN ]           < Ambiguous? >
     (Precision > Recall)                  / YES        \ NO
                                          v              v
                               [Ask for clarification]  < Solvable? >
                                                       / NO       \ YES
                                                      v            v
                                                  [Opt Out]   < Correct? >
                                                  (Refusal)   / YES     \ NO
                                                             v           v
                                                    [Original Label] [Annotated Data]
```

### Figures 5 & 8 (Combined & Inspected) — Flywheel Fechado de Produção e Benchmarks Inspecionados dos Juízes vs. Verdade-Base

- **O que mostra:** A parte superior mostra o flywheel contínuo de deploy para curadoria (deploy -> tráfego real e novos casos de borda -> curadoria por consenso de 4 juízes -> corpus mais limpo -> retreino). A parte inferior reproduz os valores exatos inspecionados na Figura 8 para os Frontier LLMs A, B, C e D em Acurácia Geral, Precisão de Consultas Padrão e Precisão de Recusas (todos com kappa de Cohen > 0,75).
- **Como ler:** Siga o loop no sentido horário para ver como cada deploy financia um corpus maior e mais limpo; depois compare na tabela inferior os pontos fortes de cada juiz (A/B maiores em Precisão de Recusa com 94,3%–95,6%; C/D mais fortes em Precisão Padrão com 88,5%–89,4%).
- **Insight central:** Juízes de fronteira heterogêneos exibem forças complementares de precisão entre consultas padrão e recusas — explicando por que o consenso unânime de 4 modelos supera qualquer juiz isolado e eleva a aprovação controlada de 0,762 para 0,798.

```text
                   +-------------------------------+
      +----------->|  1. Deploy Fine-Tuned Skill   |-----------+
      |            |  (0.619 -> 0.798 | 4.6% FPR)  |           |
      |            +-------------------------------+           v
+-----+-------------------------+              +-------------------------------+
| 4. Bigger, Cleaner Corpus     |              | 2. Sample Production Traffic  |
|    -> Next Fine-Tuning Cycle  |              | (new phrasings & edge cases)  |
+-------------------------------+              +---------------+---------------+
      ^                                                        |
      |            +-------------------------------+           |
      +------------| 3. 4-Judge Unanimous Curation |<----------+
                   | (accept 4/4 | drop splits)    |
                   +-------------------------------+

FIGURE 8 — INSPECTED JUDGE PERFORMANCE VS. TOLOKA GROUND TRUTH (All kappa > 0.75):
Model          | Overall Acc | Standard Query Prec | Refusal Query Prec
---------------+-------------+---------------------+-------------------
Frontier LLM A |    88.5%    |        84.0%        |       94.3%
Frontier LLM B |    89.6%    |        84.9%        |       95.6%
Frontier LLM C |    88.4%    |        89.4%        |       87.5%
Frontier LLM D |    90.4%    |        88.5%        |       92.4%
```

## Treino Só em Produção vs. Mesclagem Ingênua vs. Flywheel com Consenso de 4 Juízes

| Dimensão | SFT Só com Produção | Mesclagem Ingênua (Prod + Toloka) | Flywheel com Consenso de 4 Juízes (Shopify) |
| --- | --- | --- | --- |
| Cobertura de recusas | 0% (viés de sobrevivência só de sucessos) | ~602 recusas diluídas em dezenas de milhares de logs | Cobertura contínua de recusas e esclarecimentos em todo o corpus |
| Conflitos de rótulo entre fontes | Ocultos (pedidos impossíveis logados como válidos) | Severos: consultas idênticas recebem rótulos opostos | Resolvidos via consenso unânime 4/4 calibrado por few-shot |
| Estabilidade de treino e geração | Estável em casos comuns; alucina consultas vazias | Estabilidade degradada e pior qualidade de geração | Treino estabilizado e maior acurácia de predição de tokens |
| Escore de avaliação de segmentação | 0,619 (baseline sem recusas) | 0,762 (mesmo ponto de partida ciente de recusas) | 0,798 (+28,9% vs. prod; +0,036 vs. ingênua); 86,3% acur. recusa / 4,6% FPR |
| Tratamento de casos ambíguos | Improvisa mal com resultados vazios silenciosos | Gradientes contraditórios sem escalonamento | Divergências descartadas e escaladas a humanos; 4 categorias disjuntas |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#dataset-engineering** (2026-06-15): Atualiza o Cap. 8 de AIE com evidência de produção de 2026 mostrando por que logs só de sucesso cegam habilidades ajustadas para recusas, por que mesclagem ingênua (~1.202 rótulos humanos em dezenas de milhares de logs) desestabiliza o treino por colisões de rótulos e como semente pequena + curadoria por consenso de 4 juízes eleva a aprovação controlada de 0,762 para 0,798.
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-06-15): Confirma a orientação do Cap. 3 de AIE sobre calibrar juízes de IA contra verdade-base humana: calibração few-shot com semente atingiu 88,4%–90,4% de acurácia e kappa de Cohen > 0,75 em quatro LLMs de fronteira, enquanto consenso unânime em veredito+justificativa superou escores de confiança isolados.
- **[UPDATES] ai-engineering#ai-architecture-user-feedback** (2026-06-15): Estende o Cap. 10 de AIE sobre flywheels de feedback ao demonstrar como interações reais de lojistas — incluindo formulações parciais e pedidos impossíveis inéditos — saem de dashboards passivos para um pipeline de retreino filtrado por consenso onde recusas empoderam o planejador externo.
- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-06-15): Adiciona uma nuance crucial de UX de IA ao princípio de Ousterhout: engolir silenciosamente um pedido impossível em uma resposta vazia sintaticamente válida ('0 clientes encontrados') engana usuários, tornando recusas explícitas e categorizadas um recurso de produto de primeira classe, e não um erro a esconder.
