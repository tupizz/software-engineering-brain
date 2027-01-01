# FSA2 Capítulo 1: Introdução

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 15–35 (PDF 15–35)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch01-introduction
- **Verificação:** 9/10 (2027-01-01) · Ledger 11/21 extracted

> **Resumo direto:** A arquitetura de software é definida por quatro dimensões interligadas — características arquiteturais ('-ilidades'), componentes lógicos, estilo arquitetural e decisões arquiteturais — sempre moldadas pelo contexto econômico e operacional. Três leis universais governam o ofício (tudo é um trade-off que exige reavaliação quando o contexto muda, o 'porquê' importa mais que o 'como' e a maioria das decisões arquiteturais existe em um espectro não binário), enquanto oito expectativas centrais — da amplitude técnica, análise contínua de vitalidade e conformidade à fluência no domínio, liderança e política organizacional — definem o sucesso independentemente do cargo.

## §1.1 · Definindo Arquitetura de Software em Quatro Dimensões e Contexto (pp. 15–26)

> **Ideia simples:** Arquitetura de software não é apenas um diagrama de caixas e setas com microsserviços ou camadas: é a combinação de quatro dimensões estruturais — quais qualidades o sistema deve suportar ('-ilidades'), como componentes lógicos organizam o comportamento, qual estilo arquitetural serve de andaime para a implementação e quais decisões arquiteturais restringem como os times constroem o sistema — sempre avaliadas dentro do contexto histórico e econômico real.

Richards e Ford abrem o Capítulo 1 ancorando a arquitetura no contexto real — e explicando por que a IA generativa aumenta, em vez de eliminar, a relevância do arquiteto. Como arquitetos avaliam trade-offs ponderados em contextos complexos, incompletos e em mudança, esse julgamento é muito mais difícil de substituir do que a geração isolada de código. Da mesma forma, toda arquitetura é produto da economia de sua época: em 2002, licenças comerciais caras de sistema operacional, servidores de aplicação e bancos de dados tornavam microsserviços (dezenas de máquinas isoladas e bancos dedicados) financeiramente inviáveis, exigindo infraestrutura compartilhada. Apenas o código aberto e a revolução DevOps viabilizaram depois arquiteturas distribuídas.

Para acabar com debates vagos sobre o que é 'arquitetura', as Figuras 1-1 a 1-5 definem a disciplina em quatro dimensões explícitas analisadas em ordem deliberada: (1) Características arquiteturais (Figura 1-2) definem as capacidades operacionais e estruturais ('-ilidades' como disponibilidade, confiabilidade, testabilidade, escalabilidade, segurança, agilidade, tolerância a falhas, elasticidade, recuperabilidade, desempenho, implantabilidade e facilidade de aprendizado); (2) Componentes lógicos (Figura 1-3) estruturam domínios, entidades, fluxos de trabalho, mensageria e dados independentemente da implantação física; (3) Estilo arquitetural (Figura 1-4) fornece a macrotopologia inicial (Camadas, Baseada em Espaço, Modular/Pipeline, Microsserviços, Microkernel etc.) como caminho de menor atrito para aqueles requisitos; e (4) Decisões arquiteturais (Figura 1-5) definem regras de construção — como restringir o acesso à camada de Persistência apenas às camadas de Negócio e Serviços — orientando o que é permitido e o que é proibido.

### Princípio: Completude Arquitetural em Quatro Dimensões
- **Regra:** Nunca considere uma arquitetura completa após escolher apenas um macroestilo; especifique explicitamente as quatro dimensões na ordem: Características ('-ilidades') → Componentes Lógicos → Estilo Arquitetural → Decisões Arquiteturais vinculantes.
- **Por que vale:** Escolher um estilo (como Microsserviços) antes de definir características críticas e componentes lógicos gera complexidade prematura e fronteiras confusas, enquanto omitir decisões arquiteturais deixa as equipes livres para corroer a estrutura pretendida.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Aponta que desenvolvedores preocupados com a IA generativa estão migrando para arquitetura de software porque avaliar trade-offs complexos em contextos mutáveis é muito mais difícil para a IA substituir (p. 15).
- Ilustra o peso do contexto histórico com um datacenter de 2002: propor 50 licenças Windows, 30 de servidor de aplicação e 50 de banco de dados para microsserviços teria sido impensavelmente caro antes do open source e do DevOps (p. 16).
- Define arquitetura de software em quatro dimensões — características arquiteturais (Fig. 1-2), componentes lógicos (Fig. 1-3), estilo arquitetural (Fig. 1-4) e decisões arquiteturais (Fig. 1-5) — sustentando a estrutura do sistema (Fig. 1-1, pp. 16–26).
- Usa o exemplo de restrição em camadas na Fig. 1-5: apenas as camadas de Negócio e Serviços podem acessar Persistência/Banco de Dados, impedindo chamadas diretas da Apresentação (pp. 24–26).

**Inferência:**
- A sequência das quatro dimensões funciona diretamente como checklist de revisão de RFC: se uma proposta salta direto para 'vamos subir 8 serviços no Kubernetes' sem listar '-ilidades' nem fronteiras de componentes lógicos, a ordem está invertida.
- Tratar arquitetura como produto do contexto implica que copiar a arquitetura de uma big tech sem ter seu tamanho de equipe, economia de infraestrutura ou maturidade operacional viola a premissa de abertura do livro.

*A especificação em quatro dimensões de uma plataforma de cobrança B2B abaixo é um exemplo criado para demonstrar como as quatro dimensões se encaixam antes de escrever código.*

### Exemplo Prático (Criado): Especificação em Quatro Dimensões para uma Plataforma de Cobrança B2B
- **Cenário:** Uma empresa SaaS com 14 engenheiros precisa substituir um script legado de faturamento evitando tanto uma Grande Bola de Lama quanto microsserviços prematuros.
- **Implementação:** Documente as quatro dimensões na ordem de análise de Richards e Ford em um brief arquitetural de uma página antes de escolher frameworks ou clusters Kubernetes.

```text
1. Architecture Characteristics (Top Drivers):
   - Auditability (immutable ledger), Reliability (99.95%), Deployability (weekly safe releases)
2. Logical Components:
   - SubscriptionCatalog, UsageMetering, InvoiceEngine, PaymentGatewayAdapter, AuditLedger
3. Architecture Style (Starting Scaffold):
   - Modular Monolith (single deployable unit; low operational overhead for 14 engineers)
4. Architecture Decisions (Binding Constraints):
   - ADR-001: Only InvoiceEngine & AuditLedger may write to ledger tables.
   - ADR-002: Modules communicate solely via explicit public interfaces (enforced in CI).
```

- **Resultado:** A equipe entrega um monólito modular limpo em 6 semanas com fronteiras de domínio rígidas e zero custo de transações distribuídas, mantendo uma costura clara para extrair UsageMetering no futuro caso o tráfego dispare.

### Como Aplicar
1. Audite o contexto atual de organização, orçamento, licenciamento e operação antes de avaliar qualquer padrão.
2. Liste as características arquiteturais críticas ('-ilidades') que definem o sucesso do sistema.
3. Projete os componentes lógicos (domínios, fluxos e fronteiras de dados) independentemente de servidores físicos.
4. Escolha o macroestilo arquitetural que oferece o caminho de implementação mais simples para essas características e componentes.
5. Codifique decisões arquiteturais explícitas (dependências permitidas vs. proibidas) e comunique-as a todas as equipes.
- **Onde usar:** Início de sistemas greenfield, modernização de legados, revisões arquiteturais e integração de novos 'arquitetos acidentais'.
- **Quando NÃO usar:** Não transforme o checklist das quatro dimensões em um documento cascata de meses (Big Design Up Front); mantenha cada dimensão concisa e itere conforme o contexto evolui.
- **Verificação:** Inspecione qualquer proposta arquitetural: um revisor consegue apontar as quatro dimensões — '-ilidades' direcionadoras, componentes lógicos, estilo escolhido e restrições explícitas de construção — em uma página?

### Trade-Offs e Erros Comuns
- **Restrições rígidas de camadas/componentes vs. velocidade de curto prazo do desenvolvedor?** Permitir que a Apresentação consulte o banco diretamente (violando a Fig. 1-5) economiza minutos hoje e pode reduzir milissegundos numa leitura, mas acopla a interface diretamente a mudanças de esquema, destruindo isolamento de mudanças e testabilidade ao longo do tempo.
- **Escolher um estilo pelo hype do mercado vs. derivá-lo do contexto e das características?** Escolher estilos por modismo ignora custos, topologia de equipes e maturidade DevOps; derivar o estilo após características e componentes lógicos mantém o custo operacional alinhado à necessidade real do negócio.
- [Erro comum] Equiparar arquitetura de software apenas a diagramas de topologia física deixando '-ilidades', componentes lógicos e regras de construção sem documentação.
- [Erro comum] Copiar e colar uma arquitetura de outra época ou de uma big tech sem verificar se sua equipe compartilha as mesmas premissas operacionais e econômicas.

### Links
- [extends] **fundamentos-arq/architecture-characteristics-defined**: O Capítulo 4 expande a dimensão superior (Fig. 1-2) em três critérios formais e quatro taxonomias estruturadas de características arquiteturais.
- [extends] **arch-hard-parts/what-happens-when-there-are-no-best-practices**: Software Architecture: The Hard Parts parte diretamente do modelo de quatro dimensões e contexto do FSA2 para enfrentar trade-offs de dados distribuídos onde não existem melhores práticas.

- **Termos de busca:** four dimensions software architecture characteristics ilities logical components architecture style decisions context 2002 microservices generative AI Fig 1-1 Fig 1-2 Fig 1-3 Fig 1-4 Fig 1-5 quatro dimensoes arquitetura

---

## §1.2 · As Três Leis da Arquitetura de Software (e Corolários) (pp. 26–28)

> **Ideia simples:** Em vez de 15 mandamentos rígidos, a arquitetura de software obedece a três leis universais: (1) tudo é um trade-off que precisa ser reavaliado sempre que o contexto muda, (2) o porquê de uma decisão importa mais que o como ela funciona e (3) a maioria das decisões arquiteturais vive em um espectro entre extremos, não em binários sim/não.

Ao escrever a 1ª Edição, Richards e Ford esperavam codificar de 10 a 15 'leis' universais; encontraram apenas duas — e acrescentaram uma terceira lei e um segundo corolário na 2ª Edição. A Primeira Lei explica por que regras universais são tão raras: 'Tudo na arquitetura de software é um trade-off.' Toda escolha equilibra variáveis concorrentes cujos pesos mudam conforme as circunstâncias. O Corolário 1 alerta contra falsas certezas: 'Se você acha que descobriu algo que não é um trade-off, o mais provável é que ainda não tenha identificado qual é o trade-off.' O Corolário 2 (novo na 2ª ed.) derruba dogmas corporativos fixos: 'Você não pode fazer a análise de trade-offs uma única vez e encerrar o assunto.' Por exemplo, equipes que padronizam globalmente coreografia para todo fluxo distribuído descobrem que funciona bem em certos casos e vira um desastre espetacular em outros — exigindo reavaliação a cada contexto.

A Segunda Lei protege a memória institucional: 'O porquê é mais importante do que o como.' Qualquer arquiteto experiente consegue inspecionar código ou diagramas e deduzir *como* um sistema desconhecido funciona, mas terá grande dificuldade para saber *por que* a equipe anterior escolheu aquele desenho em vez de outro. Sem registrar justificativas e alternativas descartadas (em ADRs, Capítulo 21), futuros times desfazem decisões críticas por engano. Por fim, a Terceira Lei (nova na 2ª ed.) combate falsas dicotomias: 'A maioria das decisões arquiteturais não é binária, mas existe em um espectro entre extremos.' Seja entre arquitetura e design, monólito e microsserviços ou coreografia e orquestração, opções viáveis ocupam um contínuo cheio de nuances.

### Princípio: Tríade das Leis da Arquitetura (Trade-Off, Porquê e Espectro)
- **Regra:** Para toda escolha arquitetural relevante, documente explicitamente os pontos negativos ao lado dos positivos (Lei 1), registre o porquê contextual e as alternativas rejeitadas (Lei 2) e avalie posições intermediárias no espectro em vez de extremos binários (Lei 3).
- **Por que vale:** Propostas unilaterais de 'melhor prática' escondem armadilhas operacionais, a falta do 'porquê' gera debates repetitivos sem fim e o raciocínio binário ignora meios-termos pragmáticos como Monólito Modular ou Baseada em Serviços.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Enuncia a Primeira Lei: 'Tudo na arquitetura de software é um trade-off', com o Corolário 1 ('Se você acha que algo não tem trade-off, provavelmente ainda não o identificou') e o Corolário 2 ('Você não pode fazer análise de trade-offs uma única vez e acabar com isso') (pp. 26–27).
- Cita equipes que padronizam exclusivamente coreografia em fluxos distribuídos — funcionando em alguns casos e virando um desastre espetacular em outros — como prova do Corolário 2 (p. 27).
- Enuncia a Segunda Lei: 'O porquê é mais importante do que o como' — um arquiteto experiente deduz como um sistema funciona, mas não por que equipes anteriores tomaram certas decisões sem contexto (p. 27).
- Introduz a Terceira Lei da 2ª Edição: 'A maioria das decisões arquiteturais não é binária, mas existe em um espectro entre extremos' (pp. 27–28).

**Inferência:**
- Sempre que um engenheiro ou LLM apresentar uma recomendação arquitetural listando só vantagens e zero desvantagens, o Corolário 1 trata essa omissão como análise incompleta, e não como design superior.
- O Corolário 2 questiona diretamente comitês estáticos de 'padrões corporativos' que impõem um único estilo de mensageria ou banco para todos os domínios independentemente da carga.

*O exemplo do ADR-014 de coordenação de fluxo abaixo é um exemplo criado para ilustrar as três leis aplicadas a uma decisão concreta de checkout de pagamentos.*

### Exemplo Prático (Criado): Aplicando as Três Leis à Coordenação Distribuída de Checkout
- **Cenário:** Uma empresa padronizou coreografia pura de eventos após um sucesso em Notificações, e agora precisa implementar um Checkout em 5 etapas envolvendo reserva de estoque, antifraude e captura de pagamento.
- **Implementação:** Aplique o Corolário 2 (reavalie no contexto do Checkout), a Lei 3 (considere o espectro entre orquestração e coreografia) e a Lei 2 (registre o 'porquê' em um ADR).

```text
Context Re-Evaluation (Law 1 + Corollary 2):
  Notifications: fire-and-forget, no rollback -> Choreography fits.
  Checkout: strict error recovery + audit state -> Pure choreography creates hidden failure loops.

Spectrum Choice (Law 3):
  [Pure Orchestrator] <--- (Hybrid: Orchestrated Checkout + Choreographed Receipt/Email) ---> [Pure Choreography]

Recorded Why (Law 2 - ADR-014):
  Chose hybrid orchestrator for payment/inventory atomicity; accepted extra orchestrator deployment & coupling to Checkout state machine in exchange for deterministic compensating rollbacks.
```

- **Resultado:** O Checkout evita bugs irrecuperáveis de cobrança parcial enquanto Notificações continua desacoplado; novos engenheiros que lerem o ADR-014 entendem na hora por que o Checkout diverge intencionalmente do padrão de Notificações.

### Como Aplicar
1. Rejeite qualquer proposta que afirme não ter pontos negativos — exija uma seção obrigatória de Trade-Offs listando o que piora.
2. Refaça a análise de trade-offs sempre que entrar um novo domínio, nova escala, nova estrutura de equipe ou regra regulatória.
3. Mapeie opções ao longo de um espectro (ao menos 3 posições incluindo um meio-termo híbrido) em vez de debater dois polos rígidos.
4. Escreva um ADR curto registrando contexto, trade-offs ponderados e opções rejeitadas para que o 'porquê' sobreviva à rotatividade da equipe.
- **Onde usar:** Todo Architecture Decision Record (ADR), revisão de RFC, seleção de fornecedores e debate sobre padronização entre equipes.
- **Quando NÃO usar:** Não aplique matrizes pesadas de trade-off a escolhas locais triviais e facilmente reversíveis no código (essas ficam na ponta tática de design do espectro).
- **Verificação:** Abra as 3 últimas decisões técnicas do repositório: cada uma nomeia ao menos duas desvantagens concretas aceitas (Lei 1), explica por que alternativas perderam (Lei 2) e evita falsos binários (Lei 3)?

### Trade-Offs e Erros Comuns
- **Uniformidade arquitetural na empresa inteira vs. otimização de trade-offs por contexto?** Uniformidade absoluta simplifica ferramentas compartilhadas e contratação, mas viola o Corolário 2 quando domínios distintos têm necessidades conflitantes de falha e consistência; padronize invariantes e guardrails, não topologias únicas.
- **ADRs enxutos vs. zero documentação?** Escrever um ADR de 1 página custa 30 minutos agora, enquanto omitir o 'porquê' gera horas de debates repetidos e regressões arriscadas meses depois quando os autores originais saem do time.
- [Erro comum] A falácia do 'Jamboree de Trade-Offs': achar que uma reunião corporativa resolve permanentemente coreografia vs. orquestração ou SQL vs. NoSQL para todos os sistemas futuros.
- [Erro comum] Tratar artigos de 'melhores práticas' como leis sem contexto, sem perguntar quais trade-offs o autor original aceitou silenciosamente.

### Links
- [extends] **fundamentos-arq/laws-of-software-architecture-revisited**: O Capítulo 27 revisita todas as três leis com tabelas concretas de trade-offs entre biblioteca vs. serviço compartilhado e fila vs. tópico.
- [extends] **fundamentos-arq/architecture-decisions**: O Capítulo 21 operacionaliza a Segunda Lei ('porquê' acima do 'como') por meio de Architecture Decision Records (ADRs) e antipadrões.

- **Termos de busca:** laws of software architecture everything is a trade-off corollary 1 corollary 2 why is more important than how spectrum not binary choreography orchestration leis arquitetura trade-off espectro

---

## §1.3 · As Oito Expectativas Centrais do Arquiteto de Software e Mapa do Livro (pp. 28–35)

> **Ideia simples:** Como o cargo de 'arquiteto de software' varia drasticamente entre empresas, Richards e Ford definem a função por oito expectativas universais — metade técnicas (orientar decisões, combater a decadência estrutural, acompanhar tendências, garantir conformidade, cultivar amplitude técnica) e metade de negócio e pessoas (domínio do negócio, liderança/habilidades interpessoais e navegação da política organizacional).

Independentemente de o cargo ser Staff Engineer, Tech Lead, Arquiteto de Soluções ou Arquiteto Corporativo, oito expectativas centrais determinam a eficácia no papel (pp. 28–34): (1) Tomar decisões arquiteturais — usando *orientar* como verbo-chave em vez de ditar tecnologias específicas (por exemplo, orientar equipes a usar um framework frontend reativo em vez de impor React.js, salvo quando uma tecnologia específica for necessária para proteger uma '-ilidade' crítica); (2) Analisar continuamente a arquitetura — avaliando a *vitalidade arquitetural* (se uma arquitetura definida há 3+ anos continua viável diante das mudanças de negócio e tecnologia), combatendo a *decadência estrutural* e examinando gargalos de teste e release que sabotam a agilidade; (3) Manter-se atualizado com tendências — como nuvem e IA generativa — já que decisões arquiteturais são duradouras e caras de reverter; e (4) Garantir conformidade com as decisões — verificando continuamente (depois automatizado via funções de aptidão no Cap. 6) se desenvolvedores não violam regras como o isolamento entre Apresentação e banco de dados.

As quatro expectativas restantes separam programadores seniores de arquitetos completos: (5) Exposição diversa a tecnologias — priorizando *amplitude técnica* em vez de profundidade estreita (conhecer prós e contras de 10 soluções de cache vale mais que dominar profundamente apenas 1) para operar em ecossistemas heterogêneos; (6) Conhecer o domínio do negócio — dominar o vocabulário do setor (como termos financeiros em bancos) para conquistar credibilidade junto a executivos e áreas de negócio; (7) Possuir habilidades interpessoais e de liderança — citando Gerald Weinberg ('Não importa o que digam, é sempre um problema de pessoas') e destacando que liderança é ao menos metade da função; e (8) Compreender e navegar a política organizacional — contrastando um desenvolvedor aplicando um padrão de design sem pedir permissão com um arquiteto que isola um banco CRM compartilhado atrás de APIs remotas, decisão que quase todos os outros times, PMs e stakeholders vão contestar. Por fim, o Mapa do Livro (p. 35) conecta essas oito expectativas às três partes da obra: Parte I Fundamentos, Parte II Estilos de Arquitetura e Parte III Técnicas e Habilidades Interpessoais.

Nuances operacionais essenciais das oito expectativas (pp. 29–34): Em *Tomar decisões de arquitetura*, orientar para um framework reativo abrange opções como **React.js, Angular, Elm ou Vue**, só prevalecendo sobre a escolha dos devs quando protege uma '-ilidade' como **escalabilidade, desempenho ou disponibilidade** (p. 29). Em *Analisar continuamente a arquitetura*, a decadência estrutural nasce de mudanças de código ou design dos desenvolvedores que afetam desempenho, disponibilidade e escalabilidade — e alterar código rápido não gera agilidade se levar **semanas para testar e meses para lançar** (p. 30). Em *Garantir conformidade com decisões* (p. 31), o exemplo clássico ocorre quando um desenvolvedor de UI dá à camada de Apresentação acesso direto ao banco **'por motivos de desempenho'**, violando a razão original exata do arquiteto: **'para que alterações no banco de dados não afetassem a camada de Apresentação.'** Em *Exposição diversa e conhecimento de domínio* (p. 32), amplitude técnica combina noção ampla em muitas áreas com profundidade em algumas, e o jargão bancário inclui índices direcionais, altas de taxas, dívida subordinada e **contratos aleatórios**. Por fim, em *Entender e navegar política* (p. 34), o arquiteto de CRM cria silos de banco para resolver **três problemas exatos**: **(1) controlar o acesso ao banco por outros sistemas, (2) proteger dados sensíveis de clientes e (3) realizar alterações no esquema do banco** — gerando oposição de **product owners, gerentes de projeto e stakeholders de negócio** contra o **aumento de custo e esforço** das chamadas remotas, enquanto **desenvolvedores** acreditam que sua abordagem é melhor.

### Princípio: Oriente em Vez de Impor; Atue nas Oito Expectativas
- **Regra:** Oriente famílias tecnológicas em vez de microgerenciar bibliotecas, verifique conformidade continuamente para frear decadência estrutural e invista igualmente em fluência no domínio, liderança e negociação política.
- **Por que vale:** Tecnólogos brilhantes que impõem ferramentas sem adesão, ignoram a vitalidade de testes/releases ou não sabem negociar fronteiras entre times fracassam na função tanto quanto arquitetos sem base técnica.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Enumera 8 expectativas centrais de qualquer arquiteto independentemente do cargo: tomar decisões, analisar continuamente a arquitetura, manter-se atualizado, garantir conformidade, exposição diversa a tecnologias, conhecimento do domínio de negócio, habilidades interpessoais/liderança e navegar na política organizacional (pp. 28–34).
- Distingue orientar ('use um framework frontend reativo') de especificar ('use React.js'), salvo quando uma ferramenta específica proteger uma característica arquitetural crítica (p. 29).
- Define vitalidade arquitetural (viabilidade de uma arquitetura com 3+ anos) e decadência estrutural, apontando que pipelines lentos de teste e release minam a agilidade obtida no código (pp. 29–30).
- Contrasta conhecer trade-offs de 10 produtos de cache vs. dominar apenas 1 (p. 32), cita Gerald Weinberg ('é sempre um problema de pessoas', p. 33) e compara refatoração unilateral de classe com o isolamento de um banco CRM compartilhado que exige negociação política (pp. 33–34).
- Apresenta o Mapa do Livro em 3 partes: Parte I Fundamentos, Parte II Estilos de Arquitetura e Parte III Técnicas e Habilidades Interpessoais (p. 35).
- Especifica em 'Garantir conformidade' (p. 31) que o desenvolvedor de UI acessa o banco direto 'por motivos de desempenho', quebrando a razão exata do arquiteto: 'para que alterações no banco de dados não afetassem a camada de Apresentação.'
- Lista os três problemas exatos do banco CRM na p. 34 — (1) controlar acesso de outros sistemas, (2) proteger dados sensíveis de clientes, (3) mudar o esquema — e aponta oposição de POs, PMs e stakeholders ao maior custo/esforço de chamadas remotas enquanto devs acham sua abordagem melhor.
- Cita frameworks reativos irmãos (Angular, Elm, Vue; p. 29), 'semanas para testar e meses para lançar' (p. 30) e 'contratos aleatórios' no domínio bancário (p. 32).

**Inferência:**
- Avaliar-se trimestralmente contra as 8 expectativas expõe pontos cegos rapidamente — a maioria dos seniores promovidos pontua alto em uma pilha técnica, mas negligencia as Expectativas 2 (vitalidade/ciclos de release), 4 (conformidade automatizada), 6 (linguagem do domínio) e 8 (política).
- Em equipes assistidas por agentes de IA que geram código em alta velocidade, a Expectativa 4 (conformidade automatizada contínua) torna-se inegociável para evitar decadência estrutural acelerada.

*O plano de negociação para desacoplamento do banco CRM abaixo é uma operacionalização criada a partir do cenário político de CRM compartilhado de Richards e Ford (p. 34).*

### Exemplo Prático (Criado): Operacionalizando as 8 Expectativas ao Isolar um Banco de Dados CRM Compartilhado
- **Cenário:** Seis aplicações satélites leem diretamente as tabelas SQL do CRM, bloqueando cada migração de esquema e expondo dados pessoais entre equipes (arquétipo exato da p. 34).
- **Implementação:** Combine orientação técnica, automação de conformidade, enquadramento em linguagem de negócio e negociação política em vez de baixar uma ordem surpresa.

```text
Expectation 1 (Guide):      Mandate 'CRM owns its schema; consumers read via versioned API or CDC stream' (let teams pick REST vs. Kafka consumer).
Expectation 2 (Vitality):   Measure release lead time (currently 6 weeks due to cross-team DB freeze).
Expectation 4 (Compliance): Revoke non-CRM DB read roles in staging first; add CI contract tests.
Expectation 6 (Business):   Frame cost to executives in compliance risk (LGPD/GDPR audit findings) & lost campaign velocity.
Expectation 8 (Politics):   Co-fund a 2-sprint migration bridge & read-only view deprecation window with the 6 PMs.
```

- **Resultado:** Em vez de impasse político, os PMs das equipes dependentes recebem uma janela financiada de migração, o CRM recupera implantações semanais e a revogação de roles no banco garante conformidade permanente.

### Como Aplicar
1. Audite cada decisão ativa: substitua prescrições rígidas de ferramentas por diretrizes de princípio, salvo quando uma '-ilidade' exigir ferramenta específica.
2. Agende revisões trimestrais de vitalidade arquitetural cobrindo decadência estrutural, tempo de testes e lead time de implantação.
3. Automatize verificações de conformidade no CI/CD para que restrições não dependam de policiamento manual em code review.
4. Aprenda métricas centrais do domínio e o vocabulário dos stakeholders antes de propor mudanças estruturais.
5. Pré-negocie custos de migração entre equipes com PMs e líderes afetados antes de publicar decisões que alteram fronteiras.
- **Onde usar:** Transições de carreira para arquitetura, rubricas de engenharia staff/principal, revisões trimestrais de saúde arquitetural e iniciativas de fronteira entre times.
- **Quando NÃO usar:** Não use 'orientar em vez de especificar' como desculpa para se omitir quando proliferação descontrolada de ferramentas (ex.: 5 brokers incompatíveis) ameaçar a operabilidade e contratação.
- **Verificação:** Avalie a prática arquitetural do seu time de 1 a 5 nas oito expectativas; qualquer expectativa com nota <=2 ganha um responsável concreto e uma ação trimestral.

### Trade-Offs e Erros Comuns
- **Orientar categorias tecnológicas vs. prescrever um único framework exato?** Orientar empodera equipes e aproveita a experiência local, mas liberdade excessiva em muitas squads fragmenta contratação e bibliotecas compartilhadas; prescreva ferramentas específicas apenas quando protegerem uma característica arquitetural explícita.
- **Investir tempo em alinhamento político vs. design puramente técnico?** Pular o alinhamento com stakeholders parece mais rápido no início, mas arquiteturas tecnicamente perfeitas são rotineiramente rejeitadas ou contornadas em produção sem apoio organizacional.
- [Erro comum] O Arquiteto da Torre de Marfim que escreve decisões uma vez e nunca verifica conformidade, deixando a decadência estrutural quebrar silenciosamente as '-ilidades'.
- [Erro comum] Otimizar agilidade local no código ignorando pipelines de testes e releases de várias semanas que impedem a arquitetura de entregar agilidade real.

### Links
- [extends] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: O Capítulo 6 transforma a Expectativa 4 (Garantir Conformidade) em funções de aptidão automatizadas e executáveis no CI/CD.
- [extends] **fundamentos-arq/negotiation-and-leadership-skills**: O Capítulo 25 aprofunda as Expectativas 7 e 8 (liderança interpessoal e política organizacional) com técnicas concretas de negociação e os 4 Cs.

- **Termos de busca:** expectations of an architect make decisions continually analyze architectural vitality structural decay keep current ensure compliance diverse exposure technical breadth business domain interpersonal skills Weinberg politics CRM silos roadmap oito expectativas arquiteto

---

## Todas as 5 Figuras Inspecionadas (Redesenhos Originais)

### Figure 1-1 (p. 18, PDF 18) — As Quatro Dimensões da Arquitetura de Software
- **O que mostra:** Uma estrutura sólida de pilares e paredes envolvendo uma grade de módulos de código (`</>`), delimitada em seus quatro lados por Características Arquiteturais (topo), Estilo Arquitetural (direita), Componentes Lógicos (base) e Decisões Arquiteturais (esquerda).
- **Como ler:** Leia a partir da dimensão superior na ordem de análise de Richards e Ford: Características ('-ilidades') → Componentes Lógicos (base) → Estilo Arquitetural (direita) → Decisões Arquiteturais (esquerda), todas sustentando a estrutura do código.
- **Insight:** Arquitetura de software nunca é apenas um diagrama de topologia — omitir qualquer uma das quatro dimensões deixa o código estruturalmente subespecificado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-1.svg

```text
              <---- Architecture Characteristics ('-ilities') ---->
             +-----------------------------------------------------+
   ^         |  [</>]  [</>]  [</>]  [</>]  [</>]  [</>]           |         ^
Architecture |  [</>]  [</>]  [</>]  [</>]  [</>]  [</>]           | Architecture
 Decisions   |  [</>]  [</>]  [</>]  [</>]  [</>]  [</>]           |    Style
   v         +=====================================================+         v
             ||          ||          ||          ||          ||
              <-------------- Logical Components ----------------->
```

### Figure 1-2 (p. 20, PDF 20) — Características Arquiteturais ('-ilidades')
- **O que mostra:** Destaca o eixo superior (Características Arquiteturais) da moldura de 4 dimensões e preenche o interior com uma grade 4×3 de 12 '-ilidades' representativas: Disponibilidade, Confiabilidade, Testabilidade, Escalabilidade, Segurança, Agilidade, Tolerância a Falhas, Elasticidade, Recuperabilidade, Desempenho, Implantabilidade e Facilidade de Aprendizado.
- **Como ler:** Concentre-se na barra superior ativa enquanto os outros três eixos recuam: essas 12 capacidades representam critérios operacionais e estruturais de sucesso fora do domínio funcional que restringem todas as escolhas seguintes.
- **Insight:** Características arquiteturais definem *o que o sistema deve suportar* para ter sucesso além das funcionalidades de negócio, devendo ser identificadas antes da escolha do estilo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-2.svg

```text
  <======= Architecture Characteristics ('-ilities') =======>
  +---------------------------------------------------------+
  |  Availability   |  Reliability   |  Testability         |
  |  Scalability    |  Security      |  Agility             |
  |  Fault Tol.     |  Elasticity    |  Recoverability      |
  |  Performance    |  Deployability |  Learnability        |
  +=========================================================+
```

### Figure 1-3 (p. 22, PDF 22) — Componentes Lógicos Estruturando o Comportamento do Sistema
- **O que mostra:** Destaca o eixo inferior (Componentes Lógicos) e exibe um grafo de componentes lógicos: um componente de entrada chamando dois componentes de domínio apoiados pelo Banco A, com um canal assíncrono de mensageria encaminhando eventos para dois componentes a jusante apoiados pelo Banco B.
- **Como ler:** Siga as setas do componente superior de fluxo para baixo até seus colaboradores diretos e para a direita através do cilindro de mensageria até os componentes desacoplados e seus bancos de dados.
- **Insight:** Componentes lógicos organizam o comportamento do domínio e os caminhos de comunicação *antes* de decidir se viverão em um monólito ou em serviços distribuídos separados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-3.svg

```text
   +------------------+            +-------------+
   |  Order Workflow  |       +--->| Fulfillment |---+
   +--------+---------+       |    +-------------+   |
      v           v           |                      |
  +-------+  +---------+  +---+---+ +-----------+    |
  |Billing|  |Inventory|->|  MSG  |>| Analytics |    |
  +---+---+  +----+----+  +-------+ +-----+-----+    |
      v           |                       v          |
   ((DB A)) <-----+                    ((DB B)) <----+
  <============ Logical Components ==================>
```

### Figure 1-4 (p. 24, PDF 24) — Estilos Arquiteturais como Andaimes de Implementação
- **O que mostra:** Destaca o eixo direito (Estilo Arquitetural) e exibe cinco macrotopologias icônicas dentro da moldura: Camadas, Baseada em Espaço (unidades de processamento + grade de dados), Modular/Pipeline, Microsserviços (API gateway + serviços com bancos isolados) e Microkernel (núcleo + plugins).
- **Como ler:** Compare as cinco macrotopologias dentro da moldura com as características (topo) e componentes lógicos (base) já identificados — cada estilo otimiza '-ilidades' diferentes.
- **Insight:** Um estilo arquitetural não é dogma nem ponto de partida cego; é o macroandaime que oferece o caminho de implementação mais fácil para um conjunto específico de características e componentes lógicos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-4.svg

```text
  +--------------+  +--------------+  +--------------+   ^
  |   Layered    |  | Space-Based  |  | Modular/Pipe |   |
  +--------------+  +--------------+  +--------------+  Arch
  +-----------------------+  +-----------------------+  Style
  | Microservices (S+DB)  |  | Microkernel (Core+Pl) |   |
  +-----------------------+  +-----------------------+   v
```

### Figure 1-5 (p. 26, PDF 26) — Decisões Arquiteturais como Regras de Construção
- **O que mostra:** Destaca o eixo esquerdo (Decisões Arquiteturais) e ilustra uma restrição concreta em 5 camadas: Apresentação (Fechada), Negócio (Fechada), Serviços (Aberta), Persistência (Fechada) e Banco de Dados (Fechada). Uma seta tracejada vermelha com X bloqueia a Apresentação de pular Negócio rumo a Serviços/Persistência, enquanto Negócio pode chamar Serviços ou atravessar a camada Aberta de Serviços direto até Persistência.
- **Como ler:** Leia os rótulos de isolamento à direita ('Closed' vs. 'Open') junto com a seta vermelha proibida à esquerda e as setas permitidas para baixo à direita.
- **Insight:** Decisões arquiteturais transformam intenções abstratas em regras verificáveis que dizem explicitamente aos desenvolvedores o que é permitido e o que é proibido — formando a base para verificação automatizada de conformidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-5.svg

```text
    +---------------------------------------------+
  +-| [Presentation comp]  Presentation   [Closed]|
  X | [Bus A] [Bus B]      Business       [Closed]|--+
  +>| [Shared component]   Services       [Open]  |  |
    |                      Persistence    [Closed]|<-+
    |                      Database       [Closed]|
    +---------------------------------------------+
    Rule: Only Business & Services may access Persistence
```
