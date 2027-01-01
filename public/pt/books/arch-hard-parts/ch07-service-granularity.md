# SAHP Capítulo 7: Granularidade de Serviços

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 185–216 (PDF 203–234)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch07-service-granularity
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 27/40 extracted

> **Resumo direto:** Modularidade divide sistemas; granularidade escolhe o TAMANHO certo de cada parte — e é onde a maioria das arquiteturas distribuídas vence ou fracassa. Substitua argumentos subjetivos de 'responsabilidade única' por um equilíbrio objetivo entre seis Desintegradores (Escopo/Coesão, Volatilidade, Escalabilidade, Tolerância a Falhas, Segurança, Extensibilidade Planejada) e quatro Integradores (Transações ACID, Workflow/Coreografia, Código Compartilhado de Domínio, Relacionamentos de Dados), facilitado com stakeholders e formalizado via ADRs (ADR-05 e ADR-06).

## §7.1 · Modularidade vs. Granularidade e os Seis Desintegradores de Granularidade (pp. 185–197)

> **Ideia simples:** Modularidade é quebrar um sistema em partes; granularidade é o TAMANHO dessas partes — medido por instruções e pontos de entrada públicos, não por classes ou LOC. Como 'responsabilidade única' é extremamente subjetiva (Notification é 1 serviço ou 3?), aplique seis Desintegradores objetivos — Escopo/Coesão, Volatilidade de Código, Escalabilidade/Vazão, Tolerância a Falhas (+ teste de nomeação da coesão restante), Segurança e Extensibilidade Planejada.

O Capítulo 7 abre (quinta-feira, 14 de outubro, 13:33) com Addison, Austen e o tech lead Taylen debatendo com o arquiteto líder Logan o tamanho dos serviços da Sysops Squad. Taylen defende que 'micro significa pequeno' e cita o Princípio da Responsabilidade Única (SRP); Logan expõe a subjetividade do SRP na hora usando Notificação ao Cliente (SMS, e-mail, carta postal): Taylen diz 3 serviços, Addison diz 1, Austen sugere jogar moeda! Os autores separam Modularidade (dividir sistemas em partes, Cap. 3) de Granularidade (o tamanho dessas partes — onde reside a maioria dos problemas em sistemas distribuídos, p. 187). Como estilos de código distorcem contagem de classes e LOC, arquitetos medem granularidade por total de instruções e número de interfaces/pontos de entrada públicos, equilibrando Desintegradores vs. Integradores (Figura 7-1).

Os SEIS Desintegradores de Granularidade (pp. 188–197): (1) Escopo e Função do Serviço: combina coesão (citando SRP do SOLID de Robert C. Martin e LCOM) e tamanho. Notification (SMS, Email, Carta Postal) já tem forte coesão — NÃO justifica divisão só pelo escopo (Figura 7-2) —, enquanto Customer Service misturando Profile, Preferences e Comments tem coesão fraca e se divide em 3 serviços (Figura 7-3). (2) Volatilidade de Código (decomposição baseada em volatilidade): frequência objetiva de commits no VCS desempata — se Carta Postal muda semanalmente enquanto SMS e Email mudam a cada ~6 meses, divida em 2 serviços (Electronic Notification + Postal Letter Notification, Figura 7-4) para reduzir escopo de testes e risco de deploy. (3) Escalabilidade e Vazão: se SMS roda a 220.000/min, Email a 500/min e Carta Postal a 1/min, divida em 3 serviços (Figura 7-5) para evitar desperdício e melhorar elasticidade (MTTS).

(4) Tolerância a Falhas: se Email sofre quedas fatais de OOM, isole Email — E aplique o teste crucial de nomeação da 'coesão restante' (Figura 7-6, p. 194): juntar SMS + Carta Postal gera nomes péssimos ('Other Notification', 'Non-Email Service', 'SMS-Letter Service'), provando que é preciso dividir em 3 serviços limpos (SMS, Letter, Email) em vez de deixar uma sobra sem coesão! (5) Segurança (p. 195): proteger apenas o armazenamento (schemas PCI separados) não basta se um Customer Profile Service combina manutenção básica de perfil (nome, endereço) com manutenção de cartão de crédito (PCI); separe em Profile Service (baixa segurança) + Wallet Service cuidando dos dados de cartão de crédito (alta segurança PCI, Figura 7-7) para restringir a superfície de acesso. (6) Extensibilidade: quando novos contextos são CONFIRMADOS ou planejados (Payment adicionando pontos, crédito de loja, ApplePay, SamsungPay), divida por meio de pagamento (Credit Card, Gift Card, PayPal — Figura 7-8) para deploys independentes; espere confirmação real antes de usar esse direcionador, sem especulação.

### Princípio: Substitua Debates Subjetivos de SRP Por Métricas Objetivas de Desintegração e o Teste da Coesão Restante
- **Regra:** Nunca divida um serviço coeso apenas por opinião de 'responsabilidade única' — justifique divisões com volatilidade mensurável, divergência de vazão, isolamento de falhas, fronteiras de segurança ou extensibilidade confirmada, e verifique se as peças restantes continuam coesas e bem nomeáveis.
- **Por que vale:** Métricas objetivas (commits/mês, req/min, incidentes OOM, escopo PCI) eliminam discussões estéreis e evitam serviços restantes fracos do tipo 'Não-X'.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Distingue Modularidade vs. Granularidade (pp. 186–187) e recomenda instruções + pontos de entrada públicos em vez de contagem de classes ou LOC.
- Demonstra todos os 6 Desintegradores nos exemplos de Notification (SMS, Email, Carta Postal), Customer, Profile/Wallet e Payment (Figuras 7-1..7-8, pp. 188–197), incluindo números exatos (6 meses vs. semanal; 220.000 vs. 500 vs. 1/min; nomes fracos 'Other Notification', 'Non-Email Service', 'SMS-Letter Service').

**Inferência:**
- Note como o exato mesmo Notification Service produz três topologias ótimas DIFERENTES conforme o desintegrador dominante: 1 serviço (só escopo), 2 serviços (volatilidade de código) ou 3 serviços (escalabilidade ou tolerância a falhas + coesão restante) — provando que não existe tamanho universal 'certo' sem contexto.

*A matriz de decisão abaixo resume todos os 4 desfechos do Notification Service diretamente das Figuras 7-2, 7-4, 7-5 e 7-6.*

### Exemplo Prático (Criado): Um Serviço, Quatro Granularidades Diferentes: Notification Service Sob Diferentes Direcionadores
- **Cenário:** Determinar se Notification (SMS, Email, Carta Postal) deve ser 1, 2 ou 3 serviços sob diferentes realidades operacionais.
- **Implementação:** Avalie Escopo, Volatilidade de Código, Escalabilidade e Tolerância a Falhas sequencialmente no mesmo domínio.

```text
Same Service (SMS, Email, Postal Letter) -> Context Changes Optimal Granularity:
  1. Scope/Cohesion ONLY (Fig. 7-2):   Strong cohesion ("notify customer") -> KEEP 1 SERVICE
  2. Code Volatility (Fig. 7-4):       SMS/Email: 6mo | Letter: weekly     -> SPLIT INTO 2 (Electronic + Postal Letter)
  3. Scalability (Fig. 7-5):           SMS: 220k/m | Email: 500/m | Ltr: 1 -> SPLIT INTO 3 (SMS + Email + Letter)
  4. Fault Tolerance (Fig. 7-6):       Email OOMs; SMS+Letter unnameable!  -> SPLIT INTO 3 (SMS + Letter + Email)
```

- **Resultado:** Demonstra concretamente por que 'qual o tamanho ideal de um microsserviço?' SÓ pode ser respondido com direcionadores medidos.

### Como Aplicar
1. Meça a contagem base de instruções e pontos de entrada públicos para cada serviço candidato.
2. Rode histogramas de frequência de commits no git por subcapacidade para testar Volatilidade objetivamente.
3. Perfilhe vazão por capacidade, taxas de falha/OOM e níveis de segurança PCI/PII.
4. Verifique itens confirmados de roadmap de produto antes de invocar Extensibilidade Planejada.
5. Aplique o teste de nomeação de Coesão Restante em toda divisão proposta antes de checar os Integradores.
- **Onde usar:** Ao dimensionar serviços de domínio SBA (Cap. 5) em microsserviços mais finos ou auditar serviços existentes inchados.
- **Quando NÃO usar:** Nunca aplique Desintegradores no vácuo sem verificar os quatro Integradores de Granularidade da Seção 7.2.
- **Verificação:** Todo serviço resultante após uma divisão pode ser nomeado claramente sem 'Other', 'Misc' ou sobras hifenizadas 'X-Y'?

### Trade-Offs e Erros Comuns
- **Microsserviços Finos (Desintegradores) vs. Serviços de Domínio Mais Grossos?** Serviços mais finos melhoram agilidade de deploy, escala independente, isolamento de falhas, segurança e extensibilidade — mas aumentam custo operacional, saltos de rede, transações distribuídas e coordenação de código compartilhado.
- [Erro comum] Dividir todo serviço até o mínimo de LOC porque 'micro significa pequeno'.
- [Erro comum] Criar serviços restantes sem coesão como 'Non-Email Notification Service' ao isolar uma única capacidade instável.
- [Erro comum] Dividir serviços especulativamente por extensibilidade futura hipotética ausente do roadmap de negócio.

### Links
- [extends] **arch-hard-parts/ch03-architectural-modularity**: Constrói diretamente sobre os direcionadores de modularidade do Capítulo 3 quantificando o dimensionamento de serviços.
- [extends] **fundamentos-arq/ch17-microservices-architecture**: Operacionaliza a orientação de granularidade de microsserviços do FSA2 com métricas concretas de desintegração e o teste de coesão restante.

- **Termos de busca:** modularity vs granularity service scope cohesion LCOM SRP code volatility scalability throughput 220000/min fault tolerance leftover cohesion naming security PCI Wallet Service extensibility Taylen Logan

---

## §7.2 · Os Quatro Integradores de Granularidade: Quando Juntar Serviços Novamente (pp. 197–207)

> **Ideia simples:** Sempre que desintegradores empurrarem você a dividir um serviço, teste quatro contraforças que juntam serviços de volta: (1) Transações de Banco (ACID tudo-ou-nada), (2) Fluxo e Coreografia (falha transitiva, 5x300ms=1.500ms de latência, commits parciais), (3) Código Compartilhado de Domínio (>40% lógica de negócio compartilhada, alta mudança ou bugs não versionáveis) e (4) Relacionamentos de Dados (leituras mútuas entre tabelas forçando conversa a cada requisição).

Os QUATRO Integradores de Granularidade (pp. 197–207) fornecem razões objetivas para NÃO dividir (ou reagrupar serviços): (1) Transações de Banco (pp. 198–200): separar Profile Service e Password Service entrega ótima segurança para operações atômicas (Figura 7-9), mas quebra a atomicidade ACID em operações combinadas como 'Registrar novo cliente' ou 'Cancelar assinatura' (Figura 7-10) — uma falha em Password Service deixa um registro Profile órfão já confirmado exigindo compensação frágil (Cap. 12). Consolidar em um Profile Service restaura a unidade ACID única (Figura 7-11).

(2) Fluxo e Coreografia (comunicação leste-oeste entre serviços, pp. 200–203): comunicação síncrona excessiva prejudica TRÊS características simultaneamente: (a) Tolerância a Falhas (Figura 7-12) — se A->B->C, A->C, D->E->C, uma queda no Serviço C propaga-se transitivamente a TODOS os 5 serviços, anulando qualquer ganho de tolerância a falhas; (b) Desempenho e Responsividade (Figura 7-13) — buscar todos os dados do cliente em 5 saltos coreografados a 300 ms/salto adiciona 1.500 ms só de latência! Aplique a regra de proporção + criticidade: se 70% das requisições são atômicas e 30% exigem workflow, separar pode funcionar SALVO se uma requisição crítica de usuário estiver nesses 30%; se 70% exigem workflow, consolide; (c) Confiabilidade e Integridade de Dados (Figura 7-14) — Serviços A, B e C confirmam dados parciais antes de D falhar, causando inconsistência.

(3) Código Compartilhado (pp. 203–205): bibliotecas compartilhadas em compilação (JAR, GEM, DLL) exigem mudanças e deploys coordenados quando lógica de domínio muda (Figura 7-15). Bibliotecas de infraestrutura (logging, auth, monitoramento) NÃO são integradores, mas TRÊS condições de código compartilhado SÃO fortes integradores: (a) Alto percentual de lógica específica de domínio (ex.: >40% da base coletiva compartilhada entre 3 serviços); (b) Mudanças frequentes no código compartilhado forçando deploys coordenados repetidos; e (c) Defeitos ou regras de negócio não versionáveis que exigem aplicação simultânea. (4) Relacionamentos de Dados (pp. 205–207): o integrador com MENOS trade-offs — porque embora uma migração de monólito ocasionalmente exija refatorar a organização dos dados, na maioria dos casos não é viável reorganizar relacionamentos de entidades entre tabelas do banco apenas para dividir um serviço (p. 207). Mapear funções a tabelas (Figura 7-16, Tabela 7-1: A é dono de T1,2,4,6; B é dono de T3 e lê T5; C é dono de T5 e lê T3) mostra que separar B e C em contextos delimitados força conversa ida e volta em TODA requisição (Figura 7-17) — logo B e C devem permanecer consolidados.

### Princípio: Nunca Divida Serviços Com Transações ACID Obrigatórias, Fluxos Síncronos Pesados, >40% Código de Domínio ou Leituras Mútuas de Tabelas
- **Regra:** Construa uma matriz de propriedade Função-para-Tabela (Tabela 7-1) e meça proporção/latência de workflow antes de aprovar qualquer divisão fina — consolide sempre que as penalidades integradoras dominarem.
- **Por que vale:** Dividir demais transforma chamadas rápidas em processo e joins ACID em lama distribuída frágil e de alta latência.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Ilustra o integrador Transações de Banco no registro Profile vs. Password (Figuras 7-9..7-11, pp. 198–200).
- Quantifica danos de Fluxo/Coreografia em Tolerância a Falhas (Fig. 7-12), Latência (5 saltos x 300 ms = 1.500 ms, Fig. 7-13 + regra de proporção 30%/70% e criticidade) e Integridade de Dados (Fig. 7-14, pp. 200–203).
- Distingue Código Compartilhado de infra vs. domínio (limite >40%, mudanças frequentes, defeitos não versionáveis, Fig. 7-15, pp. 203–205) e demonstra o mapeamento Função-para-Tabela (Fig. 7-16, Tabela 7-1, Fig. 7-17, pp. 205–207).

**Inferência:**
- Note uma pequena peculiaridade gráfica na p. 197 onde Shared Code e Data Relationships aparecem concatenados no item Workflow — porém cada um ganha sua própria subseção completa nas pp. 203 e 205, confirmando os 4 integradores distintos (também listados em 4 linhas limpas na Tabela 7-3).

*O checklist abaixo operacionaliza a Tabela 7-1 e as heurísticas de 30%/70% workflow e >40% código compartilhado das pp. 202–207.*

### Exemplo Prático (Criado): Auditoria Quantitativa dos Integradores (Latência, Código Compartilhado e Matriz da Tabela 7-1)
- **Cenário:** Auditar uma proposta de divisão de cliente em 5 serviços antes de aprovar a implementação.
- **Implementação:** Verifique atomicidade ACID, latência por saltos (5 x 300ms), % de código de domínio compartilhado e propriedade função-para-tabela (Tabela 7-1).

```text
4-Point Granularity Integrator Gate:
  1. ACID Transactions:     Does Register/Unsubscribe require all-or-nothing commit? (Yes -> consolidate!)
  2. Workflow & Latency:    5 hops x 300 ms = 1,500 ms! Check atomic vs. workflow ratio (70/30 rule + SLA criticality).
  3. Shared Domain Code:    >40% shared business code OR high churn OR unversionable defect fixes? (Yes -> consolidate!)
  4. Data Relationships:    Table 7-1 check -> B owns T3 & reads T5; C owns T5 & reads T3 => 100% chatter -> MERGE B+C!
```

- **Resultado:** Captura armadilhas de monólito distribuído no papel antes de escrever uma única linha de código de microsserviços.

### Como Aplicar
1. Liste todo fluxo de negócio multientidade que exija atomicidade estrita tudo-ou-nada.
2. Conte saltos síncronos das principais requisições de usuário e multiplique pela latência real de rede+segurança (ex.: 300 ms/salto).
3. Meça o % de código de domínio compartilhado (excluindo logging/auth/infra) e sua frequência de mudança.
4. Preencha a Tabela 7-1 (Função -> Tabela dono/leitura) e junte funções com leituras mútuas cruzadas em toda chamada.
- **Onde usar:** Como contrapeso obrigatório em toda proposta de divisão de microsserviços — ou ao diagnosticar microsserviços lentos e tagarelas.
- **Quando NÃO usar:** Não trate bibliotecas compartilhadas de infraestrutura (logging, telemetria, SDKs de auth) como motivo para fundir domínios de negócio distintos.
- **Verificação:** Você preencheu a Tabela 7-1 (Função-para-Tabela dono/leitura) para cada divisão de serviço proposta?

### Trade-Offs e Erros Comuns
- **Aceitar Sagas/Latência Distribuída vs. Consolidar em Serviços Mais Grossos?** Consolidar elimina latência de rede, quedas transitivas, corrupção por commits parciais e coordenação de bibliotecas compartilhadas, ao custo de maior escopo de teste/deploy e escala mais grossa.
- [Erro comum] Dividir um serviço por 'tolerância a falhas' mantendo cadeias síncronas onde uma queda vira apagão de 100% (Figura 7-12).
- [Erro comum] Tratar 70% atômico / 30% workflow como seguro sem checar se o fluxo mais crítico de checkout/registro está dentro desses 30%.
- [Erro comum] Ignorar dependências mútuas de leitura entre contextos delimitados (Tabela 7-1), criando pingue-pongue permanente.

### Links
- [connects] **arch-hard-parts/ch08-reuse-patterns**: Expande o integrador Código Compartilhado na análise completa do Capítulo 8 sobre Replicação, Bibliotecas, Serviços Compartilhados e Sidecars.
- [connects] **arch-hard-parts/ch11-managing-distributed-workflows**: Conecta a armadilha de latência de coreografia da Figura 7-13 aos trade-offs de orquestração vs. coreografia do Capítulo 11.

- **Termos de busca:** granularity integrators ACID transactions Profile Password workflow choreography 300ms 1500ms latency 70/30 rule shared code 40% threshold function-to-table mapping Table 7-1 data relationships

---

## §7.3 · Encontrando o Equilíbrio Certo: Declarações de Trade-Off, ADR-05 (Atribuição) e ADR-06 (Registro de Clientes) (pp. 208–216)

> **Ideia simples:** Transforme as Tabelas 7-2 (6 Desintegradores) e 7-3 (4 Integradores) em perguntas claras de trade-off em linguagem de negócio para POs e patrocinadores — nunca esconda trade-offs arquiteturais atrás de jargão técnico. Ambas as sagas da Sysops Squad (Atribuição de Chamados ADR-05 e Registro de Clientes ADR-06) mostram como facilitar trade-offs combina ARQUITETURA (manter 1 serviço consolidado) com DESIGN (namespaces internos ou bibliotecas de segurança Tortoise).

As Tabelas 7-2 e 7-3 resumem todos os 6 Desintegradores e 4 Integradores em resultados claros de negócio (agilidade, custo/responsividade, disponibilidade, segurança vs. integridade de dados, confiabilidade/desempenho de workflow, manutenibilidade). A Seção 7.3 (pp. 208–209) modela três diálogos exemplares Arquiteto-Patrocinador: (1) Volatilidade vs. Transação ACID -> Patrocinador escolhe integridade de dados sobre leve ganho de time-to-market (manter 1 serviço); (2) Transação ACID vs. Segurança -> prioridade de segurança do CIO vence (dividir serviços e mitigar consistência); (3) Extensibilidade de Pagamento vs. Latência de Checkout -> com apenas 2–3 novos meios nos próximos anos, Patrocinador prioriza responsividade no pagamento (manter 1 serviço).

Na Saga 1 da Sysops Squad — Granularidade da Atribuição de Chamados (segunda-feira, 25 de outubro, 11:08, pp. 209–212, Figura 7-18): Taylen quer separar Ticket Assignment (muda 2–3x/mês via decomposição por volatilidade) de Ticket Routing (despacho mobile + SMS). Skyler diz que são uma única função. Addison faz uma pergunta diagnóstica decisiva: 'O que acontece se o chamado não puder ser roteado ao especialista?' Resposta: 'Outro especialista é escolhido!' Isso expõe um loop síncrono apertado de callback entre Assignment e Routing — um não termina sem o outro, ambos escalam igualmente e separar traz zero tolerância a falhas. Addison enquadra o trade-off exato (isolamento de mudança vs. desempenho, tratamento de erros e controle de fluxo) e resolve a dor de Taylen via DESIGN em vez de arquitetura: 1 serviço consolidado com 3 namespaces internos distintos (assignment, routing, shared code), ratificado no ADR-05 completo ('ADR: Consolidated Service for Ticket Assignment and Routing', pp. 211–212).

Na Saga 2 da Sysops Squad — Granularidade do Registro de Clientes (sexta-feira, 14 de janeiro, 13:15, pp. 212–216, Figura 7-19): quatro áreas de dados (Profile, Credit Card, Password, Supported Products) geram 3 opções — 1 serviço consolidado, 2 serviços (Profile + Customer Secure de Skyler para PCI/PII) ou 4 serviços finos. Austen facilita uma reunião com o PO Parker e o especialista de segurança Sam. Parker crava uma regra inegociável: registro e cancelamento de cliente DEVEM ser tudo-ou-nada ('Jamais podemos ter cliente sem registro de cartão ou senha'). Sam confirma que cartões e senhas já são tokenizados e criptografados no banco, e aceita 1 serviço consolidado quando Austen confirma que as bibliotecas de segurança Tortoise fazem dupla checagem tanto no API gateway quanto no service mesh! Isso ensina a distinção de ouro entre ARQUITETURA (serviços implantados separadamente) e DESIGN (bibliotecas de segurança / namespaces internos), formalizada no ADR-06 completo ('ADR: Consolidated Service for Customer-Related Functionality', pp. 215–216).

### Princípio: Facilite Trade-Offs de Negócio e Resolva Preocupações Não Estruturais Com Design em Vez de Serviços Extras
- **Regra:** Traduza cada conflito desintegrador vs. integrador em uma pergunta clara de trade-off de negócio para stakeholders, e verifique se design interno (namespaces, bibliotecas de segurança) atende o direcionador secundário sem dividir a unidade de deploy.
- **Por que vale:** Arquitetura (implantáveis separados) carrega imposto permanente de sistemas distribuídos; resolver organização de código (ADR-05) ou autorização de endpoints (ADR-06) via design preserva atomicidade ACID e baixa latência.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Resume todos os 6 desintegradores (Tabela 7-2) e 4 integradores (Tabela 7-3) e fornece 3 diálogos Arquiteto-Patrocinador (pp. 208–209).
- Narra a Saga de Atribuição de Chamados (25 out, 11:08, Figura 7-18) com Taylen, Skyler e Addison -> 1 serviço com 3 namespaces internos, documentado no ADR-05 (pp. 209–212).
- Narra a Saga de Registro de Clientes (14 jan, 13:15, Figura 7-19) com Austen, Parker e Sam -> 1 serviço com bibliotecas Tortoise no API gateway + service mesh, destacando explicitamente Design vs. Arquitetura e documentado no ADR-06 (pp. 212–216).

**Inferência:**
- Ambos os ADRs da Sysops Squad (ADR-05 e ADR-06) concluem propositalmente por serviços CONSOLIDADOS — um corretivo deliberado dos autores mostrando que times disciplinados de microsserviços escolhem manter um único serviço com muito mais frequência do que times movidos por hype imaginam.

*O blueprint abaixo captura integralmente o ADR-05 (pp. 211–212) e o ADR-06 (pp. 215–216).*

### Exemplo Prático (Criado): ADR-05 Completo (Atribuição e Roteamento) e ADR-06 Completo (Registro de Clientes)
- **Cenário:** Ratificar duas decisões críticas de granularidade da Sysops Squad equilibrando volatilidade/segurança contra workflows síncronos e atomicidade ACID.
- **Implementação:** Registre Contexto, justificativas da Decisão e Consequências aceitas tanto para ADR-05 quanto para ADR-06.

```text
=== ADR-05: Consolidated Service for Ticket Assignment and Routing (pp. 211-212) ===
Context:      Created ticket must be assigned to an expert and routed to their mobile device (1 service vs. 2).
Decision:     Single consolidated Ticket Assignment service (with 3 internal namespaces: assignment, routing, shared).
              (1) Tightly bound synchronous loop (failed route picks another expert); (2) Same scaling/no back-pressure;
              (3) Zero fault-tolerance gain from splitting; (4) Splitting adds workflow perf/reliability issues.
Consequences: Regular assignment algorithm edits (2-3x/mo) require testing & deploying routing too (higher scope/risk).

=== ADR-06: Consolidated Service for Customer-Related Functionality (pp. 215-216) ===
Context:      Customer registration needs Profile, Credit Card, Password & Products (1 vs. 2 vs. 4 services).
Decision:     Single consolidated Customer service: (1) Registration & unsubscribe require atomic ACID unit of work;
              (2) Custom Tortoise security libraries in API gateway + service mesh mitigate PCI/PII access risk.
Consequences: (1) Mandatory Tortoise security library in gateway & mesh; (2) Changes to any of the 4 areas increase
              test scope & deploy risk; (3) All 4 functions must scale as one unit.
```

- **Resultado:** Demonstra facilitar trade-offs com stakeholders de forma limpa e resolver preocupações secundárias via design interno em vez de saltos distribuídos desnecessários.

### Como Aplicar
1. Mapeie os desintegradores vencedores (Tabela 7-2) contra os integradores vencedores (Tabela 7-3) para cada serviço em disputa.
2. Redija uma pergunta de trade-off de negócio em uma frase ('O que importa mais para o negócio: X ou Y?') e facilite — sem impor — a decisão com PO e segurança/operações.
3. Verifique se design interno (namespaces, pacotes modulares, bibliotecas de segurança) mitiga o lado preterido com segurança.
4. Escreva um ADR registrando Contexto, Decisão e todas as Consequências aceitas.
- **Onde usar:** Toda revisão arquitetural ou debate de design onde engenheiros divergem entre dividir ou combinar serviços.
- **Quando NÃO usar:** Nunca deixe disputas de ego ('OK, vocês venceram') guiarem a arquitetura — reenquadre cada debate em trade-offs objetivos.
- **Verificação:** Seu ADR declara explicitamente tanto o trade-off de negócio resolvido quanto qualquer mitigação em nível de design (como namespaces ou bibliotecas de segurança)?

### Trade-Offs e Erros Comuns
- **Isolamento Arquitetural (Serviços Separados) vs. Isolamento de Design (Namespaces / Bibliotecas de Segurança)?** Isolamento de design preserva transações ACID, latência zero de rede e operação mais simples em 1 serviço, aceitando escala conjunta e testes de regressão mais amplos; isolamento arquitetural entrega fronteiras independentes de deploy/escala ao custo de transações distribuídas e complexidade de workflow.
- [Erro comum] Fazer perguntas técnicas a patrocinadores de negócio ('Devemos usar 2PC ou Sagas?') em vez de perguntas de trade-off de negócio ('Agilidade vs. integridade tudo-ou-nada?').
- [Erro comum] Dividir um serviço apenas por legibilidade de código quando namespaces internos resolvem com zero saltos de rede.

### Links
- [applies] **fundamentos-arq/ch01-introduction**: Reforça a Lei da Arquitetura de Software do FSA2: tudo é trade-off, e facilitar decisões com stakeholders supera impor soluções.

- **Termos de busca:** Table 7-2 Table 7-3 trade-off statements ADR-05 Ticket Assignment Routing 3 namespaces ADR-06 Customer Registration Tortoise security library API gateway service mesh design vs architecture Parker Sam Taylen Skyler

---

## Todas as 19 Figuras Inspecionadas (Redesenhos Originais)

### Figure 7-1 (p. 188, PDF 206) — Granularidade de Serviços Depende do Equilíbrio Entre Desintegradores e Integradores
- **O que mostra:** Forças opostas empurrando para baixo (6 Desintegradores: quando dividir) e para cima (4 Integradores: quando consolidar) entre serviços finos, médios e grossos.
- **Como ler:** Leia de cima para baixo: o equilíbrio entre as duas setas opostas define o tamanho certo do serviço.
- **Insight:** Times falham em microsserviços por obedecerem aos desintegradores enquanto ignoram os integradores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-1.svg

```text
[6 Disintegrators ↓] ---> [Fine | Medium | Coarse Service] <--- [↑ 4 Integrators]
```

### Figure 7-2 (p. 189, PDF 207) — Coesão Forte Não Basta Para Justificar Desintegração Isoladamente
- **O que mostra:** Notification Service cuidando de SMS, Email e Carta Postal já tem forte coesão ('notificar cliente'), logo dividir em 3 serviços só pela funcionalidade é rejeitado (X vermelho).
- **Como ler:** Note os três X vermelhos bloqueando a divisão sem justificativa em serviços SMS, Email e Letter.
- **Insight:** 'Responsabilidade única' é subjetiva no nível de serviço — coesão forte exige outros desintegradores objetivos antes de dividir.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-2.svg

```text
[Notification (SMS, Email, Letter)] --✖--> [SMS] [Email] [Letter]  (strong cohesion already)
```

### Figure 7-3 (p. 190, PDF 208) — Coesão Fraca É Boa Candidata à Desintegração
- **O que mostra:** Customer Service misturando Profile, Preferences e Comments tem coesão fraca (escopo amplo multipropósito) e se divide de forma limpa em três serviços de propósito único (selos verdes).
- **Como ler:** Compare os selos verdes aqui com os X vermelhos da Figura 7-2.
- **Insight:** Quando subdomínios não relacionados se juntam sob um substantivo genérico como 'Customer', a desintegração por escopo aplica-se com clareza.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-3.svg

```text
[Customer (Profile, Preferences, Comments)] --✓--> [Profile] [Preferences] [Comments]
```

### Figure 7-4 (p. 192, PDF 210) — Volatilidade de Código: Isolando Funcionalidade de Alta Mudança
- **O que mostra:** Como Carta Postal muda semanalmente enquanto SMS e Email mudam a cada ~6 meses, Notification se divide em 2 serviços: Electronic Notification (SMS + Email) e Postal Letter Notification.
- **Como ler:** Acompanhe os caminhos verdes de baixa mudança (SMS, Email) vs. o caminho vermelho semanal (Carta Postal).
- **Insight:** A decomposição baseada em volatilidade usa histórico objetivo do VCS para reduzir escopo de testes e risco de deploy.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-4.svg

```text
[Notification] -> [Electronic Notification (SMS+Email: 6mo)] + [Postal Letter (weekly)]
```

### Figure 7-5 (p. 193, PDF 211) — Necessidades Distintas de Escalabilidade e Vazão
- **O que mostra:** Métricas de vazão — SMS 220.000/min, Email 500/min, Carta Postal 1/min — justificam dividir Notification em 3 serviços escalados independentemente para reduzir custo e melhorar elasticidade (MTTS).
- **Como ler:** Compare a diferença de 220.000x na vazão entre SMS e Carta Postal.
- **Insight:** Divergência extrema de vazão obriga escalar recursos tranquilos desnecessariamente salvo se separados em unidades independentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-5.svg

```text
[Notification] -> [SMS: 220k/min] + [Email: 500/min] + [Letter: 1/min]
```

### Figure 7-6 (p. 194, PDF 212) — Tolerância a Falhas e Checagem da Coesão 'Restante'
- **O que mostra:** Quedas fatais de OOM em Email retiram Email — e como 'SMS + Carta Postal' teria coesão restante fraca (difícil de nomear!), Notification se divide em 3 serviços limpos: SMS, Letter e Email.
- **Como ler:** Note que SMS e Letter ficam verdes ('Raramente falha') enquanto Email fica isolado em vermelho ('Sempre falha').
- **Insight:** Ao extrair uma função instável, SEMPRE verifique se a combinação restante ainda tem forte coesão e um nome claro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-6.svg

```text
[Notification] -> [SMS (stable)] + [Letter (stable)] + [Email (OOM isolated)]
```

### Figure 7-7 (p. 195, PDF 213) — Segurança e Acesso a Dados Como Direcionador Desintegrador
- **O que mostra:** Separa dados de Profile de baixa segurança de dados de cartão de crédito PCI de alta segurança dividindo Profile Service em Profile Service + Wallet Service.
- **Como ler:** Contraste o Profile Service verde de baixa segurança com o Wallet Service vermelho sob escopo PCI.
- **Insight:** Proteger apenas o armazenamento não basta — separar operações sensíveis em serviços dedicados reduz a superfície de ataque na fronteira do serviço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-7.svg

```text
[Profile Service] -> [Profile Service (low sec)] + [Wallet Service (high PCI sec)]
```

### Figure 7-8 (p. 197, PDF 215) — Extensibilidade Planejada Como Direcionador Desintegrador
- **O que mostra:** Divide Payment Service em serviços Credit Card, Gift Card e PayPal para que novos meios planejados (pontos, crédito de loja, ApplePay, SamsungPay) tenham deploy independente.
- **Como ler:** Observe os espaços tracejados de métodos futuros virando serviços independentes sem tocar nos existentes.
- **Insight:** Aplique extensibilidade APENAS quando novos contextos forem confirmados ou planejados — evite divisões especulativas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-8.svg

```text
[Payment] -> [Credit Card] [Gift Card] [PayPal] + [Future Payment Services...]
```

### Figure 7-9 (p. 198, PDF 216) — Serviços Separados Com Operações Atômicas (Melhor Segurança)
- **O que mostra:** Profile Service e Password Service independentes isolam leituras/atualizações atômicas de perfil de resets e consultas de senha na fronteira do serviço.
- **Como ler:** Acompanhe os dois fluxos verticais paralelos tocando tabelas completamente separadas.
- **Insight:** Para requisições puramente atômicas em um só serviço, separar serviços sensíveis funciona perfeitamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-9.svg

```text
[Profile ops -> Profile Svc -> Profile tbl]  |  [Pwd ops -> Password Svc -> Pwd tbl]
```

### Figure 7-10 (p. 199, PDF 217) — Serviços Separados Quebram ACID em Operações Combinadas
- **O que mostra:** 'Registrar novo cliente' grava perfil, confirma e depois chama Password Service remotamente — perdendo rollback ACID atômico se Password Service falhar.
- **Como ler:** Observe a seta remota vermelha passando {pwd info} entre dois commits independentes de banco.
- **Insight:** Operações combinadas tudo-ou-nada (registrar, cancelar) transformam transações ACID em um forte Integrador de Granularidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-10.svg

```text
Register -> [Profile Svc -> commit] --{pwd}--> [Password Svc -> commit/FAIL!] (No ACID)
```

### Figure 7-11 (p. 200, PDF 218) — Um Único Serviço Suporta Transações ACID de Banco
- **O que mostra:** Consolidar manutenção de Profile e Password em um único Profile Service restaura uma única transação ACID atômica entre ambas as tabelas.
- **Como ler:** Note que ambas as tabelas agora ficam dentro de uma única fronteira verde de serviço consolidado.
- **Insight:** Quando regras de negócio exigem estritamente atomicidade tudo-ou-nada, consolidar serviços evita sagas compensatórias frágeis.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-11.svg

```text
Register -> [Consolidated Profile Svc -> Profile tbl + Pwd tbl (1 ACID tx)]
```

### Figure 7-12 (p. 201, PDF 219) — Fluxo Excessivo Impacta a Tolerância a Falhas
- **O que mostra:** Cadeia de coreografia síncrona (A->B->C, A->C, D->E->C) cria dependências transitivas no Serviço C — logo uma queda em C derruba TODOS os cinco serviços.
- **Como ler:** Siga todas as setas vermelhas convergindo direta ou transitivamente no Serviço C riscado.
- **Insight:** Dividir serviços por tolerância a falhas alcança ZERO tolerância a falhas se continuarem dependendo sincronamente uns dos outros.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-12.svg

```text
[A!] -> [B!] -> [C ✖] <- [E!] <- [D!]  (transitive failure knocks out all 5)
```

### Figure 7-13 (p. 202, PDF 220) — Fluxo Excessivo Impacta Desempenho e Responsividade
- **O que mostra:** Buscar todos os dados do cliente em 5 serviços coreografados leva 5 saltos (A->B->C->E->D->A); a 300 ms de rede/segurança por salto, a latência dispara para 1.500 ms.
- **Como ler:** Siga os selos âmbar numerados de 1 a 5 somando 1.500 ms antes mesmo do tempo de processamento.
- **Insight:** Pese a proporção de fluxos (ex.: 30% workflow vs. 70% atômicos) E a criticidade de latência de requisições de usuário antes de dividir.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-13.svg

```text
Get Customer -> A -(1)-> B -(2)-> C -(3)-> E -(4)-> D -(5)-> A  [5 x 300ms = 1,500ms!]
```

### Figure 7-14 (p. 203, PDF 221) — Fluxo Excessivo Impacta Confiabilidade e Integridade de Dados
- **O que mostra:** Adicionar um novo cliente em 5 serviços confirma dados em A, B e C (selos verdes) antes de o Serviço D falhar (X vermelho), deixando o cliente pela metade.
- **Como ler:** Observe os três bancos confirmados à esquerda vs. o Serviço D com erro à direita.
- **Insight:** Commits parciais entre serviços exigem transações compensatórias complexas ou reinício por máquina de estados (Cap. 12) salvo se consolidados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-14.svg

```text
Add Customer: A(✓) -> B(✓) -> C(✓) -> D(✖ ERROR!) -> E (corrupt partial state)
```

### Figure 7-15 (p. 204, PDF 222) — Mudança em Código Compartilhado Exige Mudança Coordenada em Todos os Serviços
- **O que mostra:** Cinco serviços ligados em compilação a uma Biblioteca Compartilhada de domínio precisam todos ser recompilados, testados e implantados juntos quando ocorre uma mudança quebradora ou não versionável (triângulos vermelhos).
- **Como ler:** Relacione o triângulo vermelho na Biblioteca Compartilhada com todos os cinco serviços acima.
- **Insight:** Alto percentual de código de domínio compartilhado (>40%), mudanças frequentes ou correções não versionáveis atuam como fortes Integradores (diferente de libs de infra como logging/auth).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-15.svg

```text
[A ▲] [B ▲] [C ▲] [D ▲] [E ▲] ---> [Shared Domain Library ▲]
```

### Figure 7-16 (p. 206, PDF 224) — Relacionamentos de Tabelas de Banco em um Serviço Consolidado
- **O que mostra:** Serviço consolidado abrigando Funções A, B e C sobre Tabelas 1–6: escrita verde sólida (A->1,2,4,6; B->3; C->5) e leituras cruzadas âmbar tracejadas (B lê 5; C lê 3) conforme Tabela 7-1.
- **Como ler:** Verifique setas verdes sólidas (dono) vs. âmbar tracejadas (leitura) contra cada célula da Tabela 7-1.
- **Insight:** O mapeamento função-para-tabela expõe imediatamente dependências mútuas de leitura ocultas no monólito.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-16.svg

```text
A owns T1,2,4,6 | B owns T3 & reads T5 | C owns T5 & reads T3
```

### Figure 7-17 (p. 207, PDF 225) — Relacionamentos de Tabelas Impactam a Granularidade de Serviços
- **O que mostra:** Separar A, B e C força o Serviço B (Tabela 3) e o Serviço C (Tabela 5) a conversar ida e volta em TODA requisição devido ao contexto delimitado — recomendando consolidar B + C.
- **Como ler:** Compare as setas tracejadas cruzadas no topo com as setas vermelhas bidirecionais na base.
- **Insight:** Relacionamentos de Dados é o integrador com menos trade-offs: se dois serviços precisam das tabelas um do outro em toda requisição, junte-os.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-17.svg

```text
[A: T1,2,4,6] | [B: T3] <==chat every req==> [C: T5]  ==> Consolidate B + C!
```

### Figure 7-18 (p. 210, PDF 228) — Opções para Atribuição e Roteamento de Chamados (ADR-05)
- **O que mostra:** Contrasta 1 serviço consolidado Ticket Assignment (Assign + Route internos, ESCOLHIDO com 3 namespaces internos) contra 2 serviços separados com loop síncrono de retentativa.
- **Como ler:** Compare o serviço único escolhido em verde no topo com o par separado ligado por seta síncrona âmbar abaixo.
- **Insight:** Quando duas atividades são sincronamente acopladas com callbacks de retentativa, mantenha 1 serviço e use namespaces internos (design) para isolar código volátil.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-18.svg

```text
CHOSEN: [Ticket Assignment (Assign + Route, 3 namespaces)]  vs.  [Assign] --sync--> [Route]
```

### Figure 7-19 (p. 213, PDF 231) — Opções de Granularidade para Registro de Clientes (ADR-06)
- **O que mostra:** Compara 3 opções: 1 serviço consolidado Customer Registration (ESCOLHIDO + segurança Tortoise), 2 serviços (Profile + Customer Secure de Skyler) e 4 serviços finos.
- **Como ler:** Percorra de cima para baixo: 1 serviço (ACID intacto), 2 serviços (1 salto remoto) e 4 serviços (3 saltos remotos).
- **Insight:** Mostra Arquitetura vs. Design: o registro ACID tudo-ou-nada obrigatório de Parker manteve 1 serviço (arquitetura), enquanto as bibliotecas Tortoise na API + service mesh atenderam o controle PCI/PII de Sam (design).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-19.svg

```text
CHOSEN: [Customer Registration (4 modules + Tortoise)] vs. [Profile -> Secure] vs. [4 services]
```
