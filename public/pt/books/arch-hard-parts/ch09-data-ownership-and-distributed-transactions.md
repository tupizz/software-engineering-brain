# SAHP Capítulo 9: Propriedade de Dados e Transações Distribuídas

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 249–282 (PDF 267–300)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch09-data-ownership-and-distributed-transactions
- **Cobertura do Ledger:** 35 extracted, 12 merged, 0 skipped (47/47 accounted; pending Step 4 blind exam)

> **Resumo direto:** Operações de escrita — nunca volume de leitura — definem a propriedade de tabelas. Resolva Propriedade Única primeiro, trate Propriedade Comum (como Audit) com um serviço proprietário dedicado + filas persistentes assíncronas, e resolva Propriedade Conjunta ponderando Table Split, Data Domain, Delegate (preferindo Prioridade de Domínio Primário) ou Consolidação de Serviços. Como transações distribuídas quebram todas as quatro propriedades ACID, abrace BASE e escolha deliberadamente entre Sincronização em Batch (apenas sistemas legados heterogêneos), Orquestrado por Requisição (orquestrador dedicado para consistência na requisição) e Baseado em Eventos (pub/sub com assinantes duráveis ou streams Kafka + DLQ).

## §9.1–9.3 · Atribuindo Propriedade de Dados: Cenários de Propriedade Única e Comum (pp. 249–253)

> **Ideia simples:** Quebrar um banco monolítico em schemas separados resolve apenas metade do problema — cada tabela precisa ser explicitamente atribuída a um serviço proprietário. A regra de ouro é simples: o serviço que realiza operações de ESCRITA é dono da tabela, independentemente de quantos outros serviços precisem lê-la. Comece resolvendo Propriedade Única (um único escritor -> dono da tabela) para limpar o tabuleiro, e depois trate Propriedade Comum (quase todos gravam, como uma tabela Audit) criando um serviço proprietário dedicado alimentado por filas persistentes assíncronas.

Saga de Abertura Sysops Squad (Sexta, 10 de dezembro, 09:12): Sydney e Addison travam em um impasse clássico sobre a tabela expert_profile. Ticket Assignment lê a tabela constantemente para obter localização e habilidades dos especialistas, enquanto User Maintenance grava nela. Sydney inicialmente colocou expert_profile no contexto delimitado de Ticket Assignment e sugeriu que User Maintenance simplesmente se conectasse a um segundo banco para fazer atualizações ('Tudo o que precisaria fazer seria conectar a um banco diferente. Qual é o problema?', p. 249). Addison lembra Sydney da regra arquitetural vital de Dana (p. 250): vários serviços podem se conectar ao mesmo schema compartilhado, mas um único serviço NÃO pode se conectar a múltiplos bancos ou schemas separados ('Dana disse que isso é um no-go'). Como Ticket Assignment já se conecta ao schema de tickets, dar-lhe acesso direto a expert_profile quebra o isolamento de schemas.

Regra de Propriedade Baseada em Escrita (pp. 250–251, Figura 9-1): Usando Wishlist Service, Catalog Service e Inventory Service gravando em Audit, Wishlist e Product, os autores classificam cada tabela em três cenários estritamente por quem GRAVA nela: Propriedade Única (1 escritor), Propriedade Comum (maioria ou todos gravam) e Propriedade Conjunta (poucos serviços no mesmo domínio gravam).

Propriedade Única (pp. 251–252, Figura 9-2): Exatamente um serviço grava na tabela (Wishlist Service -> tabela Wishlist). Esse serviço torna-se o único proprietário e engloba a tabela em seu contexto delimitado rígido. Resolva propriedade única PRIMEIRO para limpar o cenário.

Propriedade Comum (pp. 252–253, Figura 9-3): A maioria ou todos os serviços gravam na mesma tabela (todos gravam ações em Audit; em grandes empresas, centenas ou milhares de serviços). Colocar Audit em banco compartilhado reintroduz todas as falhas do Capítulo 6 (controle de mudança, esgotamento de conexões, escalabilidade, tolerância a falhas). Em vez disso, crie um serviço proprietário dedicado — um novo Audit Service — como único leitor e escritor da tabela Audit. Os chamadores enviam eventos via fila persistente em disco (fire-and-forget assíncrono) quando não precisam de retorno, garantindo entrega mesmo se o broker ou serviço cair. Se precisarem de retorno (número de confirmação ou chave), use REST, gRPC ou request-reply pseudossíncrono. Acesso somente-leitura entre contextos fica para o Capítulo 10.

### Princípio: Operações de Escrita Definem a Propriedade da Tabela
- **Regra:** Atribua cada tabela ao serviço que executa operações de ESCRITA nela — resolva primeiro tabelas de escritor único e dê a tabelas comuns transversais (como Audit) um serviço proprietário dedicado atrás de uma fila persistente.
- **Por que vale:** Ancorar a propriedade na escrita impede que consumidores de leitura vazem acoplamento de schema, elimina esgotamento de conexões em banco compartilhado e mantém um schema por serviço.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Saga de abertura Sysops Squad (pp. 249–250): Dana define que vários serviços podem conectar a um schema, NÃO um serviço a múltiplos schemas; escritas definem propriedade.
- Classifica a Figura 9-1 em Propriedade Única (Figura 9-2, resolva primeiro), Propriedade Comum (Figura 9-3, Audit Service dedicado + fila persistente ou REST/gRPC/request-reply) e Propriedade Conjunta (pp. 250–253).

**Inferência:**
- Tratar consumidores com muitas leituras como 'donos' da tabela é uma das formas mais rápidas de vazar lógica de escrita entre domínios e ressuscitar um monólito distribuído.

*A matriz de propriedade por escrita abaixo sintetiza diretamente as Figuras 9-1 a 9-3 de SAHP, pp. 251–253.*

### Exemplo Prático (Criado): Classificando Escritores da Figura 9-1 Antes de Desenhar Limites
- **Cenário:** Três serviços (Wishlist, Catalog, Inventory) gravam em três tabelas (Audit, Wishlist, Product).
- **Implementação:** Mapeie INSERT/UPDATE/DELETE por tabela, feche tabelas de escritor único imediatamente e introduza um Audit Service dedicado atrás de fila persistente em disco para escritas comuns.

```text
Write-Ownership Matrix (SAHP Figure 9-1 -> Figures 9-2 & 9-3):
  Table      | Writers                           | Classification   | Resolution
  -----------+-----------------------------------+------------------+-------------------------------------
  Wishlist   | Wishlist Service (1 writer)       | Single Ownership | Assign to Wishlist Service (Fig 9-2)
  Audit      | Wishlist, Catalog, Inventory (all)| Common Ownership | Dedicated Audit Service + Persistent
             |                                   |                  | Queue fire-and-forget (Fig 9-3)
  Product    | Catalog + Inventory (2 writers)   | Joint Ownership  | Evaluate 4 techniques in §9.4
```

- **Resultado:** Duas das três tabelas são resolvidas rapidamente, isolando o trade-off realmente difícil de propriedade conjunta na tabela Product.

### Como Aplicar
1. Monte uma matriz tabela-por-serviço apenas de ESCRITAS (ignorando SELECTs inicialmente).
2. Atribua imediatamente cada tabela de único escritor ao contexto delimitado desse serviço.
3. Para tabelas gravadas por quase todos os serviços (Audit, Logging, Métricas), crie um serviço proprietário dedicado atrás de uma fila assíncrona persistente (ou REST/gRPC síncrono apenas se precisar de chave/confirmação).
4. Aplique a regra de um schema por serviço para que nenhum serviço conecte múltiplos schemas separados.
- **Onde usar:** Passo 2 da decomposição de banco logo após separar tabelas em domínios lógicos de dados (Capítulo 6).
- **Quando NÃO usar:** Não coloque fila assíncrona na frente do serviço dedicado quando o chamador exigir estritamente um ID gerado pelo banco ou confirmação imediata.
- **Verificação:** Cada tabela tem classificação inequívoca (Única, Comum ou Conjunta) baseada em INSERT/UPDATE/DELETE e não em contagem de SELECTs?

### Trade-Offs e Erros Comuns
- **Fila Assíncrona Persistente vs. REST/gRPC Síncrono na Propriedade Comum?** Filas persistentes assíncronas preservam responsividade, disponibilidade e entrega garantida mesmo em quedas, enquanto REST/gRPC/request-reply oferece confirmação/ID imediato ao custo de latência e acoplamento de disponibilidade.
- [Erro comum] Atribuir propriedade da tabela ao maior LEITOR em vez do ESCRITOR (como dar expert_profile ao Ticket Assignment).
- [Erro comum] Deixar uma tabela Audit em banco compartilhado acessado diretamente por dezenas ou centenas de serviços.
- [Erro comum] Permitir que um único microsserviço abra conexões para múltiplos schemas de banco separados.

### Links
- [extends] **arch-hard-parts/ch06-pulling-apart-operational-data**: Continua diretamente a decomposição em cinco passos do Capítulo 6 atribuindo cada tabela separada a um serviço proprietário concreto.
- [connects] **arch-hard-parts/ch10-distributed-data-access**: Depois de fixar a propriedade de escrita aqui, o Capítulo 10 resolve como serviços não-proprietários leem tabelas fora do seu contexto.

- **Termos de busca:** assigning data ownership write operations single ownership common ownership dedicated audit service persistent queue fire-and-forget expert_profile Dana Sydney Addison

---

## §9.4–9.6 · Resolvendo Propriedade Conjunta: Divisão de Tabela, Domínio de Dados, Delegação e Consolidação (pp. 253–263)

> **Ideia simples:** Quando dois serviços no mesmo domínio gravam na mesma tabela (Catalog e Inventory gravando em Product), não existe 'melhor prática' — apenas quatro técnicas com trade-offs explícitos: (1) Divisão de Tabela (separar colunas, ganhar contextos rígidos, perder ACID e enfrentar sincronização CAP); (2) Domínio de Dados (compartilhar schema, manter desempenho e consistência, perder controle fino de mudanças); (3) Delegação (um serviço é dono e o outro chama, preservando controle de schema ao custo de acoplamento); e (4) Consolidação de Serviços (unir serviços, manter ACID e velocidade, sacrificar escala granular e isolamento de falhas).

Usando a Figura 9-4 (Catalog faz CRUD de produtos enquanto Inventory atualiza inv_cnt na tabela Product), Ford, Richards, Sadalage e Dehghani dissecam as quatro técnicas para propriedade conjunta com suas tabelas completas de trade-offs.

Técnica 1 — Divisão de Tabela / Table Split (pp. 254–256, Exemplo 9-1, Figura 9-5, Tabela 9-1): Baseada em Refactoring Databases, cria uma tabela Inventory (product_id, inv_cnt), copia dados de Product, executa COMMIT e faz ALTER TABLE Product DROP COLUMN inv_cnt. Catalog fica dono de Product e Inventory fica dono de Inventory. Porém, criar ou remover produtos exige sincronização entre serviços — impondo uma escolha explícita pelo teorema CAP entre Consistência (falhar criação se Inventory estiver fora, chamada síncrona) e Disponibilidade (sempre criar produto, async fire-and-forget, aceitar defasagem). Tabela 9-1: 2 vantagens vs. 5 desvantagens.

Técnica 2 — Domínio de Dados / Data Domain (pp. 256–258, Figura 9-6, Tabela 9-2): Coloca Product em schema compartilhado fora dos dois serviços, formando um contexto delimitado mais amplo. Os serviços ficam independentes em runtime (desempenho, escalabilidade, consistência ACID, sem dependência remota). Dica dos autores (p. 257): sempre reavalie por que os serviços continuam separados — justificativas válidas são diferenças de escalabilidade, tolerância a falhas, vazão ou isolamento de volatilidade de código (Capítulo 7). Tabela 9-2: mudanças de schema afetam mais serviços, ampliam testes e risco de deploy, e exigem governança de escrita.

Técnica 3 — Delegação / Delegate (pp. 258–261, Figuras 9-7 e 9-8, Tabela 9-3): Um serviço vira dono único (delegado) e o outro envia gravações a ele (síncrono por consistência ou assíncrono por velocidade sem garantia de erro). Prioridade de Domínio Primário (Figura 9-7, RECOMENDADA): Catalog é dono de Product (CRUD principal) e Inventory delega — combine com cache replicado ou distribuído para leituras. Prioridade Operacional (Figura 9-8): Inventory é dono de Product para estoque volátil e Catalog delega CRUD estático — falha por desalinhar responsabilidade de domínio. Melhor para escritas sem exigência de atomicidade que toleram consistência eventual.

Técnica 4 — Consolidação de Serviços (pp. 261–262, Figura 9-9, Tabela 9-4) e Resumo (pp. 262–263, Figura 9-10): Funde Catalog e Inventory em um único Catalog Service dono de Product — preservando transações atômicas e desempenho ao custo de escala grossa, menor tolerância a falhas, maior risco de deploy e maior escopo de testes. A Figura 9-10 combina Única (Wishlist), Comum (Audit + fila persistente) e Conjunta via Delegação (Catalog dono de Product), etapa que deve ser validada contra fluxos de negócio e transações.

### Princípio: Alinhe a Resolução de Propriedade Conjunta a CAP, ACID e Direcionadores Operacionais
- **Regra:** Avalie Table Split, Data Domain, Delegate (preferindo Prioridade de Domínio Primário + cache) e Consolidação explicitamente pelas Tabelas 9-1 a 9-4 em vez de adotar um padrão ideológico único.
- **Por que vale:** Toda solução de propriedade conjunta troca isolamento de contexto delimitado, consistência ACID, acoplamento em runtime e escala independente entre si — tornar o trade-off explícito evita regressões silenciosas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Fornece o SQL DDL exato do Exemplo 9-1 separando inv_cnt de Product (p. 255) e analisa o teorema CAP (Consistência vs. Disponibilidade) no Table Split (pp. 255–256, Tabela 9-1).
- Traz a dica do Cap. 7 em Data Domain (reavaliar por que separar serviços: escala, tolerância a falhas, vazão, volatilidade, p. 257, Tabela 9-2).
- Recomenda Prioridade de Domínio Primário + cache (Fig. 9-7) sobre Prioridade Operacional (Fig. 9-8) na Delegação (pp. 258–261, Tabela 9-3) e cobre Consolidação (Fig. 9-9, Tabela 9-4) mais resumo da Figura 9-10.

**Inferência:**
- Times costumam pular direto para Table Split por dogma de microsserviços, ignorando que Data Domain ou Consolidação podem ser muito mais baratos quando consistência ACID pesa mais que independência de deploy.

*O bloco DDL reproduz o Exemplo 9-1 fielmente da p. 255 (PDF p. 273) junto a uma matriz comparativa das Tabelas 9-1 a 9-4.*

### Exemplo Prático (Criado): Exemplo 9-1: SQL DDL Exato para Divisão de Tabela e Comparativo das 4 Técnicas
- **Cenário:** Separando inv_cnt da tabela Product para uma nova tabela Inventory (p. 255) e comparando os quatro caminhos de resolução.
- **Implementação:** Execute o split DDL em 4 passos (CREATE, INSERT-SELECT, COMMIT, ALTER DROP) ao escolher Table Split, ou selecione Data Domain / Delegate / Consolidação pela matriz de trade-offs abaixo.

```text
-- Example 9-1 (SAHP p. 255, PDF p. 273): DDL for splitting Product table
CREATE TABLE Inventory
(
  product_id VARCHAR(10),
  inv_cnt    INT
);

INSERT INTO Inventory VALUES (product_id, inv_cnt)
  AS SELECT product_id, inv_cnt FROM Product;

COMMIT;

ALTER TABLE Product DROP COLUMN inv_cnt;

-- Joint Ownership Decision Matrix (SAHP Tables 9-1 to 9-4):
  Technique             | Best When                                     | Biggest Cost
  ----------------------+-----------------------------------------------+-----------------------------------
  Table Split (T9-1)    | Distinct subsets of columns; tight BC needed  | No ACID, CAP C-vs-A sync, DDL work
  Data Domain (T9-2)    | High perf/ACID + different scaling/volatility | Broader BC, schema change risk
  Delegate (T9-3)       | Single schema control + async writes OK       | Service coupling, nonowner latency
  Consolidation (T9-4)  | Atomic tx + similar operational profiles      | Coarse scaling, wider blast radius
```

- **Resultado:** Transforma um debate abstrato de propriedade de schema em DDL concreto e quatro matrizes auditáveis de trade-off.

### Como Aplicar
1. Inspecione padrões de escrita por coluna: se dois serviços gravam colunas disjuntas (metadados estáticos vs. inv_cnt), avalie Table Split primeiro.
2. Se não der para dividir a tabela, compare Data Domain (preservando desempenho/consistência e checando motivos do Cap. 7 para manter serviços separados) vs. Delegate (Prioridade de Domínio Primário + cache).
3. Se ambos os serviços têm perfil parecido de escala/tolerância/volatilidade E exigem atomicidade ACID, avalie Consolidação de Serviços.
4. Documente explicitamente as linhas da tabela de trade-offs escolhida em um ADR antes de refatorar SQL ou APIs.
- **Onde usar:** Sempre que dois ou mais serviços no mesmo domínio executarem INSERT/UPDATE/DELETE sobre a mesma tabela relacional ou coleção.
- **Quando NÃO usar:** Evite delegação por Prioridade Operacional salvo se o desalinhamento de domínio for aceito explicitamente; evite Table Split quando atomicidade ACID forte entre colunas for inegociável.
- **Verificação:** Se você escolheu Data Domain, verificou explicitamente um direcionador do Cap. 7 (escala, tolerância a falhas, vazão ou volatilidade) que justifique dois serviços separados?

### Trade-Offs e Erros Comuns
- **Divisão de Tabela vs. Domínio de Dados vs. Delegação vs. Consolidação?** Table Split e Delegate preservam contextos delimitados rígidos de dono único mas sacrificam ACID e introduzem custos de sincronização/acoplamento; Data Domain e Consolidação preservam ACID e desempenho em runtime mas ampliam escopo de mudança, testes e risco de deploy (veja Tabelas 9-1 a 9-4 completas).
- [Erro comum] Escolher delegação por Prioridade Operacional às cegas e transformar Inventory Service em dono do CRUD estático de catálogo.
- [Erro comum] Usar Data Domain sem regras explícitas de governança de escrita por tabela/coluna.
- [Erro comum] Dividir tabelas sem decidir antecipadamente se partições de rede falham fechado (Consistência) ou permitem divergência (Disponibilidade).

### Links
- [applies] **arch-hard-parts/ch07-service-granularity**: Aplica os integradores e desintegradores de granularidade do Cap. 7 ao avaliar Consolidação de Serviços ou validar se um Data Domain justifica serviços separados.
- [extends] **fundamentos-arq/ch09-foundations**: Aprofunda os princípios de contexto delimitado e acoplamento de dados de FSA2 com refatoração SQL concreta e matrizes CAP.

- **Termos de busca:** joint ownership table split DDL Example 9-1 CAP theorem data domain shared schema delegate primary domain priority operational characteristics priority service consolidation Tables 9-1 9-2 9-3 9-4

---

## §9.7–9.8 · Transações Distribuídas (ACID vs. BASE) e Três Padrões de Consistência Eventual (pp. 263–279)

> **Ideia simples:** Transações ACID funcionam dentro de um único serviço, mas no instante em que uma requisição de negócio cruza serviços separados (Customer Profile, Support Contract, Billing Payment), todas as quatro garantias ACID quebram. Arquiteturas distribuídas operam sob BASE (Disponibilidade Básica, Estado Fluido, Consistência Eventual) e alcançam consistência entre serviços por três padrões — Sincronização em Segundo Plano (batch noturno), Orquestrado Baseado em Requisição (coordenador síncrono/paralelo) e Baseado em Eventos (pub/sub assíncrono ou event stream) — cada um trocando responsividade, rapidez de consistência, integridade de contexto e complexidade de erros.

ACID vs. Transações Distribuídas (pp. 263–267, Figuras 9-11 e 9-12): Os autores definem explicitamente cada uma das quatro propriedades ACID (p. 264): (1) Atomicidade (Atomicity) — todas as atualizações de uma transação fazem commit ou rollback juntas como uma única unidade de trabalho (ex.: se inserir Customer Profile e cartão na tabela Wallet funciona mas Security falha, as duas inserções anteriores sofrem rollback); (2) Consistência (Consistency) — durante a transação, o banco nunca fica em estado inconsistente nem viola restrições de integridade (como chaves estrangeiras ou inserir um item de detalhe sem antes inserir o pedido resumo); (3) Isolamento (Isolation) — protege dados não confirmados (uncommitted) contra visibilidade por outras transações fora do escopo até que toda a transação seja confirmada; e (4) Durabilidade (Durability) — uma vez confirmada a transação com sucesso, todas as atualizações são garantidamente permanentes independentemente de falhas posteriores do sistema. Dentro de um único Customer Service (Figura 9-11), um erro em Billing reverte Profile e Contract automaticamente. Quando dividido em três serviços independentes (Figura 9-12), TODAS as quatro propriedades ACID falham no nível da requisição de negócio: Atomicidade vale só por serviço; Consistência falha quando Billing dá erro após Profile e Contract já terem feito commit (e FKs cross-service não existem); Isolamento falha porque a inserção de Profile já fica visível antes do fim; Durabilidade vale só por serviço.

Modelo BASE (pp. 267–268, Figuras 9-13 e 9-14): Assim como na química uma substância ácida e uma substância básica são opostos exatos, transações atômicas ACID e transações distribuídas BASE são exatamente opostas (p. 267). Transações distribuídas apoiam-se em BASE: Disponibilidade Básica / Basic Availability (espera-se que todos os serviços ou sistemas participantes estejam disponíveis para atuar na transação distribuída — e embora a comunicação assíncrona desacopla os serviços para melhorar a disponibilidade, traz o trade-off de aumentar o tempo até que os dados fiquem consistentes para a transação de negócio), Estado Fluido / Soft State (estado em andamento ou desconhecido enquanto atualizações paralelas ou assíncronas se propagam) e Consistência Eventual / Eventual Consistency (dado tempo suficiente, todas as fontes de dados convergem). Ilustrado pelo cancelamento do Cliente 123: Profile remove 123 e responde 'Done', deixando Contract e Billing temporariamente dessincronizados.

Padrão 1 — Sincronização em Segundo Plano / Background Sync (pp. 269–272, Figuras 9-15 e 9-16, Tabela 9-5): Um processo externo em lote ou periódico verifica e sincroniza as fontes de dados. Para saber quais dados mudaram, o processo em segundo plano utiliza um de três mecanismos de detecção de mudanças (p. 269): (1) um stream de eventos (event stream), (2) um gatilho de banco de dados (database trigger) ou (3) leitura direta das tabelas de origem calculando deltas entre tabela primária e tabelas secundárias para alinhar os destinos. Na Figura 9-15, o cliente cancela às 11:23:00, recebe 'Done' às 11:23:01, e um batch noturno roda às 23:00:00 (detectando a exclusão por event streaming ou deltas entre tabelas primária e secundárias). Falhas fatais em microsserviços (Figura 9-16): o batch exige escrita direta em TODAS as tabelas, destruindo contextos delimitados, acoplando schemas e duplicando regras de negócio (ex.: retenção de 3 meses via remove_date em vez de DELETE agora vive em Contract, Billing E no batch!). Válido APENAS para sistemas heterogêneos fechados que não se comunicam diretamente (como pedidos sincronizados com faturamento separado).

Padrão 2 — Orquestrado Baseado em Requisição (pp. 272–277, Figuras 9-17 a 9-19, Tabela 9-6): Sincroniza tudo DURANTE a requisição via orquestrador contendo fluxo, participantes, multicast, tratamento de erro e contratos. Sobrecarregar serviço primário como Customer Profile (Figura 9-17) gera acoplamento; autores preferem um Unsubscribe Orchestrator dedicado (Figura 9-18: 11:23:00 Profile -> 11:23:01 ack -> Contract e Billing em paralelo -> 11:23:02 Done). Ponto crucial: o orquestrador exclui em Customer Profile sincronamente ANTES de chamar Support Contract e Billing Payment em paralelo priorizando consistência e tratamento de erros sobre responsividade (p. 275) — se o cliente não puder ser excluído de Customer Profile (por exemplo, por uma cobrança pendente / outstanding billing charge), nenhuma ação compensatória precisa ser revertida em Support Contract ou Billing Payment. Ainda assim, falhas posteriores seguem críticas (Figura 9-19): se Billing falhar após Profile e Contract concluírem, até transações compensatórias podem falhar no meio, exigindo intervenção humana (detalhado no Cap. 12).

Padrão 3 — Baseado em Eventos / Event-Based (pp. 277–279, Figura 9-20, Tabela 9-7): Padrão mais popular e confiável para microsserviços e EDA. Às 11:23:00 Profile remove 123, responde 'Done' às 11:23:01 e publica '123 Deleted' em tópico pub/sub ou event stream consumido em paralelo por Contract e Billing. Brokers de tópicos (ActiveMQ, RabbitMQ, AmazonMQ) DEVEM usar assinantes duráveis (durable subscribers); event streams (Apache Kafka) retêm eventos em disco. Em falhas de processamento, o broker tenta reentregar e encaminha à Dead Letter Queue (DLQ) para reparo automatizado ou humano.

### Princípio: Projete Escritas Distribuídas Explicitamente para BASE e Recuperação Durável de Erros
- **Regra:** Nunca espere ACID entre serviços; bana Sincronização em Batch de microsserviços, use Orquestrado por Requisição dedicado apenas quando o chamador precisar aguardar conclusão e adote por padrão Baseado em Eventos com assinantes duráveis/retenção e DLQs monitoradas.
- **Por que vale:** Projetar explicitamente janelas de estado fluido, entrega durável e Dead Letter Queues evita divergência silenciosa de dados preservando autonomia e responsividade.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Detalha por que cada letra de ACID falha entre serviços separados (pp. 264–267, Figs. 9-11 e 9-12) e define BASE (pp. 267–268).
- Compara Background Sync (duplicação de remove_date de 3 meses, Figs. 9-15/9-16, Tabela 9-5), Orquestrado por Requisição (serviço primário vs. orquestrador dedicado + falha em compensação, Figs. 9-17..9-19, Tabela 9-6) e Baseado em Eventos (assinantes duráveis em ActiveMQ/RabbitMQ/AmazonMQ, retenção Kafka, DLQ, Fig. 9-20, Tabela 9-7).
- Define explicitamente Atomicidade, Consistência, Isolamento e Durabilidade (p. 264); apresenta a analogia química ácido-vs.-base e o trade-off de Disponibilidade Básica entre assincronia e tempo de consistência (p. 267); lista os 3 mecanismos de detecção de mudança do Background Sync (event stream, trigger de banco e leitura de tabelas de origem / deltas primária vs. secundária, p. 269); e explica por que o Unsubscribe Orchestrator chama Customer Profile sincronamente primeiro (evitando rollback em Support Contract/Billing caso uma cobrança pendente impeça a exclusão, p. 275).

**Inferência:**
- Implantar consistência eventual baseada em eventos sem assinantes duráveis ou alertas na DLQ converte silenciosamente bugs transitórios em divergência permanente de dados.

*A tabela de linha do tempo abaixo reproduz os horários exatos 11:23:00 / 11:23:01 / 11:23:02 / 23:00:00 e a mecânica de brokers de SAHP pp. 270–279.*

### Exemplo Prático (Criado): Linha do Tempo do Cancelamento do Cliente 123 e Comparativo dos Padrões
- **Cenário:** Comparando tempos exatos de resposta, janelas de consistência e modos de falha nos três padrões de consistência eventual.
- **Implementação:** Compare latência percebida, impacto nos contextos delimitados e caminho de recuperação de falhas nas Tabelas 9-5, 9-6 e 9-7 antes de escolher o mecanismo.

```text
Customer 123 Unsubscribes at 11:23:00 (SAHP Figures 9-15 to 9-20):
  Pattern                 | Client Ack | Consistent At | Bounded Contexts | Primary Failure Risk
  ------------------------+------------+---------------+------------------+-------------------------------------
  Background Sync (T9-5)  | 11:23:01   | 23:00:00+     | BROKEN (Fig 9-16)| Schema coupling + duplicated remove_date
  Orchestrated (T9-6)     | 11:23:02   | 11:23:02      | Preserved        | Billing fails -> compensating tx can fail
  Event-Based (T9-7)      | 11:23:01   | ~11:23:01–02  | Preserved        | Consumer error -> retries -> DLQ -> human

Operational Requirements for Event-Based Pattern (pp. 278–279):
  - Topic brokers (ActiveMQ / RabbitMQ / AmazonMQ): MUST enable durable subscribers
  - Event streams (Apache Kafka): persist events on disk for configurable retention window
  - Processing failure path: broker retries N times -> Dead Letter Queue (DLQ) -> auto-repair -> human ops
```

- **Resultado:** Esclarece por que o padrão Baseado em Eventos é a escolha padrão para microsserviços enquanto o Orquestrado serve a fluxos que exigem conclusão síncrona antes da resposta.

### Como Aplicar
1. Confirme se o fluxo de negócio realmente exige atomicidade ACID — se sim, considere Consolidação de Serviços (§9.4) antes de pagar o custo de transação distribuída.
2. Se consistência eventual for aceitável, adote por padrão Baseado em Eventos (pub/sub com assinantes duráveis ou streams Kafka) quando o chamador não precisar aguardar confirmação downstream.
3. Use um serviço dedicado Orquestrado por Requisição (sem sobrecarregar um serviço primário) quando o chamador precisar esperar todos os participantes concluírem.
4. Projete o caminho de falha desde o início: handlers idempotentes, políticas de retry, Dead Letter Queues com alertas ou transações compensatórias com runbook humano.
- **Onde usar:** Qualquer fluxo de escrita multi-serviço em que contextos delimitados separados precisam convergir para uma mudança de estado de negócio.
- **Quando NÃO usar:** Evite Sincronização em Segundo Plano em arquiteturas de microsserviços com contextos delimitados rígidos — restrinja a sistemas legados heterogêneos fechados.
- **Verificação:** Para cada consumidor baseado em eventos, assinaturas duráveis/retenção E uma Dead Letter Queue (DLQ) monitorada estão configuradas e testadas?

### Trade-Offs e Erros Comuns
- **Consistência Eventual Orquestrada por Requisição vs. Baseada em Eventos?** O padrão Orquestrado garante consistência antes de responder ao usuário (requisição de negócio atômica), mas adiciona latência e compensações frágeis; o padrão Baseado em Eventos entrega resposta rápida e consistência paralela via tópicos duráveis/streams, concentrando a complexidade na DLQ e na recuperação assíncrona.
- [Erro comum] Usar scripts batch noturnos para alterar tabelas dentro de contextos delimitados de microsserviços.
- [Erro comum] Sobrecarregar um serviço central de domínio (como Customer Profile) para atuar também como orquestrador síncrono.
- [Erro comum] Assumir que transações compensatórias não falham ou usar pub/sub sem assinantes duráveis e alertas de DLQ.

### Links
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Prepara diretamente os oito padrões de Sagas Transacionais do Capítulo 12, que formalizam orquestração vs. coreografia e transações compensatórias.
- [applies] **fundamentos-arq/ch14-event-driven-architecture**: Conecta consistência eventual baseada em eventos e tratamento via DLQ à topologia orientada a eventos e confiabilidade de brokers de FSA2.

- **Termos de busca:** distributed transactions ACID atomicity consistency isolation durability BASE basic availability soft state eventual consistency background synchronization remove_date orchestrated request-based compensating transaction event-based durable subscriber ActiveMQ RabbitMQ AmazonMQ Kafka dead letter queue DLQ Tables 9-5 9-6 9-7

---

## §9.9 · Saga Sysops Squad: Aplicando Regras de Propriedade nos ADR-09 e ADR-10 (pp. 279–282)

> **Ideia simples:** Separar dados exige colaboração entre arquitetos de aplicação e time de banco de dados — não guerras de silos. No encerramento da saga Sysops Squad, Addison e Sydney registram dois ADRs decisivos: o ADR-09 estabelece a regra global de propriedade pela escrita (atribuindo expert_profile exclusivamente ao User Maintenance Service apesar das leituras intensas do Ticket Assignment), e o ADR-10 resolve a propriedade conjunta da tabela Survey via delegação, anexando os dados de conclusão ao evento assíncrono que o Ticket Completion JÁ envia ao Survey Service.

Saga de Encerramento Sysops Squad (Terça, 18 de janeiro, 09:14, pp. 279–282): Após conversar com Dana do time de banco de dados, Sydney percebe que tratar desenvolvedores e DBAs como dois times separados gerava atrito contínuo. Juntos, Addison e Sydney aplicam os princípios do Capítulo 9 a duas tabelas reais da Sysops Squad.

Propriedade Única — ADR-09 ('Propriedade Única de Tabela para Contextos Delimitados', p. 280, PDF p. 298): Contexto — formar contextos delimitados exige atribuir cada tabela a um serviço ou grupo proprietário. Decisão — quando apenas um serviço grava em uma tabela, ela pertence a esse serviço, e serviços que precisem de acesso somente-leitura em outro contexto não podem acessar diretamente esse banco/schema (User Maintenance Service é dono de expert_profile). Consequências — leitura entre contextos delimitados pode incorrer em trade-offs de desempenho e tolerância a falhas conforme o padrão escolhido no Capítulo 10.

Propriedade Conjunta — ADR-10 ('Survey Service É Dono da Tabela Survey', pp. 280–282, PDF pp. 298–300, Figura 9-21): Tanto Ticket Completion (grava timestamp de conclusão e especialista) quanto Survey Service (grava envio e respostas) escrevem em Survey. Divisão de tabela não funciona pela estrutura de Survey; domínio de dados compartilhado falha porque Ticket Completion já conecta ao schema de tickets (regra de um schema por serviço), e puxar Survey para o schema de tickets regrediria a um banco monolítico. Decisão (Delegação via evento assíncrono existente): Survey Service torna-se dono único; Ticket Completion enriquece o evento assíncrono de notificação que JÁ envia ao Survey Service com [ticket_info] (Figura 9-21). Consequências: Ticket Completion inclui os campos necessários no payload e a criação do registro de pesquisa passa a ser assíncrona sob responsabilidade do Survey Service.

### Princípio: Anexe Delegação de Escrita Conjunta em Eventos de Domínio Assíncronos Existentes
- **Regra:** Antes de expandir um schema compartilhado ou criar novos RPCs síncronos para escritas conjuntas, verifique se uma mensagem assíncrona já existente no fluxo pode transportar o payload de gravação ao único dono da tabela.
- **Por que vale:** Anexar dados em um evento já existente elimina acoplamento cross-schema e impede regressão gradual a um banco monolítico sem criar um novo salto de rede.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Fornece Contexto, Decisão e Consequências completos do ADR-09 (p. 280, PDF p. 298) e ADR-10 (pp. 281–282, PDF pp. 299–300).
- Ilustra a delegação do Survey Service via payload [ticket_info] na Figura 9-21 e alerta explicitamente contra absorver Survey no schema de tickets para não reconstruir um banco monolítico.

**Inferência:**
- Anexar delegação de escrita em eventos de domínio já existentes é a forma mais limpa da técnica Delegate, pois remove o acoplamento síncrono de escrita em runtime.

*O blueprint de ADR abaixo reproduz integralmente Contexto, Decisão e Consequências não comprimidos dos ADR-09 e ADR-10 de SAHP pp. 280–282.*

### Exemplo Prático (Criado): Registros Completos Não Comprimidos ADR-09 e ADR-10 (Sysops Squad)
- **Cenário:** Atribuindo propriedade única de expert_profile (ADR-09) e resolvendo propriedade conjunta da tabela Survey (ADR-10).
- **Implementação:** Codifique propriedade única baseada em escrita globalmente no ADR-09 e resolva a propriedade conjunta de Survey no ADR-10 enriquecendo a mensagem assíncrona existente do Ticket Completion com [ticket_info].

```text
=== ADR-09: Single Table Ownership for Bounded Contexts (p. 280, PDF p. 298) ===
Context:      When forming bounded contexts between services and data, tables must be
              assigned ownership to a particular service or group of services.
Decision:     When only one service writes to a table, that table is assigned ownership
              to that service. Read-only services in other bounded contexts cannot
              directly access the schema/database. (User Maintenance owns expert_profile.)
Consequences: Read-only access from other bounded contexts may incur performance and
              fault-tolerance trade-offs depending on the access pattern chosen (Ch. 10).

=== ADR-10: Survey Service Owns the Survey Table (pp. 281–282, PDF pp. 299–300) ===
Context:      Both Ticket Completion and Survey Service write to the Survey table (joint
              ownership). Table split is infeasible; shared data domain is blocked (Ticket
              Completion already connects to ticketing schema; folding Survey in risks a
              monolithic DB).
Decision:     Survey Service is the single owner of the Survey table. Ticket Completion
              passes [ticket_info] (completion timestamp + expert) inside the async
              notification event it ALREADY sends to trigger customer survey processing.
Consequences: (1) Ticket Completion must send required survey fields in its event payload;
              (2) Survey record creation is now a separate async activity handled by
                  Survey Service rather than synchronous inside ticket completion.
```

- **Resultado:** Trava propriedade estrita de escrita na Sysops Squad e prepara exatamente o dilema de leitura do Ticket Assignment no Capítulo 10.

### Como Aplicar
1. Monte um grupo conjunto entre arquitetos e DBAs antes de finalizar ADRs de propriedade de tabelas.
2. Codifique um ADR padrão de Propriedade Única de Tabela para que serviços de leitura intensa nunca violem limites de escrita.
3. Ao resolver propriedade conjunta, inspecione eventos de fluxo já existentes entre os serviços antes de considerar schemas compartilhados ou novos endpoints RPC.
- **Onde usar:** Design real de fronteiras de dados na migração de monólito para microsserviços e revisões de governança via ADR.
- **Quando NÃO usar:** Não anexe dados em evento assíncrono se a gravação downstream PRECISAR concluir sincronamente antes de confirmar a ação upstream.
- **Verificação:** Seu ADR de propriedade conjunta documenta explicitamente por que adicionar tabelas a um schema compartilhado existente foi rejeitado para evitar regressão gradual a um banco monolítico?

### Trade-Offs e Erros Comuns
- **Enriquecer Evento Assíncrono Existente (ADR-10) vs. Expandir o Schema Compartilhado de Tickets?** Expandir o schema de tickets mantém a criação da pesquisa síncrona mas reconstrói gradualmente um banco monolítico; enriquecer o evento assíncrono preserva contextos delimitados rígidos e propriedade única, tornando a criação da pesquisa eventualmente consistente e adicionando campos ao contrato do evento.
- [Erro comum] Continuar adicionando 'só mais uma tabela' a um domínio de dados compartilhado até reconstruir silenciosamente o banco monolítico.
- [Erro comum] Manter arquitetos de aplicação e DBAs em silos separados ao definir propriedade de tabelas.

### Links
- [connects] **arch-hard-parts/ch10-distributed-data-access**: Prepara diretamente o Capítulo 10, onde Addison, Sydney e Taylen precisam resolver como Ticket Assignment lê expert_profile após o ADR-09 entregá-lo ao User Maintenance.
- [applies] **arch-hard-parts/ch01-no-best-practices**: Demonstra a disciplina de ADR do Cap. 1 (Contexto, Decisão, Consequências) na prática em trade-offs multi-times.

- **Termos de busca:** Sysops Squad ADR-09 Single Table Ownership Bounded Contexts ADR-10 Survey Service Owns Survey Table Ticket Completion ticket_info delegation Dana Sydney Addison

---

## Todas as 21 Figuras Inspecionadas (Redesenhos Originais)

### Figure 9-1 (p. 251, PDF 269) — Atribuindo Propriedade de Dados Após Separar Tabelas
- **O que mostra:** Três serviços (Wishlist, Catalog, Inventory) gravam em três tabelas (Audit, Wishlist, Product), gerando simultaneamente propriedade única, comum e conjunta.
- **Como ler:** Siga as setas pontilhadas de escrita de cada serviço até as tabelas que altera: Wishlist grava Audit+Wishlist; Catalog grava Audit+Product; Inventory grava Audit+Product.
- **Insight:** A propriedade de dados é definida estritamente por operações de ESCRITA, não de leitura — mapear quem grava classifica imediatamente cada tabela em Única, Comum ou Conjunta.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-1.svg

```text
Wishlist -> {Audit, Wishlist} | Catalog -> {Audit, Product} | Inventory -> {Audit, Product}
```

### Figure 9-2 (p. 252, PDF 270) — Propriedade Única: Único Escritor Assume a Tabela
- **O que mostra:** Diagrama Antes vs. Depois colocando a tabela Wishlist dentro da caixa de contexto delimitado do Wishlist Service por ser o único escritor.
- **Como ler:** Compare a tabela solta à esquerda com o cubo de contexto delimitado fechado à direita.
- **Insight:** Sempre resolva tabelas de propriedade única PRIMEIRO para limpar o tabuleiro antes de atacar propriedade comum e conjunta.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-2.svg

```text
Before: [Wishlist Svc] -> [Wishlist table]  ||  After: [Wishlist Svc -> Wishlist table (bounded context)]
```

### Figure 9-3 (p. 253, PDF 271) — Propriedade Comum: Serviço Dedicado + Fila Persistente
- **O que mostra:** Wishlist, Catalog e Inventory enviam registros de auditoria assíncronos fire-and-forget por uma fila persistente em disco para um Audit Service dedicado dono da tabela Audit.
- **Como ler:** Siga os três serviços no topo alimentando o cilindro da fila persistente, que alimenta o contexto delimitado do Audit Service.
- **Insight:** Um serviço dono dedicado evita contenção de banco compartilhado; filas persistentes garantem entrega sem bloquear chamadores (use REST/gRPC/request-reply só se precisar de retorno).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-3.svg

```text
[Wishlist, Catalog, Inventory] --async--> (Persistent Queue) --> [Audit Service -> Audit table]
```

### Figure 9-4 (p. 254, PDF 272) — Propriedade Conjunta: Vários Serviços Gravam na Mesma Tabela
- **O que mostra:** Isola o conflito da tabela Product onde o Catalog Service faz CRUD do produto e o Inventory Service atualiza estoques na mesma tabela.
- **Como ler:** Note que tanto Catalog Service quanto Inventory Service têm setas tracejadas âmbar de escrita convergindo na tabela Product.
- **Insight:** Propriedade conjunta envolve poucos serviços no mesmo domínio — exigindo escolha deliberada entre Table Split, Data Domain, Delegate ou Consolidação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-4.svg

```text
[Catalog Service] --write--> [Product table] <--write-- [Inventory Service]
```

### Figure 9-5 (p. 255, PDF 273) — Técnica de Divisão de Tabela (Table Split)
- **O que mostra:** Divide Product em Product (Catalog) e Inventory (Inventory) conforme o DDL do Exemplo 9-1, ligados por seta de sincronização ao criar/remover produtos.
- **Como ler:** Veja dois contextos delimitados verdes ligados horizontalmente por seta âmbar representando sincronização sujeita ao teorema CAP (C vs A).
- **Insight:** Dividir tabelas restaura contextos delimitados rígidos e propriedade única, mas abre mão de atomicidade ACID e impõe escolha CAP entre disponibilidade e consistência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-5.svg

```text
[Catalog -> Product] ==sync add/remove (CAP: C vs A)==> [Inventory -> Inventory]
```

### Figure 9-6 (p. 257, PDF 275) — Técnica de Domínio de Dados: Schema Compartilhado
- **O que mostra:** Coloca a tabela Product em sua própria caixa de schema compartilhado acessada diretamente por Catalog e Inventory Services.
- **Como ler:** Compare com a Figura 9-4: a tabela Product fica em caixa âmbar própria fora de ambos os serviços, marcando um contexto delimitado mais amplo.
- **Insight:** Elimina acoplamento em runtime e mantém consistência ACID, mas amplia controle de mudanças, escopo de testes, risco de deploy e governança de escrita.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-6.svg

```text
[Catalog Svc] & [Inventory Svc] --direct SQL--> [Shared Data Domain: Product]
```

### Figure 9-7 (p. 259, PDF 277) — Técnica de Delegação: Prioridade de Domínio Primário (Recomendada)
- **O que mostra:** Catalog Service é dono da tabela Product (principal CRUD); Inventory Service delega gravações/leituras de estoque ao Catalog.
- **Como ler:** Observe a seta âmbar grossa de delegação indo da direita (Inventory) para o Catalog Service dono da tabela Product.
- **Insight:** Os autores geralmente recomendam Prioridade de Domínio Primário sobre Prioridade Operacional, combinando com cache replicado ou distribuído para mitigar latência de leitura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-7.svg

```text
[Catalog -> Product] <==delegate writes== [Inventory Service]
```

### Figure 9-8 (p. 260, PDF 278) — Técnica de Delegação: Prioridade de Características Operacionais
- **O que mostra:** Inverte a propriedade para que o Inventory Service seja dono da tabela Product visando atualizações frequentes de estoque, enquanto Catalog delega CRUD estático.
- **Como ler:** Observe a seta âmbar apontando para a direita, do Catalog para o contexto delimitado do Inventory.
- **Insight:** Melhora velocidade e consistência do estoque volátil, mas desalinha a responsabilidade de domínio — forçando Inventory a manter CRUD estático de catálogo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-8.svg

```text
[Catalog Service] ==delegate CRUD==> [Inventory -> Product]
```

### Figure 9-9 (p. 261, PDF 279) — Consolidação de Serviços: Unir Serviços em Único Dono
- **O que mostra:** Une Catalog maintenance e Inventory maintenance em um único Catalog Service consolidado dono da tabela Product.
- **Como ler:** Veja ambos os módulos de manutenção dentro de um único contêiner verde Catalog Service acima da tabela Product.
- **Insight:** Restaura transações atômicas ACID e elimina saltos de rede, ao custo de escala grossa (Catalog escala junto com picos de Inventory), mais testes e raio de falha compartilhado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-9.svg

```text
[Catalog Service: Catalog maint + Inventory maint -> Product]
```

### Figure 9-10 (p. 263, PDF 281) — Resultado Final da Propriedade de Dados nos Três Cenários
- **O que mostra:** Resolve a Figura 9-1 por completo: Wishlist é dono de Wishlist (única), Audit Service é dono de Audit via fila persistente (comum), Catalog é dono de Product via delegação (conjunta).
- **Como ler:** Siga as setas pontilhadas subindo para a fila persistente alimentando o Audit Service no topo esquerdo, e a seta âmbar grossa de Inventory para Catalog embaixo à direita.
- **Insight:** Atribuir propriedade de tabelas é só metade do trabalho — em seguida, valide esses limites contra fluxos de negócio e necessidades transacionais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-10.svg

```text
Top: [Audit->Audit] <-- (Queue) <-- {Wishlist, Catalog, Inventory} | Bottom: [Wishlist->Wishlist], [Catalog->Product] <== [Inventory]
```

### Figure 9-11 (p. 265, PDF 283) — Transação ACID: Erro no Billing Reverte Todas as Inserções
- **O que mostra:** Um único Customer Service insere em Profile e Contract, sofre erro (X vermelho) em Billing e reverte atomicamente as inserções anteriores.
- **Como ler:** Note os selos tracejados âmbar de Rollback em Profile e Contract disparados pelo erro vermelho em Billing.
- **Insight:** ACID funciona perfeitamente dentro do banco de um único serviço, mas quebra no instante em que uma requisição de negócio cruza múltiplos serviços independentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-11.svg

```text
[Customer Svc: Profile(Insert->Rollback) | Contract(Insert->Rollback) | Billing(Error X)]
```

### Figure 9-12 (p. 266, PDF 284) — Transações Distribuídas Não Suportam Propriedades ACID
- **O que mostra:** Cadastro de cliente em três serviços separados (Profile, Contract, Billing) falha em Billing, ilustrando explicitamente a perda de Atomicidade, Consistência, Isolamento e Durabilidade.
- **Como ler:** Leia as quatro anotações nos cantos explicando por que cada letra de ACID falha entre commits separados.
- **Insight:** Sem 2PC/XA (que destrói escala e disponibilidade), arquiteturas distribuídas trocam ACID por BASE (Disponibilidade Básica, Estado Fluido, Consistência Eventual).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-12.svg

```text
Client -> Profile(123 committed: no A/I/D) + Contract(123 committed) + Billing(Error X: no C)
```

### Figure 9-13 (p. 268, PDF 286) — Cliente 123 Presente nos Três Contextos Delimitados
- **O que mostra:** Estado inicial consistente mostrando o Cliente 123 gravado nas tabelas Profile, Contract e Billing em três serviços.
- **Como ler:** Confirme que o registro '123' está destacado nos três contextos delimitados verdes.
- **Insight:** Estabelece o cenário contínuo de cancelamento da Sysops Squad usado para comparar os três padrões de consistência eventual.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-13.svg

```text
[Profile: 123]  [Contract: 123]  [Billing: 123]
```

### Figure 9-14 (p. 268, PDF 286) — Estado Dessincronizado Após Cancelamento do Cliente 123
- **O que mostra:** Cliente envia 'Unsubscribe me' ao Customer Profile, recebe 'Done', enquanto o registro 123 permanece nas tabelas Contract e Billing.
- **Como ler:** Note o oval verde tracejado vazio em Profile vs. os ovais vermelhos sólidos ao redor de '123' em Contract e Billing.
- **Insight:** Demonstra estado fluido (soft state) no modelo BASE: o sistema respondeu Done ao usuário enquanto serviços downstream ainda estão inconsistentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-14.svg

```text
Client --'Unsubscribe me'--> Profile(deleted) --'Done'--> Client  ||  Contract(123!) & Billing(123!) out of sync
```

### Figure 9-15 (p. 270, PDF 288) — Padrão de Sincronização em Segundo Plano (Batch Noturno)
- **O que mostra:** Profile responde Done em 1 segundo (11:23:01); um processo batch externo roda às 23:00:00 lendo Profile e reconciliando Contract e Billing.
- **Como ler:** Siga os horários: 11:23:00 requisição -> 11:23:01 Done -> 23:00:00 setas do batch subindo para Contract e Billing.
- **Insight:** Maximiza responsividade ao usuário e desacoplamento entre serviços, mas introduz horas de atraso até a consistência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-15.svg

```text
(11:23:00)->Profile->Done(11:23:01) || (23:00:00) Profile->[Batch Sync]->Contract & Billing
```

### Figure 9-16 (p. 271, PDF 289) — Sincronização em Batch Quebra Contextos e Duplica Lógica
- **O que mostra:** Anéis vermelhos destacam como o batch externo ganha escrita direta em Profile, Contract e Billing, quebrando os contextos delimitados.
- **Como ler:** Siga as três setas vermelhas do batch circulado até o círculo de cada tabela.
- **Insight:** Além do acoplamento de schema, o batch duplica regras de negócio (ex.: definir retenção remove_date de 3 meses em vez de DELETE) — evite em microsserviços; reserve para sistemas heterogêneos fechados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-16.svg

```text
[Batch Sync] ==direct write==> {Profile, Contract, Billing} (breaks all 3 bounded contexts!)
```

### Figure 9-17 (p. 273, PDF 291) — Orquestrado por Requisição: Serviço Primário como Orquestrador
- **O que mostra:** Customer Profile Service assume o papel de orquestrador, chamando Support Contract e Billing Payment antes de responder Done.
- **Como ler:** Note as setas âmbar de chamada e tracejadas de resposta partindo de Customer Profile direto para Support Contract e por baixo para Billing Payment.
- **Insight:** Evita implantar um serviço extra, mas sobrecarrega o serviço primário com orquestração, multicast, contratos e acoplamento síncrono.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-17.svg

```text
Client -> [Profile (Orchestrator)] <--> [Contract] & [Billing] -> Done
```

### Figure 9-18 (p. 274, PDF 292) — Orquestrado por Requisição: Orquestrador Dedicado (Preferido)
- **O que mostra:** Unsubscribe Orchestrator dedicado recebe requisição às 11:23:00, chama Profile sincronamente (ack 11:23:01), depois aciona Contract e Billing em paralelo (acks 11:23:02), respondendo Done às 11:23:02.
- **Como ler:** Siga os horários exatos de 11:23:00 no cliente descendo para Profile, depois chamadas paralelas tracejadas para Contract e Billing, retornando Done às 11:23:02.
- **Insight:** Topologia preferida de orquestração: mantém serviços desacoplados e entrega consistência rápida na própria requisição, trocando responsividade (saltos extras) e complexidade de erro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-18.svg

```text
Client(11:23:00) -> [Unsubscribe Orchestrator] -> Profile(11:23:01) -> parallel(Contract, Billing)(11:23:02) -> Done(11:23:02)
```

### Figure 9-19 (p. 276, PDF 294) — Condições de Erro na Orquestração e Transações Compensatórias
- **O que mostra:** Profile e Contract tiveram sucesso, mas Billing Payment falhou (X vermelho / !), deixando o orquestrador com '?' sobre o que responder ao cliente e forçando transações compensatórias frágeis.
- **Como ler:** Siga o '!' vermelho até o X vermelho em Billing enquanto Profile e Contract já concluíram, gerando '?' na resposta ao cliente.
- **Insight:** Até transações compensatórias (reinserir em Profile e Contract) podem falhar no meio — exigindo intervenção humana (detalhado em Sagas no Capítulo 12).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-19.svg

```text
Orchestrator -> Profile(OK) + Contract(OK) + Billing(ERROR!) -> '?' to Client & compensating-tx failure risk
```

### Figure 9-20 (p. 278, PDF 296) — Padrão Baseado em Eventos: Pub/Sub Assíncrono ou Event Stream
- **O que mostra:** Customer Profile remove 123, responde Done em 1s (11:23:01) e publica '123 Deleted' em tópico/stream consumido assincronamente pelos assinantes duráveis Contract e Billing.
- **Como ler:** Siga a mensagem '123 Deleted' de Profile até o cilindro do tópico distribuindo-se assincronamente para Contract e Billing.
- **Insight:** Combina responsividade rápida, consistência paralela oportuna e forte desacoplamento — exigindo assinantes duráveis (ou retenção Kafka) além de retentativas e Dead Letter Queue (DLQ).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-20.svg

```text
Client(11:23:00)->Profile->Done(11:23:01) + publish('123 Deleted') -> (Topic/Stream) -> {Contract, Billing}
```

### Figure 9-21 (p. 281, PDF 299) — Sysops Squad ADR-10: Survey Service É Dono da Tabela Survey
- **O que mostra:** Resolve propriedade conjunta da tabela Survey via delegação: Ticket Completion envia [ticket_info] na mensagem assíncrona de notificação existente para que Customer Survey seja o único escritor.
- **Como ler:** Siga Ticket Completion enviando [ticket_info] pelo cilindro de fila para o contexto delimitado verde de Customer Survey contendo a tabela Survey.
- **Insight:** Carregar o payload de gravação na mensagem assíncrona já existente no fluxo elimina acesso cross-schema ao banco sem criar novo salto de rede.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-21.svg

```text
[Ticket Completion] --async [ticket_info]--> (Queue) --> [Customer Survey -> Survey table]
```
