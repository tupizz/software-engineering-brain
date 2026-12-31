# ART-35 · Substituímos o Redis pelo MySQL nas reservas de estoque — e escalou

> Como a Shopify migrou a proteção contra venda acima do estoque do Redis para o MySQL 8 usando pools limitados com SKIP LOCKED, chaves primárias compostas, isolamento READ COMMITTED e atribuição de retenção de conexões no ProxySQL.

- **Autor / Organização:** Emilie Noel · Shopify
- **Publicado em:** 2026-05-12
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://shopify.engineering/scaling-inventory-reservations
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/shopify-mysql-replaced-redis-inventory
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 17/21 extracted (4 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Manter reservas curtas de estoque do checkout no Redis enquanto o livro-razão (ledger) de estoque ficava no MySQL quebrava a atomicidade na etapa de baixa após o pagamento — gerando janelas de overselling ou underselling, impedindo suporte multi-localização e exigindo outro cluster para operar — enquanto designs ingênuos de uma linha por item no MySQL falhavam sob contenção de Black Friday.
- **Público-alvo:** Engenheiros de backend e staff, engenheiros de confiabilidade de banco de dados (DBRE), arquitetos de ecommerce e fintech lidando com exclusão mútua sob alta contenção e times de plataforma depurando esgotamento de conexões em bancos compartilhados.
- **Argumento central:** Primitivas relacionais modernas — especificamente MySQL 8 SKIP LOCKED sobre um pool limitado de uma linha por unidade, chaves primárias compostas, isolamento READ COMMITTED e ordem determinística de locks — permitem que um banco SQL substitua camadas especializadas como o Redis com garantias ACID completas; contudo, escalar em um banco compartilhado depende no fim da visibilidade do encanamento (tempo de retenção de conexão por chamador) e de ser um bom vizinho para os demais fluxos, não apenas de otimizar queries.
- **Progressão:** O artigo percorre todo o arco de engenharia: define a proteção contra overselling e por que a arquitetura dupla Redis+MySQL quebrava a atomicidade; redesenha reservas como um pool limitado de 1.000 linhas por unidade com MySQL 8 SKIP LOCKED e reposição inline com lock único; resolve quatro armadilhas concretas do InnoDB (PK composta, gap/supremum locks em tabela vazia via READ COMMITTED, ordem de locks contra deadlocks e batching com UNION ALL); descobre que o esgotamento de conexões no ProxySQL vinha de código adjacente do checkout e de uma configuração antiga de concorrência do InnoDB, e não da CPU das reservas; e conclui com um cutover sem migração via shadow mode pod a pod.

### Como Explicar para Humanos

Pense em uma bilheteria lotada. Deixar um contador no Redis e o livro oficial no MySQL significa poder rasgar um ingresso sem atualizar o livro (ou o contrário). Colocar uma única linha por produto no MySQL faz todo mundo disputar o mesmo atendente. Em vez disso, a Shopify colocou até 1.000 ingressos individuais na mesa para cada atendente pegar qualquer um destravado via SKIP LOCKED — e então descobriu que a fila travava não porque os atendentes de estoque eram lentos, mas porque outros processos do checkout seguravam os guichês (conexões) por tempo demais.

### Como Operacionalizar em LLMs

Aplique esta arquitetura sempre que um sistema precisar de exclusão mútua de alta vazão acoplada atomicamente a um ledger relacional: substitua contadores em linha única ou modelos divididos Redis+SQL por uma tabela limitada de linhas por unidade consultada com SELECT ... FOR UPDATE SKIP LOCKED; inclua as colunas de filtro na PK composta clusterizada para cortar os row locks do InnoDB pela metade; use READ COMMITTED por transação para evitar gap/supremum locks em pools vazios; padronize a ordem de locks entre tabelas; agrupe múltiplos itens com UNION ALL; e, se a vazão travar com CPU baixa, atribua o tempo de retenção de conexão via comentários SQL no proxy antes de micro-otimizar queries.

## Princípios Centrais

- **Coloque a Exclusão Mútua no Mesmo Banco do Ledger:** Quando reservas temporárias precisam virar baixas permanentes no ledger de forma atômica, manter ambos no mesmo banco ACID elimina por construção as falhas de overselling e underselling entre dois sistemas.
- **Decomponha Contadores Contendidos em Pools Limitados de Unidades:** Representar unidades vendáveis como linhas individuais permite que o SKIP LOCKED elimine a contenção de linha, desde que o pool ativo tenha teto rígido e reposição serializada.
- **Minimize a Superfície de Locks com Índice, Isolamento e Ordem:** Sob altas taxas de transação, o layout da chave primária clusterizada, a supressão de gap locks via READ COMMITTED e a ordem canônica de locks entre tabelas determinam diretamente o custo de locks e a ausência de deadlocks.
- **Instrumente o Tempo de Retenção de Conexão por Chamador, Não Só Queries Lentas:** Quando a vazão trava com CPU baixa e latência de query saudável, marque o SQL na aplicação e agregue o tempo total de retenção de conexão no proxy para revelar transações longas drenando o pool compartilhado.
- **Projete Workloads Compartilhados como Bons Vizinhos e Revise Limites Antigos:** Sucesso em um banco OLTP compartilhado significa sustentar o pico sem sufocar outros fluxos do checkout, revalidando continuamente premissas antigas de engine e configuração com protótipos mínimos.

---

## 1. Proteção Contra Overselling em Escala de Black Friday e Por Que Redis + MySQL Quebra a Atomicidade

- **Seção original:** Introduction & The challenge (What is oversell protection?, Scale and correctness requirements, The Redis model and its limits)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-mysql-replaced-redis-inventory#oversell-protection-and-redis-limits

> **Em linguagem simples:** As reservas no checkout precisam garantir que o item continua disponível durante o pagamento sem vender acima do estoque (clientes frustrados e pedidos cancelados) nem bloquear vendas válidas (receita perdida). Manter reservas no Redis e o ledger de estoque no MySQL dividia a baixa em dois bancos, impossibilitando uma transição atômica.

### Teoria Completa e Raciocínio

Durante o checkout, o clique em 'Complete purchase' aciona um ciclo de proteção contra overselling baseado em duas operações centrais: Reserve (criar uma retenção curta, por exemplo de vários minutos, quando o pagamento começa para impedir que dois checkouts concorrentes peguem a mesma unidade) e Claim (deduzir permanentemente a quantidade do ledger de estoque, fonte de verdade, quando o pagamento é aprovado). Errar para qualquer lado custa caro ao lojista: vender acima do estoque obriga cancelar pedidos, enviar e-mails de desculpas e arcar com suporte; acusar indisponibilidade falsa faz o lojista perder vendas reais. Reservas lentas também disparam throttling e pioram a experiência de compra.

Na escala da Shopify, essas garantias precisam resistir a rajadas extremas. A Shopify movimenta mais de 14% do ecommerce dos EUA e, na Black Friday 2025, os lojistas bateram o recorde de US$ 5,1 milhões em vendas por minuto no pico — um crescimento de 11% ano a ano no pico por minuto. Como toda compra que toca estoque passa por reservas, o sistema tinha quatro requisitos rígidos: atingir a vazão de pico sem descartar requisições, respeitar estoque multi-localização (reservando apenas de locais aptos a atender o pedido), manter garantias ACID entre reservas e o ledger de estoque e priorizar correção absoluta (zero overselling e zero reservas perdidas).

Por anos, a Shopify rodou essa proteção no Redis com uma chave de quantidade por item usando `DECR` para reservar e `INCR` para liberar. Embora o Redis lidasse bem com a concorrência, a arquitetura sofria de uma fronteira estrutural entre dois sistemas: as reservas viviam no Redis e o ledger no MySQL. O passo de Claim exigia atualizar o MySQL e limpar o Redis, sem possibilidade de envolver ambos em uma única transação atômica. Dependendo da ordem ou de qual lado falhasse, ocorria overselling (item vendido sem baixa no ledger) ou underselling (item baixado no ledger e ainda preso como reservado no Redis). Além disso, o modelo em Redis não tinha consciência de múltiplas localizações e impunha o custo operacional de manter um cluster separado — impulsionando a estratégia de banco unificado para consolidar reservas no mesmo MySQL do ledger.

### Princípio e Regra

- **Elimine Divisões de Estado Entre Dois Bancos em Transições Atômicas:** Quando um lock temporário ou reserva precisa se converter atomicamente em atualização permanente no ledger, mantenha ambas as tabelas no mesmo banco transacional a menos que limites físicos comprovem que a colocalização é inviável. *(Nenhuma ordenação de duas escritas independentes entre Redis e MySQL garante atomicidade sob quedas ou timeouts; a colocalização transforma recuperação distribuída em commit/rollback ACID padrão.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A proteção contra overselling tem duas operações principais: Reserve (retenção curta, ex.: vários minutos, no início do pagamento) e Claim (dedução permanente no ledger de estoque quando o pagamento é aprovado).
- A Shopify sustenta mais de 14% do ecommerce dos EUA; na Black Friday 2025 atingiu o recorde de US$ 5,1 milhões em vendas por minuto no pico, alta de 11% sobre o ano anterior.
- O modelo legado em Redis guardava uma chave de quantidade por item (`DECR` para reservar, `INCR` para liberar); o Claim atualizava o MySQL e limpava o Redis sem atomicidade, permitindo overselling (vendido sem baixa) ou underselling (baixado mas ainda reservado).
- O modelo em Redis não suportava múltiplas localizações e trazia o custo operacional de manter um cluster separado; tentativas anteriores em MySQL com uma linha e coluna de quantidade falharam sob contenção.

**O que inferimos para engenharia:**
- Jobs periódicos de reconciliação entre Redis e MySQL apenas estreitam a janela de inconsistência; em minutos milionários de flash sale, até segundos de estado defasado causam centenas de recusas indevidas ou vendas sem estoque.
- A consolidação operacional em um banco unificado também reduz a carga cognitiva e de plantão em eventos de pico porque o time depura um único domínio de consistência em vez de divergência entre clusters.

*O trace de modos de falha abaixo é uma criação original ilustrando exatamente as condições de corrida do Claim entre dois bancos descritas em 'The Redis model and its limits'.*

### Exemplo Prático (Exemplo Criado para Ensino): Matriz de Falhas no Claim Redis + MySQL vs. Claim ACID Colocalizado

- **Cenário:** Uma flash sale vende as últimas 2 unidades de um SKU de um lojista com múltiplos depósitos enquanto um pod worker reinicia no meio do claim.
- **Implementação:** Compare as duas ordens possíveis de escrita entre Redis e MySQL contra uma única transação no MySQL colocalizado que remove a reserva e deduz do ledger atomicamente.

```text
-- FAILURE ORDER A (Redis cleanup first, then MySQL ledger deduction):
-- 1. Redis INCR/DEL succeeds -> reservation gone
-- 2. Worker crashes before MySQL UPDATE -> payment succeeded, ledger NOT deducted -> OVERSELL!

-- FAILURE ORDER B (MySQL ledger deduction first, then Redis cleanup):
-- 1. MySQL UPDATE ledger = ledger - 1 commits
-- 2. Network timeout before Redis cleanup -> unit deducted AND still held -> UNDERSELL!

-- CO-LOCATED MYSQL ACID CLAIM (single commit boundary):
BEGIN;
  DELETE FROM reserved_quantities
   WHERE shop_id = ? AND checkout_id = ? AND inventory_item_id = ? AND location_id = ?;
  -- Verify expected row count before committing deduction
  UPDATE inventory_ledger
     SET available = available - ?
   WHERE shop_id = ? AND inventory_item_id = ? AND location_id = ?;
COMMIT;
```

- **Resultado:** Colocalizar o estado de reserva e o ledger de estoque transforma ambas as janelas de falha em uma fronteira atômica de commit ou rollback, aplicando nativamente as restrições por localização.

### Como Aplicar Passo a Passo

1. Audite todo fluxo em que uma retenção efêmera (Redis, Memcached, lock em memória) precisa virar escrita permanente em um ledger relacional.
2. Mapeie os dois modos de falha por ordem de queda (retenção limpa antes do commit no ledger vs. ledger commitado antes de limpar a retenção) e quantifique o custo de negócio.
3. Verifique se restrições multidimensionais (como estoque multi-localização) já estão modeladas no banco relacional.
4. Avalie primitivas transacionais modernas do seu banco SQL primário antes de manter um cluster de coordenação separado.

- **Onde usar:** Reservas de estoque, bloqueio de assentos/ingressos, travas de saldo pendente em carteiras e consumo de cotas onde a exatidão contra um ledger relacional é crítica para o negócio.
- **Quando evitar:** Rate limiting best-effort, caches efêmeros de interface ou locks consultivos onde divergência ocasional após queda é aceitável e não altera um ledger financeiro ou de estoque.
- **Verificação:** Injete um kill de processo entre a liberação da reserva e a atualização do ledger em teste de caos em staging; confirme zero overselling e zero retenções vazadas após recuperação.

### Trade-Offs

- **Colocalizar reservas no MySQL vs. manter Redis + jobs de reconciliação?** A colocalização entrega Claims ACID reais, suporte multi-localização e um cluster a menos para operar, mas transfere a carga de alta concorrência para o banco OLTP primário compartilhado, exigindo engenharia cuidadosa de conexões e locks.
- **Priorizar zero overselling vs. latência ultrabaixa sob contenção extrema?** Aceitar consistência eventual frouxa reduz trivialmente a latência p50, mas a Shopify prioriza explicitamente correção (sem overselling nem reservas perdidas) porque qualquer erro se multiplica rápido a US$ 5,1M/min.

### Erros Comuns e Anti-Padrões

- Atualizar uma única linha de `quantity` por SKU no MySQL com `SELECT ... FOR UPDATE` sob concorrência de flash sale, gerando filas catastróficas de espera por lock.
- Assumir que `DECR`/`INCR` no Redis garante correção ponta a ponta do estoque quando o ledger autoritativo continua em um banco SQL separado.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (data-ownership-distributed-transactions): Confirma o Cap. 9 de SAHP: dividir invariantes transacionais fortemente acoplados entre bancos heterogêneos elimina a atomicidade ACID e impõe fluxos compensatórios frágeis.
- **[updates] arch-hard-parts** (pulling-apart-operational-data): Ilustra o movimento inverso de consolidação de dados: trazer dados efêmeros de reserva de volta ao banco do ledger quando primitivas SQL modernas viabilizam a colocalização.

---

## 2. Uma Linha por Unidade com MySQL 8 SKIP LOCKED e Pool Limitado de 1.000 Linhas

- **Seção original:** The solution: SKIP LOCKED (Core idea: one row per unit, bounded by design)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-mysql-replaced-redis-inventory#bounded-skip-locked-unit-pool

> **Em linguagem simples:** Em vez de disputar uma única linha por produto, a Shopify representa cada unidade vendável como uma linha própria para que checkouts concorrentes pulem linhas travadas e peguem unidades livres na hora — limitando o pool ativo a 1.000 linhas por item/localização e serializando a reposição inline para evitar inchaço da tabela e thundering herd.

### Teoria Completa e Raciocínio

Tentativas anteriores de levar reservas para o MySQL falharam porque uma única linha por item com coluna `quantity` serializava todos os checkouts concorrentes no mesmo row lock. Inspirada na abordagem da 37signals para distribuição de carga apoiada em banco de dados, a Shopify inverteu o modelo usando o `SKIP LOCKED` do MySQL 8: uma linha por unidade vendável em vez de uma linha por item. Um item com 10 unidades tem 10 linhas; reservar 3 unidades seleciona e move 3 linhas disponíveis em uma única transação ACID. Se outro checkout já travou algumas linhas, o `SKIP LOCKED` instrui o InnoDB a pulá-las imediatamente e retornar outras linhas livres — eliminando filas no mesmo lock enquanto mantém reservas e ledger no mesmo banco.

Porém, manter uma linha por unidade para todo o estoque quebraria em escala: um item com 50.000 unidades em 10 localizações geraria 500.000 linhas, deixando a varredura de reserva lenta. A Shopify resolveu isso criando um pool limitado por design, com teto de 1.000 linhas disponíveis por combinação de item/localização. As reservas consomem linhas desse pool compacto enquanto um processo de reposição o reabastece a partir do ledger de estoque. O limite de 1.000 foi dimensionado com base nas taxas de pico observadas por item/localização durante flash sales: grande o suficiente para absorver rajadas sem secar enquanto a reposição acompanha a carga sustentada, e pequeno o bastante para manter a tabela enxuta e o scan de `SKIP LOCKED` veloz.

Ainda assim, durante uma flash sale extrema, o pool de um item muito quente pode esvaziar temporariamente. Em vez de retornar erro falso de esgotado, o próprio fluxo de reserva dispara a reposição inline. Para evitar um efeito manada (thundering herd) em que dezenas de transações concorrentes disputam a inserção de novas linhas, um lock garante que apenas uma transação faça a reposição por vez; as demais reservas concorrentes do mesmo item aguardam essa reposição terminar e seguem com o pool cheio. O comprador nunca vê o item como indisponível se houver estoque real — aceitando latência adicional naquele instante específico em troca de correção absoluta.

### Princípio e Regra

- **Distribua a Contenção Entre Linhas e Limite o Conjunto de Trabalho:** Substitua contadores quentes de linha única por linhas individuais consumidas via `SKIP LOCKED`, limite o pool ativo à folga de pico e serialize o reabastecimento inline com um único lock de reposição. *(A decomposição em linhas remove a serialização da exclusão mútua, o teto evita inchaço de B-tree e scans lentos, e a reposição inline serializada preserva correção sem tempestades de inserts concorrentes.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Inspirada na abordagem da 37signals para distribuição de carga em banco de dados, a Shopify reconstruiu reservas com MySQL 8 `SKIP LOCKED` usando uma linha por unidade vendável (ex.: 10 unidades = 10 linhas; reservar 3 unidades seleciona e move 3 linhas em uma transação).
- Uma linha por unidade sem limite falha em escala: um item com 50.000 unidades em 10 localizações geraria 500.000 linhas, tornando lento o scan de reserva.
- A Shopify mantém um pool limitado com teto de 1.000 linhas por combinação item/localização, dimensionado pelas taxas de pico observadas em flash sales, reabastecido por um processo de reposição a partir do ledger.
- Se uma flash sale extrema esvaziar o pool, o caminho de reserva dispara reposição inline protegida por um lock para que apenas uma transação reabasteça por vez enquanto reservas concorrentes aguardam (evitando thundering herd) — somando latência naquela reserva, mas preservando correção para nunca recusar um comprador com estoque real.

**O que inferimos para engenharia:**
- Como o `SKIP LOCKED` pula linhas travadas sem bloquear, alta concorrência exige tamanho do pool N >> checkouts_concorrentes * qtd_media_por_checkout; caso contrário transações percorrem prefixos travados e disparam reposição inline cedo demais.
- Reservas expiradas (checkouts abandonados após a janela de vários minutos) também precisam ser devolvidas ao ledger ou pool para que retenções abandonadas não vazem estoque permanentemente.

*O bloco SQL original de reserva foi omitido no snapshot markdown local; o SQL/pseudocódigo abaixo é uma criação original ilustrando o fluxo documentado pela Shopify de pool limitado com SKIP LOCKED e reposição inline serializada.*

### Exemplo Prático (Exemplo Criado para Ensino): Fluxo de Reserva em Pool Limitado de 1.000 Linhas e Reposição Inline Serializada

- **Cenário:** Um SKU em flash sale tem 20.000 unidades no ledger em um depósito, um pool limitado a 1.000 linhas de unidade e 80 compradores solicitando 2 unidades cada simultaneamente.
- **Implementação:** Selecione a quantidade desejada com `FOR UPDATE SKIP LOCKED`; se vierem menos linhas que o pedido e o ledger ainda tiver estoque disponível, adquira um lock único de reposição por item/localização para reabastecer até 1.000 linhas antes de tentar novamente.

```text
-- Step 1: Try consuming `qty` unlocked unit rows from bounded pool (max 1,000 rows)
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN;
  SELECT id
    FROM reservation_units
   WHERE shop_id = :shop_id
     AND inventory_item_id = :item_id
     AND inventory_group_id = :group_id
   LIMIT :qty
     FOR UPDATE SKIP LOCKED;

  -- If found_rows == :qty:
  --   1) DELETE those exact unit rows from reservation_units
  --   2) INSERT reservation record into reserved_quantities
  --   3) COMMIT

  -- Step 2 (Pool Exhausted on Flash Sale): Inline Serialized Replenishment
  -- Acquire per-(shop, item, group) replenishment lock so ONLY ONE tx refills:
  --   * Other concurrent reserves wait briefly on this lock (no thundering herd)
  --   * Lock holder checks ledger remaining stock, inserts min(remaining, 1000 - current_pool) rows
  --   * Releases lock; waiting reserves retry Step 1 against full 1,000-row pool
COMMIT;
```

- **Resultado:** Compradores concorrentes pegam linhas livres distintas em paralelo sem esperar em um contador único por SKU, o tamanho da tabela permanece limitado mesmo com 50.000 unidades em estoque e o esgotamento em flash sale se recupera sem tempestade de inserts.

### Como Aplicar Passo a Passo

1. Modele estoques reserváveis sob alta contenção como linhas individuais de unidade em uma tabela de pool dedicada, escopada por tenant, item e localização/grupo de atendimento.
2. Meça a taxa de consumo de pico observada por item/localização em flash sales para escolher o teto do pool (ex.: 1.000 linhas) equilibrando folga de pico e scans compactos.
3. Execute reposição assíncrona em segundo plano a partir do ledger de estoque sempre que o pool cair abaixo da marca de reabastecimento.
4. Implemente fallback de reposição inline protegido por um lock único por item para que picos extremos troquem um pouco de latência por zero respostas falsas de esgotado sem thundering herd.

- **Onde usar:** Alocação de recursos fungíveis sob alta contenção em SQL (unidades de estoque, lotes de ingressos, cupons, tokens de pool) onde atualizações em linha única serializam sob picos.
- **Quando evitar:** SKUs de baixa contenção ou quantidades fracionárias contínuas (ex.: peso/volume em gramas ou litros) onde linhas discretas de unidade inteira não representam bem o domínio.
- **Verificação:** Faça teste de carga em um único item quente com 50.000 unidades no ledger sob compradores concorrentes; confirme que o pool nunca excede 1.000 linhas por item/localização, ocorre zero overselling e o esgotamento aciona exatamente um repositor por vez.

### Trade-Offs

- **Pool limitado de 1.000 linhas vs. materializar todas as 50.000+ unidades como linhas?** Materializar todas as unidades dispensa reposição mas explode a tabela (500.000 linhas para um único SKU de 50k x 10 locais) e degrada scans; o teto de 1.000 linhas mantém scans rápidos ao custo de operar reposição assíncrona + inline.
- **Reposição inline com lock vs. falhar rápido quando o pool esvazia?** Falhar rápido mantém a latência de cauda plana, mas causa underselling falso em flash sales extremas; a reposição inline serializada adiciona latência só durante o esgotamento momentâneo garantindo que nenhum comprador com estoque real seja barrado.

### Erros Comuns e Anti-Padrões

- Materializar linhas de unidade sem limite para SKUs volumosos (ex.: 50.000 unidades x 10 localizações), transformando scans de `SKIP LOCKED` em lentidão de partição inteira.
- Disparar reposição inline sem lock a partir de todo checkout que encontrar o pool vazio, causando efeito manada de transações de inserção duplicadas.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (concurrency): Confirma o Cap. 6 de PRAG sobre quebrar gargalos de concorrência redesenhando a granularidade do estado compartilhado (muitas linhas independentes em vez de um contador único).
- **[confirms] philosophy-design** (designing-for-performance): Aplica o princípio de Ousterhout de projetar o caminho crítico de forma limpa para o caso comum enquanto limita o crescimento de pior caso da tabela.

---

## 3. Quatro Decisões Técnicas no InnoDB: PK Composta, READ COMMITTED, Ordem de Locks e UNION ALL

- **Seção original:** Key technical decisions (1. Composite primary key, 2. READ COMMITTED, 3. Consistent lock ordering, 4. Batching with UNION ALL)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-mysql-replaced-redis-inventory#innodb-locking-isolation-and-batching

> **Em linguagem simples:** Fazer o SKIP LOCKED sobreviver ao pico de produção exigiu ajustar quatro mecânicas de baixo nível do InnoDB: incluir as colunas de filtro em uma PK composta clusterizada para cortar os row locks pela metade, usar READ COMMITTED para evitar que gap/supremum locks em tabela vazia travassem a reposição, padronizar a ordem de locks entre tabelas e agrupar carrinhos multi-item com UNION ALL.

### Teoria Completa e Raciocínio

Decisão 1 — Chave primária composta para reduzir os locks pela metade: o primeiro protótipo da Shopify usava um `id` auto-increment como chave primária. Inspecionando o comportamento real de locks com `SHOW ENGINE INNODB STATUS`, o time viu dois row locks por reserva em vez de um: o InnoDB travava tanto o índice secundário usado na cláusula `WHERE` quanto o índice clusterizado (chave primária). Trocar para a chave primária composta `(shop_id, inventory_item_id, inventory_group_id, id)` colocou as colunas de filtro diretamente na chave primária, reduzindo para um único lock por linha — ganho crucial em altas taxas de reserva por segundo.

Decisão 2 — `READ COMMITTED` para evitar gap locks (incluindo supremum): ao rodar `SELECT ... FOR UPDATE SKIP LOCKED` em uma tabela vazia que precisava de reposição, surgiram gap locks — incluindo no pseudo-registro `supremum` — sob o isolamento padrão `REPEATABLE READ` do MySQL. Esses locks bloqueavam a inserção de novas linhas pela transação de reposição e podiam causar deadlocks. Apoiada no guia de locking do InnoDB de Jahfer Husain, a Shopify mudou o isolamento dessas transações para `READ COMMITTED`, no qual o InnoDB não adquire gap locks da mesma forma, liberando a reposição. Foi o primeiro uso de nível de isolamento não padrão naquela base de código, exigindo pequeno suporte no framework para definir isolamento por transação.

Decisão 3 — Ordem consistente de locks para zerar deadlocks: ocorreram deadlocks quando `reserve` e `claim` tocavam duas tabelas em ordens conflitantes. Antes, `reserve` fazia `INSERT` em `reserved_quantities` e depois `DELETE` em `reservation_units`, enquanto `claim` fazia `DELETE` em `reserved_quantities`, permitindo ciclos de espera entre transações concorrentes. A correção padronizou a ordem: `reserve` sempre faz `DELETE` primeiro em `reservation_units` e só depois `INSERT` em `reserved_quantities`, enquanto `claim` toca apenas `reserved_quantities`. Com a mesma direção de aquisição de locks, nenhum caminho segura um lock que o outro aguarda.

Decisão 4 — Batching de múltiplos itens com `UNION ALL`: como cada ida e volta (round trip) ao banco tem custo, carrinhos com vários itens passaram a agrupar as consultas de reserva em uma única query com `UNION ALL`, buscando todas as unidades necessárias em um só round trip — reduzindo viagens de rede e melhorando a latência sob carga.

### Princípio e Regra

- **Verifique a Mecânica de Locks do InnoDB Diretamente na Saída Real da Engine:** Projete tabelas MySQL de alta vazão inspecionando os locks reais do InnoDB (`SHOW ENGINE INNODB STATUS`) para alinhar PKs clusterizadas aos filtros, usar `READ COMMITTED` contra gap locks em tabelas vazias, impor uma única ordem global de locks entre tabelas e agrupar leituras multi-item via `UNION ALL`. *(Amplificação de locks no InnoDB (secundário + clusterizado), gap locks de supremum sob REPEATABLE READ e ordens invertidas entre tabelas são invisíveis no ORM, mas dominam a vazão e os deadlocks sob carga de pico.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A PK auto-increment fazia o InnoDB adquirir dois row locks por reserva (índice secundário do WHERE + índice clusterizado da PK), observado via `SHOW ENGINE INNODB STATUS`; mudar para a PK composta `(shop_id, inventory_item_id, inventory_group_id, id)` reduziu para um lock por linha.
- `SELECT ... FOR UPDATE SKIP LOCKED` em tabela vazia precisando de reposição gerava gap locks incluindo no pseudo-registro 'supremum' sob o padrão `REPEATABLE READ`, bloqueando inserts da reposição e gerando risco de deadlocks.
- Trocar essas transações para `READ COMMITTED` eliminou o bloqueio por gap lock (citando o guia de locking do InnoDB de Jahfer Husain); foi o primeiro isolamento não padrão na base de código e exigiu pequeno suporte no framework por transação.
- Ocorreram deadlocks quando reserve fazia `INSERT` em `reserved_quantities` e depois `DELETE` em `reservation_units` enquanto claim fazia `DELETE` em `reserved_quantities`; corrigido fazendo reserve sempre dar `DELETE` em `reservation_units` primeiro e depois `INSERT` em `reserved_quantities` (claim só toca `reserved_quantities`).
- Carrinhos com múltiplos itens agrupam consultas de reserva usando `UNION ALL` para buscar todas as unidades necessárias em um único round trip.

**O que inferimos para engenharia:**
- Ao agrupar múltiplos ramos `SELECT ... FOR UPDATE SKIP LOCKED` em um `UNION ALL`, ordenar os itens do carrinho deterministicamente (ex.: por `(inventory_item_id, inventory_group_id)`) também evita inversão de lock entre itens quando dois carrinhos disputam os mesmos SKUs.
- Como chaves primárias clusterizadas no InnoDB ordenam fisicamente as linhas em disco, começar por `(shop_id, inventory_item_id, inventory_group_id, id)` melhora tanto a contagem de locks quanto a localidade de página B-tree para o pool de 1.000 linhas de cada item.

*O trecho SQL original do UNION ALL foi omitido no snapshot markdown local; o schema e o SQL em lote abaixo são criações originais combinando fielmente as colunas exatas da PK composta, o isolamento READ COMMITTED, a ordem canônica de locks e o batching com UNION ALL documentados pela Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Schema de PK Composta + READ COMMITTED + Ordem Canônica de Locks + Lote UNION ALL

- **Cenário:** Um carrinho de checkout contém dois SKUs (2 unidades do item 101 e 1 unidade do item 205) para a loja 42 no grupo de atendimento 7.
- **Implementação:** Defina `reservation_units` com a PK composta clusterizada, abra transação em `READ COMMITTED`, busque os dois SKUs em um único round trip com `UNION ALL` e sempre execute `DELETE` em `reservation_units` antes de `INSERT` em `reserved_quantities`.

```text
CREATE TABLE reservation_units (
  shop_id BIGINT NOT NULL,
  inventory_item_id BIGINT NOT NULL,
  inventory_group_id BIGINT NOT NULL,
  id BIGINT NOT NULL,
  PRIMARY KEY (shop_id, inventory_item_id, inventory_group_id, id)
) ENGINE=InnoDB;

SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN;
  -- Single round trip for multi-line-item cart (1 clustered lock per row, no gap/supremum locks):
  (SELECT shop_id, inventory_item_id, inventory_group_id, id
     FROM reservation_units
    WHERE shop_id = 42 AND inventory_item_id = 101 AND inventory_group_id = 7
    LIMIT 2 FOR UPDATE SKIP LOCKED)
  UNION ALL
  (SELECT shop_id, inventory_item_id, inventory_group_id, id
     FROM reservation_units
    WHERE shop_id = 42 AND inventory_item_id = 205 AND inventory_group_id = 7
    LIMIT 1 FOR UPDATE SKIP LOCKED);

  -- Canonical lock order: ALWAYS (1) DELETE reservation_units -> (2) INSERT reserved_quantities
  DELETE FROM reservation_units
   WHERE (shop_id, inventory_item_id, inventory_group_id, id) IN (...);
  INSERT INTO reserved_quantities (shop_id, checkout_id, inventory_item_id, inventory_group_id, qty)
  VALUES (42, 9001, 101, 7, 2), (42, 9001, 205, 7, 1);
COMMIT;
```

- **Resultado:** A contagem cai de 2 para 1 lock por linha, inserts de reposição em tabela vazia não travam em gap locks de supremum, deadlocks entre reserve e claim desaparecem e carrinhos multi-item pagam um único round trip.

### Como Aplicar Passo a Passo

1. Execute um teste mínimo de concorrência em dois terminais e inspecione `SHOW ENGINE INNODB STATUS` (e `performance_schema.data_locks`) para contar exatamente quantos locks são adquiridos por linha.
2. Coloque as colunas de filtro `WHERE` de alta frequência no prefixo da chave primária composta clusterizada para que consultas com lock atinjam direto o índice clusterizado.
3. Teste `SELECT ... FOR UPDATE SKIP LOCKED` especificamente em tabela vazia enquanto roda `INSERT`s concorrentes; mude o isolamento da transação para `READ COMMITTED` se surgirem gap/supremum locks.
4. Documente uma ordem canônica de acesso às tabelas para todas as transações que as compartilham (ex.: sempre `reservation_units` antes de `reserved_quantities`) e agrupe buscas multi-item com `UNION ALL`.

- **Onde usar:** Qualquer fila, pool ou tabela de reservas de alta concorrência em MySQL/InnoDB usando `FOR UPDATE SKIP LOCKED` junto com inserts concorrentes em segundo plano e transições entre múltiplas tabelas.
- **Quando evitar:** Transações que realmente dependem de snapshots consistentes de `REPEATABLE READ` entre múltiplas leituras do mesmo intervalo na mesma transação — mantenha `READ COMMITTED` escopado por transação em vez de mudar o banco inteiro sem análise.
- **Verificação:** Confirme no `SHOW ENGINE INNODB STATUS` que cada reserva segura exatamente 1 record lock no índice clusterizado por unidade, zero gap/supremum locks surgem com pool vazio e testes de estresse reserve+claim geram zero deadlocks.

### Trade-Offs

- **PK composta clusterizada `(shop_id, item_id, group_id, id)` vs. PK substituta `id` auto-increment?** PKs compostas alargam eventuais índices secundários (pois o InnoDB anexa a PK a cada índice secundário) e exigem atenção à localidade de inserção, mas em uma tabela enxuta de pool sem índices secundários extras cortam os row locks pela metade.
- **`READ COMMITTED` por transação vs. mudança global de isolamento ou permanecer em `REPEATABLE READ`?** Ficar em `REPEATABLE READ` causa deadlocks na reposição de pool vazio por supremum locks, enquanto uma troca global arrisca mudanças sutis no código legado; adicionar pequeno suporte por transação no framework isola a mudança com segurança.

### Erros Comuns e Anti-Padrões

- Manter a PK padrão auto-increment `id` do ORM em uma tabela de fila/pool InnoDB sob alta contenção sem verificar se o filtro `WHERE` trava tanto o índice secundário quanto o clusterizado.
- Testar `SKIP LOCKED` apenas em tabelas previamente populadas, deixando o gap lock de `supremum` em tabela vazia oculto até uma flash sale drenar o pool.

### Conexões no Cérebro

- **[confirms] philosophy-design** (define-errors-out-of-existence): Padronizar a ordem de locks entre reserve/claim e eliminar gap locks em tabela vazia define classes inteiras de deadlocks fora de existência em vez de depender de loops de retry.
- **[confirms] pragmatic-programmer** (concurrency): Reforça a ordem canônica de aquisição de locks como prevenção fundamental contra deadlocks de espera circular em sistemas concorrentes.

---

## 4. O Gargalo Oculto: Atribuição de Retenção de Conexão no ProxySQL, Limpeza do Checkout e Concorrência do InnoDB

- **Seção original:** The real bottleneck: connections, not CPU (Following the symptoms, What we found)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-mysql-replaced-redis-inventory#connection-attribution-and-pool-bottleneck

> **Em linguagem simples:** Após semanas otimizando queries e locks, a produção ainda batia em um teto de vazão mesmo com CPU baixa e latência P90 boa. Marcar instruções SQL na aplicação e agregar o tempo de retenção de conexão no ProxySQL revelou o verdadeiro culpado: código adjacente do checkout drenando o pool finito de conexões e um limite antigo de concorrência de threads do InnoDB.

### Teoria Completa e Raciocínio

Em produção, a Shopify encarou um paradoxo frustrante: a vazão estagnava bem abaixo da meta mesmo com latência P90 das reservas aceitável, CPU do banco longe do limite e queries já otimizadas. Tentativas iniciais perseguiram hipóteses plausíveis — agrupar reservas de múltiplos checkouts em uma única query `SKIP LOCKED` para usar menos conexões (ajudou em testes de carga, mas adicionou complexidade) e mover parte das leituras para réplicas — mas a conta continuava não fechando.

Testes de carga revelaram três pistas claras: filas de threads no MySQL, picos de CPU quando o trabalho enfileirado executava e esgotamento de conexões para os backends MySQL na camada do ProxySQL. Crucialmente, saber que o pool esgotou não diz quem está segurando as conexões. A Shopify resolveu essa lacuna com um padrão direto de atribuição em duas camadas: na aplicação, toda instrução SQL recebeu um comentário identificando o processo de negócio (como `/* conn_tag:checkout_completion */`); no ProxySQL, um rastreamento lia essa tag e media quanto tempo cada chamador retinha uma conexão. Agregar o tempo total de retenção por processo de negócio mostrou não quais queries isoladas eram lentas, mas quais fluxos seguravam conexões ao longo de transações longas.

O diagnóstico mudou tudo. Reservas não eram o único consumidor pesado: outras partes do fluxo de checkout seguravam conexões por tempo demais — nunca otimizadas antes porque não haviam sido as primeiras a bater no limite. Como conexões são finitas e alta vazão exige muitas transações curtas por segundo, as reservas foram apenas 'a gota d'água' em um pool já quase esgotado. A limpeza do caminho de checkout removeu 50% das leituras e 33% das transações no banco primário. Olhar métricas de conexão e CPU lado a lado também expôs um segundo gargalo oculto: a concorrência de threads do InnoDB fora configurada de forma conservadora anos antes e nunca reavaliada. Aumentar essa concorrência onde havia folga, somado à limpeza do checkout, removeu o teto — em flash sales de alto volume, a CPU do writer ficou abaixo de 50% e a do reader abaixo de 16%, com folga de sobra.

### Princípio e Regra

- **Meça a Atribuição de Tempo de Retenção de Conexão Antes de Otimizar Mais Queries:** Quando um banco bate no teto de vazão com CPU baixa e latência P90 saudável, instrumente comentários SQL por processo de negócio e agregue o tempo de retenção de conexão no proxy para revelar transações longas e limites antigos de concorrência. *(Logs de queries lentas ignoram queries rápidas dentro de transações longas ou trabalho fora do banco com conexão aberta; segundos totais de conexão por chamador revelam diretamente o que esgota um pool finito.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A produção bateu em um teto de vazão bem abaixo da meta com latência de reserva (ex.: P90) aceitável, CPU sem saturação e queries já otimizadas.
- Tentaram agrupar reservas de múltiplos checkouts em uma única query `SKIP LOCKED` (ajudou nos testes de carga, mas aumentou a complexidade) e mover parte das leituras para réplicas.
- Sintomas nos testes de carga: threads enfileirando no MySQL, picos de CPU quando o trabalho enfileirado rodava e esgotamento de conexões de backend na camada ProxySQL.
- Padrão de atribuição: anotar cada SQL na aplicação com `/* conn_tag:checkout_completion */` e ler/rastrear no ProxySQL quanto tempo cada chamador segura uma conexão, gerando tempo total de retenção por processo de negócio.
- A limpeza do caminho de checkout removeu 50% das leituras e 33% das transações no banco primário; revisar a concorrência de threads do InnoDB configurada de forma conservadora anos antes destravou o resto; em flash sales de alto volume, a CPU do writer ficou abaixo de 50% e a do reader abaixo de 16%.

**O que inferimos para engenharia:**
- A atribuição de retenção por chamador aplica diretamente a Lei de Little (`Conexões Ativas = Taxa de Chegada x Tempo Médio de Retenção`): cortar o tempo de retenção ou o número de transações de chamadores vizinhos multiplica a capacidade do pool para todos os serviços co-residentes.
- Padronizar tags em comentários (no estilo SQLCommenter) torna a atribuição portável entre ProxySQL, PgBouncer ou middleware de ORM sem mexer em schema nem em planos de execução.

*O blueprint de tagueamento na aplicação e diagnóstico de atribuição no ProxySQL abaixo é uma criação original implementando o padrão `/* conn_tag:... */` e agregação de retenção no proxy descrito pela Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Blueprint de Anotação `conn_tag` na Aplicação + Quebra de Retenção no ProxySQL

- **Cenário:** Um primário MySQL compartilhado satura o pool de conexões backend do ProxySQL com 45% de CPU durante testes de carga de flash sale enquanto o slow-query log parece limpo.
- **Implementação:** Injete um prefixo estruturado `/* conn_tag:<processo_de_negocio> */` em cada SQL no middleware do adaptador de banco, leia a tag no ProxySQL no início/fim da transação para somar milissegundos de retenção por chamador e ranqueie os maiores consumidores.

```text
# 1. Application DB Middleware (tag every statement with business process)
def execute_with_tag(sql, process_name)
  tagged_sql = "/* conn_tag:#{process_name} */ #{sql}"
  connection.exec_query(tagged_sql)
end

# Example emitted SQL:
# /* conn_tag:checkout_completion */ SELECT id FROM reservation_units ... FOR UPDATE SKIP LOCKED;
# /* conn_tag:checkout_pricing_tax */ SELECT * FROM tax_rules WHERE shop_id = ?;

# 2. ProxySQL Telemetry Output (Total Connection Hold Time by Caller over 60s window)
# conn_tag                      | tx_count | avg_hold_ms | total_conn_sec | share
# ------------------------------+----------+-------------+----------------+------
# checkout_pricing_tax          |   42,000 |       18.5  |        777.0s  | 46.2%  <-- primary culprit!
# checkout_order_audit          |   28,000 |       14.2  |        397.6s  | 23.6%
# checkout_inventory_reserve    |   60,000 |        4.1  |        246.0s  | 14.6%  <-- already fast!
# checkout_cart_sync            |   31,000 |        8.4  |        260.4s  | 15.5%

# 3. Also audit legacy MySQL concurrency caps side by side with CPU headroom:
# SHOW VARIABLES LIKE 'innodb_thread_concurrency';
```

- **Resultado:** Em vez de adicionar complexidade arriscada de batching entre checkouts a um fluxo de reserva já rápido, o time ataca os maiores retentores de conexão fora das reservas e limites antigos de concorrência — cortando drasticamente leituras e transações no primário.

### Como Aplicar Passo a Passo

1. Adicione middleware leve na camada de banco da aplicação para anexar `/* conn_tag:<processo_de_negocio> */` a toda instrução SQL.
2. Instrumente o proxy de conexões (ProxySQL ou equivalente) para ler `conn_tag` e medir a duração total de retenção da conexão (abertura ao commit), não apenas o tempo de execução da query.
3. Ranqueie os chamadores por segundos totais de conexão consumidos em testes de carga; elimine leituras desnecessárias no primário, transações redundantes e chamadas externas dentro de transações nos maiores ofensores.
4. Plote a fila de conexões do ProxySQL lado a lado com a CPU do MySQL e audite parâmetros antigos da engine como `innodb_thread_concurrency` para garantir que tetos obsoletos não estejam estrangulando a folga de hardware.

- **Onde usar:** Qualquer banco OLTP compartilhado de alta vazão apresentando filas, esgotamento do pool de conexões ou estagnação de vazão enquanto a utilização de CPU permanece bem abaixo da saturação.
- **Quando evitar:** Nunca coloque IDs de cardinalidade ilimitada (como `user_id` ou `request_uuid`) dentro de `conn_tag` — isso explode a cardinalidade das métricas no proxy e quebra o agrupamento de digests de query.
- **Verificação:** Confirme que 100% do SQL do caminho de pico carrega um `conn_tag` de processo de negócio com cardinalidade limitada, valide queda nas leituras/transações no primário após a limpeza e verifique zero esgotamento de conexões no ProxySQL com boa folga de CPU.

### Trade-Offs

- **Instrumentar retenção por chamador vs. fazer batching de requisições entre checkouts?** Agrupar múltiplos checkouts em uma única query `SKIP LOCKED` reduz conexões localmente com alta complexidade arquitetural; atribuir retenção em todo o caminho do checkout resolve a causa raiz do pool enquanto simplifica o sistema.
- **Aumentar `innodb_thread_concurrency` vs. manter limites históricos conservadores?** Limites conservadores protegem hardware antigo contra thrashing, mas em servidores modernos com CPU <50% criam filas artificiais; elevá-los gradualmente sob telemetria de testes de carga libera com segurança a capacidade ociosa de CPU.

### Erros Comuns e Anti-Padrões

- Olhar apenas para logs de queries lentas e latência P90 das reservas ignorando o tempo de retenção de conexão em transações longas de código adjacente.
- Adicionar contornos complexos de batching entre requisições sobre um pool saturado antes de medir quais chamadores realmente estão segurando as conexões.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Confirma a disciplina central de performance de Ousterhout: meça o gargalo completo ponta a ponta antes de otimizar — semanas otimizando locks e queries não tocaram o gargalo real do encanamento.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Mostra por que governança arquitetural exige telemetria por chamador (retenção de conexão por processo de negócio) em vez de médias agregadas de cluster.

---

## 5. Cutover em Shadow Mode Sem Migração, Protótipos Mínimos e o Princípio de Bons Vizinhos

- **Seção original:** The cutover & What we learned (1. Revisit old decisions, 2. Start small and observe)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-mysql-replaced-redis-inventory#shadow-cutover-and-safe-neighbors

> **Em linguagem simples:** A Shopify saiu do Redis sem virada brusca nem migração de reservas em voo usando escrita dupla em shadow mode, mantendo um kill switch de volta ao Redis e avançando pod a pod — consolidando duas lições duradouras: revisar premissas de 5 anos de engine/configuração com protótipos mínimos e projetar features em bancos compartilhados como bons vizinhos.

### Teoria Completa e Raciocínio

Em vez de arriscar uma virada brusca do Redis para o MySQL, a Shopify executou um cutover em fases sem migração de estado em voo usando 'shadow mode'. Na primeira fase, toda reserva era gravada em escrita dupla no Redis e no MySQL enquanto o Redis continuava como fonte de verdade. Isso permitiu comparar ambos os sistemas lado a lado sob tráfego real de produção — validando correção de negócio e performance — e eliminou a necessidade de migrar reservas em andamento, já que o Redis seguia honrando retenções ativas enquanto o MySQL construía organicamente seu próprio estado.

Com correção e vazão comprovadas em shadow mode, a Shopify virou a fonte de verdade para o MySQL mantendo a escrita dupla ativa junto com um kill switch imediato. Como o Redis continuava recebendo todas as gravações de reserva, ele mantinha uma visão completa das reservas ativas a todo momento, permitindo reversão instantânea em caso de anomalia. O rollout avançou gradualmente pod a pod, começando pelos pods de baixo tráfego até chegar aos lojistas de maior volume.

Ao refletir sobre o projeto, Emilie Noel destaca duas lições centrais. Primeiro, revise decisões antigas: restrições válidas cinco anos atrás — como o MySQL não aguentar exclusão mútua de alta vazão — mudam quando engines ganham recursos como `SKIP LOCKED`, assim como configurações antigas de 'regra de bolso' (como limites de threads) ficam defasadas diante de novas cargas e hardwares. Segundo, comece pequeno e observe: um protótipo mínimo com um pequeno script Ruby e MySQL — sem framework completo como Rails — somado à observação de locks em tempo real em um segundo terminal ensinou muito mais do que teoria ou sistemas grandes e opacos.

Por fim, o projeto consolida três princípios estratégicos para times de infraestrutura: (1) antes de adotar Redis, Kafka ou uma camada customizada de coordenação para exclusão mútua de alta vazão, verifique se seu banco relacional atual já resolve; (2) quando os números não fecham (CPU baixa com filas altas), instrumente o caminho completo porque 'a resposta muitas vezes está no encanamento, não no motor'; e (3) em um banco compartilhado, a barra real não é apenas deixar sua feature rápida, mas torná-la uma boa vizinha — como reservas dividem o banco com atualizações de carrinho, processamento de pagamentos e criação de pedidos, saturar conexões ou segurar locks demais coloca todos os outros fluxos em risco.

### Princípio e Regra

- **Migre via Shadow Mode com Escrita Dupla e Otimize para Convivência de Bons Vizinhos:** Valide substituições de armazenamento com estado em shadow mode com escrita dupla, kill switch ativo de reversão e avanço pod a pod, verificando que o novo workload nunca degrada a saúde do banco para os fluxos vizinhos. *(Retenções curtas expiram naturalmente durante a escrita dupla em shadow mode sem migrações arriscadas de estado, e avaliar a saúde dos co-residentes impede que uma feature localmente rápida desestabilize a plataforma compartilhada.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O shadow mode gravava cada reserva em escrita dupla no Redis e no MySQL com o Redis como fonte de verdade, permitindo validação lado a lado em tráfego real sem precisar migrar reservas em voo.
- Após virar a fonte de verdade para o MySQL, a escrita dupla continuou ativa com um kill switch para que o Redis mantivesse visão completa para rollback imediato; o rollout avançou pod a pod dos pods de baixo tráfego até os lojistas de maior volume.
- Lição 1 (Revisar decisões antigas): o que não era possível há cinco anos (MySQL para essa carga) pode ser hoje com `SKIP LOCKED`; reavalie regras de bolso como limites de threads conforme carga e hardware evoluem.
- Lição 2 (Começar pequeno e observar): um script Ruby mínimo + MySQL (sem Rails) observando locks em um segundo terminal ensinou mais que teoria e frameworks opacos.
- Conclusões estratégicas: o banco atual pode dispensar Redis, Kafka ou coordenação customizada para exclusão mútua; 'a resposta costuma estar no encanamento, não no motor'; reservas precisam ser 'boas vizinhas' dividindo o banco com atualizações de carrinho, processamento de pagamentos e criação de pedidos.

**O que inferimos para engenharia:**
- O shadow mode sem migração funciona tão bem aqui justamente porque reservas têm vida curta (vários minutos); após rodar escrita dupla por mais tempo que o TTL máximo de reserva, o novo banco atinge paridade naturalmente sem script de backfill.
- Manter o script mínimo sem framework versionado no repositório como harness de teste de locks preserva memória institucional para futuras atualizações do MySQL que alterem detalhes internos do InnoDB.

*A máquina de estados de cutover em 4 estágios e o checklist de protótipo mínimo abaixo são criações originais codificando as fases de cutover e o loop de observação em dois terminais documentados pela Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Playbook de Cutover em 4 Estágios com Shadow Mode Sem Migração (Estado de Vida Curta)

- **Cenário:** Substituir um cluster ativo de reservas/leases em Redis por uma tabela MySQL em pods particionados de produção sem derrubar checkouts em andamento.
- **Implementação:** Avance cada pod por quatro barreiras explícitas: Shadow Dual-Write (aguardar > TTL máximo de retenção para o estado convergir organicamente), Verificação de Paridade, Virada do Primário com Kill Switch Ativo (escrita dupla mantida) e Desativação do Redis.

```text
STAGE 1 — SHADOW DUAL-WRITE (Source of Truth: Redis)
  Write: Redis + MySQL | Read/Enforce: Redis | Wait >= 2x max_reservation_ttl
  Gate : Zero in-flight migration needed; diff outcomes & P90/pool metrics on live traffic.

STAGE 2 — PRIMARY FLIP WITH KILL SWITCH (Source of Truth: MySQL)
  Write: MySQL + Redis (dual-write ON) | Read/Enforce: MySQL
  Rollout: Pod-by-pod (low-traffic pods -> mid-tier -> highest-volume flash-sale merchants)
  Kill Switch: Instant flag revert back to Redis (Redis has full active state at all times).

STAGE 3 — CO-TENANT 'SAFE NEIGHBOR' SOAK
  Verify: Primary writer CPU <50%, reader CPU <16%, zero ProxySQL connection exhaustion,
          zero latency regression on co-tenants (cart updates, payments, order creation).

STAGE 4 — DECOMMISSION LEGACY STORE
  Turn off Redis dual-writes only after peak-event soak passes -> retire Redis cluster.
```

- **Resultado:** Elimina scripts arriscados de migração de estado em voo, garante rollback instantâneo durante todo o rollout pod a pod e valida a saúde dos fluxos vizinhos antes de desligar o cluster antigo.

### Como Aplicar Passo a Passo

1. Antes de escrever código no framework de produção, construa um script mínimo (ex.: pequeno script Ruby/Python + MySQL puro) e observe os locks ao vivo em um segundo terminal para expor a mecânica da engine cedo.
2. Projete o cutover de retenções curtas em torno de shadow mode com escrita dupla para que retenções antigas expirem naturalmente no sistema legado enquanto o novo aquece sem script de migração.
3. Mantenha a escrita dupla para o sistema legado após virar a fonte de verdade para que um único kill switch via feature flag restaure o serviço imediatamente.
4. Faça rollout pod a pod dos shards de menor tráfego até os maiores clientes, condicionando cada avanço à saúde dos vizinhos (carrinho, pagamentos, pedidos) além das métricas da própria feature.

- **Onde usar:** Substituição de infraestrutura com estado (Redis, filas, stores de coordenação) em plataformas ativas de alta receita onde indisponibilidade, perda de retenções ou degradação de fluxos vizinhos são inaceitáveis.
- **Quando evitar:** Estado permanente ou de longa duração (registros históricos de anos) onde escrita dupla em shadow mode sozinha não converge sem um backfill histórico explícito.
- **Verificação:** Acione o kill switch em staging e em um pod canário de baixo tráfego para confirmar retorno imediato ao Redis sem perder reservas, e valide que os SLAs de latência dos fluxos vizinhos permaneçam estáveis entre promoções de pods.

### Trade-Offs

- **Manter escrita dupla ativa após virar a fonte de verdade vs. desligar escritas no legado na hora?** Manter a escrita dupla temporariamente soma um pequeno custo de escrita e complexidade, mas preserva uma visão completa e quente no Redis para que o kill switch reverta o tráfego instantaneamente sem perda de dados.
- **Protótipo mínimo em script puro vs. prototipar direto no monólito completo de produção (Rails)?** Prototipar no framework completo esconde isolamento SQL, contagem de locks e comportamento de conexão atrás do ORM; um script mínimo isolado oferece ciclo de feedback curto e transparente que expõe detalhes do InnoDB em minutos.

### Erros Comuns e Anti-Padrões

- Confiar em conhecimento tribal de cinco anos atrás ('MySQL não aguenta reservas de alta vazão') ou configurações legadas sem rodar um benchmark mínimo moderno.
- Avaliar uma nova feature em banco compartilhado apenas pela própria latência P90 ignorando a pressão no pool de conexões imposta a fluxos vizinhos como carrinho, pagamentos e criação de pedidos.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (architecture-decisions): Confirma a orientação de FSA2 de que ADRs e escolhas de infraestrutura têm prazo de validade e devem ser revisitadas quando engines, cargas ou hardwares evoluem.
- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Confirma a disciplina de Protótipos e Tracer Bullets de PRAG: um pequeno protótipo Ruby+MySQL sem Rails validou rapidamente as premissas de lock antes de comprometer código no framework.

---

## Diagramas e Modelos Visuais

### Figure 1 (Hero Visual + Bounded Pool Architecture) — Pool Limitado de 1.000 Unidades com SKIP LOCKED, PK Composta e Reposição Serializada

- **O que mostra:** A ilustração principal mostra um cilindro de banco conectado a slots discretos de unidade onde quatro linhas travadas são puladas enquanto slots vizinhos permanecem livres; o esquema estende isso para o fluxo completo da Shopify em MySQL 8 (pool limitado de 1.000 linhas, PK composta, READ COMMITTED, ordem canônica de locks e reposição inline com lock único).
- **Como ler:** Leia de cima para baixo: checkouts concorrentes consultam `reservation_units` em `READ COMMITTED` via `SKIP LOCKED`, pulando slots travados `[L]` e pegando slots livres `[ ]` com 1 lock de PK clusterizada por linha, deletando antes de inserir em `reserved_quantities`. Se uma flash sale esvaziar os 1.000 slots, um único repositor com lock reabastece a partir do `inventory_ledger` enquanto os pares aguardam sem efeito manada.
- **Insight central:** Decompor um contador quente de SKU em até 1.000 linhas traváveis individualmente elimina a contenção de linha mantendo reserve e claim no mesmo banco ACID.

```text
  +--------------------+    SELECT ... LIMIT N FOR UPDATE SKIP LOCKED
  | Concurrent Buyers  |    (READ COMMITTED + UNION ALL for multi-item carts)
  +---------+----------+    PK: (shop_id, inventory_item_id, inventory_group_id, id)
            |
            v   [1 clustered-index lock/row; skips locked rows immediately]
  +---------+--------------------------------------------------------------+
  | MySQL: reservation_units  (Bounded Pool <= 1,000 rows / item-location) |
  |   [ ]  [L]  [L]  [L]  [L]  [ ]  [ ]  ... up to 1,000 unit slots        |
  |    ^    ^----skipped----^   ^--claimed without waiting                 |
  +----+------------------------------------+------------------------------+
       | (1) ALWAYS DELETE units first      ^ (Pool empty in flash sale?)
       v                                    | Single-replenisher LOCK
  +----+-------------------------------+    | refills <=1,000 rows from:
  | (2) INSERT into reserved_quantities|  +--------------------------------+
  |     (Claim: DELETE + deduct ledger)|<-| MySQL: inventory_ledger (ACID) |
  +------------------------------------+  +--------------------------------+
```

### Figure 2 (Architecture Schematic — Connection Visibility & Shadow Cutover) — Atribuição de Retenção `conn_tag` no ProxySQL e Fluxo de Cutover em Shadow Mode

- **O que mostra:** A parte superior mostra como comentários SQL `/* conn_tag:<processo> */` passam pelo ProxySQL para expor o tempo total de retenção de conexão por chamador do checkout (revelando gargalos fora das reservas); a parte inferior mostra o cutover em shadow mode com escrita dupla do Redis para o MySQL com kill switch imediato.
- **Como ler:** Acompanhe cada processo do checkout marcando suas queries até o ProxySQL, onde o tempo de retenção é agregado por chamador (guiando a limpeza de -50% leituras / -33% transações no primário) junto à CPU e `innodb_thread_concurrency`. Abaixo, acompanhe o cutover de Shadow Dual-Write (Redis = verdade) para MySQL = verdade com kill switch ativo pod a pod.
- **Insight central:** A atribuição de retenção de conexão por chamador transforma esgotamento opaco de pool em um ranking acionável, viabilizando <50% de CPU no writer e <16% no reader em flash sales.

```text
  [Checkout Flows: Cart | Payments | Orders | Reservations]
         |  Attach SQL comment: /* conn_tag:<business_process> */
         v
  +----------------------------------------------------------------+
  | ProxySQL Layer: Parse conn_tag -> Sum Connection Hold Time     |
  |  * Exposed adjacent checkout callers draining shared pool      |
  |  * Cleanup: -50% primary reads, -33% primary transactions      |
  +------------------------------+---------------------------------+
                                 |  (+ raised legacy InnoDB thread concurrency)
                                 v
  +----------------------------------------------------------------+
  | MySQL Primary & Replicas  (Flash sales: Writer <50%, Reader <16%)|
  +----------------------------------------------------------------+

  ZERO-MIGRATION CUTOVER (Pod by Pod: Low-Traffic -> Top Merchants)
  Phase 1 Shadow Mode : Dual-Write [Redis + MySQL] | Truth = Redis
  Phase 2 Primary Flip: Dual-Write [MySQL + Redis] | Truth = MySQL
                        └─> Instant Kill Switch back to Redis anytime
```

## Comparação de Arquiteturas de Reserva de Estoque: Redis vs. MySQL Ingênuo vs. SKIP LOCKED Limitado da Shopify

| Dimensão | Redis Legado (DECR/INCR) | MySQL Ingênuo (1 Linha Qty ou Unidades Sem Limite) | MySQL 8 SKIP LOCKED Limitado (Shopify) |
| --- | --- | --- | --- |
| Atomicidade com o Ledger | Nenhuma: Claim cruza MySQL + Redis -> oversell ou undersell em falha parcial | ACID possível, mas colapsa sob contenção de lock ou inchaço de tabela | Transação ACID completa entre reserve, claim e ledger de estoque |
| Concorrência e Comportamento de Locks | Concorrência rápida via DECR/INCR em chave única | 1 linha qty serializa checkouts; PK auto-inc usa 2 locks/linha; REPEATABLE READ gera gap locks de supremum | SKIP LOCKED pula linhas travadas; PK composta = 1 lock/linha; READ COMMITTED remove gap locks; ordem canônica evita deadlocks |
| Escala e Suporte Multi-Localização | Sem suporte multi-localização; exige cluster separado para operar | 50.000 unidades x 10 locais = 500.000 linhas -> scans lentos | Multi-localização nativa; pool limitado a 1.000 linhas/item-local + reposição inline com lock único |
| Risco Dominante em Produção | Oversell/undersell por split-brain e operação de cluster extra | Filas de row lock, deadlocks e scans sem limite | Esgotamento do pool de conexões compartilhado (resolvido via atribuição conn_tag no ProxySQL + limpeza do checkout + ajuste de concorrência InnoDB) |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] arch-hard-parts#data-ownership-distributed-transactions** (2026-05-12): Confirma o Cap. 9 de SAHP com evidência real da Black Friday 2025/2026 (US$ 5,1M/min): separar reservas curtas de estoque (Redis) do ledger de estoque (MySQL) criava janelas inevitáveis de Claim não atômico causando overselling ou underselling, eliminadas ao unificar ambos em um único banco ACID.
- **[UPDATES] arch-hard-parts#pulling-apart-operational-data** (2026-05-12): Atualiza o cálculo de decomposição de dados operacionais: workloads historicamente separados em bancos especializados como Redis para fugir da contenção relacional agora podem ser reconsolidados no MySQL 8 via pools limitados com `SKIP LOCKED`, PKs compostas clusterizadas e `READ COMMITTED` — mudando o trade-off de consistência de dados para higiene do pool compartilhado de conexões.
- **[CONFIRMS] fundamentos-arq#architecture-decisions** (2026-05-12): Confirma que decisões arquiteturais e configurações de 'regra de bolso' (como evitar MySQL para exclusão mútua de alta vazão ou manter limites antigos conservadores de `innodb_thread_concurrency`) envelhecem em horizontes de cinco anos e devem ser revalidadas frente a engines modernas e ao tráfego atual.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-05-12): Confirma a regra de medir antes de otimizar de Ousterhout em sistemas distribuídos em produção: semanas otimizando SQL e locks das reservas não atingiram o teto real de vazão até a atribuição de retenção `conn_tag` no ProxySQL revelar transações adjacentes do checkout drenando o pool compartilhado.
