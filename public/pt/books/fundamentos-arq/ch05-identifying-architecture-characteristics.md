# FSA2 Capítulo 5: Identificação das Características Arquiteturais

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 120–143 (PDF 120–143)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch05-identifying-architecture-characteristics
- **Cobertura do Ledger:** 11 extracted, 6 merged, 0 skipped (17/17 accounted; pending Step 4 blind exam)

> **Resumo direto:** Arquitetos descobrem características arquiteturais direcionadoras em três fontes: preocupações do domínio de negócio (superando o problema de 'perda na tradução' pela Tabela 5-1 e decompondo características compostas como agilidade ou precificação de fundos em partes mensuráveis), requisitos explícitos do projeto e conhecimento implícito do domínio (como procrastinação de estudantes nos últimos 10 minutos ou integridade de dados médicos). Praticada por meio dos Katas de Arquitetura de Ted Neward (percorrido ponta a ponta com Silicon Sandwiches, contrastando escalabilidade vs. elasticidade e arquitetura vs. design), a etapa final evita superespecificação estilo Vasa limitando características direcionadoras a ~7 na Planilha de Características Arquiteturais e escolhendo colaborativamente um Top 3 sem ordem rígida.

## §5.1 · Traduzindo Preocupações do Domínio (Tabela 5-1) e Decompondo Características Compostas (pp. 120–124)

> **Ideia simples:** Stakeholders de negócio falam em fusões e aquisições, tempo de mercado e satisfação do usuário, enquanto arquitetos falam em interoperabilidade, implantabilidade e tolerância a falhas. Traduza objetivos de negócio sistematicamente pela Tabela 5-1 e sempre decomponha termos compostos (como 'agilidade' ou 'precificação de fim de dia no prazo') em todas as '-ilidades' mensuráveis subjacentes para não assar um bolo sem farinha.

Richards e Ford identificam pelo menos **três fontes** para descobrir características arquiteturais (p. 120): (1) **preocupações do domínio** trazidas por stakeholders, (2) **requisitos explícitos do projeto** e (3) **conhecimento implícito do domínio** internalizado por arquitetos experientes no setor (ex.: um arquiteto de software médico sabe automaticamente que integridade de dados e zero perda de mensagens são vitais). Como stakeholders falam em *fusões e aquisições, satisfação do usuário, tempo de mercado, vantagem competitiva e prazo/orçamento* enquanto arquitetos falam em *interoperabilidade, implantabilidade, tolerância a falhas e escalabilidade*, ocorre o problema clássico de **'perda na tradução'** (p. 121). A **Tabela 5-1** (p. 122) traduz cinco preocupações recorrentes diretamente em '-ilidades' candidatas: ex., *Fusões e aquisições* → interoperabilidade, escalabilidade, adaptabilidade, extensibilidade; *Tempo de mercado* → agilidade, testabilidade, implantabilidade; *Prazo e orçamento* → simplicidade, viabilidade.

A Seção 5.2 alerta para uma armadilha sutil: **características arquiteturais compostas** (pp. 122–124) — termos guarda-chuva sem uma única métrica objetiva que agregam várias características mensuráveis. Por exemplo, **agilidade** não tem medida única; ela se decompõe em *implantabilidade, modularidade e testabilidade*. Focar apenas em uma parte de um composto é como *esquecer a farinha na massa do bolo*. Richards e Ford provam isso com um exemplo regulatório financeiro (p. 123): um stakeholder diz *'Precisamos concluir a precificação de fundos no fim do dia no prazo.'* Um arquiteto ingênuo otimiza apenas **desempenho**, mas o sistema ainda falha se não atender igualmente **disponibilidade** (estar no ar na hora certa), **escalabilidade** (acompanhar o aumento de fundos), **confiabilidade** (não travar no meio), **recuperabilidade** (retomar a partir de 85% após falha) e **auditabilidade** (garantir que os preços calculados estejam corretos).

### Princípio: Traduza a Linguagem de Negócio e Decomponha Toda '-ilidade' Composta
- **Regra:** Traduza cada preocupação de domínio dos stakeholders em '-ilidades' explícitas pela Tabela 5-1 e decomponha qualquer capacidade composta (como agilidade ou SLAs regulatórios em lote) em todo o seu conjunto de subcaracterísticas mensuráveis.
- **Por que vale:** Otimizar apenas a fatia mais óbvia de um composto (ex.: velocidade pura do lote ignorando retomada aos 85% ou precisão dos cálculos) deixa riscos críticos de negócio descobertos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Identifica três fontes de características arquiteturais: preocupações do domínio, requisitos explícitos e conhecimento implícito do domínio (citando integridade de dados em equipamentos médicos) (p. 120).
- Descreve o problema de 'perda na tradução' entre negócio e arquitetura, fornecendo a Tabela 5-1 mapeando 5 preocupações (Fusões e aquisições, Tempo de mercado, Satisfação do usuário, Vantagem competitiva, Prazo e orçamento) para '-ilidades' (pp. 121–122).
- Define características arquiteturais compostas (ex.: agilidade = implantabilidade + modularidade + testabilidade) e ilustra o antipadrão 'bolo sem farinha' com a precificação regulatória de fundos no fim do dia exigindo desempenho + disponibilidade + escalabilidade + confiabilidade + recuperabilidade (retomar de 85%) + auditabilidade (pp. 122–124).

**Inferência:**
- Sempre que um executivo declarar um grande objetivo de negócio ('lançar mais rápido', 'zero multas regulatórias', 'adquirir 3 concorrentes'), trate-o como composto e pergunte 'o que falha se resolvermos apenas a parte mais óbvia?'
- Mapear preocupações do domínio via Tabela 5-1 dentro de um ADR cria rastreabilidade direta do investimento técnico até as prioridades executivas.

*A decomposição composta de fechamento de folha de pagamento abaixo é um exemplo criado inspirado na precificação de fundos do livro (p. 123).*

### Exemplo Prático (Criado): Decompondo uma Preocupação Composta: 'A Folha Mensal Precisa Liquidar até as 17:00'
- **Cenário:** A liderança de RH diz à engenharia: 'A folha demora demais — precisamos concluir os 250.000 cálculos antes do corte bancário das 17:00.'
- **Implementação:** Recuse otimizar apenas velocidade de CPU; decomponha a preocupação composta nas seis características mensuráveis subjacentes.

```text
Stakeholder Concern: 'Finish 250k payroll calculations before 17:00 bank cutoff'

Composite Unpacking (Avoiding 'Cake Without Flour'):
  1. Performance    -> Batch completes in < 45 min at 250k rows
  2. Availability   -> Processing cluster & tax-table API reachable on cutoff day
  3. Scalability    -> Stays < 45 min as company acquires subsidiaries (250k -> 1M employees)
  4. Reliability    -> Zero silent row drops under DB contention
  5. Recoverability -> Idempotent checkpoints resume from row 210,000 if worker crashes at 84%
  6. Auditability   -> Immutable calculation trace per employee for labor-law audits
```

- **Resultado:** Adicionar recuperabilidade por checkpoints e auditabilidade junto à velocidade impede que uma queda às 16:40 obrigue um reinício total perdendo o corte bancário.

### Como Aplicar
1. Entreviste stakeholders na linguagem do domínio deles (nunca abra com um questionário de 30 '-ilidades').
2. Mapeie cada preocupação de negócio pela Tabela 5-1 para características arquiteturais candidatas.
3. Sinalize cada meta guarda-chuva/composta ('agilidade', 'fechamento no prazo', 'satisfação do usuário') e pergunte o que mais precisa funcionar para não falhar.
4. Associe uma métrica objetiva concreta a cada subcaracterística decomposta (preparando as funções de aptidão do Cap. 6).
- **Onde usar:** Entrevistas de descoberta com stakeholders, decomposição de SLAs, planejamento de M&A e sistemas regulatórios em lote.
- **Quando NÃO usar:** Não transforme decomposições compostas em 20 prioridades máximas simultâneas — decomponha primeiro por completude e depois filtre e limite na Seção 5.5.
- **Verificação:** Para cada meta de negócio de alto nível no seu brief (ex.: 'agilidade' ou 'liquidação rápida'), você listou todas as '-ilidades' atômicas mensuráveis para não faltar 'farinha'?

### Trade-Offs e Erros Comuns
- **Tratar 'Agilidade' como meta única vs. decompô-la em Implantabilidade + Modularidade + Testabilidade?** Deixar agilidade sem decomposição convida promessas imensuráveis; decompô-la expõe gargalos reais (como releases manuais lentos ou módulos sem testes) que a equipe consegue resolver.
- [Erro comum] A barreira 'Perda na Tradução': perguntar a executivos 'Vocês querem interoperabilidade ou tolerância a falhas?' em vez de traduzir suas preocupações de negócio.
- [Erro comum] O antipadrão 'Bolo Sem Farinha': otimizar apenas desempenho bruto num SLA composto omitindo recuperabilidade, confiabilidade e auditabilidade.

### Links
- [prerequisite] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: Decompor '-ilidades' compostas em traços atômicos mensuráveis é pré-requisito obrigatório para as funções de aptidão operacionais, estruturais e de processo do Capítulo 6.

- **Termos de busca:** domain concerns lost in translation Table 5-1 mergers acquisitions time to market user satisfaction competitive advantage time budget composite characteristics agility deployability modularity testability end-of-day fund pricing 85% recoverability auditability

---

## §5.2 · Katas de Arquitetura e Estudo Silicon Sandwiches: Explícitas, Implícitas, Escalabilidade vs. Elasticidade e Design vs. Arquitetura (pp. 124–139)

> **Ideia simples:** Como arquitetos projetam talvez meia dúzia de grandes sistemas na carreira, os Katas de Arquitetura de Ted Neward funcionam como laboratório de prática. Percorrer o Silicon Sandwiches mostra como decodificar texto de domínio em '-ilidades' explícitas e implícitas, separar nitidamente Escalabilidade (crescimento contínuo, Fig. 5-1) de Elasticidade (picos nas refeições, Fig. 5-2), evitar fragilidade com terceiros e decidir colaborativamente se Personalização fica na Arquitetura (Microkernel) ou no Design (Template Method).

Extrair características combina requisitos escritos com intuição real do domínio — exemplificado pelo caso da **matrícula universitária** (p. 124): 1.000 estudantes com janela de 10 horas *não* chegam uniformemente a 100/hora; conhecer a procrastinação estudantil avisa que todos os 1.000 tentarão se inscrever nos **últimos 10 minutos**. Para treinar essa habilidade, Ted Neward criou os **Katas de Arquitetura** (quadro da p. 125, citando Fred Brooks: *'Como conseguimos grandes designers? Grandes designers projetam, claro'*), atualizados por Richards e Ford com quatro seções: **Descrição, Usuários, Requisitos e Contexto Adicional**.

O kata **Silicon Sandwiches** (rede nacional franqueada de sanduíches lançando pedidos online, *milhares — um dia milhões — de usuários*, retirada/entrega, mapas/trânsito externos, acesso móvel, promoções nacionais e locais, pagamento online/loja/entrega, expansão internacional e mão de obra barata, pp. 126–139) demonstra a extração disciplinada: (1) **Escalabilidade** (Fig. 5-1: crescimento gradual contínuo, ex.: reservas de hotel) vem de *milhares → milhões*; (2) **Elasticidade** (Fig. 5-2: picos abruptos, ex.: ingressos de show ou horário de almoço) esconde-se no comportamento do domínio; (3) **Desempenho** deve ser definido em conjunto com baselines de escalabilidade; (4) **Resiliência sem fragilidade** — se a API externa de trânsito cair, degrade graciosamente em vez de derrubar os pedidos; (5) **Triagem Design/UX vs. Arquitetura** — acesso móvel → web otimizada para mobile em parceria com UX, expansão internacional → i18n em design, mão de obra barata → usabilidade, franquias → viabilidade/custo, pagamento por terceiros → boa higiene de segurança sem superespecificar estrutura (superespecificar prejudica tanto quanto subespecificar!); e (6) **Implícitas** — Disponibilidade, Estabilidade (sem quedas de sessão no pedido) e Segurança básica.

Por fim, **Personalização** (receitas, promoções e rotas locais) ilustra o clássico **trade-off Design vs. Arquitetura** (quadro da p. 138): suportá-la estruturalmente via **Microkernel** (plugins) OU no design da aplicação via padrão **Template Method** — decidindo colaborativamente com desenvolvedores, tech leads, operações e analistas de domínio para evitar o **Antipadrão da Torre de Marfim**. Ecoando a frase de Mark Richards (p. 137) — *'Não existem respostas erradas em arquitetura, apenas respostas caras'* — o exercício de poda pergunta (p. 139): *'Qual característica é a menos importante se precisarmos eliminar uma?'* Em Silicon Sandwiches, Personalização (delegada ao design) ou Desempenho (prioridade relativa menor que Escalabilidade/Disponibilidade) podem sair do topo arquitetural.

Detalhes operacionais essenciais do formato de kata e do estudo Silicon Sandwiches (pp. 125–126, 134–139): (1) A palavra **kata** vem das **artes marciais japonesas**, designando um exercício individual de treino que enfatiza forma e técnica adequadas (p. 125); ao atualizar o formato original de Ted Neward em `fundamentalsofsoftwarearchitecture.com`, **Richards e Ford adicionaram especificamente a seção `Contexto adicional` (`Additional context`)** para tornar os exercícios mais realistas (p. 126). (2) No requisito móvel de Silicon Sandwiches (p. 134), optar por uma aplicação web otimizada para celulares motiva características específicas de desempenho como **otimizar o tempo de carregamento da página** e outros fatores sensíveis a dispositivos móveis; em franquias/viabilidade (p. 135), avalia-se inclusive se cabe uma **arquitetura sacrificial** simples. (3) No quadro *Design Versus Arquitetura e Trade-Offs* (p. 138), escolher entre **arquitetura Microkernel** vs. padrão de projeto **Template Method** apoia-se em **três perguntas exatas**: **(a) Existem boas razões para *não* implementar uma arquitetura microkernel (como desempenho e acoplamento)? (b) Outras características arquiteturais desejáveis ficam mais difíceis em um design do que no outro? (c) Quanto custaria suportar todas as características arquiteturais na arquitetura versus no design?** (4) Em características implícitas (pp. 137, 139), higiene de segurança inclui não trafegar números de cartão em texto puro nem armazenar dados em excesso; e no exercício de *'eliminar a menos importante'* (p. 139), arquitetos tendem a **eliminar características explícitas antes das implícitas**, pois muitas implícitas sustentam o sucesso global.

### Princípio: Separe Crescimento de Picos e Pode '-ilidades' Menos Críticas Colaborativamente
- **Regra:** Extraia '-ilidades' explícitas e ocultas no domínio (separando Escalabilidade de Elasticidade), evite fragilidade por integrações externas, avalie 'arquitetura vs. design' colaborativamente para fugir da Torre de Marfim e pode as candidatas menos críticas.
- **Por que vale:** Superespecificar características (como forçar infraestrutura pesada de segurança ou Microkernel quando higiene de código ou Template Method bastam) infla custo e complexidade tão perigosamente quanto omitir direcionadores críticos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra conhecimento implícito de domínio com 1.000 universitários tentando se matricular nos últimos 10 minutos de uma janela de 10 horas (p. 124).
- Credita Ted Neward pelos Katas de Arquitetura (citando Fred Brooks) e lista as 4 seções: Descrição, Usuários, Requisitos e Contexto Adicional (pp. 125–126).
- Percorre linha por linha o Silicon Sandwiches (pp. 126–139), contrastando Escalabilidade (Fig. 5-1, hotéis) vs. Elasticidade (Fig. 5-2, ingressos de show / picos nas refeições), degradação graciosa se mapas/trânsito caírem, web mobile vs. apps nativos, i18n, viabilidade de franquias, higiene em pagamentos terceirizados e disponibilidade/estabilidade implícitas.
- Cita Mark Richards ('Não há respostas erradas em arquitetura, apenas respostas caras', p. 137), apresenta o quadro Microkernel vs. Template Method alertando contra o Antipadrão Torre de Marfim (p. 138) e recomenda podar a característica menos importante (p. 139).
- Explica a etimologia japonesa de kata nas artes marciais (treino individual enfatizando forma e técnica, p. 125) e informa que Richards e Ford adicionaram a seção 'Contexto adicional' ao formato de Ted Neward para maior realismo (p. 126).
- Observa em acessibilidade móvel (p. 134) que um web app otimizado para celular exige otimizar o tempo de carregamento da página e características móveis, e cita avaliar arquitetura sacrificial em viabilidade (p. 135).
- Lista as três perguntas exatas de trade-off entre Microkernel e Template Method na p. 138 e afirma na p. 139 que arquitetos tendem a descartar características explícitas antes das implícitas (além de higiene de segurança com cartões/dados na p. 137).

**Inferência:**
- Rodar Katas de Arquitetura internos de 60 minutos sobre problemas realistas da empresa é uma das formas de maior retorno para treinar desenvolvedores seniores em trade-offs sem arriscar orçamentos de produção.
- Note como 'Desempenho' em Silicon Sandwiches é explicitamente acoplado a 'Escalabilidade' (latência base com 1 usuário vs. latência aceitável com 100 mil simultâneos) — nunca especifique latência sem a condição de carga concorrente.

*O checklist de decodificação linha a linha abaixo sintetiza o padrão exato de triagem do Silicon Sandwiches para reuso em qualquer especificação real.*

### Exemplo Prático (Criado): Blueprint de Extração Silicon Sandwiches: Separando Arquitetura de Design e UX
- **Cenário:** Uma equipe roda um kata de 60 minutos sobre Silicon Sandwiches e precisa evitar superespecificar 14 características numa arquitetura cara e inviável.
- **Implementação:** Classifique cada item de requisito/contexto em Característica Arquitetural, Design de Aplicação, UX ou Degradação Graciosa.

```text
Kata Input                                | Classification & Architectural Decision
------------------------------------------|------------------------------------------------------------------
Thousands -> millions of users            | ARCH (Explicit): Scalability (Fig. 5-1)
Meal-time ordering rushes                 | ARCH (Domain-Implicit): Elasticity (Fig. 5-2)
External map/traffic API integration      | RESILIENCE: Degrade gracefully (never fail checkout if map down)
Mobile accessibility                      | UX + Perf budget: Mobile-first Web App (avoid costly native apps)
National & local specials/recipes         | TRADE-OFF: Architecture (Microkernel) vs. Design (Template Method)
Online payment (via 3rd-party gateway)    | DESIGN HYGIENE: Standard TLS/tokenization; no custom security arch
Overseas expansion + low-cost labor       | DESIGN/UX: i18n patterns + intuitive UI (not macro-structure)
Franchised owners                         | CONSTRAINT: Feasibility (cost/time) -> keep architecture lean
```

- **Resultado:** Um kata extenso de 10 itens se reduz limpa e objetivamente a 3–5 direcionadores estruturais reais (Escalabilidade, Elasticidade, Disponibilidade/Estabilidade, mais Desempenho/Personalização opcionais) prontos para o Top 3.

### Como Aplicar
1. Leia cada linha de usuários, requisitos e contexto adicional separadamente marcando se afeta macroestrutura, design de aplicação ou UX.
2. Verifique explicitamente o formato do tráfego: crescimento contínuo (Escalabilidade, Fig. 5-1), picos súbitos (Elasticidade, Fig. 5-2) ou ambos.
3. Inspecione integrações externas contra fragilidade desnecessária: defina degradação graciosa caso APIs de terceiros caiam.
4. Em traços fronteiriços (como Personalização), colabore com desenvolvedores e Ops para pesar estilo estrutural (Microkernel) vs. padrão de código (Template Method).
5. Aplique o teste de estresse 'eliminar a menos importante' para evitar superespecificação antes de fechar a lista.
- **Onde usar:** Workshops de descoberta de produto, sessões de treino com Katas de Arquitetura e prevenção contra superengenharia de Torre de Marfim.
- **Quando NÃO usar:** Não conduza descoberta arquitetural sozinho em sala fechada — Richards e Ford alertam explicitamente que decidir Microkernel vs. Template Method sem desenvolvedores e Ops cria o Antipadrão Torre de Marfim.
- **Verificação:** Sua equipe distinguiu explicitamente Escalabilidade de Elasticidade, identificou ao menos um padrão implícito de pico/sobrevivência do domínio e testou qual característica poderia migrar com segurança da arquitetura para o design?

### Trade-Offs e Erros Comuns
- **Suportar Personalização via Arquitetura (plugins Microkernel) vs. Design (Template Method)?** Microkernel isola personalizações locais estruturalmente para mudanças frequentes e independentes, mas pode conflitar com alta elasticidade/escalabilidade; Template Method deixa a macroarquitetura livre para otimizar Elasticidade/Disponibilidade resolvendo variações no código.
- [Erro comum] Confundir Escalabilidade (crescimento contínuo) com Elasticidade (picos súbitos como horários de refeição ou matrículas nos últimos 10 minutos).
- [Erro comum] Criar dependências rígidas e frágeis em APIs externas não críticas (deixar uma queda de mapa de trânsito derrubar o checkout principal).
- [Erro comum] O Antipadrão Torre de Marfim: decidir trade-offs entre arquitetura e design isoladamente de desenvolvedores, UX e operações.

### Links
- [extends] **fundamentos-arq/microkernel-architecture**: O Capítulo 13 aprofunda a topologia de plugins Microkernel avaliada aqui para a personalização local do Silicon Sandwiches.
- [extends] **fundamentos-arq/architecture-styles-foundations**: O Capítulo 9 revisita o Silicon Sandwiches para comparar particionamento técnico vs. por domínio.

- **Termos de busca:** architecture katas Ted Neward Fred Brooks Silicon Sandwiches university registration 1000 students 10 minutes scalability elasticity Fig 5-1 Fig 5-2 graceful degradation microkernel template method ivory tower antipattern no wrong answers only expensive ones Japanese martial arts kata Additional context mobile page load time sacrificial architecture Microkernel vs Template Method three questions drop explicit before implicit

---

## §5.3 · Evitando o Caso Vasa: Limite de ~7 e Escolha Colaborativa de um Top 3 Sem Ordem (Fig. 5-3) (pp. 140–143)

> **Ideia simples:** Se você entregar aos stakeholders um cardápio gigante de '-ilidades' perguntando quais eles querem, a resposta será sempre 'Todas!' — afundando o projeto como o navio sueco Vasa de 1628. Use a Planilha de Características Arquiteturais (Fig. 5-3) para limitar direcionadoras a ~7 espaços, puxar implícitas críticas apenas quando exigirem estrutura especial, estacionar excedentes em 'Outras consideradas' e escolher o Top 3 em *qualquer* ordem para fechar consenso rápido.

Cada característica arquitetural extra complica o design *antes mesmo* de os desenvolvedores começarem a resolver o problema de negócio. Tentar criar uma 'arquitetura genérica' que suporte tudo repete a maior catástrofe histórica de superespecificação: **Estudo de Caso: O Vasa** (quadro da p. 140). Construído entre 1626 e 1628 para o rei sueco Gustavo Adolfo, o navio violou todos os trade-offs navais — misturando transporte de tropas e navio de guerra, adicionando um segundo convés de canhões e dobrando o peso da artilharia porque os construtores não conseguiram dizer 'não' ao rei. Ao navegar no porto de Estocolmo e disparar uma única salva de canhão, o casco pesado demais virou e afundou na hora (resgatado em 1961 e hoje em museu em Estocolmo).

Para impedir que stakeholders respondam 'Todas!' na descoberta, Richards e Ford fornecem a **Planilha de Características Arquiteturais** (Figura 5-3, pp. 141–143, disponível em `developertoarchitect.com/resources.html`) para workshops interativos. Seu desenho impõe escassez deliberada: (1) **Coluna esquerda — Características direcionadoras (7 linhas + caixas Top 3)**: 7 é um limite cognitivo intencional (6 ou 8 também servem) que trava listas inchadas; (2) **Coluna superior direita — Características implícitas** pré-preenchidas com **Viabilidade (custo/prazo), Segurança, Manutenibilidade e Observabilidade**: puxadas para a esquerda *apenas* quando exigirem estrutura especial; (3) **Coluna inferior direita — Outras consideradas**: registra candidatas deslocadas quando uma característica mais forte ocupa uma das 7 vagas (validando a fala dos stakeholders sem poluir o design); e (4) **Passo final — Escolher o Top 3 em QUALQUER ordem**: tentar impor um ranking rígido de 1 a 7 desperdiça tempo e gera conflitos estéreis, enquanto fechar um **Top 3 sem ordem** gera consenso rápido e dá critérios decisivos para cada trade-off futuro.

### Princípio: Limite a ~7 Características Direcionadoras; Consenso em Top 3 Sem Ordem
- **Regra:** Conduza um workshop colaborativo limitando características direcionadoras a ~7 vagas, movendo excedentes para 'Outras consideradas' e travando um Top 3 sem ordem em vez de perder semanas discutindo quem é nº 1 vs. nº 2.
- **Por que vale:** Escassez explícita força trade-offs reais de negócio desde o início (evitando um Vasa que afunda) enquanto abrir mão de ordenação rígida elimina impasses entre stakeholders.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Alerta contra 'arquiteturas genéricas' que tentam suportar todas as '-ilidades' e relata o estudo de caso do navio sueco Vasa (1626–1628, Rei Adolfo, dois conveses, canhões em dobro, virou na primeira salva no porto de Estocolmo, resgatado em 1961) (p. 140).
- Observa que entregar uma lista longa aos stakeholders perguntando quais desejam sempre resulta em 'Todas!' (p. 141).
- Apresenta a Planilha de Características Arquiteturais (Figura 5-3, pp. 141–143, em developertoarchitect.com/resources.html) com 7 vagas Direcionadoras + caixas Top 3 à esquerda, Implícitas (`Viabilidade (custo/prazo)`, `Segurança`, `Manutenibilidade`, `Observabilidade`) no topo direito e `Outras consideradas` embaixo.
- Explica explicitamente por que tentar priorizar em ordem estrita é uma tarefa tola que gera frustração e desacordo, recomendando escolher o Top 3 em *qualquer* ordem para gerar consenso (p. 143).

**Inferência:**
- A caixa 'Outras consideradas' é um golpe de mestre em facilitação política (Expectativa 8 do Cap. 1): stakeholders aceitam muito melhor a despriorização quando sua preocupação fica visivelmente registrada em vez de descartada verbalmente.
- Nunca inicie a seleção de estilo arquitetural da Parte II (Cap. 19) sem uma planilha Top 3 validada — sem ela, toda comparação de estrelas entre estilos degenera em opinião subjetiva.

*O roteiro facilitado de workshop de 45 minutos para o Top 3 abaixo é uma operacionalização criada a partir da Figura 5-3 para sessões reais de alinhamento.*

### Exemplo Prático (Criado): Conduzindo um Workshop de 45 Minutos com a Planilha de Características Arquiteturais
- **Cenário:** Quatro executivos (Produto, Vendas, Segurança, Operações) submetem 14 '-ilidades' conflitantes para o lançamento de uma bilheteria B2C.
- **Implementação:** Projete a Figura 5-3 no quadro, imponha o teto de 7 vagas, estacione o excedente em 'Outras consideradas' e convirja para um Top 3 sem ordem.

```text
Step 1 (15 min): Fill 7 Driving slots from domain concerns (e.g., Elasticity, Availability, Performance,
                 Fault Tolerance, Scalability, Deployability, Auditability).
Step 2 (10 min): Review Implicit column (Feasibility, Security, Maintainability, Observability).
                 Security VP pulls 'Security' left -> 'Auditability' moves to 'Others considered' (recorded!).
Step 3 (15 min): Dot-vote / negotiate UNORDERED Top 3 checkboxes:
                 [x] Elasticity (concert drop bursts)
                 [x] Availability (zero downtime during drops)
                 [x] Fault Tolerance (isolated payment failures don't crash queue)
Step 4 ( 5 min): Attach signed worksheet to ADR-001 as the binding tie-breaker for style selection.
```

- **Resultado:** Os quatro executivos saem alinhados em 45 minutos sem brigas de ranking, e o time sabe de imediato que arquiteturas Baseadas em Espaço ou Orientadas a Eventos vencem um monólito em camadas para picos de bilheteria.

### Como Aplicar
1. Abra a Planilha de Características Arquiteturais (Fig. 5-3) ao vivo com stakeholders — nunca entregue um cardápio aberto de 30 '-ilidades'.
2. Imponha o teto de ~7 vagas para Direcionadoras; quando surgir uma 8ª candidata, negocie explicitamente qual item vai para 'Outras consideradas'.
3. Revise as 4 Implícitas de base (`Viabilidade`, `Segurança`, `Manutenibilidade`, `Observabilidade`) e puxe uma para a esquerda só se exigir suporte estrutural dedicado.
4. Peça aos stakeholders que marquem o **Top 3 em qualquer ordem** (proíba explicitamente discutir nº 1 vs. nº 2 vs. nº 3).
5. Arquive a planilha preenchida como bússola vinculante de trade-offs para seleção de estilo (Parte II) e ADRs.
- **Onde usar:** Workshops de descoberta arquitetural, alinhamento executivo de trade-offs e portão anterior à escolha de estilo.
- **Quando NÃO usar:** Não confunda deixar um item fora do Top 3 com ignorá-lo completamente — baselines implícitas (Viabilidade, Segurança, Manutenibilidade, Observabilidade) continuam valendo via boa higiene de engenharia.
- **Verificação:** Seu sistema ativo possui uma planilha preenchida com <=7 características direcionadoras e exatamente 3 itens marcados no Top 3 acordados com stakeholders de negócio?

### Trade-Offs e Erros Comuns
- **Ranking estrito 1..N vs. escolha de Top 3 sem ordem?** Ranking estrito parece bonito no papel, mas provoca impasses políticos sem fim entre stakeholders; um Top 3 sem ordem alcança consenso rápido e ainda entrega sinal suficiente para a análise de trade-offs.
- [Erro comum] Antipadrão Vasa: dizer 'sim' à '-ilidade' favorita de cada executivo até o sistema afundar sob o próprio peso estrutural.
- [Erro comum] Entregar aos stakeholders uma lista aberta de 25 '-ilidades' perguntando quais querem (resposta garantida: 'Todas!').
- [Erro comum] Passar semanas tentando forçar stakeholders a concordar numa ordenação estrita de nº 1 a nº 7.

### Links
- [prerequisite] **fundamentos-arq/choosing-the-appropriate-architecture-style**: O Capítulo 19 usa as características Top 3 priorizadas na Figura 5-3 diretamente como entrada de decisão para escolher entre os 9 macroestilos.
- [extends] **fundamentos-arq/analyzing-architecture-risk**: O Risk Storming do Capítulo 22 avalia o risco arquitetural especificamente sobre as características priorizadas travadas na Figura 5-3.

- **Termos de busca:** Vasa warship 1626 1628 Stockholm King Adolphus generic architecture over-specification Architecture Characteristics Worksheet Fig 5-3 seven slots driving characteristics implicit Feasibility Security Maintainability Observability Others considered unordered Top 3

---

## Todas as 3 Figuras Inspecionadas (Redesenhos Originais)

### Figure 5-1 (p. 131, PDF 131) — Escalabilidade: Crescimento Gradual de Usuários ao Longo do Tempo
- **O que mostra:** Um gráfico em degraus com Usuários no eixo vertical e Tempo no eixo horizontal subindo de forma constante e previsível (espelhando crescimento sazonal ou orgânico como reservas de hotel ou evolução de milhares para milhões de clientes).
- **Como ler:** Compare a escada ascendente suave daqui diretamente com os picos verticais violentos da Figura 5-2: escalabilidade mede capacidade sustentada conforme a carga base sobe.
- **Insight:** Um sistema pode ser escalável sem ser elástico — crescimento constante previsível exige planejamento estrutural diferente de explosões repentinas de tráfego.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-5-1.svg

```text
  Users
   ^                          +---+
   |                    +-----+   +--
   |              +-----+
   |        +-----+
   |   +----+
   |---+
   +-----------------------------------> Time (Steady growth)
```

### Figure 5-2 (p. 132, PDF 132) — Elasticidade: Suportando Explosões e Picos Súbitos de Usuários
- **O que mostra:** Um gráfico Usuários vs. Tempo marcado por picos verticais abruptos e altos seguidos de quedas bruscas de volta à base — modelando cargas em rajada como abertura de vendas de ingressos ou horários de refeição.
- **Como ler:** Observe as transições verticais extremas em intervalos curtos: um sistema elástico precisa subir capacidade rápido o bastante para absorver picos sem falhar e retrair em seguida.
- **Insight:** A elasticidade costuma ficar oculta no ritmo do domínio (horários de refeição, prazos finais, vendas de ingressos) e exige resposta de escala muito mais rápida que escalabilidade gradual.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-5-2.svg

```text
  Users
   ^     +--+       +--+      +--+
   |     |  |       |  |      |  |
   |     |  |   +---+  |      |  | +--+
   |     |  +---+      |   +--+  +-+  |
   |  +--+             +---+          |
   +--+-------------------------------+--> Time (Sudden bursts)
```

### Figure 5-3 (p. 143, PDF 143) — Planilha de Características Arquiteturais
- **O que mostra:** Uma planilha estruturada de facilitação contendo cabeçalho de projeto/equipe, coluna esquerda com 7 linhas para Características direcionadoras acompanhadas de caixas Top 3, lista superior direita de Implícitas pré-preenchida com Viabilidade (custo/prazo), Segurança, Manutenibilidade e Observabilidade, e área inferior direita 'Outras consideradas'.
- **Como ler:** Use da esquerda para a direita em workshops com stakeholders: preencha até 7 direcionadoras à esquerda, puxe implícitas apenas se forem estruturalmente críticas, estacione excedentes em 'Outras consideradas' e marque exatamente 3 caixas Top 3 em qualquer ordem.
- **Insight:** A planilha impõe escassez construtiva (limite de ~7 + Top 3 sem ordem) que impede stakeholders de exigir 'todas' e alinha todos nos reais critérios de desempate.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-5-3.svg

```text
  +--------------------------------------------------------------+
  |             Architecture Characteristics Worksheet           |
  | System/project: ________________   Architect/team: _________ |
  | Top 3  Driving characteristics     Implicit characteristics  |
  |  [x] 1. _______________________    - Feasibility (cost/time) |
  |  [x] 2. _______________________    - Security                |
  |  [x] 3. _______________________    - Maintainability         |
  |  [ ] 4. _______________________    - Observability           |
  |  [ ] 5..7. ____________________    Others considered: ______ |
  +--------------------------------------------------------------+
```
