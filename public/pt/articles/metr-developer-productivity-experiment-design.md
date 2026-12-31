# ART-49 · Estamos Mudando o Design do Nosso Experimento de Produtividade de Desenvolvedores

> Por que a adoção em massa de IA agêntica quebrou o ensaio controlado randomizado por tarefa da METR via viés de seleção em duas camadas, multitarefa assíncrona e evasão — e o portfólio de seis métodos que o substitui.

- **Autor / Organização:** Joel Becker, Nate Rush, Tom Cunningham, David Rein, and Khalid Mahamud · METR
- **Publicado em:** 2026-02-24
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://metr.org/blog/2026-02-24-uplift-update/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/metr-developer-productivity-experiment-design
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 13/15 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Medir o impacto real de produtividade de ferramentas de código com IA usando ensaios controlados randomizados (RCTs) por tarefa deixa de funcionar quando agentes se integram profundamente ao fluxo diário: desenvolvedores se recusam a trabalhar sem IA, censuram tarefas de alto ganho antes da randomização, abandonam tarefas sem IA, mudam a qualidade da entrega e fazem multitarefa assíncrona enquanto aguardam agentes — enviesando silenciosamente para baixo as estimativas de ganho de velocidade.
- **Público-alvo:** Líderes de engenharia, times de experiência do desenvolvedor (DX) e produtividade, pesquisadores de avaliação de IA e engenheiros staff projetando experimentos internos de adoção de IA ou interpretando estudos publicados sobre ganhos de produtividade.
- **Argumento central:** Embora o RCT de acompanhamento da METR (agosto de 2025 a fevereiro de 2026) inverta a direção da desaceleração do início de 2025 (+19%) para ganhos brutos modestos (-18% em participantes recorrentes, -4% em novos participantes), a escalada de recusas de desenvolvedores, a censura pré-randomização de 30%–50% das tarefas, o corte de remuneração de US$ 150/h para US$ 50/h e os fluxos assíncronos multiagente tornam os números brutos apenas um limite inferior enviesado para baixo — exigindo a migração de um único RCT com tarefas autoescolhidas para um portfólio multimétodo combinando RCTs intensivos de alta adesão, tarefas fixas, telemetria observacional, pesquisas estruturadas de uso do tempo, evals de tarefas e experimentos no nível do desenvolvedor.
- **Progressão:** O relatório contrasta o benchmark de desaceleração do início de 2025 com os resultados brutos do estudo de acompanhamento de fim de 2025/início de 2026 (incluindo o gráfico temporal), diagnostica dois vieses graves de seleção (recusa de desenvolvedores e censura de 30%–50% das tarefas) junto a quatro fatores de confusão secundários (substituição de tarefas, divergência de qualidade, evasão diferencial e medição de tempo com agentes assíncronos), fundamenta essas falhas em depoimentos literais de desenvolvedores e apresenta seis frentes redesenhadas de medição mais os detalhes completos da coorte.

### Como Explicar para Humanos

Imagine tentar medir o quanto ir de Uber é mais rápido do que andar a pé pagando voluntários para jogar uma moeda antes de cada trajeto — cara vai de Uber, coroa vai a pé. Quando as pessoas se acostumam ao Uber, quem mais usa abandona o estudo e quem fica passa a esconder viagens de 20 km até o aeroporto porque ir a pé seria tortura, deixando na moeda só idas de dois quarteirões. Seu cronômetro continuará marcando tempos corretos, mas vai subestimar drasticamente o ganho real do Uber.

### Como Operacionalizar em LLMs

Use este artigo como protocolo de auditoria de validade experimental sempre que projetar ou interpretar estudos de produtividade com IA: nunca leia ganhos brutos de RCTs por tarefa ao pé da letra sem auditar taxas de recusa no recrutamento, censura pré-randomização de tarefas, mudanças de incentivo, evasão diferencial por braço, substituição do tipo de tarefa, variações de qualidade (testes/docs) e contabilidade de tempo em agentes assíncronos concorrentes; triangule com RCTs de tarefa fixa, experimentos intensivos curtos de alta adesão, telemetria observacional (commits/transcrições), pesquisas estruturadas de uso do tempo e evals de tarefas autônomas.

## Princípios Centrais

- **Alta Utilidade da Ferramenta Quebra RCTs Voluntários Autoescolhidos:** Quando uma ferramenta entrega ganhos percebidos de 10× em tarefas específicas, deixar voluntários recusarem participação ou filtrarem tarefas submetidas remove sistematicamente o trabalho de maior ganho da amostra, empurrando o ganho medido para perto de zero.
- **Tempo de Relógio Quebra sob Agentes Assíncronos Concorrentes:** Quando engenheiros rodam vários agentes em paralelo ou mudam para tarefas não relacionadas enquanto aguardam um agente, a duração bruta da tarefa deixa de medir esforço humano real ou vazão líquida.
- **Triangule Produtividade com Instrumentos Complementares:** Nenhum desenho único de medição sobrevive intacto à rápida adoção de IA; combine RCTs intensivos de alta adesão, tarefas fixas, telemetria observacional de commits/transcrições, estudos de uso do tempo e evals de tarefas autônomas.
- **A Metodologia de Medição Tem Prazo de Validade por Capacidade:** Conforme as capacidades de IA e as expectativas dos desenvolvedores evoluem de assistentes do início de 2025 para agentes de fim de 2025/2026, desenhos experimentais válidos seis meses antes podem virar proxies não confiáveis sem alarme.

---

## 1. De +19% de Desaceleração a Ganho Não Confiável: Por Que os Números Brutos São Apenas um Limite Inferior

- **Seção original:** Introduction, uplift_timeline.png & Details of the productivity study
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-developer-productivity-experiment-design#rct-results-and-selection-reversal

> **Em linguagem simples:** O RCT de acompanhamento da METR (ago/2025–fev/2026) virou de +19% de desaceleração no início de 2025 para estimativas pontuais de -18% (desenvolvedores recorrentes) e -4% (novos desenvolvedores) — mas a METR se recusa a vendê-los como o ganho real porque vieses de seleção generalizados e intervalos de confiança amplos tornam esses dados uma evidência fraca e enviesada para baixo.

### Teoria Completa e Raciocínio

Em seu artigo anterior de referência (com dados coletados de fevereiro a junho de 2025 com 16 desenvolvedores open-source experientes completando 246 tarefas a US$ 150/hora), a METR constatou que permitir ferramentas de IA fez as tarefas levarem 19% mais tempo (resumido como ~20% de desaceleração), com intervalo de confiança entre +2% e +39%. Para acompanhar como modelos mais fortes e fluxos agênticos alteraram esse efeito ao longo do tempo, a METR iniciou um RCT de acompanhamento maior em agosto de 2025, estendendo-se até fevereiro de 2026.

O estudo de acompanhamento escalou para 57 contribuidores open-source experientes (mediana de 10 anos de experiência) distribuídos em 143 repositórios e mais de 800 tarefas (exatamente 827 tarefas no gráfico temporal), pagos a US$ 50/hora para atuar em seus próprios projetos sob a mesma randomização 50/50 por tarefa entre os braços 'IA permitida' e 'IA proibida'. A coorte reuniu dois grupos distintos: 10 participantes recorrentes do estudo original (137 tarefas) e 47 novos desenvolvedores (690 tarefas) recrutados de um conjunto mais diverso de repositórios — incluindo bases menores, mais greenfield e menos maduras.

No papel, as estimativas pontuais brutas inverteram o sinal de desaceleração para ganho de velocidade: os participantes recorrentes apresentaram estimativa de -18% no tempo de conclusão (intervalo de confiança de -38% a +9%), enquanto os novos participantes apresentaram -4% (intervalo de confiança de -15% a +9%). Ambos os intervalos ainda cruzam 0% e, mais importante, entrevistas e pesquisas com participantes levaram a METR a concluir que o novo conjunto de dados fornece um sinal não confiável do efeito real de produtividade.

Três distorções estruturais comprometem as estimativas brutas: um salto de desenvolvedores recusando participar por não quererem trabalhar sem IA, efeitos de seleção agravados pela queda da remuneração de US$ 150/hora para US$ 50/hora e medições não confiáveis de tempo entre desenvolvedores que usam vários agentes de IA em paralelo. Com base nas conversas com participantes, a METR avalia que desenvolvedores no início de 2026 provavelmente têm mais ganho de velocidade do que no início de 2025 e que o ganho real entre pessoas e tarefas excluídas pode ser bem maior — mas alerta explicitamente contra adotar autoavaliações de ganho muito alto, já que o estudo anterior demonstrou que estimativas autorreportadas costumam ser bastante imprecisas.

### Princípio e Regra

- **Trate Estimativas de RCTs Enviesados como Limites Direcionais, Nunca Verdades Pontuais:** Sempre que viés de seleção e intervalos de confiança amplos contaminarem um experimento, publique a direção do viés e trate os números brutos como limite inferior ou superior em vez de citar a estimativa pontual como fato consolidado. *(Divulgar uma manchete limpa de '-18%' ou '-4%' sem expor coortes ausentes, mudanças de incentivo e intervalos de confiança sobrepostos induz líderes de engenharia a decisões ruins de ferramentas e planejamento.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O estudo do início de 2025 (fev–jun/2025; gráfico: 246 tarefas, 16 devs; US$ 150/h) encontrou que a IA fez tarefas levarem +19% mais tempo (IC +2% a +39%; resumido na abertura como desaceleração de 20%).
- O estudo de acompanhamento (ago/2025–fev/2026; US$ 50/h) reúne 57 devs OSS experientes (mediana de 10 anos de experiência) em 143 repos e mais de 800 tarefas: 10 devs recorrentes (gráfico: 137 tarefas) em -18% (IC -38% a +9%) e 47 novos devs (gráfico: 690 tarefas) de repos menores, mais greenfield e menos maduros em -4% (IC -15% a +9%).
- Três razões principais de baixa confiabilidade destacadas logo na abertura: (1) desenvolvedores recusando participar para não trabalhar sem IA, (2) efeitos de seleção pela queda de US$ 150/h para US$ 50/h e (3) medições de tempo não confiáveis para desenvolvedores rodando vários agentes de IA simultaneamente.
- O ganho real pode ser muito maior entre devs e tarefas excluídos, mas autoavaliações de ganho muito alto seguem pouco confiáveis conforme o estudo anterior; os conjuntos de dados completos de ambos os estudos estão disponíveis publicamente.

**O que inferimos para engenharia:**
- A diferença de 14 pontos percentuais entre participantes recorrentes (-18%) e novos participantes (-4%) — mesmo com os novos atuando em repositórios menores e mais greenfield — mostra o quanto composição da coorte, curva de aprendizado e maturidade do repositório podem confundir comparações entre ondas.
- A decisão da METR de pausar e invalidar publicamente sua própria metodologia antes de cravar manchetes é um exemplo de rigor científico raramente praticado por times internos de DX ao medir ROI de IA.

*O cartão de validade experimental abaixo é um template original demonstrando como times de engenharia devem reportar estimativas de ganho em RCTs junto aos limites de viés em vez de percentuais isolados.*

### Exemplo Prático (Exemplo Criado para Ensino): Cartão de Relatório com Limites de Viés para um Piloto Interno de IA em Código

- **Cenário:** Uma organização de engenharia roda um RCT voluntário de 6 semanas com ferramentas de IA e observa -9% no tempo de ciclo bruto (IC -21% a +5%) após um quarto dos engenheiros sêniores recusar o braço controle sem IA.
- **Implementação:** Publique um cabeçalho estruturado de validade acima da estimativa pontual listando composição da coorte, taxa de recusa, cruzamento de zero no IC, mudanças de incentivo e direção explícita do viés para que executivos não tratem -9% como ROI exato.

```text
EXPERIMENT VALIDITY HEADER (INTERNAL AI TRIAL Q1)
-------------------------------------------------
Raw Point Estimate   : -9% task time (95% CI: -21% to +5% -> crosses 0%)
Cohort Split         : Repeat power-users (n=12) vs New adopters (n=38)
Control Opt-Out Rate : 26% declined control arm (heavy AI users over-represented)
Task Censoring Audit : 38% admitted withholding 'AI-obvious' boilerplate tickets
Bias Direction       : DOWNWARD (raw -9% is a conservative lower bound on speedup)
Executive Decision   : DO NOT extrapolate exact ROI; launch fixed-task + telemetry track
```

- **Resultado:** A liderança evita tanto subinvestimento por falso negativo (confundir -9% censurado com impacto fraco) quanto hype por falso positivo (confiar em autoavaliações sem calibração).

### Como Aplicar Passo a Passo

1. Reporte intervalos de confiança, contagem de tarefas, contagem de desenvolvedores e divisões de coorte (recorrentes vs. novos, repos maduros vs. greenfield) junto a todo percentual de produtividade.
2. Mantenha incentivos e critérios de recrutamento constantes entre ondas longitudinais; se a remuneração ou regras mudarem (ex.: US$ 150/h para US$ 50/h), sinalize a quebra de onda explicitamente.
3. Audite motivos de recusa e respostas de pesquisas pós-estudo antes de afirmar magnitude causal, rotulando a direção esperada do viés (limite inferior vs. superior).
4. Nunca substitua uma estimativa enviesada de RCT por autoavaliações brutas de desenvolvedores sem calibração comportamental independente.

- **Onde usar:** Publicação ou revisão de estudos longitudinais de produtividade com IA, rollouts internos de DX e relatórios de ROI de fornecedores.
- **Quando evitar:** Não trate intervalos de confiança amplos que cruzam zero ou ondas de estudo não comparáveis como prova estatisticamente decisiva de desaceleração ou de grande aceleração.
- **Verificação:** Confirme que todo relatório interno ou externo de produtividade declara explicitamente tamanhos amostrais (devs + tarefas), IC de 95%, taxa de recusa/adesão e se os vieses empurram a estimativa para cima ou para baixo.

### Trade-Offs

- **Reduzir remuneração por hora (US$ 50/h vs. US$ 150/h) para ampliar a amostra vs. pagar taxas maiores por adesão estrita?** Cortar o valor por hora triplicou o número de desenvolvedores (16 para 57 devs, 246 para 827 tarefas), reduzindo variância amostral, mas enfraqueceu o incentivo de adesão e ampliou o viés de seleção — provando que uma amostra maior e enviesada pode informar menos que uma menor de alta adesão.
- **Publicar dados ruidosos de acompanhamento com ressalvas vs. esperar silenciosamente por um experimento redesenhado?** Publicar os números brutos, os datasets e o diagnóstico exato de falha impede que a comunidade trate o +19% do início de 2025 como verdade eterna, enquanto alerta de forma transparente contra superinterpretar o -18%/-4% do acompanhamento.

### Erros Comuns e Anti-Padrões

- Citar o +19% do início de 2025 ou o -18%/-4% do fim de 2025 fora de contexto como verdade definitiva de 2026, ignorando o viés de seleção e os intervalos de confiança que cruzam zero.
- Assumir que ampliar um experimento de 246 para mais de 800 tarefas produz automaticamente uma estimativa causal mais confiável quando os filtros de recrutamento e submissão mudam sistematicamente.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Atualiza o Cap. 3 de AIE mostrando como avaliações longitudinais de IA no mundo real podem se invalidar em poucos meses conforme a adoção muda a adesão dos participantes.
- **[extends] booking-experiment-interference-randomization** (sutva-interference-reframing): Faz paralelo com os achados de experimentação da Booking.com: a matemática limpa da randomização colapsa sempre que ciclos comportamentais violam independência ou adesão uniforme.

---

## 2. Viés de Seleção em Duas Camadas: Recusa de Desenvolvedores e Censura de 30%–50% das Tarefas

- **Seção original:** Wider adoption of AI has made it more difficult to measure task-level productivity & Selected developer quotes
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-developer-productivity-experiment-design#two-layer-selection-bias

> **Em linguagem simples:** Com ferramentas agênticas como Claude Code e Codex se popularizando em 2025, o sorteio por tarefa da METR quebrou em duas barreiras antes mesmo da randomização acontecer: usuários intensivos recusaram entrar no estudo, e 30%–50% dos participantes inscritos deixaram de enviar issues de maior ganho para não correr o risco de encarar 20 horas de trabalho manual.

### Teoria Completa e Raciocínio

O protocolo de RCT por tarefa da METR exigia que desenvolvedores open-source pré-especificassem cada issue antes de começar, submetessem a descrição para sorteio 50/50 entre 'IA permitida' e 'IA proibida' e registrassem o tempo de conclusão. Esse desenho funcionou bem no início de 2025, quando ferramentas de IA eram assistentes opcionais com ganho percebido modesto. Ao longo de 2025, porém, a rápida adoção de ferramentas agênticas — especificamente Claude Code e Codex — elevou drasticamente a expectativa de ganho dos desenvolvedores, rompendo as duas portas de entrada da amostra.

A Camada 1 é o viés de seleção no recrutamento e retenção de desenvolvedores: uma parcela crescente de desenvolvedores experientes simplesmente se recusou a fazer 50% do trabalho sem IA, mesmo recebendo US$ 50/hora para atuar em tarefas escolhidas por eles. Um desenvolvedor do estudo original do início de 2025 resumiu o dilema ao ser convidado novamente: "Estou dividido. Gostaria de ajudar a gerar dados atualizados sobre essa questão, mas também gosto muito de usar IA!" ("I'm torn..."). Com isso, o estudo perde sistematicamente os adotantes mais ativos e otimistas — justamente o subgrupo de maior interesse. Embora a queda de pagamento de US$ 150/h para US$ 50/h também tenha contribuído, entrevistas e pesquisas indicam que a maior expectativa de ganho com IA foi o motor principal.

A Camada 2 é a censura pré-randomização de tarefas entre os desenvolvedores que aceitaram participar: nas pesquisas, 30% a 50% dos participantes admitiram deixar de submeter certas tarefas por não quererem correr o risco de cair na condição 'IA proibida'. Um participante do novo estudo relatou sem rodeios: "Percebi que estou na verdade enviando uma amostra fortemente enviesada das issues... evito issues em que a IA termina em apenas 2 horas, mas eu teria que gastar 20 horas. Seria doloroso demais se a tarefa fosse sorteada como IA proibida." Outro comparou trabalhar sem IA a perder o transporte moderno: "minha cabeça vai explodir se eu tentar fazer demais do jeito antigo, porque é como tentar atravessar a cidade andando quando de repente eu já estava acostumado a pegar um Uber."

Juntos, esses dois filtros criam uma armadilha autorreforçadora de não estacionariedade. Mesmo que a seleção afete hoje uma minoria das pessoas e tarefas (limitando parcialmente o grau do viés no momento), ela amputa seletivamente a cauda direita da produtividade com IA — justamente as issues de 10× e os fluxos de usuários avançados. Pior: conforme as capacidades dos modelos e as expectativas dos desenvolvedores continuam crescendo, a recusa e a censura de tarefas ficarão ainda mais dramáticas, corroendo progressivamente a validade de RCTs voluntários com tarefas autoescolhidas.

### Princípio e Regra

- **Elimine a Filtragem de Tarefas Antes da Randomização:** Nunca permita que participantes escolham a dedo quais itens entram na fila de randomização quando um braço do experimento parece muito mais penoso que o outro; congele o backlog inteiro ou atribua tarefas externamente antes de sortear. *(A randomização só garante estimativas causais não enviesadas sobre o conjunto que de fato entra no sorteio; se participantes removem antes as issues de ganho 10×, o sorteio mede apenas a fatia residual de baixo ganho.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O estudo de acompanhamento começou em agosto (2025) com 10 devs recorrentes + 47 novos devs pagos a US$ 50/h; tarefas pré-especificadas e randomizadas entre 'IA permitida' e 'IA proibida'.
- Ao longo de 2025, devs open-source adotaram crescentemente ferramentas agênticas como Claude Code e Codex.
- Viés primário 1: recrutamento e retenção pioraram pois devs recusaram fazer 50% do trabalho sem IA mesmo a US$ 50/h em tarefas próprias; ausentes os adotantes mais otimistas e ativos. Corte de US$ 150/h para US$ 50/h contribuiu, mas a expectativa de ganho com IA foi a causa principal segundo entrevistas e pesquisas.
- Viés primário 2: 30% a 50% dos desenvolvedores pesquisados optaram por não submeter algumas tarefas para não fazê-las sem IA, omitindo sistematicamente tarefas de alto ganho.
- Três citações literais incluídas: dev do estudo inicial ('I'm torn...'), novo dev evitando issues de 2h com IA vs. 20h manual, e novo dev comparando trabalho sem IA a cruzar a cidade a pé depois de acostumar com Uber.

**O que inferimos para engenharia:**
- A censura pré-randomização gera um paradoxo irônico na avaliação de IA: quanto melhores as ferramentas ficam, mais difícil se torna manter intacto um grupo controle voluntário sem IA — fazendo RCTs ingênuos parecerem *menos* impressionantes justamente quando a utilidade real dispara.
- Pilotos internos em empresas podem detectar censura de tarefas quantitativamente comparando a proporção de tickets submetidos à randomização de cada participante contra o total de PRs mergeados na mesma janela.

*A verificação de congelamento de backlog abaixo é um padrão original de auditoria mostrando como detectar e barrar escolha seletiva pré-randomização em pilotos internos de engenharia.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria de Cobertura de Backlog para Detectar Censura Pré-Randomização

- **Cenário:** Um time de plataforma roda um experimento interno de IA por tarefa com 40 engenheiros e quer verificar se participantes estão desviando migrações repetitivas de alto ganho para fora da fila de randomização.
- **Implementação:** Cruze todos os PRs mergeados pelos engenheiros inscritos na janela do estudo contra o registro de tarefas randomizadas, sinalizando qualquer coorte com cobertura abaixo de 85% ou distribuição distorcida de tamanho entre PRs submetidos e não submetidos.

```text
# Audit pre-randomization censoring across enrolled engineers
for dev in enrolled_devs:
    merged_prs = fetch_merged_prs(dev, window=study_dates)
    submitted  = [pr for pr in merged_prs if pr.id in randomized_ledger]
    coverage   = len(submitted) / max(len(merged_prs), 1)
    unsub_ai_tags = count_boilerplate_or_migration_prs(set(merged_prs) - set(submitted))
    if coverage < 0.85:
        flag_censoring_risk(dev, coverage=coverage, omitted_high_uplift=unsub_ai_tags)
# Gate: if >15% of enrolled devs have coverage < 0.85, switch to frozen-sprint or fixed-task RCT
```

- **Resultado:** Expõe censura oculta de tarefas numericamente na Semana 1, em vez de descobrir só em pesquisas finais depois de coletar 800 tarefas.

### Como Aplicar Passo a Passo

1. Meça tanto a taxa de recusa no recrutamento (convidados vs. inscritos, segmentados por intensidade prévia de uso de IA) quanto a cobertura pré-randomização de tarefas (submetidas vs. total de PRs concluídos).
2. Congele o backlog da sprint ou a fila de issues *antes* da randomização para que participantes não consigam reter seletivamente tarefas de 2h vs. 20h.
3. Inclua uma pesquisa anônima no meio do estudo perguntando explicitamente qual parcela das tarefas os participantes deixaram de submeter para evitar o braço sem IA.
4. Se a censura passar de ~15%–20% ou usuários intensivos de IA recusarem desproporcionalmente, pare de interpretar o RCT voluntário como estimativa limpa e pivote para tarefa fixa ou desenho observacional.

- **Onde usar:** Qualquer estudo randomizado de ferramentas de desenvolvimento em que o tratamento é fortemente preferido por profissionais experientes (agentes de código com IA, IDEs modernas, geradores automáticos de testes).
- **Quando evitar:** Ferramentas iniciais ou de baixa adoção nas quais os desenvolvedores são genuinamente indiferentes entre tratamento e controle e não existe dor psicológica de troca.
- **Verificação:** Verifique se os participantes inscritos refletem a distribuição prévia de uso de IA da população-alvo e se >=85% das suas tarefas reais na janela do experimento entraram na fila de randomização.

### Trade-Offs

- **Deixar desenvolvedores escolherem issues próprias do repositório vs. impor randomização do backlog inteiro?** Tarefas autoescolhidas maximizam realismo ecológico e autonomia do participante, mas abrem uma brecha enorme para censura de 30%–50% pré-randomização assim que a IA cria diferenças dramáticas por tarefa (ex.: 2h vs. 20h).
- **Randomizar 50/50 IA permitida vs. proibida vs. randomização assimétrica (ex.: 80/20 IA permitida)?** A divisão 50/50 maximiza poder estatístico por tarefa, mas maximiza a recusa quando trabalhar sem IA parece andar a pé em vez de ir de Uber; divisões assimétricas reduzem a dor da recusa ao custo de exigir mais tarefas totais para a mesma precisão.

### Erros Comuns e Anti-Padrões

- Presumir que 'participantes escolheram as tarefas antes de saber o resultado da moeda' garante viés zero — eles ainda filtram tarefas de alta alavancagem com IA *antes* da moeda para fugir do risco de 50% de trabalho manual penoso.
- Ignorar taxas de recusa no recrutamento e analisar apenas os voluntários complacentes, apagando sistematicamente os adotantes mais ativos de IA dos resultados.

### Conexões no Cérebro

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirma a ênfase do Cap. 10 de AIE sobre viés de seleção e amostragem em feedback comportamental humano: usuários que aderem ou submetem dados seletivamente distorcem a distribuição real.
- **[extends] pragmatic-programmer** (pragmatic-projects): Estende a orientação do Cap. 9 de PRAG sobre times pragmáticos e medição realista ao mostrar por que hábitos reais de fluxo de trabalho resistem a restrições artificiais de grupo controle.

---

## 3. Quatro Fatores de Confusão Secundários: Substituição de Tarefas, Qualidade, Evasão e Multitarefa Assíncrona

- **Seção original:** Wider adoption of AI has made it more difficult to measure task-level productivity (Secondary Problems)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-developer-productivity-experiment-design#secondary-confounders-and-measurement-drift

> **Em linguagem simples:** Mesmo que nenhum desenvolvedor recusasse participar ou censurasse tarefas, medir o simples 'tempo para concluir uma tarefa' ainda se afasta da produtividade real por quatro motivos: agentes mudam *quais* tarefas as pessoas tentam, mudam *a qualidade* da entrega (código, testes, docs), provocam abandono no braço sem IA e permitem trabalhar em outras tarefas enquanto o agente roda em segundo plano.

### Teoria Completa e Raciocínio

Além dos dois vieses principais de seleção, a METR documentou quatro problemas metodológicos secundários que — embora julgados individualmente menores em magnitude — se somam para tornar a estimativa central de diferença de tempo um proxy fraco para o impacto real de produtividade.

Primeiro, substituição do tipo de tarefa: desenvolvedores relataram tentar tipos diferentes de tarefas ao trabalhar com IA agêntica, apoiando-se nos pontos fortes da IA. A METR destaca duas consequências distintas: (a) a seleção de tarefas dentro do estudo diverge das tarefas fora dele, e (b) diferenças de tempo medidas no estudo podem não representar diferenças reais de valor devido à substituição do tipo de tarefa.

Segundo, divergência na qualidade do resultado: para uma mesma tarefa, desenvolvedores relataram que a qualidade final variou entre as condições 'IA permitida' e 'IA proibida' — incluindo diferenças na qualidade subjetiva do código e na quantidade de documentação ou testes que escolheram criar. Uma métrica de tempo de conclusão pressupõe implicitamente entregáveis idênticos nos dois braços; sempre que um braço entrega mais testes/docs ou acumula dívida técnica oculta, a duração bruta mistura velocidade com trade-offs de qualidade.

Terceiro, evasão diferencial pós-randomização: alguns desenvolvedores tiveram menor probabilidade de concluir tarefas já submetidas quando sorteadas para a condição 'IA proibida' — no caso extremo, um desenvolvedor não concluiu *nenhuma* das tarefas sorteadas para 'IA proibida'. Quarto, distorção na medição de tempo com agentes assíncronos: usando ferramentas agênticas, desenvolvedores relataram dificuldade para contabilizar o tempo gasto porque frequentemente trabalhavam em outra tarefa não relacionada enquanto aguardavam o agente terminar (e, como apontado na introdução, parte dos desenvolvedores roda múltiplos agentes de IA concorrentemente). O tempo corrido de relógio superestima o esforço humano durante esperas assíncronas, enquanto o tempo ativo de atenção humana subestima a vazão total se a concorrência não for rastreada explicitamente.

### Princípio e Regra

- **Controle Qualidade, Evasão e Concorrência ao Medir Tempo Agêntico:** Decomponha métricas de produtividade agêntica em quatro sinais ortogonais — tempo humano ativo, vazão concorrente (tempo corrido entre fluxos paralelos), taxa de conclusão por braço e avaliação cega de qualidade (código, testes, docs) — em vez de duração única por tarefa. *(A duração de tarefa única quebra em silêncio quando agentes deslocam o escopo das tarefas, alteram a profundidade de testes/docs, causam abandono no controle ou habilitam multitarefa assíncrona em paralelo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Quatro problemas secundários menos severos documentados no estudo: (1) Substituição do tipo de tarefa apoiando-se nos pontos fortes da IA -> seleção diferente dentro vs. fora do estudo E diferenças de tempo internas podem não representar diferenças de valor.
- (2) Diferenças de qualidade final entre IA permitida e IA proibida para uma mesma tarefa (qualidade subjetiva do código, quantidade de documentação ou testes criados).
- (3) Menor taxa de conclusão para tarefas submetidas sorteadas como IA proibida; um desenvolvedor não concluiu *nenhuma* tarefa sorteada para a condição sem IA.
- (4) Dificuldade em reportar tempo gasto com ferramentas agênticas porque desenvolvedores trabalhavam em tarefas não relacionadas enquanto aguardavam o agente (além da nota na introdução: medições não confiáveis para desenvolvedores usando vários agentes de IA concorrentemente).

**O que inferimos para engenharia:**
- O trabalho assíncrono multiagente converte engenharia de software de um problema de latência single-thread em um problema de vazão multithread: uma tarefa que leva 45 minutos de relógio mas exige só 8 minutos de direcionamento humano em 3 branches paralelas de agentes entrega >5× de vazão efetiva por hora humana, mesmo que o tempo corrido da tarefa pareça estável.
- A evasão diferencial no braço sem IA exige análise intention-to-treat (ITT) ou de sobrevivência/censura; simplesmente descartar tarefas incompletas do braço sem IA faz o baseline manual parecer artificialmente rápido.

*O esquema de telemetria em 4 canais abaixo é um modelo de dados original ilustrando como separar tempo corrido, tempo humano ativo, concorrência, status de conclusão e avaliação cega de qualidade.*

### Exemplo Prático (Exemplo Criado para Ensino): Esquema de Telemetria Multicanal para Estudos com Agentes Assíncronos

- **Cenário:** Um engenheiro dispara dois agentes Claude Code em tickets separados enquanto revisa um PR manualmente durante as esperas; um cronômetro simples ou contaria o tempo em dobro ou atribuiria errado o tempo ocioso.
- **Implementação:** Registre campos separados para minutos de foco humano ativo, tempo de execução do agente em segundo plano, contagem de tarefas concorrentes ativas, desfecho de conclusão (incluindo abandonos para análise ITT) e notas cegas de revisão para código, testes e docs.

```text
{
  "task_id": "oss-4192",
  "arm": "ai_allowed",
  "status": "completed",                 // completed | abandoned | blocked (keep for ITT!)
  "wall_clock_min": 64,                  // start to PR ready
  "human_active_min": 19,                // foreground human steering/review only
  "agent_async_min": 45,                 // background agent execution
  "avg_concurrent_tasks": 2.3,           // parallel tasks worked during wait windows
  "blind_quality_rubric": {
    "code_quality_1_5": 4,
    "tests_added_loc": 118,
    "docs_updated": true
  }
}
```

- **Resultado:** Revela ganhos tanto de latência quanto de vazão por esforço humano, detecta evasão no grupo controle na hora e verifica se a velocidade veio à custa de testes ou qualidade de código.

### Como Aplicar Passo a Passo

1. Rastreie o status de conclusão por braço e calcule taxas de evasão específicas por braço; nunca descarte silenciosamente tarefas incompletas do braço sem IA (reporte ITT e limites de sensibilidade).
2. Separe tempo ativo de atenção humana do tempo corrido de relógio e registre tarefas/agentes concorrentes rodando em paralelo.
3. Adicione pontuação cega de revisão de código cobrindo qualidade de código, cobertura de testes e profundidade de documentação para garantir entregáveis comparáveis entre braços.
4. Registre categorias e complexidade das tarefas para detectar se sessões com IA migram para tipos de tarefa diferentes do trabalho base.

- **Onde usar:** Experimentos controlados de engenharia e estudos de produtividade envolvendo agentes assíncronos de código (Claude Code, Codex, agentes SWE em segundo plano).
- **Quando evitar:** Benchmarks puramente síncronos de autocomplete em que desenvolvedores não conseguem se afastar nem multiplexar trabalho não relacionado durante sugestões instantâneas.
- **Verificação:** Verifique se as taxas de conclusão entre os braços com e sem IA são reportadas explicitamente, se tarefas concorrentes não duplicam horas humanas e se rubricas cegas de qualidade acompanham toda métrica de velocidade.

### Trade-Offs

- **Cronômetro único simples autorregistrado vs. telemetria granular de tempo ativo + concorrência + qualidade cega?** Um cronômetro único é barato de coletar, mas falha gravemente sob agentes assíncronos e variações de qualidade; telemetria granular multicanal eleva o custo de instrumentação e revisão, porém preserva a interpretabilidade.
- **Descartar tarefas incompletas (per-protocol) vs. incluir tarefas inacabadas via intention-to-treat / limites de censura?** A análise per-protocol parece mais limpa, mas quando um desenvolvedor conclui zero tarefas sem IA, descartar falhas remove sistematicamente as tarefas manuais mais difíceis e subestima o ganho da IA.

### Erros Comuns e Anti-Padrões

- Igualar a duração de relógio de uma tarefa ao esforço humano quando desenvolvedores multiplexam trabalho não relacionado ou orquestram vários agentes de código em segundo plano simultaneamente.
- Excluir tarefas abandonadas do braço sem IA do denominador sem sinalizar evasão diferencial nem calcular limites de sensibilidade.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma o Cap. 4 de AIE: avaliação por métrica única perde trade-offs multidimensionais — métricas de velocidade precisam sempre vir acompanhadas de qualidade, conclusão e esforço humano.
- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Atualiza o Cap. 6 de FSA2 sobre medição de características de engenharia ao ilustrar como variações não medidas de qualidade (testes, docs, qualidade subjetiva do código) distorcem telemetria bruta de velocidade.

---

## 4. Redesenhando a Medição de Produtividade: O Portfólio de Seis Frentes da METR

- **Seção original:** Other means of measuring productivity
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-developer-productivity-experiment-design#multi-method-measurement-portfolio

> **Em linguagem simples:** Como a produtividade de desenvolvedores é um insumo crítico para estimar a aceleração de P&D em IA e nenhum experimento isolado sobrevive à rápida adoção de agentes, a METR está substituindo a dependência exclusiva de RCTs com tarefas autoescolhidas por seis frentes complementares: experimentos intensivos mais bem pagos, dados observacionais de commits/transcrições, pesquisas de uso do tempo, experimentos de tarefa fixa, evals de tarefas autônomas e randomização no nível do desenvolvedor.

### Teoria Completa e Raciocínio

A METR enquadra a medição de produtividade de desenvolvedores não como mera curiosidade de DevEx, mas como um insumo essencial para entender a aceleração de P&D em IA. Reconhecendo que o próprio avanço das capacidades quebra instrumentos experimentais anteriores, a METR propõe seis linhas concretas de pesquisa — cada uma equilibrando validade interna, realismo ecológico, adesão e poder estatístico de maneira distinta.

Primeiro, **experimentos mais intensivos**: conduzir estudos mais curtos e intensos — e possivelmente pagar taxas horárias mais altas — para restaurar alta adesão e conter tanto a recusa de desenvolvedores quanto a censura de tarefas. Segundo, **dados observacionais**: analisar o uso real de IA sem impor o desconforto artificial de um grupo controle, indo de estatísticas agregadas macro (apontando que aproximadamente 4% dos commits no GitHub já são autorados pelo Claude Code) até transcrições granulares de interação (citando Sarkar, 2025), além da observação contínua da base de desenvolvedores open-source da METR.

Terceiro, **questionários combinados com estudos de uso do tempo**: embora reconheça que contrafactuais autorreportados de produtividade têm vieses e são difíceis de interpretar, a METR segue otimista de que perguntas bem calibradas aliadas a diários de uso do tempo podem gerar sinais úteis. Quarto, **experimentos de tarefa fixa**: recuar da inovação original da METR (deixar desenvolvedores escolherem suas próprias tarefas no repositório antes do sorteio) para um desenho controlado mais simples em que todos executam uma tarefa padronizada com ou sem IA — eliminando por completo a censura pré-randomização e a substituição de tipo de tarefa, ao custo de menor amplitude ecológica.

Quinto, **avaliações de tarefas autônomas (evals)**: continuar construindo evals que medem a capacidade de agentes completarem tarefas de forma autônoma, o que tem relevância direta para os efeitos de produtividade da adoção de agentes. Sexto, **experimentos no nível do desenvolvedor**: randomizar por participante (cada desenvolvedor usa IA em *todas* as tarefas ou em *nenhuma*) em vez de por tarefa. A METR destaca o trade-off estatístico exato: randomizar no nível do desenvolvedor alivia a seleção no nível da tarefa, mas piora a seleção no nível do desenvolvedor (ainda menos pessoas aceitam 100% sem IA) e reduz o poder estatístico em relação ao pareamento intrapessoal por tarefa. A METR encerra com uma regra operacional duradoura: conforme as capacidades dos modelos continuam subindo, as próprias técnicas de medição e avaliação precisarão ser redesenhadas continuamente.

### Princípio e Regra

- **Alinhe o Desenho de Medição à Realidade de Adesão e Triangule:** Nunca baseie conclusões estratégicas de produtividade com IA em um único desenho experimental; combine ao menos uma intervenção de alta validade interna (tarefa fixa ou RCT intensivo de alta adesão) com rastros observacionais reais e evals de tarefas autônomas. *(Cada método isolado possui um ponto cego irredutível — RCTs autoescolhidos censuram tarefas, tarefas fixas reduzem realismo, RCTs por desenvolvedor perdem poder e ampliam recusa, dados observacionais carecem de contrafactual limpo e pesquisas sofrem viés perceptivo — logo, apenas a convergência entre métodos gera estimativas confiáveis.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Enquadra o impacto na produtividade de desenvolvedores como um insumo importante para a aceleração de P&D em IA.
- Lista seis frentes planejadas de medição: (1) Experimentos mais intensivos (sessões curtas e intensas, possivelmente com pagamento maior para adesão), (2) Dados observacionais (estatísticas agregadas como ~4% dos commits no GitHub autorados pelo Claude Code, transcrições granulares como Sarkar (2025) e observação da base OSS da METR), (3) Questionários com estudos de uso do tempo apesar dos vieses de contrafactuais autorreportados, (4) Experimentos de tarefa fixa em vez de tarefas escolhidas pelo dev, (5) Evals de tarefas autônomas e (6) Randomização no nível do desenvolvedor (tudo com IA vs. nada com IA por dev).
- Declara explicitamente o trade-off da randomização no nível do desenvolvedor: alivia a seleção por tarefa, piora a seleção por desenvolvedor e tem menor poder estatístico para detectar efeitos de produtividade.
- Conclui que, conforme as capacidades dos modelos crescem, a METR espera continuar redesenhando técnicas de capacidade e medição.

**O que inferimos para engenharia:**
- Para organizações de engenharia corporativas (onde forçar sprints 50% sem IA em engenheiros sêniores é culturalmente inviável), a tríade imediata de maior alavancagem é: (1) sprints trimestrais de 2 dias com tarefas fixas em snapshots reais do repositório, (2) telemetria observacional passiva (atribuição de PR/commit + transcrições de sessões agênticas) e (3) diários estruturados de uso do tempo auditando para onde vão as horas economizadas.
- Acompanhar indicadores macro de adoção, como o Claude Code atingindo ~4% dos commits no GitHub, funciona como sensor de alerta antecipado de quando grupos controle voluntários sem IA se tornam impossíveis de recrutar.

*O blueprint trimestral de medição em 3 pilares abaixo é uma síntese original operacionalizando o portfólio de seis métodos da METR para uma organização interna de engenharia de produto.*

### Exemplo Prático (Exemplo Criado para Ensino): Programa Trimestral de Medição de Produtividade com IA em 3 Pilares

- **Cenário:** Uma VP de Engenharia com 120 engenheiros quer números trimestrais críveis de ROI de agentes de código sem gerar revolta ao proibir IA em metade de cada sprint.
- **Implementação:** Combine um benchmark intensivo de 1 dia com tarefas fixas (eliminando censura de tarefas), rastreamento observacional passivo de git/transcrições (zero atrito no fluxo) e um diário calibrado de uso do tempo + suíte de evals autônomos no repositório.

```text
QUARTERLY AI PRODUCTIVITY TRIANGULATION STACK
=============================================
[Pillar 1: Causal Core]  Intensive Fixed-Task Sprint (1 day/quarter, high incentive)
  - 24 engineers randomized to 4 standardized historical repo issues (AI vs No-AI)
  - Blind PR quality grading (correctness, tests, docs) -> zero task censoring

[Pillar 2: Wild Reality] Continuous Observational Telemetry (100% of org, 0 friction)
  - Track AI-authored commit share, session transcripts, multi-agent concurrency,
    rework/revert rates, and post-merge incident rates

[Pillar 3: Frontier & Allocation] Repo Task Evals + Structured Time-Use Study
  - Monthly autonomous agent pass rate on 50 frozen internal repo issues
  - 1-week structured time-use diary showing how freed hours reallocate
    (coding vs code review vs architecture vs waiting on CI)
```

- **Resultado:** Entrega âncoras causais limpas via tarefas fixas, realidade de adoção via rastros observacionais e visibilidade de gargalos via diários de uso do tempo — sem invalidar o estudo por recusas.

### Como Aplicar Passo a Passo

1. Substitua experimentos voluntários longos com sorteio por tarefa por experimentos intensivos curtos de alto incentivo ou benchmarks padronizados de tarefa fixa para garantir alta adesão.
2. Instrumente telemetria observacional passiva (atribuição de commits com IA, transcrições de agentes, taxas de retrabalho) para que usuários intensivos reais nunca fiquem de fora da medição.
3. Combine dados observacionais com diários estruturados de uso do tempo em vez de perguntas soltas do tipo 'o quanto você se sente mais rápido?'.
4. Mantenha uma suíte interna congelada de evals de tarefas autônomas e revise toda a metodologia de medição a cada 6 meses conforme as capacidades dos agentes evoluem.

- **Onde usar:** Laboratórios de IA projetando aceleração de P&D em IA, times de DevEx/plataforma medindo impacto interno de agentes de código e pesquisadores de engenharia de software empírica.
- **Quando evitar:** Evite randomização no nível do desenvolvedor quando a amostra for pequena (<100 desenvolvedores) ou quando usuários intensivos de IA recusarem desproporcionalmente o braço 100% sem IA.
- **Verificação:** Confirme que seu programa de medição combina ao menos dois métodos ortogonais (ex.: teste causal intensivo/tarefa fixa + telemetria observacional) e documenta explicitamente os pontos cegos de cada método.

### Trade-Offs

- **Randomização no nível da tarefa vs. Randomização no nível do desenvolvedor?** A randomização por tarefa oferece alto poder estatístico (pareamento intrapessoal), mas sofre censura de 30%–50% das tarefas; a randomização por desenvolvedor cura a censura por tarefa, mas piora muito a recusa de desenvolvedores e reduz drasticamente o poder estatístico.
- **Experimentos de tarefa fixa vs. Telemetria observacional do mundo real?** Experimentos de tarefa fixa restauram comparação causal limpa e censura zero de tarefas, mas perdem familiaridade de longo prazo com o código e substituição de tarefas; dados observacionais capturam fluxos autênticos (como ~4% de commits do Claude Code no GitHub e transcrições detalhadas) ao custo de não terem um contrafactual randomizado explícito.

### Erros Comuns e Anti-Padrões

- Confiar apenas em pesquisas autorreportadas sem calibração ('me sinto 3× mais rápido') sem diários de uso do tempo ou âncoras comportamentais.
- Migrar às cegas da randomização por tarefa para a randomização por desenvolvedor sem contabilizar a queda de poder estatístico e o salto de recusas no recrutamento.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Expande a caixa de ferramentas de avaliação do Cap. 3 de AIE com seis frentes empíricas concretas voltadas especificamente à produtividade de humanos + agentes.
- **[extends] metr-swe-bench-prs-not-merged** (benchmark-vs-maintainer-gap): Complementa a análise da METR sobre PRs não mergeados no SWE-bench: embora evals de tarefas autônomas sejam um pilar do portfólio de seis métodos, taxas de aprovação em evals ainda precisam ser ancoradas em aceitação real no repositório e dados de produtividade humana.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Chart: uplift_timeline.png) — Linha do Tempo dos RCTs da METR: Desaceleração (Início 2025) vs. Ganho Enviesado (Fim 2025/Início 2026)

- **O que mostra:** Variação no tempo de conclusão de tarefas quando a IA é permitida em duas janelas: Estudo inicial (fev–jun/2025, 16 devs, 246 tarefas) em +19% de desaceleração (IC +2% a +39%) versus Estudo de acompanhamento (ago/2025–fev/2026) dividido em Participantes recorrentes (10 devs, 137 tarefas) em -18% (IC -38% a +9%) e Novos participantes (47 devs, 690 tarefas) em -4% (IC -15% a +9%), com seta verde para cima indicando que ambos os ganhos reais provavelmente foram maiores devido a efeitos de seleção.
- **Como ler:** Percentuais negativos (acima da linha sólida de 0%) representam aceleração com IA (menos tempo); percentuais positivos (abaixo de 0%) representam desaceleração (mais tempo). As barras verticais mostram os intervalos de confiança; note que ambas as barras do acompanhamento cruzam 0% e ficam abaixo da seta verde que indica o viés de subestimação.
- **Insight central:** As estimativas brutas viraram de +19% de desaceleração para -18% (recorrentes) e -4% (novos), mas ICs amplos cruzando zero e forte viés de seleção fazem o gráfico sustentar apenas um limite inferior conservador — não uma magnitude exata de ganho.

```text
Change in time when AI allowed
   ^
-50%|     INITIAL STUDY               |          FOLLOW-UP STUDY ($50/hr)
    |     ($150/hr, Feb-Jun 2025)     |          (Aug 2025 - Feb 2026)
-40%|                                 |       T  (-38%)        ^
-30%|  [Speedup]                      |       |                | True speedup
-20%|                                 |  [*] -18% Repeat       | likely higher
    |                                 |   |  (137 tasks,       | (selection
-10%|                                 |   |   10 devs)   T -15%|  bias)
  0%|=================================|===|==============|=====================
+10%|         T (+2%)                 |   ┴ (+9%)       [*] -4% New (690 tasks,
+20%|        [*] +19% Initial         |                  ┴ (+9%)     47 devs)
    |         |  (246 tasks, 16 devs) |
+30%|  [Slow] |                       |
+40%|         ┴ (+39%)                |
    +---------------------------------+----------------------------------------
    Feb 2025                 Jun 2025  Aug 2025                        Feb 2026
```

### Figure 2 (Causal Bias Schematic — Original Synthesis) — Como a Seleção em Duas Camadas e Quatro Confundidores Atenuam o Ganho Medido de IA

- **O que mostra:** O funil ponta a ponta mostrando onde desenvolvedores e tarefas de alto ganho vazam antes da randomização (recusa no recrutamento + corte de pagamento, seguido de censura de 30%–50% das tarefas) e como quatro distorções pós-randomização (substituição de tarefa, mudança de qualidade, evasão sem IA e tempo assíncrono multiagente) corrompem a estimativa bruta final.
- **Como ler:** Siga de cima para baixo da população real de desenvolvedores OSS até a estimativa observada do RCT. Cada seta lateral remove sinal de alto ganho (enviesando a aceleração para baixo), enquanto os quadros inferiores distorcem as durações restantes.
- **Insight central:** A randomização protege apenas a fatia estreita de tarefas pouco penosas e desenvolvedores moderados que sobrevivem às duas barreiras pré-randomização — transformando um sorteio justo em um limite inferior enviesado para baixo.

```text
      [ Real-World Experienced OSS Developers (Claude Code / Codex era) ]
                                      |
        +-----------------------------+----------------------------+
        | GATE 1: Recruitment/Retention                            v (LOST)
        |   $150/hr -> $50/hr + refuse 50% no-AI  -->  [ Most active / optimistic
        |                                                AI adopters opt out ]
        v
      [ Enrolled Cohort: 57 devs across 143 repos ]
                                      |
        +-----------------------------+----------------------------+
        | GATE 2: Pre-Randomization Censoring                      v (LOST)
        |   30%–50% of devs withhold issues       -->  [ 2h-AI vs 20h-manual
        |   ('Uber vs walking' pain)                     high-uplift tasks omitted ]
        v
      [ Residual Pool Enters 50/50 Coin Flip (AI-Allowed vs AI-Disallowed) ]
                                      |
        +-----------------------------+----------------------------+
        | POST-RANDOMIZATION CONFOUNDERS                           |
        |  1. Task-type substitution (time != value)               |
        |  2. Output quality divergence (code, tests, docs)        |
        |  3. Differential attrition (1 dev finished 0 no-AI)      |
        |  4. Async multi-agent multitasking breaks task clock     |
        +-----------------------------+----------------------------+
                                      v
      [ Raw Estimate (-18% repeat / -4% new) = Unreliable Lower Bound ]
```

## Portfólio de Medição de Produtividade da METR: Comparação das Seis Metodologias

| Método | Força Causal e Risco de Seleção | Realismo e Poder Estatístico | Principal Ponto Cego / Trade-Off |
| --- | --- | --- | --- |
| RCT por tarefa autoescolhida (desenho METR 2025) | Alta validade interna na amostra, mas quebrado por recusa de devs e censura de 30%–50% | Alto realismo no repo e alto poder estatístico (pareamento intrapessoal) | Omite sistematicamente maiores adotantes e tarefas de 10×; ruído de tempo assíncrono |
| Experimentos mais intensivos (mais curtos + maior pagamento) | Restaura adesão e contém viés de seleção via incentivos mais fortes | Alto realismo em tarefas reais; janela de observação mais curta | Custo maior por tarefa; pode perder adaptações de fluxo de várias semanas |
| Experimentos de tarefa fixa | Elimina censura pré-randomização e substituição de tipo de tarefa | Comparação limpa maçã-com-maçã; menor amplitude ecológica | Tarefas padronizadas podem não refletir familiaridade profunda com bases antigas |
| Randomização por desenvolvedor (tudo com IA vs. nada) | Alivia seleção no nível da tarefa, mas piora recusa no nível do desenvolvedor | Fluxos reais por dev; poder estatístico substancialmente menor | Mais difícil recrutar braço 100% sem IA; alta variância entre desenvolvedores |
| Dados observacionais (commits, transcrições, base OSS) | Sem recusa artificial de controle, mas sem contrafactual randomizado | Máxima escala real (~4% commits GitHub via Claude Code; traços Sarkar 2025) | Confundido por dificuldade não observada das tarefas e autosseleção na ferramenta |
| Questionários + estudos de uso do tempo e evals autônomos | Pesquisas captam alocação de tempo; evals medem teto de autonomia do agente | Cobertura ampla e acompanhamento longitudinal repetível | Contrafactuais autorreportados são imprecisos; evals autônomos != ciclo completo humano+IA |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-02-24): Demonstra em fev/2026 que RCTs voluntários por tarefa para ferramentas de código com IA se degradam rapidamente quando a adoção agêntica dispara (censura de 30%–50% das tarefas, recusa de usuários intensivos), exigindo triangulação entre RCTs de tarefa fixa, testes intensivos de alta adesão, telemetria observacional de commits/transcrições, estudos de uso do tempo e evals de tarefas autônomas.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-02-24): Confirma que métricas únicas de manchete e autoavaliações de desenvolvedores falham em capturar o impacto real de sistemas de IA: o tempo de conclusão é distorcido simultaneamente por substituição de tipo de tarefa, divergência de qualidade (código, testes, docs), evasão diferencial e multitarefa assíncrona com agentes concorrentes.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-02-24): Atualiza a governança de métricas de engenharia para a era agêntica de 2026: benchmarks ingênuos de tempo de ciclo colapsam sob autosseleção e variações não medidas de qualidade, exigindo combinar verificações causais pontuais com telemetria observacional passiva e rubricas explícitas de qualidade.
