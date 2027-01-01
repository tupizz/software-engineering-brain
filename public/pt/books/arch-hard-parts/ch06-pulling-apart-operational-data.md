# SAHP Capítulo 6: Separando Dados Operacionais

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 131–184 (PDF 149–202)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch06-pulling-apart-operational-data
- **Verificação:** 10/10 (2027-01-01) · Ledger 52/69 extracted

> **Resumo direto:** Decompor um banco de dados monolítico é mais difícil e arriscado do que dividir código de aplicação. Justifique a decomposição de dados objetivamente equilibrando seis Desintegradores (Controle de Mudanças, Gestão de Conexões, Escalabilidade, Tolerância a Falhas, Quanta Arquiteturais e Otimização de Tipo de Banco) contra dois Integradores (Relacionamentos de Dados e Transações ACID), execute-a com segurança via Domínios de Dados (preservando FKs/views internas) e o Processo em Cinco Passos, e escolha motores poliglotas ideais entre oito famílias de bancos fundamentados em direcionadores de negócio (ADR-04).

## §6.1 · Direcionadores de Decomposição de Dados: Seis Desintegradores vs. Dois Integradores (pp. 131–151)

> **Ideia simples:** Desmontar um banco de dados é muito mais arriscado do que dividir código de aplicação. Justifique a decomposição de dados objetivamente equilibrando seis Desintegradores de Dados (Controle de Mudanças, Gestão de Conexões, Escalabilidade, Tolerância a Falhas, Quanta Arquiteturais e Otimização de Tipo de Banco) contra dois Integradores de Dados (Relacionamentos de Dados e Transações ACID) — exatamente como Addison e Devon fazem para convencer a arquiteta de dados Dana.

O Capítulo 6 abre (quinta-feira, 7 de outubro, 08:55) com um conflito organizacional realista: Addison e o DBA Devon querem dividir o banco monolítico da Sysops Squad, mas a arquiteta de dados líder Dana recusa ('Não vejo motivo... Convençam-me com uma justificativa sólida'). Os autores estabelecem uma analogia estrutural direta com o Capítulo 5: componentes de aplicação correspondem a domínios de dados, classes correspondem a tabelas e pontos de acoplamento entre classes correspondem a artefatos de banco (chaves estrangeiras, views, triggers, stored procedures). Decidir se vale dividir um banco (Figura 6-1) exige equilibrar Desintegradores de Dados (forças que separam) contra Integradores de Dados (forças que mantêm juntos).

Os SEIS Desintegradores de Dados são: (1) Controle de Mudanças (pp. 134–138): mudanças quebradoras de schema (remover/renomear tabelas ou colunas, mudar tipos — ao contrário de colunas aditivas) exigem deploys coordenados em bloco de todos os serviços consumidores (Figura 6-2; imagine coordenar 42 ou 400 serviços!) e geram falhas graves em produção quando um consumidor é esquecido (Serviço D, Figura 6-3). Contextos Delimitados de Eric Evans isolam mudanças aos serviços donos (escritores, Figura 6-4) e entregam Abstração de Banco via contratos de serviço (Figura 6-5: o contrato JSON do Serviço D expõe exp_dt em milissegundos epoch enquanto o Banco D armazena Wishlist.EXPIRATION_DT como DATE, logo ALTER TABLE Wishlist DROP COLUMN EXPIRATION_DT não quebra o Serviço C). (2) Gestão de Conexões (pp. 138–141): cada instância de serviço distribuído tem seu próprio pool de conexões (Figura 6-6); quebrar um monólito de 200 conexões em 50 serviços x 2 instâncias x 10 conexões já consome 1.000 conexões (e 1.700 quando metade escala para 5 instâncias!). Governe conexões compartilhadas com Cotas de Conexão — começando por Distribuição Uniforme (Tabela 6-1: 20 para cada A–E, gerando esperas em B e D) e governando as cotas com funções de aptidão contínuas que coletam métricas em streaming de uso concorrente de conexões por serviço (mostrando quão próximo o uso máximo está do limite disponível e quanta folga resta), mantendo os valores de cota em um servidor externo de configuração ajustável manualmente ou programaticamente por meio de algoritmos simples de machine learning até atingir a Distribuição Variável (Tabela 6-2 -> Tabela 6-3: A=8, B=29, C=20, D=25, E=18, zero esperas). (3) Escalabilidade (pp. 141–143): mesmo cotas perfeitamente calibradas colapsam na escala horizontal (Figura 6-7, Tabela 6-4: 14 instâncias exigem 242 conexões contra 100 disponíveis!); dividir bancos distribui conexões e carga (Figura 6-8). (4) Tolerância a Falhas (pp. 143–144): um banco único é um Ponto Único de Falha que derruba 100% dos serviços (Figura 6-9), enquanto bancos separados isolam falhas ao domínio afetado (Figura 6-10). (5) Quantum Arquitetural (pp. 144–146): como bancos compõem a coesão funcional de um quantum, um banco único funde todos os serviços em 1 quantum (Figura 6-11); dividir o banco cria quanta independentes com características distintas (Figura 6-12). (6) Otimização de Tipo de Banco (p. 146): separar permite mover cargas especializadas (como códigos chave-valor de país/produto/armazém) para motores mais adequados.

Puxando na direção oposta estão os DOIS Integradores de Dados: (1) Relacionamentos de Dados (pp. 147–148): chaves estrangeiras físicas, triggers, views e stored procedures — além de relações lógicas como ticket e ticket_status — amarram tabelas juntas (Figura 6-13); separar obriga remover toda FK e view entre fronteiras (Figura 6-14, preservando só FKs internas). (2) Transações de Banco (pp. 148–149): escritas em várias tabelas no mesmo schema compartilham uma unidade de trabalho atômica ACID (Figura 6-15), enquanto chamadas remotas entre serviços destroem rollback atômico (Figura 6-16, exigindo sagas do Cap. 12). Na Saga Sysops Squad (segunda-feira, 15 de novembro, 15:55), Addison e Devon convencem Dana com três desintegradores concretos — NÃO jargões: (a) consultas paralelas de relatórios esgotam conexões e travam o atendimento de chamados; (b) pools por instância nos serviços escalados exigirão ~2.000 conexões adicionais acima da capacidade de um banco único; e (c) tolerância a falhas e isolamento de quantum arquitetural para que queda do banco de pesquisas nunca derrube chamados — e Dana elogia especificamente o respeito à sua regra arquitetural estrita: nenhum serviço pode se conectar a múltiplos bancos de dados ou schemas ('no meu livro isso é inaceitável / a no-go', p. 151).

### Princípio: Justifique a Decomposição de Dados Com Desintegradores vs. Integradores Quantificados
- **Regra:** Nunca divida um banco monolítico apenas porque 'microsserviços exigem banco-por-serviço'; prove que desintegradores específicos (raio de mudança, matemática de conexões, gargalos de escala, isolamento SPOF/quantum, adequação poliglota) superam a perda de chaves estrangeiras e transações ACID.
- **Por que vale:** Times de dados cuidam do ativo mais crítico da empresa; evidência empírica (matemática de conexões, logs de timeout em produção, raio de indisponibilidade) transforma disputas de território em engenharia colaborativa.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Mapeia conceitos do Cap. 5 para dados: componentes -> domínios de dados, classes -> tabelas, acoplamento -> FKs/views/triggers/stored procedures (p. 132).
- Define todos os 6 Desintegradores de Dados (pp. 133–146) e 2 Integradores de Dados (pp. 146–149) com Figuras 6-1 a 6-16.
- Fornece o exemplo de abstração Wishlist SQL vs. JSON (EXPIRATION_DT DATE -> exp_dt epoch ms, pp. 137–138), a matemática de explosão de conexões (200 -> 1.000 -> 1.700 conexões, p. 139) e a progressão de ajuste de Cotas de Conexão (Tabelas 6-1..6-4, pp. 140–142).
- Documenta a Saga Sysops Squad (embate em 7 out 08:55 e convencimento em 15 nov 15:55 com Dana, Devon e Addison: threads paralelas de relatórios travando chamados, +2.000 conexões projetadas e isolamento de quantum entre pesquisas e chamados, pp. 131–132 e 150–151).
- Recomenda funções de aptidão contínuas coletando métricas em streaming de conexões concorrentes por serviço mais servidor externo de configuração ajustável manualmente ou via algoritmos simples de machine learning (pp. 140–141), e registra a regra estrita de Dana proibindo qualquer serviço de conectar-se a múltiplos bancos ou schemas ('in my book that's a no-go', p. 151).

**Inferência:**
- Note a lição política nas pp. 131–132: deixar a arquiteta de dados (Dana) fora do planejamento inicial quase matou toda a iniciativa — envolver arquitetos de dados cedo com evidências quantitativas de capacidade é tão crítico quanto o padrão técnico em si.

*O blueprint abaixo reproduz exatamente a abstração Wishlist SQL/JSON (pp. 137–138) e a matemática de pools de conexão (pp. 139–142) do Capítulo 6.*

### Exemplo Prático (Criado): Abstração de Schema por Contexto Delimitado (Wishlist) e Matemática de Explosão de Conexões
- **Cenário:** Isolar o Serviço C de uma remoção quebradora de coluna no Banco D e calcular saturação de conexões conforme serviços escalam.
- **Implementação:** Desacople campos do contrato JSON das colunas da tabela e modele totais de pool por instância contra o limite do banco.

```text
-- 1. Database Abstraction via Bounded Context Contract (pp. 137-138)
CREATE TABLE Wishlist (CUSTOMER_ID VARCHAR(10), ITEM_ID VARCHAR(20), QUANTITY INT, EXPIRATION_DT DATE);
-- JSON Contract sent by Service D to Service C:
--   { "cust_id": string, "item_id": string, "qty": number, "exp_dt": number (epoch ms) }
ALTER TABLE Wishlist DROP COLUMN EXPIRATION_DT;
-- Only Service D adapts (returns far-future date or 0 in exp_dt) -> Service C stays 100% unaffected!

-- 2. Connection Pool Multiplication (p. 139 & Table 6-4 p. 142)
-- Monolith:    200 connections (1 shared app server pool)
-- 50 services x 2 instances x 10 pool = 1,000 connections (before scaling!)
-- Half scale to 5 instances           = 1,700 connections!
-- Table 6-4 tuned quotas (sum=100) x 14 scaled instances (A:2, B:3, C:3, D:2, E:4) = 242 used (>100 max!)
```

- **Resultado:** Quantifica exatamente por que bancos compartilhados falham sob escala distribuída e como contratos de contexto delimitado eliminam deploys sincronizados de schema.

### Como Aplicar
1. Inclua arquitetos de dados e DBAs desde o primeiro dia — nunca os surpreenda após os serviços já estarem desenhados.
2. Pontue todos os 6 Desintegradores com números concretos (frequência de mudanças quebradoras, matemática de conexões por instância, contenção em pico, impacto de SPOF, divergência de quantum, descasamento de carga).
3. Inventarie ambos os Integradores (FKs/triggers/views cruzadas e fluxos ACID multitabela).
4. Se o banco compartilhado permanecer por enquanto, aplique cotas de conexão (comece uniforme, ajuste para variável via servidor externo de configuração + métricas contínuas).
5. Quando os desintegradores claramente dominarem, avance para a decomposição em cinco passos da Seção 6.2.
- **Onde usar:** Toda decisão de migração de monólito para arquitetura distribuída, especialmente ao evoluir de Arquitetura Baseada em Serviços (Cap. 5) para bancos isolados ou microsserviços.
- **Quando NÃO usar:** Não divida bancos quando as tabelas possuem fortes invariantes ACID cruzados, tráfego/conexões modestos, propriedade de um único time e zero divergência de quantum.
- **Verificação:** Você consegue justificar a divisão do banco a um arquiteto de dados cético usando contagens concretas de conexão, logs de timeout e métricas de raio de impacto em vez de dogma?

### Trade-Offs e Erros Comuns
- **Manter Banco Monolítico (Integradores) vs. Decompor em Bancos por Domínio (Desintegradores)?** Manter um banco preserva FKs relacionais, views, triggers e transações ACID atômicas com operação mais simples — mas sacrifica evolução independente de schema, satura pools de conexão conforme serviços escalam, cria um SPOF de 100%, colapsa todos os serviços em 1 quantum arquitetural e impõe um único motor de banco para toda carga.
- **Cotas de Conexão Uniformes vs. Variáveis em Banco Compartilhado?** Cotas uniformes são simples no dia um quando o uso real é desconhecido, mas desperdiçam conexões ociosas em serviços calmos enquanto sufocam serviços quentes; cotas variáveis maximizam o uso via métricas contínuas e servidor de configuração externo, porém ainda quebram quando a escala horizontal multiplica conexões além do limite do banco (Tabela 6-4).
- [Erro comum] Assumir que todo microsserviço precisa imediatamente de um servidor de banco físico separado sem quantificar Desintegradores vs. Integradores.
- [Erro comum] Espelhar nomes e tipos de colunas do banco 1:1 em contratos externos de serviço, jogando fora a abstração de banco do Contexto Delimitado.
- [Erro comum] Ignorar esperas de conexão disfarçadas de timeouts HTTP ou circuit breakers disparados.

### Links
- [extends] **arch-hard-parts/ch02-discerning-coupling**: Aplica a definição de quantum arquitetural do Capítulo 2 diretamente para mostrar por que um banco compartilhado força vários serviços em um único quantum.
- [connects] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Introduz propriedade de dados (escritores) e trade-offs de transações distribuídas explorados em profundidade no Capítulo 9.

- **Termos de busca:** data disintegrators data integrators change control bounded context database abstraction Wishlist connection pool quota even variable distribution scalability fault tolerance SPOF architectural quantum database type optimization foreign keys triggers views ACID Dana Devon

---

## §6.2 · Decompondo Dados Monolíticos: Domínios de Dados e o Processo em Cinco Passos (pp. 151–161)

> **Ideia simples:** Não arranque todas as chaves estrangeiras de uma vez — agrupe tabelas fortemente acopladas em Domínios de Dados (como hexágonos brancos em uma bola de futebol, preservando FKs/views internas enquanto quebra só ligações entre domínios) e percorra cinco passos evolutivos: (1) Analisar e criar domínios de dados, (2) Mover tabelas para schemas lógicos, (3) Separar conexões de banco dos serviços alcançando Soberania de Dados, (4) Mover schemas para servidores separados via backup/restore ou replicação e (5) Virar conexões e remover schemas antigos.

Um domínio de dados é uma coleção de artefatos acoplados de banco — tabelas, views, chaves estrangeiras, triggers — relacionados a um domínio específico e usados juntos em um escopo funcional limitado (p. 152). Modelar o banco como uma bola de futebol onde cada hexágono branco é um domínio de dados (Figura 6-18) revela o ganho decisivo que convence DBAs: TODAS as chaves estrangeiras, views e restrições intradomínio dentro de um hexágono são PRESERVADAS! Apenas referências entre domínios (linhas tracejadas cruzando hexágonos) precisam ser removidas — com segurança e de forma iterativa usando padrões de Refactoring Databases: Evolutionary Database Design de Scott Ambler e Pramod Sadalage (p. 154). Na Sysops Squad, a Tabela 6-5 distribui todas as 24 tabelas existentes (da Tabela 1-2) em 6 domínios de dados: Customer (2 tabelas), Survey (5), Payment (4), Profile (5), Knowledge Base (5) e Ticketing (3). A Figura 6-19 e os Exemplos 6-1 -> 6-2 demonstram a extração do domínio Payment: a view [payment].[v_customer_contract] fazia INNER JOIN com customer.customer para selecionar customer.customer_name (Exemplo 6-1); após a refatoração (Exemplo 6-2), o join cruzado e a coluna customer_name são removidos da view, e o serviço Payment passa a chamar o serviço Customer quando precisa do nome.

O Processo em Cinco Passos (Figura 6-17, pp. 156–161) executa essa decomposição incrementalmente: Passo 1 (Analisar Banco e Criar Domínios de Dados, Figura 6-20): partindo do estilo Shared Database de Hohpe & Woolf, agrupe tabelas nos domínios propostos (Tabela 6-5). Passo 2 (Atribuir Tabelas aos Domínios, Figura 6-21): mova tabelas para schemas lógicos de banco (ex.: ALTER SCHEMA payment TRANSFER sysops.billing; — o box da p. 157 distingue Domínio de Dados como conceito arquitetural vs. Schema como construto de banco, geralmente 1:1, embora domínios muito acoplados possam ser combinados). Times podem criar Sinônimos temporários (apelidos estilo symlink, ex.: CREATE SYNONYM ticketing.sysops_user FOR profile.sysops_user) para manter consultas entre schemas rastreáveis na análise de dependências — observando na p. 157 que, embora a ideia dos sinônimos seja eliminar consultas entre schemas, privilégios de leitura ou escrita ainda são necessários para acessá-los e sinônimos continuam sendo acoplamentos temporários que devem ser removidos depois. Passo 3 (Separar Conexões de Banco por Domínio, Figura 6-22): o passo MAIS DIFÍCIL — refatore conexões e credenciais de cada serviço para acessar APENAS seu próprio schema, apague todos os sinônimos do Passo 2 e mova todos os joins/stored procedures entre schemas para chamadas entre serviços (Serviço C chama Serviço D, nunca SchemaD). Concluir o Passo 3 alcança Soberania de Dados por Serviço ('o estado nirvana de uma arquitetura distribuída'), trocando evolução independente de schema e prontidão poliglota (Benefícios) por desempenho em grandes volumes, perda de integridade referencial no banco e migração de código de banco para serviços (Limitações).

Passo 4 (Mover Schemas para Servidores Separados, Figura 6-23): como schemas separados no mesmo servidor ainda formam um único quantum arquitetural (gargalo de escala/falha), mova os schemas para servidores físicos dedicados via (a) Backup e Restore (mais simples, exige indisponibilidade) ou (b) Replicação (evita indisponibilidade, exige mais configuração e coordenação). Passo 5 (Virar para Servidores Independentes, Figura 6-24): vire as conexões dos serviços para os novos servidores replicados e remova schemas e conexões antigas — liberando ajuste independente de servidores, quanta separados e seleção poliglota de bancos.

### Princípio: Isole Dados Logicamente (Schemas e Conexões) Antes de Separar Servidores Físicos
- **Regra:** Nunca atravesse schemas para acessar o banco de outro domínio — conclua os Passos 1–3 alcançando Soberania de Dados lógica no servidor atual antes de executar a migração física dos Passos 4–5.
- **Por que vale:** Separar propriedade lógica da virada física de infraestrutura permite eliminar joins SQL entre domínios com segurança mantendo a simplicidade operacional de um servidor até cada serviço estar realmente desacoplado.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Apresenta o roteiro em 5 passos para decomposição de banco monolítico (Figura 6-17, p. 151), o modelo bola de futebol de Domínios de Dados (Figura 6-18, p. 153) e todas as 24 tabelas da Sysops Squad agrupadas em 6 domínios (Tabela 6-5, p. 152).
- Demonstra a refatoração de view entre domínios em [payment].[v_customer_contract] (Figura 6-19, Exemplos 6-1 e 6-2, pp. 154–155), citando Refactoring Databases de Ambler & Sadalage e Enterprise Integration Patterns de Hohpe & Woolf.
- Distingue Domínio de Dados vs. Schema de Banco (box, p. 157), mostra SQL de ALTER SCHEMA TRANSFER e CREATE SYNONYM (pp. 157–158), lista os 2 Benefícios e 3 Limitações exatos da Soberania de Dados por Serviço (p. 159) e compara Backup & Restore vs. Replicação (pp. 160–161, Figuras 6-20..6-24).

**Inferência:**
- Note uma pequena divergência editorial de legenda na p. 155: as legendas impressas dos Exemplos 6-1 e 6-2 mencionam 'open tickets' enquanto o SQL real cria [payment].[v_customer_contract] (batendo com o texto ao redor sobre remover customer.customer_name da view de contrato do domínio Payment). Preservar ambos evita confusão.

*O blueprint SQL abaixo reproduz os Exemplos 6-1 e 6-2 (p. 155) mais os trechos de ALTER SCHEMA e CREATE SYNONYM do Passo 2 (pp. 157–158).*

### Exemplo Prático (Criado): Quebrando Joins Entre Domínios (Exemplos 6-1 -> 6-2) e SQL de Migração de Schema
- **Cenário:** Extrair o domínio de dados Payment do schema monolítico da Sysops Squad sem quebrar joins intradomínio de contrato/faturamento.
- **Implementação:** Remova o join entre domínios com customer.customer de v_customer_contract (Ex. 6-1 -> 6-2), transfira tabelas para schemas lógicos e aposente sinônimos temporários no Passo 3.

```text
-- Example 6-1: BEFORE — cross-domain JOIN into customer.customer (p. 155)
CREATE VIEW [payment].[v_customer_contract] AS
SELECT customer.customer_id, customer.customer_name,
       contract.contract_start_date, contract.contract_duration,
       billing.billing_date, billing.billing_amount
FROM payment.contract AS contract
INNER JOIN customer.customer AS customer ON (contract.customer_id = customer.customer_id)
INNER JOIN payment.billing  AS billing  ON (contract.contract_id = billing.contract_id)
WHERE contract.auto_renewal = 0;

-- Example 6-2: AFTER — cross-domain JOIN removed; Payment calls Customer service for customer_name (p. 155)
CREATE VIEW [payment].[v_customer_contract] AS
SELECT billing.customer_id, contract.contract_start_date,
       contract.contract_duration, billing.billing_date, billing.billing_amount
FROM payment.contract AS contract
INNER JOIN payment.billing AS billing ON (contract.contract_id = billing.contract_id)
WHERE contract.auto_renewal = 0;

-- Step 2 Schema Transfer & Temporary Synonym (pp. 157-158; removed in Step 3!)
ALTER SCHEMA payment TRANSFER sysops.billing;
CREATE SYNONYM ticketing.sysops_user FOR profile.sysops_user;
```

- **Resultado:** Preserva joins internos de Payment enquanto corta de forma limpa o acoplamento SQL entre domínios para que Payment possa ir para servidor independente nos Passos 4–5.

### Como Aplicar
1. Passo 1: Mapeie cada tabela, view, trigger e stored procedure para Domínios de Dados propostos (Tabela 6-5) e desenhe o diagrama bola de futebol (Figura 6-18) marcando ligações entre domínios.
2. Passo 2: Crie um schema lógico por domínio de dados e transfira tabelas (ALTER SCHEMA ... TRANSFER); opcionalmente crie sinônimos temporários apenas para rastrear leituras cruzadas remanescentes.
3. Passo 3: Refatore views/stored procedures (Ex. 6-1 -> 6-2), substitua SQL cruzado por chamadas de serviço, apague todos os sinônimos e restrinja permissões do usuário de banco de cada serviço estritamente ao seu schema.
4. Passo 4: Provisione servidores de banco dedicados por domínio e copie dados via Backup & Restore (se parada for aceitável) ou Replicação (para virada sem indisponibilidade).
5. Passo 5: Vire as strings de conexão dos serviços para os novos servidores independentes, valide o tráfego e remova os schemas obsoletos do servidor original.
- **Onde usar:** Qualquer monólito relacional brownfield que exija separação gradual e reversível em bancos por domínio sem reescritas big-bang.
- **Quando NÃO usar:** Não pule direto para servidores físicos do Passo 4 antes de o Passo 3 eliminar todas as consultas entre schemas e sinônimos — mover schemas acoplados fisicamente quebra a produção na hora.
- **Verificação:** Cada serviço autentica-se com uma role de banco que tem ZERO privilégios em qualquer outro schema, sem nenhum sinônimo ou view cruzada remanescente?

### Trade-Offs e Erros Comuns
- **Soberania de Dados por Serviço (Passo 3): Benefícios vs. Limitações?** BENEFÍCIOS: mudanças independentes de schema sem quebrar outros domínios; liberdade para escolher o melhor tipo de banco por serviço. LIMITAÇÕES: sobrecarga de desempenho quando serviços precisam de grandes volumes de dados cruzados; perda de integridade referencial garantida pelo banco entre domínios (risco de qualidade de dados); todas as stored procedures e funções cruzadas precisam migrar para a camada de serviço.
- **Movimentação Física no Passo 4: Backup & Restore vs. Replicação?** Backup & Restore é simples e exige pouca coordenação, mas impõe parada na migração; Replicação permite virada sem indisponibilidade ao custo de configurar replicação, monitorar defasagem e coordenar a troca.
- [Erro comum] Deixar sinônimos de banco do Passo 2 permanentemente em produção, mascarando acoplamento entre schemas como 'schemas desacoplados'.
- [Erro comum] Conceder a todo microsserviço uma credencial admin compartilhada capaz de consultar silenciosamente schemas de outros domínios.
- [Erro comum] Arrancar chaves estrangeiras intradomínio sem necessidade quando todas as tabelas pertencem ao mesmo hexágono de domínio de dados.

### Links
- [extends] **arch-hard-parts/ch05-component-based-decomposition-patterns**: Aplica a contraparte na camada de dados do pipeline de seis passos de decomposição de componentes do Capítulo 5 às 24 tabelas da Sysops Squad.
- [connects] **arch-hard-parts/ch10-distributed-data-access**: Quando o Passo 3 remove joins SQL entre schemas, o Capítulo 10 fornece os quatro padrões concretos para acessar dados que um serviço não possui.

- **Termos de busca:** five-step process data domain soccer ball hexagon schema ALTER SCHEMA TRANSFER SYNONYM data sovereignty per service backup restore replicate Refactoring Databases Ambler Sadalage v_customer_contract Example 6-1 Example 6-2

---

## §6.3 · Selecionando um Tipo de Banco de Dados: Oito Famílias, Avaliações e Trade-Offs Poliglotas (pp. 161–179)

> **Ideia simples:** A proliferação de bancos após 2005 criou um Paradoxo da Escolha. Avalie oito famílias de bancos — Relacional, Chave-Valor, Documento, Família de Colunas, Grafo, NewSQL, Nativo em Nuvem e Séries Temporais — em sete critérios consistentes (Aprendizado, Modelagem, Escalabilidade, Disponibilidade/Partição, Consistência, Suporte/Maturidade, Prioridade Leitura/Escrita) para casar cada domínio de dados com o motor mais adequado.

Desde ~2005, uma explosão de produtos especializados de banco criou o Paradoxo da Escolha (p. 161): cada motor otimiza trade-offs distintos. Os autores avaliam oito famílias de bancos por sete critérios padronizados de adoção (pp. 161–162): (1) Curva de aprendizado, (2) Facilidade de modelagem de dados, (3) Escalabilidade/vazão, (4) Disponibilidade/tolerância a partições, (5) Consistência (ACID vs. BASE/quórum ajustável), (6) Suporte a linguagens / maturidade / SQL / comunidade e (7) Escala de prioridade leitura/escrita. Quatro boxes fundamentais esclarecem conceitos NoSQL: Orientação a Agregados (p. 165, citando Eric Evans — exemplificada por 'um ticket ou cliente com todas as suas tabelas dependentes na Sysops Squad': fácil distribuição em clusters, menos joins, menor descasamento de impedância vs. fronteiras difíceis de mudar e analytics cruzados difíceis), Sharding em Bancos (p. 167: particionamento horizontal entre servidores distintos via shard key vs. particionamento no mesmo servidor), Bancos Schema-less (p. 169: 'sem schema' é enganoso — sempre existe schema implícito e a aplicação precisa lidar com múltiplas versões) e Mudança de Tipos de Relacionamento em grafos (p. 173: cara porque ambos os nós precisam ser visitados para recriar a aresta).

Avaliações verificadas por estrelas (1–5★) nas 8 famílias (Figuras 6-25..6-33 e Tabela 6-6): (1) Relacional / RDBMS (PostgreSQL, Oracle, MS SQL, MySQL — Fig. 6-25): Aprendizado 4, Modelagem 3, Escala 2, Disp. 1, Consist. 5, Maturidade 4, L/E Equilibrada; SQL ubíquo e ACID, escala vertical, fraco para grafos de profundidade arbitrária e streams reativos. (2) Chave-Valor (Riak KV, DynamoDB, Redis, MemcacheDB — Fig. 6-26, citando NoSQL Distilled de Sadalage & Fowler): Aprendizado 3, Modelagem 1, Escala 4, Disp. 4, Consist. 2, Maturidade 3, L/E Leitura; valores opacos buscados apenas por chave conhecida (session_id, user_id, order_id), quórum ajustável (one/quorum/all), sem joins/where/order by. (3) Documento (MongoDB, Couchbase, AWS DocumentDB, Marklogic — Fig. 6-27): Aprendizado 3, Modelagem 3, Escala 2, Disp. 3, Consist. 2, Maturidade 3, L/E Leitura; árvores JSON/XML legíveis com índices secundários e ecossistema NoSQL mais popular; sharding adiciona complexidade. (4) Família de Colunas / Wide Column (Cassandra, Scylla, Amazon SimpleDB, Druid — Fig. 6-28): Aprendizado 2, Modelagem 1, Escala 4, Disp. 4, Consist. 1, Maturidade 2, L/E Escrita; linhas esparsas com pares coluna-chave/valor e supercolunas, SSTables/commit logs/memtables, fator de replicação padrão 3, CQL, consistência ajustável ANY/ALL — ÚNICA família focada em alta escrita!

(5) Grafo (Neo4j, Infinite Graph, TigerGraph — Figs. 6-29 e 6-30): Aprendizado 1, Modelagem 2, Escala 3, Disp. 3, Consist. 3, Maturidade 2, L/E Leitura; nós e arestas direcionadas explícitas (Figura 6-29: TicketID 4235143 --TICKET_CREATED--> Customer Neal), travessias persistidas, algoritmos embutidos (Dijkstra, similaridade), distinguindo Gremlin (framework de linguagem que funciona em vários bancos de grafo) de Cypher (linguagem de consulta específica do Neo4j, p. 173), com sharding de escrita difícil. (6) NewSQL (VoltDB, ClustrixDB, SimpleStore/MemSQL, NuoDB, CockroachDB — Fig. 6-31, cunhado por Matthew Aslett): Aprendizado 3, Modelagem 3, Escala 3, Disp. 3, Consist. 2 (no gráfico da Fig. 6-31; texto destaca ACID forte), Maturidade 2, L/E Equilibrada; sharding horizontal com múltiplos nós ativos — contrastado explicitamente com bancos relacionais tradicionais que possuem apenas um nó líder ativo e nós seguidores (p. 174) — entregando alta vazão, disponibilidade (ex.: CockroachDB sobrevivendo falhas de disco/máquina/datacenter), SQL/ACID e protocolos compatíveis. (7) Nativo em Nuvem (Snowflake, Datomic, Amazon Redshift, Azure CosmosDB — Fig. 6-32): Aprendizado 2, Modelagem 2, Escala 4, Disp. 3, Consist. 3, Maturidade 2, L/E Leitura; menor carga de DBA e escala elástica trocadas por preço em nuvem e habilidades específicas — Datomic usa fatos atômicos imutáveis, stored procedures em Clojure e índices EAVT, enquanto Snowflake e Amazon Redshift focam cargas de data warehouse/leitura (Snowflake replica entre regiões e contas, ao passo que o Amazon Redshift roda em uma única zona de disponibilidade e exige múltiplos clusters para alta disponibilidade, pp. 175–176). (8) Séries Temporais (InfluxDB, kdb+/Kx, TimescaleDB, Amazon Timestream — Fig. 6-33): Aprendizado 1, Modelagem 2, Escala 4, Disp. 2, Consist. 3, Maturidade 2, L/E Leitura; sequências somente-acréscimo com timestamp (IoT, observabilidade, histórico de chamados), InfluxQL e TimescaleDB sobre PostgreSQL; no modo cluster do InfluxDB, escala e disponibilidade separam nós meta (meta nodes, que gerenciam metadados) de nós de dados (data nodes, que armazenam os dados reais) com fatores de replicação configuráveis (p. 178), mantendo tags atômicas (ticket_status=Open, ticket_id=374737, nunca ticket_info=Open.374737).

### Princípio: Combine o Padrão de Acesso de Cada Domínio de Dados à Família de Banco Certa — Nunca Adote Persistência Poliglota Sem Aderência Clara
- **Regra:** Avalie famílias candidatas de banco quantitativamente em todos os sete critérios (incluindo curva de aprendizado do time, maturidade/contratação e viés leitura/escrita) em vez de perseguir benchmarks isolados.
- **Por que vale:** Cada nova família de banco introduz custo operacional, de backup, contratação e carga cognitiva; só adote um motor especializado quando seus pontos fortes resolverem diretamente uma dor real de negócio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Define o Paradoxo da Escolha e os 7 critérios padronizados de avaliação (pp. 161–162).
- Fornece cartões visuais exatos de avaliação em 5 estrelas para todas as 8 famílias de banco (Figuras 6-25..6-33) mais resumo de produtos na Tabela 6-6 (pp. 163–179).
- Inclui 4 boxes fundamentais: Orientação a Agregados (p. 165), Sharding em Bancos (p. 167), Bancos Schema-less (p. 169) e Mudança de Tipos de Relacionamento (p. 173), além de direcionalidade de arestas em grafo (Figura 6-29, p. 171) e regra de tags atômicas em séries temporais (p. 177).
- Detalhes por família de banco (pp. 173–178): Grafo Gremlin (framework multibanco) vs. Cypher (Neo4j); NewSQL com múltiplos nós ativos vs. RDBMS com único líder ativo e seguidores; Nativo em Nuvem com foco em data warehouse para Snowflake (replicação entre regiões/contas) e Amazon Redshift + ressalva de zona de disponibilidade única exigindo múltiplos clusters para alta disponibilidade; modo cluster do InfluxDB separando meta nodes (metadados) e data nodes (dados reais).

**Inferência:**
- Note a nuance exata entre gráfico e texto na Figura 6-31 (NewSQL): o gráfico mostra 2★ em Consistência enquanto o texto da p. 175 afirma que NewSQL oferece transações ACID fortemente consistentes — provavelmente um deslize gráfico da 1ª edição que documentamos com transparência.

*A matriz comparativa de estrelas abaixo consolida as notas exatas verificadas visualmente nas Figuras 6-25 a 6-33.*

### Exemplo Prático (Criado): Matriz Completa de Estrelas e Leitura/Escrita das 8 Famílias (Figuras 6-25..6-33)
- **Cenário:** Comparar todas as oito famílias de banco lado a lado ao escolher motores para domínios de dados separados.
- **Implementação:** Cruze o perfil de leitura/escrita, requisitos de consistência e curva de aprendizado da equipe com as notas verificadas do Capítulo 6.

```text
Database Family | Learn | Model | Scale | Avail | Consist | Maturity | R/W Priority | Example Products (Table 6-6)
----------------+-------+-------+-------+-------+---------+----------+--------------+-----------------------------------------
Relational      |  4/5  |  3/5  |  2/5  |  1/5  |   5/5   |   4/5    | Balanced     | PostgreSQL, Oracle, MS SQL
Key-Value       |  3/5  |  1/5  |  4/5  |  4/5  |   2/5   |   3/5    | Read-heavy   | Riak KV, DynamoDB, Redis
Document        |  3/5  |  3/5  |  2/5  |  3/5  |   2/5   |   3/5    | Read-leaning | MongoDB, Couchbase, AWS DocumentDB
Column Family   |  2/5  |  1/5  |  4/5  |  4/5  |   1/5   |   2/5    | WRITE-HEAVY  | Cassandra, Scylla, SimpleDB
Graph           |  1/5  |  2/5  |  3/5  |  3/5  |   3/5   |   2/5    | Read-heavy   | Neo4j, Infinite Graph, TigerGraph
NewSQL          |  3/5  |  3/5  |  3/5  |  3/5  |   2/5*  |   2/5    | Balanced     | VoltDB, ClustrixDB, MemSQL, CockroachDB
Cloud Native    |  2/5  |  2/5  |  4/5  |  3/5  |   3/5   |   2/5    | Read-heavy   | Snowflake, Datomic, Redshift
Time-Series     |  1/5  |  2/5  |  4/5  |  2/5  |   3/5   |   2/5    | Read-heavy   | InfluxDB, kdb+, Timestream, TimescaleDB
(*Fig. 6-31 displays 2/5 Consistency while p. 175 prose emphasizes strong ACID consistency.)
```

- **Resultado:** Entrega aos arquitetos um filtro instantâneo: RDBMS para ACID estrito, Família de Colunas para alto volume de escrita, Chave-Valor para buscas O(1) por chave, Documento para agregados JSON evolutivos, Grafo para relacionamentos multi-salto e Séries Temporais para telemetria.

### Como Aplicar
1. Caracterize o padrão de acesso dominante do domínio de dados (busca por chave, documento hierárquico, escritas esparsas em massa, travessia de grafo, janela temporal somente-acréscimo ou ACID multitabela).
2. Filtre famílias candidatas usando os 7 critérios (nunca ignorando Curva de Aprendizado e Maturidade/Contratação!).
3. Verifique se 'schema-less' ou quórum ajustável exigem código de versionamento ou consistência na aplicação sob responsabilidade do time.
4. Prototipe agregados concretos e consultas do domínio antes de comprometer-se com uma nova tecnologia de banco.
- **Onde usar:** Após o Passo 5 da decomposição de banco (ou em contextos delimitados greenfield) sempre que a carga do domínio brigar com o armazenamento relacional.
- **Quando NÃO usar:** Não introduza uma família de banco de nicho apenas por engenharia orientada a currículo quando PostgreSQL/RDBMS já atende o SLA do domínio com folga.
- **Verificação:** Você documentou todos os 7 critérios de adoção e identificou quem vai operar, fazer backup, monitorar e contratar para a nova família de banco escolhida?

### Trade-Offs e Erros Comuns
- **Persistência Poliglota (Motores Especializados) vs. Único RDBMS Padronizado?** A persistência poliglota otimiza modelagem, vazão e flexibilidade de cada domínio — mas multiplica ferramental operacional, procedimentos de backup, licenciamento e sobrecarga de contratação e aprendizado nos times.
- [Erro comum] Tratar NoSQL 'schema-less' como 'não precisa desenhar schema' — empurrando caos de schema sem versionamento para o código da aplicação.
- [Erro comum] Concatenar múltiplas dimensões em uma única tag de série temporal (ticket_info=Open.374737 em vez de tags atômicas separadas).
- [Erro comum] Escolher banco de grafos sem planejar cuidadosamente direção e tipos de arestas desde o início (mudar tipos depois é muito caro).

### Links
- [connects] **ai-engineering/ch06-rag-and-agents**: Estende a seleção poliglota de armazenamento para arquiteturas de IA modernas onde índices vetoriais, bancos de documentos e metadados relacionais coexistem.
- [applies] **arch-hard-parts/ch01-no-best-practices**: Aplica diretamente o princípio do Capítulo 1 'não há melhores práticas — apenas trade-offs' à seleção de bancos sob o Paradoxo da Escolha.

- **Termos de busca:** paradox of choice relational RDBMS key-value document column family graph NewSQL cloud native time-series aggregate orientation sharding schema-less Cypher Gremlin Cassandra CockroachDB Datomic InfluxDB TimescaleDB Table 6-6

---

## §6.4 · Saga Sysops Squad: Justificando Persistência Poliglota, Agregado Único vs. Separado e ADR-04 (pp. 179–184)

> **Ideia simples:** Conveniência técnica isolada nunca justifica adicionar uma nova tecnologia de banco — conecte-a a um direcionador de negócio! Addison, Devon e Skyler entrevistam o PO Parker, descobrem a dor de dias do Marketing para alterar pesquisas relacionais, comparam visualmente Agregado Único (perguntas embutidas, Ex. 6-3) vs. Múltiplos Agregados (perguntas referenciadas, Ex. 6-4) e registram o trade-off no ADR-04.

Na quinta-feira, 16 de dezembro, 16:05, o DBA Devon e o dev de UI Skyler propõem migrar o domínio de dados Survey da Sysops Squad de tabelas relacionais (Survey 1:* Question, Figuras 6-34 e 6-35) para um Banco de Documentos JSON. A arquiteta de dados Dana reage com firmeza: 'Não vou causar disrupção nos times de banco só para o Skyler ter vida mais fácil mantendo a UI.' Percebendo um problema de alinhamento arquitetural, Skyler chama Addison, que marca reunião com o PO Parker. Parker revela o direcionador de negócio decisivo: o Marketing precisa de flexibilidade rápida para ajustar pesquisas, mas edições simples hoje levam literalmente DIAS — tão frustrante que o Marketing desiste de pedir melhorias! Conectar o banco de documentos diretamente à agilidade do Marketing conquista a aprovação de Dana.

Em seguida, o time modela dois designs concretos de agregado JSON lado a lado para pesar os trade-offs visualmente: (1) Agregado Único com Perguntas Embutidas (Figura 6-36, Exemplo 6-3): um único documento indexado por survey_id ('19999') embute created_date, description e todo o array questions[] (question_id '50001' Rate the expert [Option 1,2,3,4,5, order 2] e '50000' Did the expert fix the problem? [Boolean Yes,No, order 1]). Skyler adora porque um único get() devolve a pesquisa pronta para renderizar; Devon aponta o custo — perguntas comuns ficam duplicadas entre documentos. (2) Múltiplos Agregados com Referências (Figura 6-37, Exemplo 6-4): separa Survey (guardando só [{'question_id':'50001','order':'2'}, {'question_id':'50000','order':'1'}]) de documentos Question independentes, permitindo reuso de perguntas ao custo de leituras extras e montagem na UI.

Addison desempata com contexto de domínio: a Sysops Squad tem apenas CINCO tipos de pesquisa (um por categoria de produto), e a maioria dos pedidos adiciona ou remove perguntas. Trocar pequena duplicação em 5 documentos por renderização trivial na UI e agilidade para o Marketing é claramente ótimo. Addison registra a decisão no ADR-04 ('ADR: Use of Document Database for Customer Survey', p. 184) com Contexto completo (5 tipos de pesquisa na web pós-atendimento), Decisão (usar banco de documentos por flexibilidade, agilidade do Marketing e simplificação da UI) e Consequências (alterar/adicionar/remover pergunta comum exige atualizar múltiplos documentos; a funcionalidade de pesquisa precisará ficar fora do ar durante a migração relacional-para-documento).

### Princípio: Fundamente Adoção Poliglota em Direcionadores de Negócio e Quantifique Cardinalidade de Agregados
- **Regra:** Vincule cada nova tecnologia de banco a um direcionador de negócio de stakeholders, modele visualmente agregados únicos vs. separados e avalie a cardinalidade real do domínio (ex.: 5 tipos de pesquisa) antes de priorizar reuso sobre simplicidade de leitura.
- **Por que vale:** Baixa cardinalidade (5 documentos) torna a duplicação praticamente gratuita enquanto elimina complexidade de joins/montagem; documentar o trade-off e a parada de migração em um ADR preserva a memória do time.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Narra a Saga Sysops Squad (16 dez, 16:05): recusa inicial de Dana, direcionador de flexibilidade/prazo de dias do Marketing trazido por Parker, schema e linhas relacionais Survey/Question (Figuras 6-34 e 6-35, p. 181).
- Modela Agregado Único (Figura 6-36, Exemplo 6-3, p. 182) vs. Múltiplos Agregados com Referências (Figura 6-37, Exemplo 6-4, pp. 183–184), desempatado pelo fato de domínio dos 5 tipos de pesquisa.
- Registra o ADR-04 completo ('ADR: Use of Document Database for Customer Survey', p. 184) incluindo ambas as Consequências (atualização em múltiplos documentos ao alterar pergunta comum + parada da pesquisa durante a migração).

**Inferência:**
- Note como a segunda consequência do ADR-04 (parada planejada de Survey durante a migração) funciona suavemente SOMENTE porque a decomposição anterior desacoplou Survey em seu próprio domínio de dados — provando na prática Tolerância a Falhas e Quantum Arquitetural do Capítulo 6!

*O blueprint abaixo reproduz os Exemplos 6-3 e 6-4 (pp. 182–184) e a estrutura completa do ADR-04 (p. 184).*

### Exemplo Prático (Criado): Agregado JSON Único vs. Separado (Exemplos 6-3 e 6-4) + ADR-04 Completo
- **Cenário:** Escolher entre embutir ou referenciar perguntas no novo banco de documentos JSON da Sysops Squad para Pesquisas de Clientes.
- **Implementação:** Compare visualmente os Exemplos 6-3 e 6-4 contra a cardinalidade do domínio (5 tipos de pesquisa) e ratifique o trade-off no ADR-04.

```text
// Example 6-3: Single Aggregate — CHOSEN in ADR-04 (1 get() for UI, p. 182)
{
  "survey_id": "19999", "created_date": "Dec 28 2021", "description": "Survey to gauge customer...",
  "questions": [
    { "question_id": "50001", "question": "Rate the expert", "answer_type": "Option", "answer_options": "1,2,3,4,5", "order": "2" },
    { "question_id": "50000", "question": "Did the expert fix the problem?", "answer_type": "Boolean", "answer_options": "Yes,No", "order": "1" }
  ]
}

// Example 6-4: Multiple Aggregates With References — REJECTED (reuse vs. multi-read complexity, pp. 183-184)
{ "survey_id": "19999", "created_date": "Dec 28", "description": "Survey to gauge customer...",
  "questions": [ {"question_id": "50001", "order": "2"}, {"question_id": "50000", "order": "1"} ] }
// + separate Question docs: {"question_id":"50001", ...}, {"question_id":"50000", ...}

// ADR-04: Use of Document Database for Customer Survey (p. 184)
// Context:      5 survey types (1 per product category) rendered post-completion; currently relational.
// Decision:     Use a document DB -> Marketing flexibility, faster change turnaround, simpler UI.
// Consequences: (1) Common question edits touch multiple docs; (2) Survey shuts down during migration.
```

- **Resultado:** Une DBA, dev de UI, arquiteto e product owner em uma escolha poliglota respaldada pelo negócio com consequências explícitas e aceitas.

### Como Aplicar
1. Entreviste stakeholders de negócio (PO/Marketing) para traduzir dor de desenvolvimento em métricas concretas de time-to-market ou flexibilidade.
2. Apresente visualmente o modelo relacional vs. os modelos de agregados alvo (Figuras 6-34..6-37) com opções embutida e referenciada.
3. Verifique a cardinalidade real e padrões de escrita/mudança antes de otimizar para reuso vs. simplicidade de leitura.
4. Registre Contexto, Decisão e Consequências (incluindo parada de migração e custos de duplicação) em um ADR.
- **Onde usar:** Qualquer migração para banco poliglota ou decisão de desenho de fronteiras de agregados NoSQL.
- **Quando NÃO usar:** Não embuta subentidades compartilhadas em um agregado único quando a cardinalidade for enorme (milhares de documentos pais) e as subentidades mudarem com frequência.
- **Verificação:** Seu ADR nomeia o direcionador concreto do stakeholder de negócio, explicita o trade-off de fronteira do agregado e documenta o impacto da janela de migração?

### Trade-Offs e Erros Comuns
- **Agregado Único Embutido (Ex. 6-3) vs. Agregados Separados Referenciados (Ex. 6-4)?** Agregado Único entrega leitura em 1 get() e renderização trivial na UI ao custo de duplicar perguntas compartilhadas entre documentos; Agregados Separados eliminam duplicação e deixam perguntas evoluírem de forma independente ao custo de múltiplas leituras e remontagem na UI/serviço.
- [Erro comum] Vender um novo banco a DBAs céticos apenas por conveniência do desenvolvedor sem revelar o direcionador de negócio subjacente.
- [Erro comum] Normalizar um Banco de Documentos em coleções separadas no estilo relacional por reflexo, perdendo o principal ganho da orientação a agregados.

### Links
- [applies] **fundamentos-arq/ch19-architecture-decisions**: Aplica o modelo de Architecture Decision Record (ADR) do FSA2 para formalizar Contexto, Decisão e Consequências do ADR-04 na persistência poliglota.

- **Termos de busca:** polyglot databases Survey Question document database JSON single aggregate embedded multiple aggregates references Example 6-3 Example 6-4 ADR-04 Dana Devon Skyler Parker Marketing

---

## Todas as 37 Figuras Inspecionadas (Redesenhos Originais)

### Figure 6-1 (p. 133, PDF 151) — Em Quais Circunstâncias um Banco Monolítico Deve Ser Decomposto?
- **O que mostra:** Cinco serviços distribuídos compartilhando um único banco, levantando a decisão central equilibrada por 6 Desintegradores vs. 2 Integradores de Dados.
- **Como ler:** Leia de cima para baixo: Serviços A–E convergem para um único cilindro de banco marcado com interrogação vermelha.
- **Insight:** Nunca decomponha um banco por reflexo — justifique a separação pesando Desintegradores concretos contra Integradores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-1.svg

```text
[Service A..E] ===> [(Database)] ?
```

### Figure 6-2 (p. 134, PDF 152) — Serviços Impactados por Mudança no Banco Devem Fazer Deploy Juntos
- **O que mostra:** Uma mudança quebradora de schema (triângulo vermelho) no banco compartilhado força atualização, teste e deploy coordenados dos Serviços A, B e E juntos.
- **Como ler:** Relacione o triângulo vermelho no banco com os triângulos nos Serviços impactados A, B e E (enquanto C e D seguem intactos).
- **Insight:** Coordenar deploys sincronizados entre dezenas de serviços no mesmo banco destrói a implantabilidade independente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-2.svg

```text
[A ▲] [B ▲] [C] [D] [E ▲] ---> [(Shared DB ▲)]  (coordinated big-bang deploy)
```

### Figure 6-3 (p. 135, PDF 153) — Serviços Impactados Esquecidos Falham em Produção
- **O que mostra:** Mostra o Serviço D (X vermelho) esquecido durante uma mudança quebradora no banco compartilhado, falhando em produção até ser corrigido e reimplantado.
- **Como ler:** Note a seta apontando para o X vermelho do Serviço D enquanto A, B e E receberam a mudança de schema coordenada.
- **Insight:** Em escala (ex.: 400 serviços em um banco compartilhado), esquecer um único consumidor transforma refatorações rotineiras em incidentes de produção.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-3.svg

```text
[A ▲] [B ▲] [C] [D ✖ FORGOTTEN!] [E ▲] ---> [(Shared DB ▲)]
```

### Figure 6-4 (p. 136, PDF 154) — Contextos Delimitados Isolam Mudanças Quebradoras de Banco
- **O que mostra:** Quatro contextos delimitados encapsulados (AB, C, D, E): mudanças quebradoras impactam só os serviços donos dentro de cada contexto, enquanto o Serviço C pede dados ao Serviço D via chamada de serviço.
- **Como ler:** Note que o Serviço C NÃO toca o Banco D diretamente — ele cruza a fronteira apenas pela seta verde até o Serviço D.
- **Insight:** Contextos delimitados reduzem o raio de impacto de mudanças de schema de todo o ecossistema para um único time dono do serviço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-4.svg

```text
[BC AB: A▲,B▲ -> DB AB▲] | [BC C: C -> DB C] --call--> [BC D: D▲ -> DB D▲] | [BC E: E -> DB E]
```

### Figure 6-5 (p. 137, PDF 155) — Contrato de Serviço Abstrai o Chamador do Schema do Banco
- **O que mostra:** O Serviço D expõe um contrato JSON ({cust_id, exp_dt}) separado do schema da tabela Wishlist do Banco D para que remover EXPIRATION_DT não quebre o Serviço C.
- **Como ler:** Siga as setas tracejadas comparando a caixa verde do Contrato JSON entre D->C com o schema interno do Banco D.
- **Insight:** Abstração de banco via contratos desacopla renomeações e remoções de colunas internas dos consumidores externos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-5.svg

```text
[Service C -> DB C] <---[JSON Contract: exp_dt epoch]--- [Service D▲ -> DB D▲ (DROP EXPIRATION_DT)]
```

### Figure 6-6 (p. 138, PDF 156) — Conexões de Banco Saturam Rapidamente Com Múltiplas Instâncias
- **O que mostra:** Cada um dos cinco serviços escalados possui seu próprio pool de conexões por instância, saturando o banco único e gerando esperas/recusas (X vermelho).
- **Como ler:** Observe as instâncias empilhadas atrás dos Serviços A–E, cada uma com seu bloco Pool disparando conexões paralelas para um único Banco.
- **Insight:** Quebrar um monólito de 200 conexões em 50 serviços x 2 instâncias x 10 conexões já exige 1.000 conexões antes mesmo de escalar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-6.svg

```text
[Service A..E (each instance has Pool)] ==1000+ conns (✖ waits)==> [(Single DB)]
```

### Figure 6-7 (p. 142, PDF 160) — O Banco de Dados Também Precisa Escalar Quando Serviços Escalam
- **O que mostra:** Conforme Serviços A–E escalam horizontalmente para múltiplas instâncias (14 no total na Tabela 6-4), o banco único vira gargalo crítico (242 conexões vs. 100 disponíveis).
- **Como ler:** Observe as pilhas maiores de instâncias em A–E convergindo para um único Banco sinalizado com alerta vermelho.
- **Insight:** Autoescala horizontal de serviços é inútil se todas as instâncias continuarem disputando um único banco não escalável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-7.svg

```text
[A(x2) B(x3) C(x3) D(x2) E(x4) = 242 conns] ===> [(Single DB 100 max !)]
```

### Figure 6-8 (p. 143, PDF 161) — Separar o Banco de Dados Melhora a Escalabilidade do Banco
- **O que mostra:** Dividir o banco único em três bancos de domínio reduz o número de conexões e a carga de consultas em cada servidor (selos verdes).
- **Como ler:** Siga Serviço A -> DB 1, Serviços B e C -> DB 2, Serviços D e E -> DB 3, cada um operando com folga saudável.
- **Insight:** Decompor dados operacionais permite que domínios quentes escalem de forma independente em hardware adequado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-8.svg

```text
[A* -> DB1 ✓]   [B*, C* -> DB2 ✓]   [D*, E* -> DB3 ✓]
```

### Figure 6-9 (p. 144, PDF 162) — Se o Banco Compartilhado Cair, Todos os Serviços Ficam Fora do Ar
- **O que mostra:** Um único banco compartilhado atua como Ponto Único de Falha (SPOF): uma queda ou manutenção derruba Serviços A, B, C, D e E simultaneamente.
- **Como ler:** Note o X vermelho no Banco propagando exclamações vermelhas para todos os 5 serviços acima dele.
- **Insight:** Isolamento de falhas no nível de serviço é ilusão quando todo serviço depende do mesmo banco monolítico.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-9.svg

```text
[A !] [B !] [C !] [D !] [E !] ---> [(Shared DB ✖ DOWN)]
```

### Figure 6-10 (p. 144, PDF 162) — Separar o Banco de Dados Alcança Melhor Tolerância a Falhas
- **O que mostra:** Com três bancos independentes (A, B, C), uma falha no Banco B afeta APENAS Serviços B e C enquanto Serviços A, D e E continuam operando normalmente.
- **Como ler:** Compare o raio de impacto vermelho (Serviços B, C + DB B) com os domínios verdes intactos (A + DB A; D, E + DB C).
- **Insight:** Silos de dados por domínio convertem quedas catastróficas de 100% em degradações parciais e contidas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-10.svg

```text
[A ✓ -> DB A]   [B !, C ! -> DB B ✖]   [D ✓, E ✓ -> DB C]
```

### Figure 6-11 (p. 145, PDF 163) — O Banco de Dados Faz Parte do Quantum Arquitetural
- **O que mostra:** As tentativas de Quantum 1 (Serviços A, B) e Quantum 2 (Serviços C, D, E) falham (X vermelho) porque compartilhar um banco colapsa todos os 5 serviços em um único quantum.
- **Como ler:** Observe a caixa tracejada vermelha externa englobando todos os cinco serviços mais o Banco compartilhado em UM único quantum.
- **Insight:** Você não pode atribuir características arquiteturais independentes (disponibilidade, escala, deploy) a dois grupos de serviços enquanto compartilharem um banco.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-11.svg

```text
[[Quantum 1 ✖: A, B] [Quantum 2 ✖: C, D, E] ---> (1 Shared DB)] = 1 SINGLE QUANTUM
```

### Figure 6-12 (p. 146, PDF 164) — Dividir o Banco de Dados Forma Dois Quanta Arquiteturais
- **O que mostra:** Separar o banco cria dois quanta arquiteturais verdadeiramente independentes: Quantum 1 (Serviços A, B + DB 1) e Quantum 2 (Serviços C, D, E + DB 2).
- **Como ler:** Verifique que cada moldura verde contém tanto os serviços quanto seu banco dedicado (selos verdes).
- **Insight:** Arquitetura verdadeiramente multiquantum exige separar os armazenamentos de dados onde as características arquiteturais divergem.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-12.svg

```text
[Quantum 1 ✓: A, B -> DB 1]    |    [Quantum 2 ✓: C, D, E -> DB 2]
```

### Figure 6-13 (p. 147, PDF 165) — Chaves Estrangeiras, Triggers e Views Acoplam Fortemente os Dados
- **O que mostra:** Cinco tabelas relacionais ligadas por Chaves Estrangeiras (FK), uma Trigger de banco e uma View cruzada — ilustrando o integrador de Relacionamentos de Dados.
- **Como ler:** Siga as setas âmbar de FK no topo, a Trigger vermelha descendo à esquerda e as linhas verdes da View convergindo embaixo à direita.
- **Insight:** Artefatos de integridade no banco tornam a separação de tabelas muito mais difícil do que separar código de aplicação sem estado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-13.svg

```text
[T1] --FK--> [T2] --FK--> [T3]  |  [T1] --Trigger--> [T4]  |  [T2 + T3] --> [View]
```

### Figure 6-14 (p. 148, PDF 166) — Artefatos de Dados Entre Contextos Precisam Ser Removidos ao Separar
- **O que mostra:** Dentro do contexto do Serviço A, a FK interna é mantida (verde); FKs entre serviços (A->B, B->C) e a View cruzada (B->C) são cortadas (barras vermelhas).
- **Como ler:** Compare a FK verde intacta dentro do Serviço A com as duas barras vermelhas cortando FKs e views entre fronteiras.
- **Insight:** Separar dados troca integridade referencial garantida automaticamente pelo banco por autonomia de contexto delimitado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-14.svg

```text
[Svc A: T1<-FK(kept)-T2] --/FK/--> [Svc B: T3] --/FK & View/--> [Svc C: T4, View]
```

### Figure 6-15 (p. 149, PDF 167) — Unidade Transacional ACID Única (Banco Monolítico)
- **O que mostra:** O Serviço A executa Insert (Tabela 1), Insert (Tabela 2) e Update (Tabela 3) em uma única transação ACID compartilhada que confirma ou desfaz atomicamente.
- **Como ler:** Note a moldura verde unificando as Tabelas 1, 2 e 3 em uma única unidade transacional atômica.
- **Insight:** Transações ACID em banco único são um forte Integrador de Dados — mantenha tabelas fortemente transacionais juntas salvo quando os desintegradores superarem.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-15.svg

```text
[Service A] --(Insert T1, Insert T2, Update T3)--> [=== Single ACID Unit of Work ===]
```

### Figure 6-16 (p. 149, PDF 167) — Não Existe Unidade Transacional Única Quando Dados São Separados
- **O que mostra:** Serviço A chama Serviço B que chama Serviço C remotamente, cada um gravando em sua própria tabela/banco sem fronteira atômica de rollback ACID entre os três.
- **Como ler:** Leia a linha tracejada vermelha na base: uma falha no Serviço C deixa Tabela 1 e Tabela 2 já confirmadas.
- **Insight:** Separar tabelas transacionais impõe consistência eventual e padrões distribuídos como Sagas (Cap. 12).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-16.svg

```text
[Svc A -> T1] --remote--> [Svc B -> T2] --remote--> [Svc C -> T3]  (NO single ACID unit)
```

### Figure 6-17 (p. 151, PDF 169) — Processo em Cinco Passos para Decompor um Banco Monolítico
- **O que mostra:** O roteiro iterativo em 5 passos: (1) Analisar banco e criar domínios de dados, (2) Atribuir/mover tabelas para schemas, (3) Separar conexões de banco, (4) Mover schemas para servidores separados, (5) Virar para servidores independentes.
- **Como ler:** Siga os cinco cartões coloridos da esquerda para a direita sob a seta evolutiva âmbar.
- **Insight:** Decompor dados com segurança é uma sequência evolutiva de isolamento lógico ANTES da separação física de servidores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-17.svg

```text
1. Analyze & Domains -> 2. Assign Tables -> 3. Separate Connections -> 4. Move Schemas -> 5. Switch Over
```

### Figure 6-18 (p. 153, PDF 171) — Objetos de Banco em um Hexágono Pertencem a um Domínio de Dados (Bola de Futebol)
- **O que mostra:** Seis domínios de dados da Sysops Squad (Knowledge Base, Payment, Customer, Profile, Survey, Ticketing) modelados como hexágonos de bola de futebol onde ligações internas ficam intactas e ligações tracejadas vermelhas entre hexágonos devem ser quebradas.
- **Como ler:** Inspecione as tabelas e views agrupadas em cada hexágono colorido (batendo com a Tabela 6-5 mais views V_Customer_Contract e V_Open_Ticket) vs. as dependências tracejadas vermelhas entre domínios.
- **Insight:** Domínios de dados preservam chaves estrangeiras e views intradomínio — remove-se apenas o conjunto muito menor de referências entre domínios.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-18.svg

```text
[KB]--[Profile]--[Survey]--[Ticketing]--[Customer]--[Payment]  (dashed red = cross-domain links to break)
```

### Figure 6-19 (p. 154, PDF 172) — Extraindo o Domínio de Dados Payment e Quebrando Ligações Cruzadas
- **O que mostra:** Retira o domínio de dados Payment (Payment_Method, Payment, Contract, Billing, V_Customer_Contract) do monólito cortando o JOIN entre domínios de V_Customer_Contract com Customer.
- **Como ler:** Note que as ligações verdes internas entre tabelas de Payment ficam intactas enquanto a linha tracejada vermelha para Customer é marcada Break JOIN (Exemplos 6-1 -> 6-2).
- **Insight:** Extrair um domínio de dados por vez substitui joins SQL entre domínios por chamadas explícitas de serviço (Payment chama Customer para obter customer_name).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-19.svg

```text
[Monolith DB (Customer)] --/Break JOIN/--> [Payment Domain: Payment_Method, Payment, Contract, Billing, V_Customer_Contract]
```

### Figure 6-20 (p. 156, PDF 174) — Passo 1: Múltiplos Serviços Compartilham Um Banco e Um Único Schema
- **O que mostra:** Estado inicial (padrão Shared Database de Hohpe & Woolf): Serviços A–E leem e escrevem livremente em um único Schema monolítico.
- **Como ler:** Observe as cinco setas âmbar entrando em um cilindro largo contendo uma única caixa tracejada vermelha de Schema.
- **Insight:** O Passo 1 apenas mapeia tabelas em domínios de dados lógicos propostos (Tabela 6-5) sem mover dados ainda.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-20.svg

```text
[Service A..E] ===> [(Database [ Single Shared Schema ])]
```

### Figure 6-21 (p. 157, PDF 175) — Passo 2: Serviços Usam Schemas Primários Por Domínio de Dados
- **O que mostra:** Tabelas são movidas via ALTER SCHEMA para SchemaAB, SchemaC, SchemaD e SchemaE no mesmo servidor de banco, enquanto setas azuis mostram que consultas/sinônimos entre schemas ainda existem temporariamente.
- **Como ler:** Veja dentro do cilindro do Banco: agora existem quatro schemas lógicos, ainda conectados horizontalmente por dependências azuis entre schemas.
- **Insight:** Schemas lógicos (mais sinônimos temporários opcionais) expõem as consultas exatas entre domínios para refatoração incremental antes de mexer em infraestrutura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-21.svg

```text
[A,B->SchemaAB] <-> [C->SchemaC] <-> [D->SchemaD] <-> [E->SchemaE]  (1 DB server)
```

### Figure 6-22 (p. 159, PDF 177) — Passo 3: Mova o Acesso Entre Schemas para a Camada de Serviços
- **O que mostra:** Todas as consultas entre schemas e sinônimos são eliminados; o Serviço C agora chama o Serviço D diretamente (seta verde), atingindo Soberania de Dados lógica por serviço em um único servidor.
- **Como ler:** Verifique que zero linhas horizontais existem dentro do Banco — acesso entre domínios agora ocorre exclusivamente via Serviço C -> Serviço D.
- **Insight:** O Passo 3 é o mais difícil da decomposição de banco porque todos os joins SQL, triggers e stored procedures entre domínios sobem para os serviços.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-22.svg

```text
[A,B->SchemaAB] | [C --call--> D] | [C->SchemaC] [D->SchemaD] [E->SchemaE] (0 cross-schema SQL)
```

### Figure 6-23 (p. 160, PDF 178) — Passo 4: Replique Schemas para Servidores de Banco Separados
- **O que mostra:** Ilustra a opção de replicação sem indisponibilidade: SchemaC, SchemaD e SchemaE replicam continuamente do servidor original para servidores de banco dedicados antes da virada.
- **Como ler:** Siga as setas tracejadas azuis de replicação descendo do servidor monolítico original para três novos servidores independentes.
- **Insight:** Escolha Backup & Restore pela simplicidade quando parada é aceitável, ou Replicação para evitar indisponibilidade ao custo de maior coordenação operacional.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-23.svg

```text
[Original DB: AB, C, D, E] --replicate--> [(Server C)] [(Server D)] [(Server E)]
```

### Figure 6-24 (p. 161, PDF 179) — Passo 5: Vire as Conexões para Servidores de Banco Independentes
- **O que mostra:** Estado físico final: serviços viram conexões para servidores dedicados (DB AB, DB C, DB D, DB E) e schemas antigos são removidos, habilitando escala independente e persistência poliglota.
- **Como ler:** Confirme quatro cilindros independentes com borda verde servindo apenas seus serviços donos, formando quanta arquiteturais separados.
- **Insight:** Somente após o Passo 5 os serviços ficam realmente livres para ajustar hardware, disponibilidade e motores de banco por domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-24.svg

```text
[A,B->DB AB]   [C --call--> D]   [C->DB C]   [D->DB D]   [E->DB E]
```

### Figure 6-25 (p. 163, PDF 181) — Bancos Relacionais (RDBMS) — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos Relacionais (Oracle, SQL Server, Postgres): Aprendizado 4/5, Modelagem 3/5, Escalabilidade 2/5, Disponibilidade/Partição 1/5, Consistência 5/5, Suporte/Maturidade 4/5, Leitura/Escrita equilibrada.
- **Como ler:** Leia de cima para baixo nos 6 critérios de estrelas e observe o triângulo roxo centralizado na barra Leitura/Escrita.
- **Insight:** RDBMS domina em consistência ACID (5/5) e maturidade (4/5), trocando tolerância a partições (1/5) e escala horizontal (2/5).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-25.svg

```text
RDBMS: Learn 4★ | Model 3★ | Scale 2★ | Avail 1★ | Consist 5★ | Maturity 4★ | R/W: Balanced
```

### Figure 6-26 (p. 166, PDF 184) — Bancos Chave-Valor — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos Chave-Valor (Redis, DynamoDB, Riak): Aprendizado 3/5, Modelagem 1/5, Escalabilidade 4/5, Disponibilidade/Partição 4/5, Consistência 2/5, Suporte/Maturidade 3/5, prioridade para Leitura.
- **Como ler:** Compare os fortes 4/5 em Escalabilidade e Disponibilidade com 1/5 em Modelagem (valores opacos, busca apenas por chave).
- **Insight:** Ideal para leituras rápidas por chave (sessões, caches, códigos de referência) onde o cliente já conhece a chave e dispensa joins.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-26.svg

```text
Key-Value: Learn 3★ | Model 1★ | Scale 4★ | Avail 4★ | Consist 2★ | Maturity 3★ | R/W: Read-heavy
```

### Figure 6-27 (p. 168, PDF 186) — Bancos de Documentos — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos de Documentos (MongoDB, CouchDB, Marklogic): Aprendizado 3/5, Modelagem 3/5, Escalabilidade 2/5, Disponibilidade/Partição 3/5, Consistência 2/5, Suporte/Maturidade 3/5, inclinado a Leitura.
- **Como ler:** Note pontuações equilibradas de 3/5 em Aprendizado, Modelagem, Disponibilidade e Comunidade — tornando Document DBs a família NoSQL mais popular.
- **Insight:** Documentos JSON/XML legíveis com índices secundários toleram schemas evolutivos — por isso a Sysops Squad escolhe banco de documentos para Pesquisas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-27.svg

```text
Document: Learn 3★ | Model 3★ | Scale 2★ | Avail 3★ | Consist 2★ | Maturity 3★ | R/W: Read-leaning
```

### Figure 6-28 (p. 170, PDF 188) — Bancos de Família de Colunas — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos de Família de Colunas (Cassandra, Scylla, Druid): Aprendizado 2/5, Modelagem 1/5, Escalabilidade 4/5, Disponibilidade/Partição 4/5, Consistência 1/5, Suporte/Maturidade 2/5, prioridade para Escrita.
- **Como ler:** Observe o marcador roxo deslocado para a direita em Escrita — a ÚNICA família no Capítulo 6 otimizada fortemente para alto volume de escrita (SSTables, commit logs, memtables).
- **Insight:** Escolha bancos de família de colunas para grandes volumes de escrita esparsa e clusters RF=3 quando o esforço de modelagem da chave de linha e consistência ajustável forem aceitáveis.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-28.svg

```text
Column Family: Learn 2★ | Model 1★ | Scale 4★ | Avail 4★ | Consist 1★ | Maturity 2★ | R/W: Write-heavy
```

### Figure 6-29 (p. 171, PDF 189) — Em Bancos de Grafo, a Direção da Aresta Importa nas Consultas
- **O que mostra:** Dois nós — TicketID: 4235143 (azul) e Customer: Neal (âmbar) — ligados por uma aresta direcionada TICKET_CREATED.
- **Como ler:** Leia a direção da seta: aresta de saída TICKET_CREATED a partir do nó Ticket vs. aresta de entrada TICKET_CREATED no nó Customer.
- **Insight:** Inverter direções de arestas quebra consultas em grafo, e mudar tipos de relacionamento depois é caro pois cada aresta precisa ser recriada entre ambos os nós.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-29.svg

```text
(TicketID: 4235143) ---[TICKET_CREATED]---> (Customer: Neal)
```

### Figure 6-30 (p. 172, PDF 190) — Bancos de Grafo — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos de Grafo (Neo4j, Infinite Graph, TigerGraph): Aprendizado 1/5, Modelagem 2/5, Escalabilidade 3/5, Disponibilidade/Partição 3/5, Consistência 3/5, Suporte/Maturidade 2/5, prioridade para Leitura.
- **Como ler:** Note curva íngreme de Aprendizado (1/5) combinada com sólidos 3/5 em Escalabilidade, Disponibilidade e Consistência ACID (ex.: Neo4j) com foco em leitura de travessias.
- **Insight:** Bancos de grafo persistem relacionamentos fisicamente para travessias multi-salto rápidas (Cypher, Gremlin, Dijkstra) sem joins em consulta, embora sharding de escrita seja difícil.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-30.svg

```text
Graph: Learn 1★ | Model 2★ | Scale 3★ | Avail 3★ | Consist 3★ | Maturity 2★ | R/W: Read-heavy
```

### Figure 6-31 (p. 174, PDF 192) — Bancos NewSQL — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos NewSQL (VoltDB, NuoDB, ClustrixDB): Aprendizado 3/5, Modelagem 3/5, Escalabilidade 3/5, Disponibilidade/Partição 3/5, Consistência 2/5 (nota na figura; o texto destaca ACID forte), Suporte/Maturidade 2/5, Leitura/Escrita equilibrada.
- **Como ler:** Confira o perfil equilibrado de 3/5 em Aprendizado, Modelagem, Escalabilidade e Disponibilidade com controle centralizado em Leitura/Escrita.
- **Insight:** NewSQL une familiaridade SQL/ACID com sharding horizontal multi-ativo (ex.: CockroachDB sobrevivendo falhas de disco, máquina e datacenter).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-31.svg

```text
NewSQL: Learn 3★ | Model 3★ | Scale 3★ | Avail 3★ | Consist 2★ | Maturity 2★ | R/W: Balanced
```

### Figure 6-32 (p. 175, PDF 193) — Bancos Nativos em Nuvem — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos Nativos em Nuvem (Snowflake, Amazon Redshift, Datomic): Aprendizado 2/5, Modelagem 2/5, Escalabilidade 4/5, Disponibilidade/Partição 3/5, Consistência 3/5, Suporte/Maturidade 2/5, prioridade para Leitura.
- **Como ler:** Note 4/5 em Escalabilidade (alocação elástica em nuvem em troca de preço) com 2/5 em Aprendizado/Maturidade devido a modelos específicos (ex.: Datomic/Clojure EAVT).
- **Insight:** Bancos nativos em nuvem reduzem carga operacional de DBA e CapEx inicial, deslocando o trade-off principal para custo em nuvem e talento especializado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-32.svg

```text
Cloud Native: Learn 2★ | Model 2★ | Scale 4★ | Avail 3★ | Consist 3★ | Maturity 2★ | R/W: Read-heavy
```

### Figure 6-33 (p. 177, PDF 195) — Bancos de Séries Temporais — Avaliação por Estrelas
- **O que mostra:** Avaliação do livro para Bancos de Séries Temporais (InfluxDB, TimescaleDB): Aprendizado 1/5, Modelagem 2/5, Escalabilidade 4/5, Disponibilidade/Partição 2/5, Consistência 3/5, Suporte/Maturidade 2/5, prioridade para Leitura.
- **Como ler:** Note 4/5 em Escalabilidade para métricas somente-acréscimo com timestamp e 1/5 em Aprendizado (desaprender hábitos de update/delete).
- **Insight:** Especializados em análises por janela de tempo (IoT, observabilidade, histórico de chamados); mantenha tags atômicas (ticket_status=Open, ticket_id=374737, nunca concatenadas).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-33.svg

```text
Time-Series: Learn 1★ | Model 2★ | Scale 4★ | Avail 2★ | Consist 3★ | Maturity 2★ | R/W: Read-heavy
```

### Figure 6-34 (p. 181, PDF 199) — Tabelas e Relacionamentos no Domínio de Dados Survey da Sysops
- **O que mostra:** Schema relacional 1-para-muitos conectando Survey (survey_id pk, created_date, description) a Question (question_id pk, survey_id fk, question, answer_options, answer_type).
- **Como ler:** Leia da esquerda para a direita ao longo da linha de chave estrangeira 1 -> * ligando Survey a Question.
- **Insight:** A normalização relacional tornou mudanças simples em pesquisas dolorosas para o dev de UI Skyler e lentas para Marketing/Parker.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-34.svg

```text
[Survey (survey_id PK)] 1 -------- * [Question (question_id PK, survey_id FK)]
```

### Figure 6-35 (p. 181, PDF 199) — Dados Relacionais nas Tabelas Survey e Question
- **O que mostra:** Linhas relacionais de exemplo: Surveys 19998 e 19999 (20 mai 2022) e Questions 50000 ({Yes,No}, Boolean) e 50001 ({1,2,3,4,5}, Option) da pesquisa 19999.
- **Como ler:** Relacione survey_id=19999 na tabela Survey superior às duas linhas filhas na tabela Question inferior.
- **Insight:** Ver as linhas relacionais concretas destaca o descasamento de impedância ao renderizar pesquisas JSON dinâmicas na UI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-35.svg

```text
Survey(19999) -> Question(50000: Boolean {Yes,No}) + Question(50001: Option {1,2,3,4,5})
```

### Figure 6-36 (p. 182, PDF 200) — Modelo de Pesquisa Com Agregado Único (Perguntas Embutidas)
- **O que mostra:** Agregado de banco de documentos com chave <survey_id> embutindo created_date, description e todo o array questions[] diretamente em um único documento JSON (Exemplo 6-3).
- **Como ler:** Siga os rótulos à esquerda distinguindo Identificador do agregado (<survey_id>) de Valor do agregado (<Survey> com perguntas aninhadas).
- **Insight:** Escolhido no ADR-04: com apenas 5 tipos de pesquisa, trocar pequena duplicação de perguntas por leitura em um único get() e edições rápidas do Marketing é ganho claro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-36.svg

```text
[<survey_id>: { created_date, description, questions: [ {q50001}, {q50000} ] }]  (1 get!)
```

### Figure 6-37 (p. 183, PDF 201) — Modelo de Pesquisa Com Múltiplos Agregados e Referências
- **O que mostra:** Modelo alternativo em banco de documentos separando <Survey> (guardando só referências [{question_id, order}]) de agregados independentes <Question> (Exemplo 6-4).
- **Como ler:** Compare os dois contêineres separados (<survey_id> e <question_id>) ligados por Referências aos filhos — eliminando duplicação ao custo de consultas extras.
- **Insight:** Sempre modele visualmente AMBAS as alternativas (agregado único vs. múltiplos agregados) para times de banco e UI pesarem reuso vs. simplicidade de leitura objetivamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-37.svg

```text
[<survey_id>: questions=[ref:50001, ref:50000]]  --->  [<question_id>: question, options]
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Amazon Aurora DSQL GA (Mai 2025): SQL Distribuído Serverless Multi-Ativo Compatível com PostgreSQL Atualiza a Matriz RDBMS vs. NewSQL do Cap. 6 (2025-05-27)
- **Fonte primária:** https://docs.aws.amazon.com/aurora-dsql/latest/userguide/what-is-aurora-dsql.html (Amazon Web Services (AWS Database Engineering) · AWS Official Documentation — Amazon Aurora DSQL User Guide)
- **O que mudou:** O Amazon Aurora DSQL atingiu Disponibilidade Geral em 27 de maio de 2025 como motor SQL distribuído serverless compatível com PostgreSQL com consistência forte ativo-ativo multirregião, escala independente de leitura/escrita/computação/armazenamento e gestão zero de infraestrutura (99,99% em região única / 99,999% multirregião) — expandindo substancialmente a categoria NewSQL + Nativo em Nuvem além dos produtos de 2021 catalogados no Cap. 6.
- **Relação com o Cap. 5:** Atualiza as seções NewSQL e Nativo em Nuvem do Capítulo 6 (pp. 173–176): confirma que motores SQL multi-ativos compatíveis com PostgreSQL reduzem os limites de escala do líder único tradicional, lembrando que SQL distribuído ainda impõe trade-offs de latência/concorrência otimista e não elimina as regras de propriedade de contexto delimitado (Cap. 9).
- **Ação prática:** Reavalie as notas por estrelas de Nativo em Nuvem / NewSQL do Cap. 6 ao escolher bancos operacionais para serviços globalmente distribuídos, mantendo schemas/clusters separados por contexto delimitado.
