# FSA2 Capítulo 22: Analisando o Risco da Arquitetura

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 667–700 (PDF 667–700)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch22-analyzing-architecture-risk
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 24/24 extracted

> **Resumo direto:** Toda arquitetura carrega riscos operacionais (disponibilidade, escalabilidade, integridade de dados) e estruturais (acoplamento estático). Em vez de depender de opiniões subjetivas, Richards e Ford oferecem uma Matriz de Risco 3×3 de Impacto × Probabilidade (1–9), Avaliações de Risco em nível de domínio enriquecidas com filtragem de alto risco e direção via funções de aptidão contínuas, e o Risk Storming colaborativo em três fases (Identificação individual imparcial -> Consenso em grupo -> Mitigação com patrocinadores de negócio) — demonstrado de ponta a ponta ao transformar uma arquitetura de Central de Enfermagem em Disponibilidade, Elasticidade e Segurança HIPAA.

## §22.1–22.2 · A Matriz de Risco da Arquitetura e Avaliações Quantificadas de Risco (Completa, Filtrada e Direcional) (pp. 667–677)

> **Ideia simples:** Pare de discutir se um risco 'parece médio ou alto': multiplique Impacto Geral (1–3) por Probabilidade (1–3) para pontuar cada risco de 1 a 9 (Baixo 1–2 verde, Médio 3–4 amarelo, Alto 6–9 vermelho; probabilidade desconhecida = 3). Monte esses números em uma Avaliação de Risco por domínio nas características arquiteturais críticas do sistema, filtre o ruído baixo/médio ao apresentar para executivos e adicione triângulos de direção baseados em funções de aptidão contínuas para mostrar se cada ponto crítico está melhorando, estável ou piorando.

**Quantificando Risco Subjetivo com a Matriz de Risco** (**Figura 22-1**, pp. 667–670): Arquiteturas sofrem riscos operacionais (disponibilidade, escalabilidade, integridade de dados) e estruturais (acoplamento estático entre componentes lógicos). Como avaliar risco costuma ser subjetivo ('opinião'), Richards e Ford usam uma **Matriz de Avaliação de Risco** 2D multiplicando **Impacto Geral** (`Baixo=1`, `Médio=2`, `Alto=3`) por **Probabilidade de Ocorrência** (`Baixa=1`, `Média=2`, `Alta=3`): **1–2 = Baixo (verde)**, **3–4 = Médio (amarelo)**, **6–9 = Alto (vermelho)** (use sombreamentos também para impressão em tons de cinza e pessoas daltônicas). **Regra prática (Dica, p. 670)**: avalie **Impacto primeiro**, depois **Probabilidade**; se não souber a probabilidade, atribua **Alta (3)** até confirmar. Exemplo: queda do banco central tem Impacto Alto (3), mas servidores em cluster HA reduzem Probabilidade para Baixa (1) -> `3 × 1 = 3` (risco Médio).

**Construindo Avaliações de Risco por Domínio** (**Figura 22-2**, pp. 670–673): Uma **Avaliação de Risco** resume o risco global cruzando **critérios** (linhas — idealmente as características arquiteturais críticas do Cap. 4) e **contextos** (colunas — idealmente **domínios ou subdomínios**, pois o nível de serviço individual é fino demais e ignora riscos de comunicação/coordenação entre serviços). No exemplo de e-commerce (**5 critérios × 4 domínios**): `Escalabilidade` (`2, 6, 1, 2` = **11**), `Disponibilidade` (`3, 4, 2, 1` = **10**), `Desempenho` (`4, 2, 3, 6` = **15**), `Segurança` (`6, 3, 1, 1` = **11**), `Integridade de dados` (`9, 6, 1, 1` = **17**); totais por domínio = `Cadastro de clientes` (**24**), `Checkout do catálogo` (**21**), `Atendimento de pedidos` (**8**), `Envio de pedidos` (**11**). `Integridade de dados (17)` lidera por critério (`Disponibilidade = 10` é a menor) e `Cadastro de clientes (24)` lidera por contexto (`Atendimento = 8` é o menor).

**Elevando a Relação Sinal-Ruído por Filtragem** (**Figura 22-3**, pp. 673–674): Filtrar riscos baixos (1–2) e médios (3–4) (ruído) deixa apenas riscos altos 6–9 (sinal) para apresentações executivas: `Escalabilidade` (**6**), `Disponibilidade` (**0**), `Desempenho` (**6**), `Segurança` (**6**), `Integridade de dados` (**15**); totais por domínio `15, 12, 0, 6`.

**Adicionando a Terceira Dimensão — Direção do Risco** (**Figura 22-4**, pp. 674–677): Retratos estáticos não revelam tendências. Usando medições contínuas por **funções de aptidão** (Cap. 6), a Figura 22-4 codifica direção (sempre com legenda): **triângulo apontando para cima** = risco **piorando** (rumo a número maior), **triângulo apontando para baixo** = risco **diminuindo/melhorando**, **círculo** = **inalterado**. Assim, `Integridade de dados` aparece piorando (`^`) em Checkout (`6^`), Atendimento (`1^`) e Envio (`1^`) — sinalizando problema no banco — enquanto `Segurança` (`6v`, `3v`) e `Disponibilidade` (`3v`, `4v`) melhoram em Cadastro e Checkout.

### Princípio: Quantifique Risco por Impacto × Probabilidade, Avalie por Domínio, Filtre Ruído e Rastreie Direção
- **Regra:** Pontue riscos numericamente (Impacto 1–3 × Probabilidade 1–3, adotando 3 quando a probabilidade for desconhecida), agregue por características críticas e contextos de domínio, filtre células baixas/médias para clareza executiva e sobreponha triângulos de tendência baseados em funções de aptidão com legenda explícita.
- **Por que vale:** A multiplicação numérica reduz viés pessoal, contextos de domínio capturam falhas entre serviços, a filtragem evita dispersão executiva e a direção detecta riscos em degradação silenciosa antes de ficarem críticos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define a Matriz de Risco 3×3 Impacto × Probabilidade (Figura 22-1, pp. 668–670: 1–2 baixo verde, 3–4 médio amarelo, 6–9 alto vermelho, Impacto antes de Probabilidade, desconhecido=3, sombreamento para daltonismo) e o exemplo do banco em cluster (3 × 1 = 3).
- Apresenta a Avaliação de Risco completa 5×4 de e-commerce (Figura 22-2, p. 672), a versão filtrada de alto risco (Figura 22-3, p. 674) e a versão direcional com triângulos via funções de aptidão (Figura 22-4, p. 676) com todos os valores e somatórios.

**Inferência:**
- Note como uma pontuação baixa com triângulo para cima (ex.: Integridade de dados = 1^ em Atendimento e Envio) funciona como radar precoce — muito mais útil do que esperar chegar a 6 ou 9.

*O exemplo trabalhado reproduz os valores exatos da avaliação 5×4 de e-commerce das pp. 672–676 com todos os números por célula e leitura direcional.*

### Exemplo Prático (Criado): Lendo Avaliações Completa, Filtrada e Direcional no Sistema de E-Commerce (Figs. 22-2..22-4)
- **Cenário:** Um arquiteto precisa priorizar o orçamento de mitigação do próximo trimestre entre quatro domínios de e-commerce e cinco características críticas.
- **Implementação:** Pontue Impacto × Probabilidade por célula, some linhas e colunas, filtre >=6 para executivos e sobreponha triângulos de tendência de funções de aptidão.

```text
Criterion       | Cust Reg | Cat Chk | Fulfillment | Shipment | Full Sum | High-Only Sum
Scalability     |  2 (o)   |  6 (^)  |    1 (o)    |  2 (o)   |    11    |       6
Availability    |  3 (v)   |  4 (v)  |    2 (o)    |  1 (^)   |    10    |       0
Performance     |  4 (o)   |  2 (o)  |    3 (^)    |  6 (o)   |    15    |       6
Security        |  6 (v)   |  3 (v)  |    1 (o)    |  1 (o)   |    11    |       6
Data integrity  |  9 (o)   |  6 (^)  |    1 (^)    |  1 (^)   |    17    |      15
TOTAL (Full)    |    24    |   21    |      8      |   11     |          |
TOTAL (High>=6) |    15    |   12    |      0      |    6     |          |
```

- **Resultado:** A liderança financia primeiro Integridade de Dados (17 total / 15 alto, piorando em 3 domínios!) e Cadastro de Clientes (24 total / 15 alto), reconhecendo que Segurança e Disponibilidade já melhoram.

### Como Aplicar
1. Escolha apenas características arquiteturais críticas (Cap. 4) como linhas e fronteiras de domínio/subdomínio (não serviços individuais) como colunas.
2. Classifique Impacto (1–3) primeiro, depois Probabilidade (1–3, usando 3 se desconhecida) e multiplique para obter pontuações de 1 a 9.
3. Some linhas e colunas para revelar critérios e domínios mais arriscados; gere uma visão filtrada (>=6) para executivos.
4. Adicione triângulos de tendência via funções de aptidão contínuas (cima=piorando, baixo=melhorando, círculo=estável) com legenda clara.
- **Onde usar:** Revisões trimestrais de saúde arquitetural, priorização de roadmap e apresentações executivas de orçamento.
- **Quando NÃO usar:** Não construa Avaliações de Risco no nível de serviço individual (perde risco entre serviços) nem apresente planilhas sem filtro cheias de 1 e 2 para executivos.
- **Verificação:** Toda probabilidade desconhecida recebe 3, a grade usa contextos de domínio e todo gráfico direcional traz legenda explícita dos símbolos?

### Trade-Offs e Erros Comuns
- **Avaliação completa (Fig. 22-2) vs. Avaliação filtrada de alto risco (Fig. 22-3)** A filtragem aumenta drasticamente a relação sinal-ruído para executivos, ao custo de ocultar células baixas/médias cujos triângulos para cima (Fig. 22-4) podem anunciar degradação emergente.
- [Erro comum] Classificar riscos por adjetivos subjetivos ('parece médio') sem separar Impacto de Probabilidade.
- [Erro comum] Chutar 'probabilidade baixa' para tecnologia desconhecida ou de terceiros em vez de atribuir 3.
- [Erro comum] Usar triângulos direcionais sem legenda explícita (facilmente mal interpretados como 'para cima = bom').

### Links
- [applies] **measuring-and-governing-architecture-characteristics/sec-6-2-governance-and-fitness-functions**: As funções de aptidão contínuas do Capítulo 6 fornecem as medições objetivas por trás dos triângulos de direção de risco da Figura 22-4.

- **Termos de busca:** risk matrix impact likelihood 1 2 3 4 6 9 unknown likelihood 3 risk assessment domain context signal to noise ratio filtered risk assessment risk direction triangles fitness functions colorblind shading matriz de risco avaliação de risco direção do risco

---

## §22.3–22.4 · Risk Storming Colaborativo (3 Fases) e Análise de Risco de Histórias de Usuário (pp. 677–688)

> **Ideia simples:** Nenhum arquiteto isolado enxerga todos os riscos nem conhece todos os detalhes de implementação — por isso o Risk Storming reúne arquitetos, desenvolvedores seniores e líderes técnicos em três fases: (1) Identificação individual imparcial com post-its verdes/amarelos/vermelhos sobre um diagrama compartilhado, (2) Consenso colaborativo resolvendo divergências e pontuando automaticamente tecnologias desconhecidas como 9 e (3) Mitigação com stakeholders de negócio pesando custo vs. redução de risco. A mesma matriz serve no refinamento de sprint para avaliar o risco de conclusão de Histórias de Usuário.

**Por que o Risk Storming Colaborativo é Essencial** (pp. 677–680, **Figura 22-5**): Nenhum arquiteto avalia o risco global sozinho por dois motivos: (1) pode deixar passar áreas de risco; e (2) poucos arquitetos conhecem profundamente todas as partes do sistema. **Risk Storming** é um exercício colaborativo em uma dimensão específica (critério ou contexto) conduzido por um arquiteto **facilitador**, incluindo fortemente **desenvolvedores seniores e líderes técnicos**. As três fases usam um diagrama atualizado (**Figura 22-5**: `Elastic Load Balancer` -> `EC2 instances` [`Web servers (Nginx)` + 3 `Application services`] -> `MySQL`, `Redis cache`, `MongoDB logging` + `Push Expansion Servers`, `iOS` e `Android push servers`).

**Fase 1 — Identificação (Individual e Imparcial)** (pp. 680–681): Três etapas: (1) Facilitador envia convite com diagrama, critério/contexto e logística; (2) Participantes avaliam o diagrama **individualmente** com a Matriz de Risco — essencial para ninguém enviesar os colegas; (3) Escrevem notas de 1 a 9 em **post-its verdes (1–2), amarelos (3–4) ou vermelhos (6–9)**. **Dica de escopo (p. 681)**: restrinja a UM único critério ou contexto por sessão; se precisar combinar critérios, anote o critério ao lado do número no post-it para discutir disponibilidade (6) e desempenho (6) separadamente.

**Fase 2 — Consenso (Colaborativa)** (**Figuras 22-6 e 22-7**, pp. 681–687): Todos colam seus post-its no diagrama grande na parede/tela (**Figura 22-6**: `ELB` = `[3, 3, 6]`, `Push Expansion Servers` = `[9]`, `MySQL` = `[3, 3, 3]`, `Redis` = `[9]`, `MongoDB` = `[2, 2, 2]`). Itens unânimes (`MySQL=3`, `MongoDB=2`) não precisam de debate; divergências guiam a discussão:
- **ELB (`3, 3, 6` -> `3`)**: **Austen** e **Logan** deram 3, **Addison** deu 6 (sistema inacessível -> impacto alto). Austen e Logan mostram que o clustering reduz a probabilidade -> consenso **3**.
- **Push Expansion Servers (`9`)**: Apenas um participante marcou 9 por experiências anteriores de travamentos sob carga similar — evitando um desastre em produção que ninguém mais veria.
- **Redis cache (`9`)**: O desenvolvedor **Devon** foi o único a marcar **9** e perguntou *"O que é um cache Redis?"* **Regra de Ouro (Dica, p. 685)**: **atribua sempre a pontuação máxima de risco (9) a tecnologias não comprovadas ou desconhecidas pela equipe**, pois a matriz não se aplica ao desconhecido — alertando para trocar a tecnologia ou investir em treinamento. O consenso consolidado aparece na **Figura 22-7** (`ELB=3`, `Push Expansion=9`, `MySQL=3`, `Redis=9`, `MongoDB=2`).

**Fase 3 — Mitigação de Riscos (Colaborativa + Stakeholders de Negócio)** (pp. 687–688): Define refatorações (desde adicionar fila de contrapressão até redesenho amplo). Como mitigar custa dinheiro, **stakeholders de negócio com autoridade orçamentária devem participar**. Exemplo do livro (pp. 687–688): risco `4` de disponibilidade no banco central; clustering + divisão física custa **US$ 50.000** -> dono do negócio rejeita o preço -> arquiteto propõe dividir em **dois bancos baseados em domínios por US$ 16.000** -> acordo aprovado.

**Análise de Risco de Histórias de Usuário** (p. 688): Equipes aplicam a mesma Matriz de Risco no refinamento para pontuar **Impacto** de não concluir a história na iteração × **Probabilidade** de não concluí-la — priorizando e monitorando histórias críticas cedo.

### Princípio: Separe Identificação Individual de Consenso em Grupo, Pontue Tecnologia Desconhecida como 9 e Precifique Mitigações com o Negócio
- **Regra:** Execute o Risk Storming em três fases estritas — Identificação individual em post-its (um critério por vez), Consenso colaborativo (com devs seniores e nota 9 automática para tecnologia desconhecida) e Mitigação com negócio comparando custo vs. risco.
- **Por que vale:** A Fase 1 individual evita pensamento de grupo e ancoragem, incluir devs expõe lacunas de habilidade/operação (como o Redis 9 de Devon) e precificar alternativas na Fase 3 transforma mitigação em negociação racional de negócio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define as 3 fases do Risk Storming (Identificação, Consenso, Mitigação) nas Figuras 22-5, 22-6 e 22-7 (pp. 677–688), incluindo o debate Austen/Logan/Addison sobre ELB (3,3,6 -> 3), histórico de quedas dos Push Expansion Servers (9) e a regra do dev Devon para Redis (tecnologia desconhecida = 9, Dica p. 685).
- Ilustra a negociação com negócio na Fase 3 (US$ 50.000 rejeitado -> US$ 16.000 em dois bancos por domínio aceito, pp. 687–688) e análise de risco em histórias de usuário (p. 688).

**Inferência:**
- A etapa individual de post-its na Fase 1 atua como brainstorming silencioso / Planning Poker — neutralizando o viés de autoridade (HiPPO) antes do debate começar.

*A tabela de risco de histórias no refinamento de sprint abaixo é um exemplo criado demonstrando a Seção 22.4 ao lado dos números das Fases 2 e 3 do livro.*

### Exemplo Prático (Criado): Aplicando Risk Storming ao Refinamento de Histórias de Usuário (Seção 22.4)
- **Cenário:** Antes de uma sprint de duas semanas, uma equipe refina quatro histórias incluindo um novo webhook de KYC de terceiros nunca usado pelo time.
- **Implementação:** Pontue cada história individualmente em Impacto de atrasar na sprint (1–3) × Probabilidade de não concluir (1–3), marcando integrações desconhecidas automaticamente como 9.

```text
Story                                | Impact | Likelihood | Risk | Action
S1: Update invoice PDF header        |   1    |     1      |  1   | Normal flow
S2: Add CSV export filter            |   2    |     1      |  2   | Normal flow
S3: Migrate tax table schema         |   3    |     2      |  6   | Pair + start Day 1
S4: New KYC vendor webhook (unknown) |   3    |     3*     |  9   | Timeboxed Day-1 spike + fallback
```

- **Resultado:** S4 começa no Dia 1 com um spike em sandbox em vez de estourar a sprint no Dia 9.

### Como Aplicar
1. Envie um diagrama atualizado + UM único critério/contexto para arquitetos, devs seniores e líderes técnicos antes da reunião.
2. Peça que cada participante pontue riscos privadamente em post-its verdes (1–2), amarelos (3–4) e vermelhos (6–9) antes de se reunirem.
3. Cole todos os post-its juntos, pule consensos imediatos, debata todas as divergências e aplique a regra 'tecnologia desconhecida = 9'.
4. Traga stakeholders de negócio com autoridade orçamentária para a Fase 3 comparando opções precificadas (ex.: compromisso US$ 50k vs. US$ 16k).
- **Onde usar:** Antes de grandes projetos novos, após adicionar recursos importantes, em refatorações arquiteturais ou ao fim de iterações (incluindo refinamento de histórias).
- **Quando NÃO usar:** Nunca execute a Fase 1 em grupo (gera viés de ancoragem) e nunca exclua devs seniores nem donos de orçamento de negócio das Fases 2 e 3.
- **Verificação:** Os participantes pontuaram individualmente antes de colar, devs seniores participaram, toda tecnologia desconhecida recebeu 9 e o negócio aprovou os custos da Fase 3?

### Trade-Offs e Erros Comuns
- **Risk Storming de critério único vs. sessões multicritério (p. 681)** Rodar sessões focadas por característica consome mais agenda, mas mantém o foco cognitivo afiado e evita misturar riscos de disponibilidade e desempenho no mesmo nó.
- [Erro comum] Avaliação de risco feita por um arquiteto sozinho — perde riscos de implementação e lacunas da equipe.
- [Erro comum] Discutir riscos em voz alta antes da identificação individual — permite que vozes dominantes ancorem a sala.
- [Erro comum] Ignorar a nota 9 solitária de um dev ('Não conheço Redis') em vez de tratar o desconhecimento como risco máximo de entrega.

### Links
- [requires] **diagramming-architecture/sec-23-1-diagramming-tools-standards-and-guidelines**: Um Risk Storming eficaz depende diretamente dos diagramas de arquitetura claros e sem ambiguidade do Capítulo 23 enviados antes da Fase 1.

- **Termos de busca:** risk storming phase 1 identification phase 2 consensus phase 3 mitigation facilitator senior developers sticky notes green yellow red unknown technology 9 Devon Redis Austen Logan Addison Push Expansion Servers $50000 $16000 user story risk analysis tempestade de riscos

---

## §22.5–22.6 · Estudo de Caso Completo de Risk Storming: Sistema de Diagnóstico de Enfermagem e Cadência Contínua (pp. 688–700)

> **Ideia simples:** A arquitetura inicial da Central de Enfermagem criada pelo arquiteto Logan parecia 'pronta para implementar' — até três sessões focadas de Risk Storming transformarem tudo: (1) Disponibilidade dividiu o banco central em Banco de Perfil de Enfermeiros em cluster + Banco de Casos de instância única e validou SLAs contratuais (99,99% e 99,9%); (2) Elasticidade introduziu o padrão Ambulance (fila prioritária de enfermeiros vs. autoatendimento) mais um Diagnostics Outbreak Cache para proteger um motor de 500 req/s em surtos de gripe/COVID; e (3) Segurança dividiu o API Gateway único em três gateways isolados por perfil para que tráfego administrativo ou de autoatendimento jamais alcance prontuários protegidos pela HIPAA.

**Requisitos e Arquitetura Inicial** (**Figura 22-8**, pp. 688–691): Sistema de central de enfermagem com sete requisitos: (1) **Motor de Diagnóstico** de terceiros suportando ~**500 requisições/segundo**; (2) Pacientes ligam para enfermeiros ou usam **site de autoatendimento** no mesmo motor; (3) **250 enfermeiros simultâneos** e **centenas de milhares de pacientes em autoatendimento**; (4) Enfermeiros acessam prontuários via **Medical Records Exchange**, pacientes não; (5) Conformidade **HIPAA (Health Insurance Portability and Accountability Act)** — APENAS enfermeiros podem acessar prontuários (autoatendimento não garante HIPAA); (6) Picos severos em **surtos de resfriado, gripe e COVID**; (7) Roteamento de chamadas por **perfil de competências** do enfermeiro. O arquiteto **Logan** desenha a **Figura 22-8**: 3 UIs web (`Nurse`, `Admin`, `Self-service`), `Call Accepter` -> `Call Router` (proprietário), um `Diagnostics system API Gateway` em cluster (+ `Authentication system`), 4 serviços REST (`Nurse Profile Management`, `Case Management`, `Medical Records Interface`, `Diagnostics Engine Interface`), um `Central database` e 2 sistemas externos. Características vitais: **Disponibilidade, Elasticidade e Segurança**.

**Sessão 1 — Disponibilidade** (**Figuras 22-9 e 22-10**, pp. 691–694): Consenso aponta três pontos (**Figura 22-9**): `Banco central` = **6** (impacto 3 × probabilidade 2), `Diagnostics Engine` = **9** (impacto 3 × probabilidade desconhecida 3), `Medical Records Interface` = **2** (não essencial para diagnóstico). **Mitigações (Figura 22-10)**: (a) Dividir o banco central em **Banco de Perfil de Enfermeiros em cluster** (mantém o roteador funcionando; notas de casos podem ser anotadas manualmente em queda) e **Banco de Casos de instância única** (também protegendo notas); (b) Pesquisar **SLAs** (acordos contratuais juridicamente vinculantes) vs. **SLOs** (geralmente não vinculantes): `Diagnostics Engine` oferece **SLA 99,99%** (**52,60 minutos/ano**) e `Medical Records Interface` oferece **SLA 99,90%** (**8,77 horas/ano**) — eliminando os riscos externos e registrando os SLAs no diagrama.

**Sessão 2 — Elasticidade** (**Figura 22-11**, pp. 695–697): Elasticidade = picos de carga (*escalabilidade variável*). Durante surtos de gripe/COVID, centenas de milhares de acessos de autoatendimento esmagam o motor de **500 req/s** — risco unânime **9**. Mitigações em camadas (**Figura 22-11**): (a) Trocar REST por **filas assíncronas** (contrapressão); (b) Aplicar o **padrão Ambulance** — **dois canais de mensagem** (`Nurse queue` e `Self-service queue`) priorizando enfermeiros; (c) Criar um **`Diagnostics Outbreak Cache Server`** para responder perguntas de surtos em cache sem sequer atingir o motor externo.

**Sessão 3 — Segurança (HIPAA)** (**Figura 22-12**, pp. 698–700): Logan inicialmente deu **2 (baixo)** ao API Gateway único confiando nas checagens de auth. Todos os demais deram **6 (alto)** (impacto 3 se Admin ou Autoatendimento acessarem prontuários HIPAA × probabilidade média 2 por compartilharem o mesmo gateway) e convenceram Logan. **Mitigação (Figura 22-12)**: Separar em **três API Gateways em cluster** — `Admin API Gateway`, `Nurse API Gateway` e `Diagnostics API Gateway` — garantindo que SOMENTE o `Nurse API Gateway` tenha rota até `Medical Records Management`.

**Cadência Contínua no Ciclo de Vida** (Resumo 22.6, p. 700): Risk storming **não é processo único**. Repita sessões focadas após grandes funcionalidades, em refatorações arquiteturais ou ao final de iterações, com frequência orientada por três fatores explícitos: **(1) frequência de mudanças**, **(2) esforços de refatoração arquitetural** e **(3) desenvolvimento arquitetural incremental**.

### Princípio: Execute Rodadas Iterativas de Risk Storming por Característica Até a Topologia Atender aos Atributos Críticos
- **Regra:** Submeta arquiteturas 'prontas para implementar' a rodadas separadas de Risk Storming para cada característica crítica (ex.: Disponibilidade -> Elasticidade -> Segurança), verificando SLAs de terceiros, aplicando padrões específicos (divisão de banco, padrão Ambulance, cache de surtos, gateways isolados por papel) e repetindo ao longo do ciclo de vida.
- **Por que vale:** Cada rodada focada em uma característica revela pontos cegos estruturais distintos que até um arquiteto experiente (como Logan pontuando o gateway compartilhado como 2) deixa escapar inicialmente.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Especifica os 7 requisitos da Central de Enfermagem (500 req/s, 250 enfermeiros, centenas de milhares em autoatendimento, HIPAA, surtos de gripe/COVID, roteamento por competência) e o desenho inicial de Logan (Figura 22-8, pp. 688–691).
- Percorre a Rodada 1 Disponibilidade (Figuras 22-9 e 22-10: BD 6, Motor 9, Prontuários 2 -> BD Enfermeiros em cluster + BD Casos único; SLA contratual vinculante vs. SLO não vinculante; 99,99% = 52,60 min/ano e 99,90% = 8,77 h/ano).
- Percorre a Rodada 2 Elasticidade (Figura 22-11: Motor 9 -> filas assíncronas + padrão Ambulance com 2 canais + Diagnostics Outbreak Cache Server) e a Rodada 3 Segurança (Figura 22-12: nota 2 de Logan superada por 6 -> 3 API Gateways em cluster para HIPAA), mais a cadência contínua (Seção 22.6, p. 700).

**Inferência:**
- Separar API Gateways por perfil de usuário (Admin, Enfermeiro, Autoatendimento) transforma segurança de uma checagem frágil em código dentro de um perímetro único em uma fronteira estrutural — alinhada à defesa em profundidade.

*O resumo de transformação abaixo sintetiza a evolução arquitetural exata da Figura 22-8 até a Figura 22-12 nas três rodadas do livro.*

### Exemplo Prático (Criado): Evolução Arquitetural da Central de Enfermagem nas 3 Rodadas de Risk Storming (Figs. 22-8 -> 22-12)
- **Cenário:** Validando o desenho 'pronto para implementar' de Logan (Figura 22-8) contra Disponibilidade, Elasticidade (surtos no motor de 500 req/s) e Segurança HIPAA.
- **Implementação:** Execute três rodadas separadas — uma por característica crítica — atualizando o diagrama-base após cada rodada.

```text
Pass 1 (Availability, Figs 22-9..10):
  Central DB (6) -> Clustered Nurse Profile DB + Single-Instance Case DB
  Diagnostics Engine (9) + Medical Records (2) -> Verified SLAs: 99.99% (52.60m/yr) & 99.90% (8.77h/yr)

Pass 2 (Elasticity, Fig 22-11):
  Diagnostics Engine 500 req/s (9) -> Async queues + Ambulance Pattern (Nurse Q vs Self-service Q)
                                      + Diagnostics Outbreak Cache Server for flu/COVID FAQs

Pass 3 (Security / HIPAA, Fig 22-12):
  Single API Gateway (6, overruling Logan's 2) -> 3 Clustered Gateways (Admin, Nurse, Diagnostics)
                                                  Only Nurse Gateway reaches Medical Records Management
```

- **Resultado:** Três falhas graves em produção (queda do roteador via BD, colapso do motor em surtos e exposição HIPAA entre perfis) são eliminadas antes da primeira linha de código.

### Como Aplicar
1. Liste as 3–4 características arquiteturais mais críticas e agende uma rodada dedicada de Risk Storming para cada uma.
2. Para dependências de terceiros, distinga SLAs contratuais vinculantes de SLOs não vinculantes e anote os números validados no diagrama.
3. Quando usuários prioritários e em massa disputam um backend limitado, combine filas assíncronas, padrão Ambulance (canais separados por prioridade) e cache de surtos.
4. Sob fronteiras regulatórias rígidas (como HIPAA), imponha isolamento estrutural (gateways/rotas separadas por perfil) em vez de depender só de checagens em gateway compartilhado.
5. Agende rodadas recorrentes de Risk Storming após grandes entregas ou iterações.
- **Onde usar:** Sistemas regulados, sujeitos a picos ou com múltiplos perfis de usuário antes da implementação inicial e a cada grande evolução arquitetural.
- **Quando NÃO usar:** Não trate um único workshop pré-lançamento como aprovação definitiva — novas funcionalidades e perfis de carga introduzem riscos continuamente.
- **Verificação:** Cada rodada focou em uma característica, SLAs externos foram validados contratualmente e há cadência recorrente pós-iteração agendada?

### Trade-Offs e Erros Comuns
- **Três API Gateways isolados por perfil vs. um API Gateway compartilhado (Fig. 22-12, pp. 698–700)** Adiciona clusters de gateway para implantar e monitorar, em troca de eliminar erros de roteamento entre perfis que violariam a HIPAA.
- [Erro comum] Confundir um SLO não vinculante do fornecedor com um SLA contratual ao encerrar um risco de disponibilidade.
- [Erro comum] Adicionar uma única fila assíncrona sem priorizar usuários críticos (deixando 250 enfermeiros presos atrás de centenas de milhares de acessos de autoatendimento).
- [Erro comum] Rodar Risk Storming uma única vez antes da v1 e nunca mais repetir conforme o sistema evolui.

### Links
- [applies] **event-driven-architecture/sec-15-3-async-capabilities-and-trade-offs**: As filas de contrapressão e canais prioritários do padrão Ambulance na Rodada 2 aplicam diretamente o nivelamento de carga assíncrono do Capítulo 15.

- **Termos de busca:** nurse hotline diagnostic system HIPAA 500 requests per second 250 nurses SLA vs SLO 99.99% 52.60 minutes 99.90% 8.77 hours Ambulance pattern Diagnostics Outbreak Cache Server three API Gateways Logan continuous risk storming padrão ambulance

---

## Todas as 12 Figuras Inspecionadas (Redesenhos Originais)

### Figure 22-1 (p. 669, PDF 669) — Matriz para Determinar o Risco da Arquitetura
- **O que mostra:** Matriz 3×3 multiplicando Impacto Geral (1–3) por Probabilidade (1–3) gerando Baixo (1–2, verde), Médio (3–4, amarelo) e Alto (6–9, vermelho).
- **Como ler:** Selecione primeiro a linha de Impacto, depois a coluna de Probabilidade (desconhecida = 3) e leia o produto na interseção.
- **Insight:** Converter opiniões subjetivas em números de Impacto × Probabilidade cria uma base compartilhada para triagem arquitetural.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-1.svg

```text
Impact\Likelihood | Low(1) | Med(2) | High(3)
Low(1)            |   1    |   2    |    3
Med(2)            |   2    |   4    |    6
High(3)           |   3    |   6    |    9
```

### Figure 22-2 (p. 672, PDF 672) — Exemplo de uma Avaliação de Risco Padrão
- **O que mostra:** Grade 5×4 de Avaliação de Risco de e-commerce pontuando Escalabilidade, Disponibilidade, Desempenho, Segurança e Integridade de Dados em quatro domínios com totais por linha e coluna.
- **Como ler:** Compare somas por linha (Integridade de dados=17 maior, Disponibilidade=10 menor) e por coluna (Cadastro=24 maior, Atendimento=8 menor).
- **Insight:** Agregar risco quantificado em contextos de domínio identifica imediatamente tanto o critério quanto o domínio mais arriscados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-2.svg

```text
Criteria: Scalability(11) Availability(10) Performance(15) Security(11) DataIntegrity(17) | Domains: CustReg(24) CatChk(21) Fulfill(8) Ship(11)
```

### Figure 22-3 (p. 674, PDF 674) — Filtrando a Avaliação de Riscos para Mostrar Apenas Riscos Elevados
- **O que mostra:** A mesma grade 5×4 sem notas baixas (1–2) e médias (3–4), exibindo apenas células 6–9 (totais: Integridade 15, Cadastro 15, Checkout 12, Envio 6).
- **Como ler:** Contraste células em branco com os cinco focos 6–9 destacados para captar prioridades executivas em segundos.
- **Insight:** Melhorar a relação sinal-ruído filtrando riscos baixos/médios torna apresentações a stakeholders muito mais claras.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-3.svg

```text
High-only (>=6): Scalability[Chk=6], Performance[Ship=6], Security[Reg=6], DataIntegrity[Reg=9,Chk=6]
```

### Figure 22-4 (p. 676, PDF 676) — Mostrando a Direção do Risco Usando Triângulos
- **O que mostra:** Avaliação 5×4 acrescida de formas direcionais alimentadas por funções de aptidão: triângulo para cima = piorando, para baixo = melhorando, círculo = inalterado, com legenda.
- **Como ler:** Observe cor/número e direção: Integridade de dados piora em 3 domínios enquanto Segurança e Disponibilidade melhoram em Cadastro e Checkout.
- **Insight:** Adicionar trajetória transforma um retrato estático em painel de alerta precoce — sempre inclua legenda.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-4.svg

```text
Legend: ^ worsening | v improving | o unchanged -> DataIntegrity: 9(o) 6(^) 1(^) 1(^); Security: 6(v) 3(v) 1(o) 1(o)
```

### Figure 22-5 (p. 680, PDF 680) — Exemplo de Diagrama de Arquitetura para uma Sessão de Risk Storming
- **O que mostra:** Arquitetura base com Elastic Load Balancer -> instâncias EC2 (Nginx + 3 Application services) -> MySQL, Redis cache, MongoDB logging e Push Expansion / iOS / Android push servers.
- **Como ler:** Siga o fluxo de cima para baixo do ELB pelos serviços EC2 até os bancos e lateralmente para os servidores push.
- **Insight:** Toda sessão de Risk Storming começa distribuindo um diagrama atualizado compartilhado para que todos analisem a mesma topologia.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-5.svg

```text
ELB -> EC2[Nginx -> 3x App Services] -> {MySQL, Redis, MongoDB} & [Push Expansion / iOS / Android]
```

### Figure 22-6 (p. 684, PDF 684) — Identificação Inicial das Áreas de Risco
- **O que mostra:** Post-its individuais da Fase 1 colados na Figura 22-5: ELB [3,3,6], Push Expansion [9], MySQL [3,3,3], Redis [9], MongoDB [2,2,2].
- **Como ler:** Identifique nós unânimes (MySQL=3, MongoDB=2) versus nós divergentes ou de voz solitária (ELB 3/3/6, Push Expansion 9, Redis 9) para debate na Fase 2.
- **Insight:** Colar pontuações individuais juntas preserva alertas minoritários (histórico de quedas ou tecnologia desconhecida) que o pensamento de grupo apagaria.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-6.svg

```text
Stickies: ELB[3,3,6] | PushExpansion[9] | MySQL[3,3,3] | Redis[9] | MongoDB[2,2,2]
```

### Figure 22-7 (p. 687, PDF 687) — Consenso Sobre as Áreas de Risco
- **O que mostra:** Post-its consolidados após o debate da Fase 2: ELB [3], Push Expansion [9], MySQL [3], Redis [9], MongoDB [2].
- **Como ler:** Compare com a Figura 22-6: ELB convergiu para 3 (cluster), enquanto ambos os 9 solitários (quedas no Push Expansion e Redis desconhecido por Devon) permaneceram em 9.
- **Insight:** O consenso direciona a mitigação para os verdadeiros riscos nível 9 — incluindo desconhecimento da equipe sobre uma tecnologia.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-7.svg

```text
Consensus: ELB[3] | PushExpansion[9] | MySQL[3] | Redis[9] | MongoDB[2]
```

### Figure 22-8 (p. 690, PDF 690) — Arquitetura de Alto Nível para um Sistema de Diagnóstico de Enfermagem
- **O que mostra:** Desenho inicial de Logan: Call Accepter/Router, 3 UIs web (Nurse, Admin, Self-service), um API Gateway em cluster + Auth, 4 serviços REST, um Banco Central e 2 sistemas externos.
- **Como ler:** Observe como os três perfis passam por um único API Gateway e como Call Router, Nurse Profile e Case Management compartilham um único Banco Central.
- **Insight:** Mesmo um diagrama inicial limpo e revisado pode ocultar riscos críticos de Disponibilidade, Elasticidade e HIPAA até passar por Risk Storming.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-8.svg

```text
[Nurse/Admin/Self-svc UIs] -> [Single API Gateway] -> {NurseProfile, CaseMgmt, MedRecords, DiagEngine} -> (Central DB) + [Ext MedRec / Ext Diag]
```

### Figure 22-9 (p. 692, PDF 692) — Áreas de Risco de Disponibilidade Identificadas pela Equipe
- **O que mostra:** Post-its de disponibilidade da Rodada 1 sobre a Figura 22-8: Banco central [6], Intercâmbio externo de prontuários [2], Motor externo de diagnóstico [9].
- **Como ler:** Foque nas três dependências inferiores: serviços/gateway em cluster são resilientes, mas o Banco Central (6) e o motor externo sem SLA (9) ameaçam a operação.
- **Insight:** Disponibilidade desconhecida de terceiros recebe nota 9 automaticamente até a verificação de SLAs contratuais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-9.svg

```text
Availability stickies: Central DB [6] | External Medical Records [2] | External Diagnostics Engine [9]
```

### Figure 22-10 (p. 694, PDF 694) — Mitigando Riscos de Disponibilidade com Bancos Separados e SLAs
- **O que mostra:** Banco central dividido em Banco de Perfis de Enfermeiros em cluster + Banco de Casos único, mais SLAs verificados (99,9% e 99,99%) sob os sistemas externos.
- **Como ler:** Verifique a divisão de bancos (mantendo Call Router ativo mesmo se o BD de casos cair) e os selos contratuais de SLA.
- **Insight:** Divisão cirúrgica de bancos + verificação contratual de SLA mitiga disponibilidade sem superengenharia na persistência de notas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-10.svg

```text
Split DB: [Clustered Nurse Profile DB] + [Case DB] | External SLAs: MedRec 99.9% (8.77h/yr) | DiagEngine 99.99% (52.60m/yr)
```

### Figure 22-11 (p. 697, PDF 697) — Modificações na Arquitetura para Tratar o Risco de Elasticidade
- **O que mostra:** O API Gateway agora fala com a Diagnostics Engine Interface por dois canais assíncronos prioritários (Nurse queue e Self-service queue — padrão Ambulance) e descarrega surtos no novo Diagnostics Outbreak Cache.
- **Como ler:** Observe a seção destacada à direita: tráfego de surtos vai ao cache via REST, enquanto demais chamadas entram em filas priorizando enfermeiros antes do gargalo de 500 req/s.
- **Insight:** Combinar filas de contrapressão, priorização Ambulance e cache de surtos resolve elasticidade sem alterar o teto de 500 req/s do terceiro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-11.svg

```text
API Gateway --[Nurse Q | Self-svc Q]--> Diagnostics Engine Interface | API Gateway --{REST}--> Diagnostics Outbreak Cache
```

### Figure 22-12 (p. 700, PDF 700) — Modificações na Arquitetura para Tratar o Risco de Segurança (HIPAA)
- **O que mostra:** Arquitetura final substituindo o API Gateway único por três gateways em cluster — Admin, Nurse e Diagnostics — garantindo que apenas tráfego de enfermeiros alcance Medical Records Management.
- **Como ler:** Siga cada UI para baixo: Admin -> Admin Gateway -> Nurse Profile; Autoatendimento -> Diagnostics Gateway -> Filas/Cache; Enfermeiro -> Nurse Gateway (Case + Medical Records) e Diagnostics Gateway.
- **Insight:** Isolar API Gateways por papel de usuário transforma conformidade HIPAA em fronteira estrutural garantida em vez de aposta em checagem única.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-12.svg

```text
Admin UI -> Admin GW -> NurseProfile | Nurse UI -> Nurse GW -> {CaseMgmt, MedRecords} & Diag GW | Self-svc -> Diag GW -> {Queues, Outbreak Cache}
```
