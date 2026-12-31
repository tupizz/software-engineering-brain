# ART-29 · A mistura de tráfego importa

> Por que testes de carga sintéticos deixam escapar incidentes graves quando o skew de chaves empurra a vazão de locks e caches por ordens de grandeza em direções opostas — e como arquiteturas de modo único e sem espera em locks como o Aurora DSQL reduzem a sensibilidade à carga.

- **Autor / Organização:** Marc Brooker · Marc Brooker
- **Publicado em:** 2026-11-18
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://brooker.co.za/blog/2026/11/18/workload-mix.html
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/marc-brooker-traffic-mix-matters
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 8/10 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times de engenharia rodam rotineiramente testes de carga em laboratório que passam com folga, mas deixam escapar falhas latentes em produção (como destacado no relatório preliminar da queda do M365) porque o mix de tráfego sintético, a distribuição de SKUs e o enviesamento (skew) de chaves não refletem a carga real de produção.
- **Público-alvo:** Engenheiros de performance, SREs, arquitetos de bancos de dados e sistemas distribuídos e engenheiros de backend que projetam testes de carga, benchmarks, modelos de capacidade ou arquiteturas de transações e armazenamento.
- **Argumento central:** A performance de sistemas computacionais é extremamente sensível ao mix de carga — a vazão pode variar por múltiplas ordens de grandeza em AMBAS as direções a partir de fatores sutis como o skew Zipf de chaves, derrubando sistemas limitados por locks via saturação do limite global de concorrência enquanto acelera drasticamente sistemas apoiados em cache LRU. Por isso, testes de carga precisam espelhar o mix e o skew de produção, e arquiteturas resilientes devem reduzir a sensibilidade à carga usando controle de concorrência otimista (OCC) e um único modo de custo/latência.
- **Progressão:** Brooker abre com uma citação marcante do relatório preliminar da queda do M365 atribuindo a falha de detecção ao mix de tráfego e SKUs de laboratório, demonstra a sensibilidade oposta ao skew Zipf com dois modelos mentais de banco relacional com 16 threads (uma tabela de locks FIFO onde o skew derruba a vazão vs. um cache LRU em memória sobre armazenamento mais lento onde o skew eleva a vazão em escala logarítmica), sintetiza por que benchmarks erram nos dois sentidos e fecha com uma prescrição arquitetural em favor de OCC e armazenamento de modo único, exemplificada pelo Aurora DSQL.

### Como Explicar para Humanos

Explique como um cabo de guerra dentro de todo banco de dados: imagine 16 caixas (worker threads). Se um item exige a chave do gerente (tabela de locks), mandar 80% dos clientes para essa única chave quente trava a fila e deixa o resto da loja ocioso. Agora imagine que os caixas guardam os itens populares embaixo do balcão (cache LRU) e vão ao depósito buscar os raros: mandar 80% dos clientes para os mesmos itens quentes deixa a loja ordens de grandeza mais rápida. Como exatamente o mesmo skew de carga destrói um mecanismo e turbina o outro, um teste de carga com o mix errado não gera só ruído — ele pode mentir por ordens de grandeza em qualquer direção.

### Como Operacionalizar em LLMs

Aplique este modelo ao auditar testes de carga, interpretar benchmarks de banco de dados ou avaliar arquiteturas de armazenamento/concorrência: nunca assuma que chaves uniformes (Zipf=0) são conservadoras ou realistas, pois tráfego uniforme esconde contenção em locks quentes (subutilização por limite global de concorrência), enquanto tráfego muito enviesado favorece artificialmente caches LRU (escondendo abismos de cache miss). Meça o skew de chaves e o mix de SKUs em produção, faça varredura de skew Zipf nos dois sentidos nos testes de carga e prefira armazenamento de modo único de custo/latência e controle de concorrência otimista (OCC, como no Aurora DSQL) ao projetar sistemas que precisam permanecer previsíveis sob mudanças de carga.

## Princípios Centrais

- **O Mix de Tráfego Separa Grandes Testes de Carga de Tempo Perdido:** Um teste de carga cuja distribuição de chaves, proporção de leitura/escrita ou mix de SKUs diverge da produção pode deixar passar gargalos latentes causadores de queda enquanto exibe números saudáveis no laboratório.
- **O Skew de Carga Empurra Locks e Caches em Direções Opostas:** Um skew Zipf maior derruba a vazão sob locking pessimista (filas em chaves quentes paralisando worker threads globais) enquanto eleva a vazão em escala logarítmica sob cache LRU — logo, nenhuma distribuição sintética única é universalmente conservadora.
- **Chaves Quentes Sufocam Pools Globais de Concorrência:** Quando requisições ocupam uma worker thread escassa antes de esperar em uma fila FIFO de lock por chave, a contenção em poucas chaves prende o pool de concorrência e deixa o restante da máquina subutilizado.
- **Minimize a Sensibilidade à Carga com Latência de Modo Único e OCC:** Arquiteturas com um único modo de custo/latência (sem abismo entre cache hit e armazenamento lento) e controle de concorrência otimista (ninguém segurando recursos à espera de locks), como no Aurora DSQL, permanecem muito mais estáveis diante de mudanças no mix de tráfego.

---

## 1. Por que o Mix de Tráfego Define um Teste de Carga — e Como Chaves Quentes Derrubam Tabelas de Locks

- **Seção original:** Traffic mix matters & Lock Table Simulator
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marc-brooker-traffic-mix-matters#lock-contention-and-traffic-mix

> **Em linguagem simples:** Um teste de carga em laboratório com o mix de tráfego e SKUs errados pode deixar escapar uma queda real inteira. Em um modelo de banco baseado em locks com 16 worker threads, até um skew moderado de chaves faz requisições para poucas chaves quentes se empilharem em filas FIFO, prendendo o pool global de threads e deixando o resto da máquina ocioso.

### Teoria Completa e Raciocínio

Marc Brooker ancora seu argumento em uma frase reveladora do relatório preliminar de uma queda do M365: 'Our normal load testing did not detect the latent issue because [of] the traffic mix and SKUs used in our labs' ('Nossos testes normais de carga não detectaram o problema latente devido ao mix de tráfego e aos SKUs usados nos nossos laboratórios'). Embora incidentes em sistemas complexos sempre envolvam muitos fatores, Brooker isola o mix de tráfego como a linha divisória entre um teste de carga excelente e uma completa perda de tempo — porque a performance de sistemas computacionais é extremamente sensível ao mix de carga.

Para tornar essa sensibilidade concreta sem abstrações vagas, Brooker propõe um primeiro modelo mental de banco de dados relacional: uma tabela de locks por chave em que cada transação chega com uma chave, adquire e segura o lock dessa chave durante sua execução e o libera ao terminar. Seu simulador interativo modela isso com uma configuração exata de filas: 16 worker threads representam o limite global de concorrência; cada requisição ocupa uma das 16 threads, aguarda em uma fila FIFO pelo lock de sua chave, mantém o lock por um tempo com distribuição exponencial de média 1 ms e então libera o lock e a thread. As chaves seguem uma distribuição Zipf sobre N chaves, na qual o coeficiente 0 corresponde a uma distribuição perfeitamente uniforme.

À medida que o coeficiente Zipf sobe acima de 0, a vazão do sistema despenca. O mecanismo central não é apenas o fato de uma chave quente ser executada de forma serial, mas a interação composta com o limite global de concorrência: requisições para um pequeno conjunto de chaves muito disputadas ocupam worker threads escassas e ficam bloqueadas nas filas FIFO de lock, impedindo que essas threads atendam outras chaves livres. O resultado é uma forte subutilização dos demais recursos da máquina mesmo havendo trabalho independente disponível — um modo de falha que um benchmark de laboratório uniforme (Zipf = 0) jamais expõe.

### Princípio e Regra

- **Chaves Quentes Transformam Limites Globais de Concorrência em Gargalos:** Sempre teste serviços que usam locks sob skew Zipf realista de chaves e mix real de SKUs de produção — nunca confie apenas em chaves aleatórias uniformes para validar capacidade ou limites de concorrência. *(Sob tráfego uniforme, todas as 16 worker threads ficam ocupadas em chaves disjuntas; sob tráfego enviesado, filas FIFO em chaves quentes consomem os slots de workers e derrubam a vazão total enquanto deixam outros recursos da máquina ociosos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Cita o relatório preliminar da queda do M365 da semana anterior: 'Our normal load testing did not detect the latent issue because [of] the traffic mix and SKUs used in our labs.'
- Afirma que o mix de tráfego faz a diferença entre um ótimo teste de carga e uma completa perda de tempo, e que a performance de sistemas computacionais é extremamente sensível ao mix de carga.
- Modelo 1 (simulador de tabela de locks): modelo mental de banco relacional onde cada transação adquire um lock durante a execução; parâmetro Keys (N); 16 worker threads; cada requisição pega uma thread, espera em fila FIFO pelo lock de sua chave, segura o lock por tempo exponencial (média 1 ms) e libera o lock e a thread; chaves sorteadas de uma distribuição Zipf sobre N chaves (coeficiente 0 = uniforme).
- Observa que distribuições mais enviesadas reduzem a vazão porque um pequeno número de chaves fica altamente disputado, levando à subutilização do restante dos recursos da máquina em função do limite global de concorrência.

**O que inferimos para engenharia:**
- Qualquer pool fixo de conexões, pool de workers de banco ou servidor thread-per-request sofre o mesmo sufocamento (head-of-line starvation) sempre que locks são adquiridos dentro do pool limitado sem controle de admissão ou isolamento por chave.
- O mix de SKUs importa pela mesma razão estrutural do skew de chaves: diferentes planos/SKUs frequentemente alteram limites de concorrência, granularidade de locks, densidade de tenants e concentração em partições quentes.

*O script Python simulador de contenção de locks com Zipf abaixo é uma implementação didática original reproduzindo fielmente os parâmetros exatos descritos na legenda da tabela de locks de Marc Brooker (16 workers, lock FIFO por chave, Exp(média=1ms), Zipf sobre N chaves).*

### Exemplo Prático (Exemplo Criado para Ensino): Varredura de Contenção em Tabela de Locks com Zipf (Reproduzindo o Modelo de 16 Workers)

- **Cenário:** O teste de carga de laboratório do seu time roda com IDs de usuário uniformes e reporta quase 100% de utilização dos workers, mas a produção sofre quedas súbitas de vazão sempre que um tenant popular ou SKU específico recebe rajadas de escrita.
- **Implementação:** Parametrize seu gerador de carga com um amostrador Zipf de chaves variando o coeficiente de 0,0 (uniforme) até 1,4 sobre o mesmo espaço de N chaves e limite fixo de concorrência (16 workers), medindo tanto a vazão quanto a fração de capacidade desperdiçada pelas filas FIFO por chave.

```text
import math, random, heapq

def zipf_weights(n: int, s: float) -> list[float]:
    w = [1.0 / ((k + 1) ** s) for k in range(n)]
    total = sum(w)
    return [x / total for x in w]

def simulate_lock_table(n_keys=1000, zipf_s=0.0, workers=16, mean_ms=1.0, ops=20000):
    # Discrete-event approximation: 16 worker slots, per-key FIFO lock queue
    probs = zipf_weights(n_keys, zipf_s)
    keys = random.choices(range(n_keys), weights=probs, k=ops)
    key_free_at = [0.0] * n_keys
    worker_free = [0.0] * workers
    heapq.heapify(worker_free)
    total_hold = 0.0
    for key in keys:
        t_worker = heapq.heappop(worker_free)
        t_start = max(t_worker, key_free_at[key])  # waits in FIFO queue for key lock
        hold = random.expovariate(1.0 / mean_ms)
        t_done = t_start + hold
        key_free_at[key] = t_done
        total_hold += hold
        heapq.heappush(worker_free, t_done)
    makespan_ms = max(worker_free)
    throughput_ops_s = (ops / makespan_ms) * 1000.0
    effective_util = total_hold / (makespan_ms * workers)
    return throughput_ops_s, effective_util
```

- **Resultado:** Varrer `zipf_s` a partir de `0,0` expõe imediatamente o limiar exato de skew onde a espera em filas FIFO por chaves quentes prende os 16 workers, derrubando a utilização efetiva e a vazão muito antes de a CPU saturar.

### Como Aplicar Passo a Passo

1. Extraia distribuições reais de frequência de chaves (ex.: fatia do top-1% e top-0,1% de chaves quentes) e proporções de SKUs/operações da telemetria de produção antes de criar um teste de carga.
2. Substitua geradores de IDs puramente uniformes por geradores Zipf parametrizados (ou replay empírico) cobrindo tanto o skew típico de produção quanto o skew de pico em incidentes.
3. Instrumente estados de espera no pool de workers/conexões separadamente do tempo de execução ativa para enxergar imediatamente a subutilização causada por locks.
4. Execute endpoints com locks em uma varredura de níveis de skew (de Zipf = 0 até a concentração máxima de chaves quentes) e registre os limiares de queda de vazão.

- **Onde usar:** Testes de carga e planejamento de capacidade para bancos relacionais, serviços de estoque/ledger, gerenciadores de locks distribuídos, control planes multi-tenant e qualquer serviço com pool limitado de threads.
- **Quando evitar:** Pipelines de computação puramente sem estado e sem locks, sem chaves mutáveis compartilhadas, onde a identidade da chave não afeta o caminho de execução nem o enfileiramento concorrente.
- **Verificação:** Verifique se o relatório do teste de carga registra explicitamente a distribuição de skew de chaves (ex.: expoente Zipf ou fatia das top-K chaves), a divisão de SKUs e a utilização ativa vs. bloqueada em lock dos workers.

### Trade-Offs

- **Reproduzir tráfego capturado de produção vs. gerador sintético Zipf parametrizado?** O replay de produção captura correlações ocultas de SKUs e rajadas reais com fidelidade, mas traz desafios de privacidade/PII e só testa o mix de ontem; varreduras Zipf parametrizadas são fáceis de automatizar no CI e permitem estressar mudanças futuras de skew além do baseline atual.
- **Aumentar o limite global de worker threads vs. impor limites por chave / descarte de carga?** Aumentar o número global de threads adia brevemente o sufocamento de chaves frias, mas eleva o overhead de memória/troca de contexto e aprofunda filas nas chaves quentes; limites de admissão por chave protegem chaves sem contenção sem inflar a concorrência global.

### Erros Comuns e Anti-Padrões

- Rodar testes de carga em laboratório com chaves puramente uniformes (`Zipf = 0`) e declarar um banco cheio de locks como 'testado para 10× o tráfego'.
- Medir apenas utilização de CPU durante um teste de carga e assumir que CPU baixa significa folga abundante, quando as worker threads globais estão na verdade travadas atrás de poucas chaves quentes em lock.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (concurrency): Confirma os alertas de concorrência de PRAG: estado mutável compartilhado protegido por locks acopla threads independentes por meio do pool global, transformando contenção localizada em chaves quentes em subutilização global.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma a tese de governança de FSA2: fitness functions de performance só protegem características arquiteturais reais quando a carga do benchmark espelha o mix de tráfego e os SKUs de produção.

---

## 2. A Curva Oposta: Como o Cache LRU Faz o Skew Alterar a Vazão em Ordens de Grandeza nos Dois Sentidos

- **Seção original:** In-Memory Cache Simulator & Bidirectional Throughput Sensitivity
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marc-brooker-traffic-mix-matters#cache-amplification-and-bidirectional-skew

> **Em linguagem simples:** Em um banco no estilo Postgres com cache LRU em memória à frente de um armazenamento mais lento, um skew maior de chaves faz exatamente o oposto da contenção de locks: a vazão dispara por ordens de grandeza em escala logarítmica porque as chaves quentes ficam na RAM. Como sistemas reais combinam locks e caches, errar o skew da carga faz o benchmark mentir drasticamente em qualquer direção.

### Teoria Completa e Raciocínio

Para demonstrar por que testes de carga não podem simplesmente rotular 'alto skew = pessimista' ou 'uniforme = pessimista', Brooker contrasta a tabela de locks com um segundo modelo mental igualmente comum de um banco relacional em máquina única como o Postgres: um cache local rápido em memória contendo parte dos dados acessados, apoiado por um armazenamento mais lento contendo o restante dos dados.

Seu segundo simulador interativo reutiliza exatamente as mesmas 16 worker threads e a mesma distribuição Zipf sobre N chaves (com coeficiente 0 = uniforme), adicionando dois controles de cache: tamanho do cache (em % de chaves) e vantagem de velocidade do cache (quantas × mais rápido o cache é em relação ao armazenamento). Cada requisição ocupa uma das 16 threads e lê sua chave: um cache hit no LRU é atendido rapidamente, enquanto um miss vai ao armazenamento (tempo com distribuição exponencial de média 1 ms) e insere a chave no cache LRU. De forma crucial, Brooker chama atenção explícita para a escala logarítmica no eixo de vazão.

A curva resultante aponta exatamente na direção oposta à da tabela de locks: ao longo de uma ampla faixa, quanto mais enviesada a distribuição de chaves, muito maior a performance, porque as chaves quentes se concentram dentro do cache LRU finito e evitam o armazenamento de 1 ms. Essa sensibilidade bidirecional é o insight mais agudo do artigo: a vazão pode variar por múltiplas ordens de grandeza em AMBAS as direções por algo tão sutil quanto o skew de chaves. Um teste uniforme faz um banco com cache parecer artificialmente lento em leitura (escondendo contenção de locks), enquanto um teste excessivamente enviesado faz o sistema parecer artificialmente rápido (mascarando abismos de cache miss quando o tráfego fica mais espalhado). Embora especialmente marcante em sistemas no formato de bancos relacionais, Brooker destaca que isso vale para sistemas de todos os tipos.

### Princípio e Regra

- **Nenhum Skew Sintético Único É Universalmente Conservador:** Faça benchmark de todo sistema com estado usando uma matriz multiponto de carga — incluindo baixo skew (estresse de cache miss), skew espelhado da produção e alto skew (estresse de locks/chaves quentes) — porque subsistemas opostos falham em extremos opostos do espectro Zipf. *(Tráfego uniforme estressa caches enquanto favorece locks; tráfego enviesado estressa locks enquanto favorece caches. Testar apenas um ponto cria pontos cegos de múltiplas ordens de grandeza.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Modelo mental 2: um banco de dados relacional (ao menos um de sistema único como o Postgres) composto por um cache local rápido em memória com parte dos dados acessados, apoiado por um armazenamento mais lento com o restante.
- Controles do simulador interativo de cache: Keys (N), Cache size (% of keys), Cache is × faster than storage, Simulate.
- Mecânica do simulador: usa as mesmas 16 worker threads lendo chaves; um hit é atendido por um cache LRU; um miss vai ao armazenamento (distribuição exponencial, média 1 ms) e adiciona a chave ao cache; chaves sorteadas de uma distribuição Zipf sobre N chaves (coeficiente 0 = uniforme); destaca explicitamente a escala logarítmica no eixo de vazão.
- Conclui 'This curve goes the other way!' ('Esta curva vai para o outro lado!'): maior skew melhora a performance em uma ampla faixa, fazendo a vazão variar por múltiplas ordens de grandeza nas duas direções por algo tão sutil quanto o skew de chaves — especialmente em sistemas no estilo de bancos relacionais, mas aplicável a sistemas de todos os tipos.

**O que inferimos para engenharia:**
- Benchmarks de fornecedores (e PoCs internos) frequentemente exploram essa assimetria de forma intencional ou acidental — reportando QPS de leitura impressionante com um working set pequeno que cabe 100% em RAM, mas colapsando quando a produção traz acessos mais dispersos ou escrita com contenção de locks.
- Em sistemas que combinam cache LRU e locks por chave, a curva de vazão vs. skew Zipf frequentemente se torna não monotônica (em forma de U invertido): ruim em Zipf=0 por cache misses, com pico em skew intermediário e novo colapso em skew alto por contenção de locks.

*A matriz multiponto de testes de mix de carga abaixo é um blueprint original ilustrando como eliminar pontos cegos bidirecionais de skew em testes de carga de staging/CI.*

### Exemplo Prático (Exemplo Criado para Ensino): Matriz de Teste de Carga em 3 Regimes de Skew (Abismo de Cache vs. Mix Real vs. Contenção Quente)

- **Cenário:** Você está validando uma nova release de um serviço apoiado em PostgreSQL antes de um pico de tráfego. Uma única execução de benchmark não consegue validar simultaneamente a capacidade de disco sob cache frio e a resiliência de locks de escrita em chaves quentes.
- **Implementação:** Defina três perfis obrigatórios na configuração do seu harness de carga, mantendo explícitos o tamanho do dataset (N chaves), a razão working-set/RAM e o mix de SKUs nos três regimes.

```text
load_test_matrix:
  dataset_keys_N: 10_000_000
  cache_ram_fraction: 0.05          # 5% of keyspace fits in in-memory LRU cache
  profiles:
    - name: regime_A_cache_miss_cliff
      zipf_s: 0.0                   # Uniform keys -> exposes slow-storage miss ceiling
      read_write_mix: 90/10
      sku_mix: production_baseline
      gate: p99_latency_ms < 40 and storage_iops_headroom > 30%

    - name: regime_B_production_mirror
      zipf_s: 0.85                  # Fitted from last 14d production key histogram
      read_write_mix: 75/25
      sku_mix: production_baseline
      gate: throughput >= 2.0x_peak and error_rate < 0.01%

    - name: regime_C_hot_key_lock_storm
      zipf_s: 1.25                  # Adversarial hot-key skew -> exposes FIFO lock starvation
      read_write_mix: 50/50
      sku_mix: high_tier_burst_skus
      gate: worker_lock_wait_pct < 25% and cold_key_p99_ms < 50
```

- **Resultado:** O Regime A captura abismos bimodais de cache miss, o Regime B valida a economia real de produção e o Regime C expõe o sufocamento de workers por chaves quentes — eliminando a falsa confiança de qualquer mix sintético isolado.

### Como Aplicar Passo a Passo

1. Meça tanto a taxa de acerto de cache (cache hit ratio) quanto a latência de espera em lock em produção para saber qual regime domina seu serviço hoje.
2. Garanta que o tamanho do dataset em staging (`N` chaves) preserve a proporção real de produção entre working set e tamanho do cache em memória — nunca faça benchmark de um cache de 10 GB contra um banco de testes de 2 GB.
3. Execute ao menos três regimes de skew (uniforme/plano, Zipf ajustado à produção e Zipf adversarial com chaves quentes) em grandes releases e mudanças de infraestrutura/SKUs.
4. Plote a vazão em escala logarítmica ao varrer sistemas com cache para que saltos e quedas de múltiplas ordens de grandeza fiquem visualmente claros.

- **Onde usar:** Dimensionamento de bancos de dados, camadas de cache (Redis/Memcached/shared_buffers do Postgres), benchmarks de CDN/edge cache e avaliações de performance de fornecedores.
- **Quando evitar:** Microbenchmarks explicitamente limitados a medir custo bruto de CPU ou latência pura em memória onde armazenamento secundário e cache são excluídos de propósito.
- **Verificação:** Confirme que seu teste de carga acusa degradação quando você reduz pela metade a razão cache/chaves (abismo de miss) ou concentra 50% das escritas nas top-10 chaves (tempestade de locks), provando que o harness detecta os dois sentidos.

### Trade-Offs

- **Contar com um grande cache LRU em memória para o QPS de pico vs. dimensionar o armazenamento para tráfego com cache frio?** Um armazenamento enxuto atrás de um grande cache LRU reduz custo em regime estável enviesado, mas cria um abismo bimodal frágil onde uma queda súbita no skew, limpeza de cache ou failover derruba a vazão por ordens de grandeza.
- **Pré-aquecer caches antes do benchmark vs. incluir fases de partida fria e mudança de skew?** Pré-aquecer mede o melhor caso em regime estável, mas esconde o tempo de recuperação e o congestionamento metaestável após reinícios ou mudanças de tráfego; testar tanto o regime aquecido quanto transições frias revela a resiliência operacional real.

### Erros Comuns e Anti-Padrões

- Confiar em um benchmark interno ou de fornecedor cujo espaço inteiro de chaves cabe folgado na RAM quando o working set de produção excede o tamanho do cache.
- Assumir que, só porque 'nosso teste de carga passou em 5× o QPS de pico', o sistema está seguro contra uma mudança na distribuição de chaves ou no mix de SKUs.

### Conexões no Cérebro

- **[updates] philosophy-design** (designing-for-performance): Estende os princípios de design para performance de Ousterhout de caminhos críticos em código para distribuições macro de carga, mostrando como razões de velocidade cache vs. disco criam sensibilidade de ordens de grandeza ao skew de chaves.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Confirma a análise de risco arquitetural de FSA2: perfis bimodais de cache hit vs. armazenamento lento são riscos arquiteturais ocultos que só emergem quando o mix de tráfego muda.

---

## 3. Projetando Sistemas Menos Sensíveis à Carga: OCC, Latência de Modo Único e Aurora DSQL

- **Seção original:** Aside: Optimistic Concurrency Control, Single-Mode Latency & Aurora DSQL
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marc-brooker-traffic-mix-matters#workload-insensitive-architectures-occ-dsql

> **Em linguagem simples:** Em vez de apenas torcer para que os testes de carga prevejam todo mix futuro de tráfego, Marc Brooker defende projetar arquiteturas intrinsecamente menos sensíveis ao skew de carga: eliminar abismos bimodais de cache rápido/disco lento com uma única camada rápida de armazenamento e usar controle de concorrência otimista (OCC) para que nenhuma transação segure recursos escassos esperando locks — a filosofia de design por trás do Aurora DSQL.

### Teoria Completa e Raciocínio

Após provar com que facilidade o skew de chaves inverte a vazão de um sistema por ordens de grandeza em direções opostas, Brooker encerra com um aparte arquitetural enraizado em sua experiência construindo bancos de dados e bancos serverless na AWS: testar o mix de carga é necessário, mas uma alavanca de engenharia ainda mais profunda é construir sistemas estruturalmente menos sensíveis ao mix de carga desde a origem.

Ele identifica dois princípios arquiteturais complementares que neutralizam diretamente as duas curvas de falha das Seções 1 e 2. Primeiro, para neutralizar a queda da tabela de locks em que chaves quentes prendem slots globais de concorrência (worker threads), Brooker favorece o controle de concorrência otimista (OCC): transações executam sem reter locks sobre recursos compartilhados e validam conflitos no commit, de modo que 'ninguém fica segurando recursos esperando por locks'. Segundo, para neutralizar o abismo bimodal de cache hit vs. armazenamento lento no qual uma mudança no skew derruba a vazão por ordens de grandeza, ele favorece arquiteturas com um único modo de custo/latência em vez de uma fenda frágil entre caminho rápido e caminho lento.

Brooker cita o Amazon Aurora DSQL como uma materialização concreta desse pensamento: no Aurora DSQL, todas as leituras vão para uma única camada rápida de armazenamento (eliminando a bimodalidade abrupta entre cache hit e disco frio) e ninguém segura recursos esperando em locks (eliminando o sufocamento do pool global de concorrência por filas FIFO em chaves quentes). Embora o OCC ainda incorra em conflitos/retries quando escritas realmente colidem na mesma chave, ele desacopla esses conflitos de prender worker threads compartilhadas necessárias para todas as outras chaves livres — e um caminho de leitura de modo único mantém latência e vazão previsíveis mesmo quando o working set cresce ou o tráfego fica menos concentrado.

### Princípio e Regra

- **Achate a Sensibilidade com Caminhos de Modo Único e Concorrência Sem Retenção de Locks:** Quando performance previsível sob mixes de carga imprevisíveis for um objetivo arquitetural prioritário, evite dependências bimodais de cache rápido/armazenamento lento e retenção pessimista de locks; prefira camadas de armazenamento de modo único de custo/latência e controle de concorrência otimista (OCC). *(Remover camadas bimodais de latência impede abismos de cache miss quando o skew cai, e evitar retenção de locks impede que contenção em chaves quentes sufoque a concorrência global de workers quando o skew sobe.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Contexto do autor: Marc Brooker é engenheiro da AWS em Seattle trabalhando atualmente em IA agêntica (especialmente segurança e políticas), com histórico anterior em EC2, EBS, bancos de dados, serverless e bancos serverless (opiniões próprias).
- Aparte: afirma que essa sensibilidade ao mix de carga é um dos motivos pelos quais gosta de controle de concorrência otimista (OCC) e de arquiteturas com um único modo de custo/latência.
- Cita o Aurora DSQL como reflexo desse pensamento para tornar sistemas menos sensíveis à carga: todas as leituras vão para uma única camada rápida de armazenamento, e ninguém segura recursos esperando por locks.

**O que inferimos para engenharia:**
- O OCC não torna escritas em chaves quentes gratuitas — sob contenção extrema de escrita em uma única chave, aborts por conflito e retries ainda limitam a vazão daquela chave —, mas impede de forma decisiva que escritores bloqueados mantenham worker threads/conexões reféns derrubando tenants ou chaves sem relação.
- Mesmo fora do Aurora DSQL, arquitetos de aplicação podem aplicar o princípio de modo único limitando a razão de latência entre cache e origem (ex.: armazenamento rápido NVMe/SSD em vez de caminhos 100× mais lentos) e substituindo locks pessimistas longos (`SELECT ... FOR UPDATE` mantidos durante chamadas de rede) por atualizações versionadas com compare-and-swap / OCC.

*O blueprint de refatoração arquitetural abaixo é um exemplo original mostrando como migrar um serviço bimodal com locking pessimista para latência de leitura de modo único e OCC versionado.*

### Exemplo Prático (Exemplo Criado para Ensino): Migrando um Endpoint Bimodal com Lock Pessimista para OCC Versionado + Leituras de Modo Único

- **Cenário:** Um serviço multi-tenant de cotas segura locks de linha no PostgreSQL (`SELECT ... FOR UPDATE`) enquanto chama um serviço externo de políticas, e depende de um cache LRU em memória para esconder leituras frias 50× mais lentas. Picos de tráfego ou esgotam conexões do banco em tenants quentes ou disparam tempestades de cache frio em tenants novos.
- **Implementação:** Mova a avaliação de políticas completamente para fora da transação, troque escritas para compare-and-swap otimista usando uma coluna monotônica `version` com retries limitados e jitter, e mova leituras quentes/frias para uma única camada de armazenamento de baixa latência dimensionada para 100% do QPS de pico sem depender de cache.

```text
-- BEFORE (Workload-Sensitive: Pessimistic Lock + Bimodal Cache Cliff)
BEGIN;
SELECT balance FROM quotas WHERE tenant_id = $1 FOR UPDATE; -- holds lock & DB worker!
-- [external RPC / business logic happens while holding lock]
UPDATE quotas SET balance = $2 WHERE tenant_id = $1;
COMMIT;

-- AFTER (Workload-Insensitive: OCC + Single Fast Storage Read)
-- 1) Read from single fast storage layer (no lock held, no cold-cache cliff)
SELECT balance, version FROM quotas WHERE tenant_id = $1;
-- 2) Run external policy check & compute new_balance with ZERO DB locks held
-- 3) Commit optimistically with version guard (bounded jittered retry on 0 rows)
UPDATE quotas
   SET balance = $2, version = version + 1
 WHERE tenant_id = $1 AND version = $3;
```

- **Resultado:** A contenção em tenants quentes causa retries localizados de OCC em vez de travar o pool global de conexões do banco, e rajadas de tenants frios/uniformes mantêm latência de leitura previsível porque as leituras não despencam em um abismo de cache miss de 50×.

### Como Aplicar Passo a Passo

1. Audite transações críticas em busca de locks mantidos durante I/O, RPCs ou dentro de pools limitados de workers (`FOR UPDATE`, mutexes distribuídos) e substitua-os por checagens otimistas de versão (OCC) onde a taxa de conflito permitir.
2. Meça a razão de latência entre cache hit e cache miss do seu sistema; trate razões acima de 10× como risco de abismo bimodal que exige provisionamento em camada rápida de modo único ou orçamento rígido de capacidade para tempestades de cache miss.
3. Ao escolher um banco de dados ou motor de armazenamento para cargas multi-tenant imprevisíveis, avalie a baixa sensibilidade à carga (camada de leitura de modo único, isolamento sem espera em locks como no Aurora DSQL) junto com o QPS bruto de pico.
4. Combine OCC com retries limitados, backoff exponencial com jitter e métricas de conflito por chave para que hotspots extremos de escrita em uma única chave falhem rápido ou coalesçam em vez de gerar tempestades de retry.

- **Onde usar:** Backends SaaS multi-tenant, bancos de dados serverless/distribuídos, cargas com rajadas imprevisíveis e control planes de alta disponibilidade onde o skew de tráfego muda rapidamente.
- **Quando evitar:** Cargas em que toda transação altera intencionalmente um único contador global em altíssima taxa (onde OCC puro gera trabalho desperdiçado/aborts excessivos e exige filas/batching ou contadores particionados), ou sistemas majoritariamente de leitura com orçamento muito restrito nos quais um cache agressivo é a única forma econômica de bater a meta de custo.
- **Verificação:** Verifique se, sob um hotspot de escrita 10× em uma única chave, a latência p99 das demais chaves permanece estável (sem sufocamento do pool global de workers), e se, sob uma mudança súbita de leituras enviesadas para uniformes, a vazão permanece dentro de um envelope previsível de modo único em vez de cair uma ordem de grandeza.

### Trade-Offs

- **Controle de Concorrência Otimista (OCC) vs. Locking Pessimista?** O OCC evita segurar locks e impede que chaves quentes sufoquem pools globais de workers, oferecendo isolamento muito superior para chaves livres; contudo, em chaves de escrita extremamente disputadas, o OCC desperdiça computação em tentativas abortadas e retries, enquanto o locking pessimista serializa sem abortar — ao custo de prender slots de concorrência.
- **Armazenamento em modo único de custo/latência vs. cache em camadas + armazenamento barato lento?** Uma única camada rápida de armazenamento (como o caminho de leitura do Aurora DSQL) elimina abismos de cache miss e simplifica o planejamento de capacidade sob qualquer skew, enquanto o cache em camadas pode ter custo unitário menor em cargas de leitura estáveis e altamente enviesadas — ao preço de extrema fragilidade sempre que o working set cresce ou o cache esfria.

### Erros Comuns e Anti-Padrões

- Segurar locks pessimistas de banco durante chamadas externas de rede ou etapas longas de regra de negócio dentro de um pool fixo de workers.
- Tratar um cache em memória como substituto permanente do planejamento de capacidade do armazenamento, deixando o armazenamento incapaz de sobreviver a uma migração para tráfego uniforme.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (data-ownership-distributed-transactions): Atualiza os trade-offs de transações distribuídas de SAHP com a prática de bancos serverless de 2026 (Aurora DSQL): o OCC evita reter recursos em locks distribuídos enquanto o armazenamento rápido de modo único elimina abismos bimodais de leitura.
- **[confirms] philosophy-design** (designing-for-performance): Confirma o princípio de Ousterhout de que designs simples e limpos (um único caminho de custo/latência em vez de camadas especiais complexas) frequentemente produzem performance mais previsível e menor complexidade operacional.

---

## Diagramas e Modelos Visuais

### Simulators 1 & 2 (Interactive Curve Synthesis) — Sensibilidade Oposta de Vazão ao Skew Zipf de Chaves: Tabela de Locks vs. Cache LRU

- **O que mostra:** Curvas qualitativas de vazão lado a lado para os dois simuladores de 16 workers de Marc Brooker (tempo exponencial de média 1 ms para lock/armazenamento) conforme a distribuição vai de uniforme (Zipf = 0) até altamente enviesada: a vazão da tabela de locks cai acentuadamente, enquanto a do cache LRU (em escala logarítmica) sobe acentuadamente.
- **Como ler:** Leia ambos os eixos X da esquerda para a direita, de Zipf = 0 (chaves uniformes) até alto skew Zipf (chaves quentes concentradas). À esquerda (Tabela de Locks), o aumento do skew prende as 16 worker threads em filas FIFO de chaves quentes, derrubando a vazão. À direita (Cache LRU + Armazenamento, note o eixo Y em escala logarítmica), o aumento do skew mantém chaves quentes na RAM, elevando a vazão por ordens de grandeza.
- **Insight central:** Como exatamente o mesmo parâmetro (skew Zipf de chaves) move a vazão em direções opostas por múltiplas ordens de grandeza, nenhuma distribuição sintética única de chaves é segura para testar carga em sistemas com formato de banco de dados.

```text
MODEL 1: TABLE OF LOCKS                     MODEL 2: LRU CACHE + SLOWER STORE
(16 threads, FIFO key lock, Exp 1ms)        (16 threads, LRU hit / Exp 1ms miss)

Throughput (linear)                         Throughput (LOG SCALE!)
  ^                                           ^
  | ****                                      |                         ****
  |     ***                                   |                     ****
  |        ***  Hot keys pin 16 threads       |                 ****  Hot keys stay
  |           ***  -> machine underutilized   |             ****      in LRU cache
  |              *****                        |        *****          -> orders of
  |                   ********                |  ******               magnitude faster
  +-----------------------------> Zipf Skew   +-----------------------------> Zipf Skew
  0 (uniform)            High skew            0 (uniform)            High skew

  [!] Uniform lab test HIDES lock collapse    [!] Skewed lab test HIDES cache-miss cliff
```

### Architecture Comparison (Original Synthesis) — Arquitetura Bimodal com Locks (Sensível à Carga) vs. Modo Único com OCC (Padrão Aurora DSQL)

- **O que mostra:** Contrasta o caminho tradicional de um banco em máquina única (worker threads limitadas bloqueando em filas FIFO por chave + leituras bimodais em RAM rápida vs. armazenamento lento) com o design menos sensível à carga preferido por Brooker e exemplificado pelo Aurora DSQL (camada única rápida de leitura + controle de concorrência otimista sem retenção de locks).
- **Como ler:** Acompanhe as requisições da esquerda para a direita. O caminho superior exibe duas armadilhas sensíveis ao skew: chaves quentes sufocam o pool de 16 workers nos locks FIFO, enquanto leituras uniformes falham no cache LRU e caem no abismo do armazenamento lento. O caminho inferior remove ambas: todas as leituras vão para uma única camada rápida (modo único de custo/latência) e escritas validam via OCC sem segurar recursos esperando locks.
- **Insight central:** Nem sempre é possível prever o mix futuro de tráfego; portanto, reduzir a sensibilidade estrutural à carga (OCC + modo único de custo/latência) é uma defesa arquitetural complementar aos testes de carga realistas.

```text
WORKLOAD-SENSITIVE (Traditional Bimodal + Pessimistic Lock DB, e.g. single-node model)
  Requests -> [16 Worker Pool] --+--> [Per-Key FIFO Lock]  (High skew: pins workers!)
                                 |
                                 +--> [In-Memory LRU] --hit--> Fast
                                            |
                                           miss (Low skew: cliff!)
                                            v
                                      [Slow Storage (Exp 1ms)]

WORKLOAD-INSENSITIVE (Single Cost/Latency Mode + OCC, e.g. Aurora DSQL)
  Reads  ----> [Single Fast Storage Layer]                 (Flat latency across skew)
  Writes ----> [Execute Lock-Free] -> [OCC Commit Check]   (Nobody holds locks/workers)
```

## Três Modelos de Execução de Banco de Dados sob Mudança de Skew de Carga

| Dimensão | Tabela de Locks (Pessimista) | Cache LRU + Armazenamento Lento (estilo Postgres) | Armazenamento Rápido Modo Único + OCC (Aurora DSQL) |
| --- | --- | --- | --- |
| Efeito de maior skew Zipf de chaves | Vazão cai acentuadamente (contenção em chaves quentes) | Vazão sobe por ordens de grandeza (escala logarítmica) | Curva muito mais plana e menos sensível entre regimes de skew |
| Mecanismo principal de gargalo | Filas FIFO em chaves quentes prendem worker threads globais (limite de 16) -> máquina subutilizada | Misses em baixo skew escapam do cache LRU para armazenamento lento (média 1 ms) | Conflitos localizados de commit OCC apenas em escritas colidentes (sem sufocamento por locks) |
| Perfil de custo / latência | Atraso de fila dependente de contenção | Bimodal (RAM rápida no hit vs. armazenamento × mais lento no miss) | Modo único de custo/latência (todas as leituras vão a uma única camada rápida) |
| Ponto cego mais perigoso no teste de carga | Testar com chaves uniformes (Zipf = 0) esconde o sufocamento por chaves quentes | Testar com alto skew / working set pequeno esconde o abismo de disco frio | Ignorar amplificação de retries de conflito OCC em uma única chave quente |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] philosophy-design#designing-for-performance** (2026-11-18): Atualiza as diretrizes de design para performance de Ousterhout com o insight de mix de carga de Marc Brooker (2026): a vazão pode oscilar por múltiplas ordens de grandeza em direções opostas apenas pelo skew de chaves, tornando arquiteturas de modo único de custo/latência e OCC alavancas estruturais para performance previsível.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-11-18): Confirma as diretrizes de governança de fitness functions de performance de FSA2 com a lição da queda do M365 em 2026: testes de carga só governam escalabilidade e confiabilidade reais quando o mix de tráfego, o skew de chaves e os SKUs de laboratório espelham a produção.
- **[UPDATES] arch-hard-parts#data-ownership-distributed-transactions** (2026-11-18): Atualiza os trade-offs de transações distribuídas de SAHP com a prática de bancos serverless de 2026 (Aurora DSQL): combinar controle de concorrência otimista (ninguém segurando recursos esperando locks) com uma única camada rápida de leitura reduz a fragilidade ao mix de carga.
- **[CONFIRMS] pragmatic-programmer#concurrency** (2026-11-18): Confirma os princípios de concorrência de PRAG por meio do simulador de locks com 16 workers de Marc Brooker: a contenção em filas FIFO por chave dentro de um pool global limitado causa subutilização generalizada da máquina quando o tráfego se concentra em chaves quentes.
