# ART-27 · I/O Assíncrono no DuckDB: Work, Thread, Work

> Como o DuckDB v2.0 separa leituras remotas bloqueantes da execução de CPU com uma fila de read-ahead sem produtor dedicado e governança de memória para saturar links S3 de 25 Gbit/s — acelerando Parquet em até 3,7× e CSV em quase 20×.

- **Autor / Organização:** Pedro Holanda · DuckDB
- **Publicado em:** 2026-07-31
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://duckdb.org/2026/07/31/asynchronous-io
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/duckdb-asynchronous-io
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 17/21 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Quando motores analíticos projetados para SSD local consultam armazenamento remoto de objetos (como EC2 lendo arquivos Parquet ou CSV no S3), leituras síncronas por faixa de bytes travam as threads de computação esperando latência HTTP, estagnando em ~5 Gbit/s em uma NIC de 25 Gbit/s e deixando até ~90% dos núcleos de CPU ociosos.
- **Público-alvo:** Engenheiros de motores de banco de dados, arquitetos de plataformas de dados e lakehouses rodando DuckDB/Parquet sobre object storage na nuvem, e engenheiros de performance projetando pipelines de I/O assíncrono de alta vazão.
- **Argumento central:** Saturar a largura de banda de object storage na nuvem sem causar falhas de falta de memória exige desacoplar workers de CPU (`REGULAR`) de threads de I/O bloqueante de alta concorrência (`ASYNC`), manter requisições em voo por uma fila de read-ahead sem produtor dedicado limitada pelo gerenciador de memória temporária do motor, e preservar paralelismo suficiente de row groups Parquet (>= 1 row group por thread de CPU) para que os fluxos de rede não colapsem.
- **Progressão:** O artigo traça a migração do DuckDB de SSDs locais para data lakes remotos (DuckLake, S3/EC2) e modo servidor (protocolo Quack), apresenta a arquitetura de dois pools `REGULAR`/`ASYNC`, detalha a fila de read-ahead sem produtor dedicado e a governança de memória via `read_ahead_depth`, e valida o desenho em seis dimensões de benchmark TPC-H SF100 (Parquet único + ajuste fino, SSD local frio, 976 arquivos pequenos, varredura de 6 tamanhos de row group, 4 queries concorrentes sob limites de memória e CSV de 80,89 GB), concluindo com o roadmap de JSON, formato nativo e `io_uring`.

### Como Explicar para Humanos

Pense em uma cozinha com 64 cozinheiros onde cada um caminha até um depósito na outra rua para buscar um ingrediente por vez — 90% da cozinha fica parada esperando entrega. O DuckDB v2.0 contrata uma frota separada de entregadores (pool `ASYNC`) que busca caixas futuras continuamente para uma prateleira de apoio (fila de read-ahead) cujo tamanho encolhe automaticamente sempre que a bancada enche de panelas grandes (gerenciador de memória), cuidando para que os ingredientes não venham em uma única caixa gigante que impede entregas paralelas (tamanho dos row groups Parquet).

### Como Operacionalizar em LLMs

Operacionalize este artigo ao projetar ou ajustar I/O analítico sobre object storage na nuvem: desacople workers de CPU de pools bloqueantes de rede (`ASYNC` acima do número de núcleos, ex. 4× com teto de 256), implemente read-ahead sem produtor dedicado com contadores atômicos por job e parking cooperativo de tarefas, negocie memória de pré-busca dinamicamente com o gerenciador de memória temporária do motor (evitando OOM e considerando a cauda de ~1 s de páginas liberadas do jemalloc no RSS), dimensione row groups Parquet para expor >=1 RG por vCPU (ponto ótimo ~70–320 MB em vez de poucos RGs multi-GB) e valide saturação real da NIC (amostragem de 50 ms + `s5cmd`) antes de calibrar retries e conexões.

## Princípios Centrais

- **Desacople I/O Remoto Bloqueante dos Pools de Execução de CPU:** Mantenha operadores intensivos em CPU em um pool `REGULAR` dimensionado aos núcleos e isole chamadas bloqueantes de rede/storage em um pool `ASYNC` superdimensionado (ex.: 4× threads do sistema, teto de 256) para que threads de computação continuem decodificando, fazendo joins e agregações.
- **Sature a Banda com Read-Ahead Sem Produtor e Parking Cooperativo:** Permita que qualquer worker entrando em um scan complete uma fila limitada de read-ahead, agende tarefas de busca imediatamente no pool assíncrono com um contador compartilhado e estacione tarefas pendentes sem bloquear a thread de execução.
- **Governe a Profundidade de Read-Ahead pelo Gerenciador de Memória Compartilhado:** Pré-busca troca RAM por vazão de rede; negociar dinamicamente o orçamento de read-ahead com o mesmo gerenciador de memória usado por joins, ordenações e janelas previne OOM e degrada com segurança sob pressão.
- **Preserve o Paralelismo da Unidade de Scan Acima da Compressão Extrema:** Como um row group Parquet é a unidade de paralelismo de scan, expor menos row groups do que threads de CPU colapsa os fluxos concorrentes do object storage e destrói a vazão — mesmo quando o arquivo comprimido cai quase pela metade.
- **Valide Tetos de Banda do Hardware e Comportamento do Alocador Diretamente:** Meça séries temporais reais da NIC contra uma linha de base independente (como `s5cmd`), separe lacunas de startup/footer da transferência em regime permanente e considere a retenção de páginas do alocador (como a cauda de ~1 s do jemalloc no RSS) ao interpretar limites de memória.

---

## 1. De SSDs Locais a Data Lakes Remotos: A Arquitetura de I/O Assíncrono com Dois Pools

- **Seção original:** Introduction, ## Asynchronous I/O & ## Conclusion
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/duckdb-asynchronous-io#remote-storage-io-bottleneck

> **Em linguagem simples:** O DuckDB evitou gargalos de I/O por anos podando colunas e linhas cedo em SSDs locais rápidos, mas consultar data lakes no S3 ou rodar como servidor via protocolo Quack desloca o gargalo para a latência de rede. O DuckDB v2.0 resolve isso separando trabalho de CPU (pool `REGULAR`) de leituras remotas bloqueantes (pool `ASYNC` com `4 × threads do sistema`, teto de 256) para que threads de computação não fiquem paradas esperando respostas HTTP.

### Teoria Completa e Raciocínio

Durante a maior parte da história do DuckDB, a execução dos operadores — subqueries, joins e agregações — foi o gargalo dominante. Como o DuckDB rodava principalmente em máquinas locais lendo SSDs de baixa latência e alta banda, empurrar filtros e projeções para row groups Parquet ou buffers de tamanho fixo em CSV fazia o I/O síncrono atender perfeitamente ao caso de uso.

Duas mudanças arquiteturais quebraram essa premissa de SSD local: o uso amplo do DuckDB para consultar grandes data lakes remotos (como DuckLake no S3 a partir de instâncias EC2 na mesma região) e a possibilidade, desde maio de 2026, de rodar o DuckDB como servidor via protocolo Quack. Em object storage remoto, latência e largura de banda passam a dominar. Em um scan síncrono como `FROM read_parquet('s3://bucket/file.parquet');`, cada job baseado em row group dispara tarefas de busca por faixa de bytes e a thread worker fica bloqueada aguardando os dados chegarem antes de decodificar ou agregar — sem manter requisições HTTP concorrentes suficientes para saturar a rede.

A partir do DuckDB v2.0 (previsto para o outono de 2026 no hemisfério norte, já testável nos builds preview `2.0.0-dev`), o I/O assíncrono será o padrão para arquivos Parquet e CSV UTF-8 não comprimidos e navegáveis (seekable) — fazendo qualquer solução de data lake suportada pelo DuckDB herdar o ganho automaticamente desde que o formato subjacente seja Parquet (ou CSV). O motor divide a execução em dois pools dedicados: `REGULAR` (padrão: 1 thread por thread de CPU disponível) executa trabalho real de CPU como decodificação, joins e agregações, podendo ajudar em I/O quando ocioso; `ASYNC` (padrão: `4 * threads do sistema`, limitado a 256) concentra tarefas bloqueantes de I/O, como espera por respostas HTTP, que consomem quase zero CPU.

Para manter o pool `ASYNC` sempre ocupado, o DuckDB combina os dois pools com pré-busca (read-ahead) e governança de memória (pois rede rápida combinada com decodificação lenta pode causar OOM). No roadmap próximo estão leituras assíncronas para JSON e o formato nativo do DuckDB (formatos em extensões fora da árvore principal ainda não estão no plano), além da investigação da interface `io_uring` do Linux para reduzir overhead de chamadas de sistema e o total de threads bloqueadas em I/O caso traga ganho prático.

### Princípio e Regra

- **Dimensione Cada Pool de Threads ao Seu Perfil de Bloqueio:** Execute computação intensiva em CPU em um pool 1:1 com os núcleos e isole leituras bloqueantes de rede/object storage em um pool de I/O separado e superdimensionado com limite máximo rígido. *(Threads bloqueadas em HTTP consomem CPU desprezível enquanto escondem latência remota; misturá-las no pool dimensionado aos núcleos deixa a CPU ociosa, enquanto criar threads sem limite gera overhead de escalonamento e memória no kernel.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Leituras assíncronas de Parquet e CSV UTF-8 não comprimido e seekable estão disponíveis nos builds preview DuckDB 2.0.0-dev e virão ativas por padrão na v2.0 (prevista para o outono de 2026 no hemisfério norte).
- Os casos de uso do DuckDB expandiram de SSDs locais para data lakes remotos (ex.: DuckLake, S3 + EC2 na mesma região) e execução como servidor usando o protocolo Quack (desde maio de 2026).
- Query de exemplo: `FROM read_parquet('s3://bucket/file.parquet');` — scans Parquet são particionados em jobs por row group contendo uma ou mais tarefas de busca por faixa de bytes.
- Dois pools de threads: `REGULAR` (padrão: 1 por thread de CPU disponível; prioriza decodificação/joins/agregações e pode rodar tarefas de I/O quando ocioso) e `ASYNC` (padrão: `4 * threads do sistema`, com teto de 256; focado em I/O bloqueante com uso mínimo de CPU).
- Durante o aquecimento inicial no exemplo com 2 threads `ASYNC` e 1 `REGULAR`, a tarefa de scan estaciona liberando o worker regular para outras tarefas do pipeline; assim que o primeiro job conclui o I/O, busca e decodificação passam a se sobrepor.
- Roadmap: JSON e formato nativo do DuckDB a seguir; formatos de extensões externas ainda fora do roadmap; `io_uring` no Linux em investigação para reduzir overhead de syscalls e threads bloqueadas; qualquer data lake suportado pelo DuckDB se beneficia automaticamente quando usa Parquet ou CSV.

**O que inferimos para engenharia:**
- Permitir que threads `REGULAR` assumam tarefas de I/O apenas quando ociosas é um fallback work-conserving que preserva responsividade em SSD local sem tirar CPU de operadores quando os dados remotos já estão em buffer.
- Arquivos CSV comprimidos (como `.csv.gz`) não suportam fronteiras seekable por faixa de bytes porque o stream de descompressão é sequencial — o que explica o DuckDB restringir o suporte inicial de CSV assíncrono a arquivos UTF-8 não comprimidos e seekable.

*O pseudocódigo de despachante com dois pools abaixo é um blueprint pedagógico original modelando a separação `REGULAR`/`ASYNC` e o fallback work-conserving do DuckDB.*

### Exemplo Prático (Exemplo Criado para Ensino): Topologia de Execução com Dois Pools para Scans Analíticos Remotos

- **Cenário:** Você opera um serviço analítico embarcado em um nó EC2 de 64 vCPUs lendo tabelas Parquet do S3 e observa baixa utilização de CPU apesar de operadores vetorizados rápidos.
- **Implementação:** Configure um pool `REGULAR` dimensionado aos núcleos para pipelines de CPU (com fallback ocioso para I/O) e um pool `ASYNC` superdimensionado com teto (`min(256, 4 * vCPUs)`) estritamente para leituras HTTP/S3 bloqueantes, garantindo que tarefas de scan estacionem em vez de bloquear threads `REGULAR` no aquecimento.

```text
// Pool sizing following DuckDB v2.0 defaults
const size_t cpu_threads   = std::thread::hardware_concurrency(); // e.g., 64
const size_t regular_count = cpu_threads;                         // 64 CPU workers
const size_t async_count   = std::min<size_t>(256, 4 * cpu_threads); // capped at 256

void regular_worker_loop(TaskQueue& cpu_q, TaskQueue& io_q) {
  while (running) {
    if (auto task = cpu_q.try_pop()) {
      task->run();                 // Decode, filter, join, aggregate (never block on HTTP)
    } else if (auto io = io_q.try_pop()) {
      io->run();                   // Idle fallback: help drain pending I/O
    } else {
      park_until_work_arrives();
    }
  }
}

void async_worker_loop(TaskQueue& io_q) {
  while (running) {
    auto fetch = io_q.blocking_pop();
    fetch->execute_http_range_get(); // Blocks on S3 with ~0% CPU usage
  }
}
```

- **Resultado:** A latência HTTP remota é absorvida pelo pool `ASYNC` enquanto workers `REGULAR` sobrepõem decodificação e agregação às buscas em voo, elevando o uso de CPU sem sobrecarga de troca de contexto no trabalho computacional.

### Como Aplicar Passo a Passo

1. Faça o perfil de uso de CPU versus vazão da NIC em scans de object storage remoto para confirmar que as threads estão bloqueadas em I/O e não limitadas por computação.
2. Separe a execução bloqueante de buscas na rede das threads de operadores de CPU usando dois pools distintos (`REGULAR` = 1× núcleos, `ASYNC` = até 4× núcleos com teto de 256 ou calibrado ao ponto ótimo de conexões).
3. Verifique se os formatos de arquivo suportam I/O assíncrono seekable por faixa de bytes (Parquet ou CSV UTF-8 não comprimido e seekable; evite CSV comprimido sequencial em scans remotos de grande porte).
4. Teste no DuckDB `2.0.0-dev` (ou v2.0+) com o cache de arquivos externos desligado (`SET enable_external_file_cache = false;`) para medir leituras remotas frias de forma honesta.

- **Onde usar:** Análises com computação e armazenamento desacoplados (EC2/Kubernetes lendo S3/GCS/Azure Blob, DuckLake, Iceberg/Delta sobre Parquet ou implantações de DuckDB servidor via protocolo Quack).
- **Quando evitar:** Cargas quentes já em memória ou no cache de páginas de SSD local onde não ocorre leitura física, ou formatos em streaming não seekable/comprimidos (como `.csv.gz` ou formatos em extensões externas sem leitor assíncrono).
- **Verificação:** Confirme que durante um scan frio de Parquet remoto (`enable_external_file_cache = false`), a utilização de CPU `REGULAR` sobe acentuadamente enquanto a vazão da NIC se aproxima do limite de banda da instância em vez de estagnar em poucos Gbit/s.

### Trade-Offs

- **Pool dedicado de threads `ASYNC` vs. `io_uring` no Linux?** Um pool dedicado `ASYNC` funciona de forma portátil em Linux, macOS e pilhas HTTP imediatamente e esconde bem latências de vários milissegundos no S3, enquanto `io_uring` é específico de Linux e mais complexo de integrar — embora possa reduzir depois overhead de syscalls e threads bloqueadas em cargas de alto IOPS.
- **Pool `ASYNC` superdimensionado (4× núcleos, teto 256) vs. ajustar menos threads mais quentes?** O padrão `4 × núcleos` (teto 256) funciona bem sem ajuste manual em cargas heterogêneas, mas em uma máquina específica (como r7i.16xlarge) reduzir `async_threads` para 48 mantém conexões mais quentes e diminui a variância de vazão.

### Erros Comuns e Anti-Padrões

- Assumir que apenas filter/projection pushdown elimina gargalos de I/O remoto ao migrar um motor analítico de SSD local para S3/EC2.
- Executar requisições HTTP por faixa de bytes bloqueantes diretamente nas threads de CPU dimensionadas aos núcleos, deixando operadores famintos e 90% das vCPUs ociosas.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (concurrency): Aplica a separação de concorrência do Cap. 6 de PRAG isolando I/O externo bloqueante dos pipelines de execução em CPU.
- **[updates] arch-hard-parts** (managing-analytical-data): Atualiza o Cap. 14 de SAHP sobre desacoplamento de computação e armazenamento em lakehouses com a mecânica concreta de 2026 necessária para saturar banda no S3.

---

## 2. Fila de Read-Ahead Sem Produtor Dedicado, Jobs por Formato e Parking Cooperativo

- **Seção original:** ### Read-Ahead Queue
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/duckdb-asynchronous-io#producerless-read-ahead-queue

> **Em linguagem simples:** Em vez de dedicar uma thread produtora em segundo plano para abastecer a fila de pré-busca, qualquer worker regular buscando trabalho de scan completa a fila de read-ahead primeiro, agenda imediatamente as tarefas de busca do job no pool `ASYNC` e reivindica o job mais antigo. Se o contador compartilhado de I/O desse job ainda não zerou, a tarefa de scan estaciona para o worker rodar outro trabalho do pipeline — e a última busca `ASYNC` a terminar acorda a tarefa em qualquer worker regular disponível.

### Teoria Completa e Raciocínio

Manter dezenas ou centenas de threads `ASYNC` continuamente saturadas exige disparar leituras bem antes de o worker regular precisar dos dados. O DuckDB estrutura isso em unidades de trabalho independentes chamadas jobs, cujo formato depende do arquivo. No Parquet, um job corresponde a um único row group de um arquivo e é quebrado em uma ou mais tarefas de busca (fetch tasks) por faixa de bytes conforme projeções da query, filter pushdowns, posição física das colunas e faixas adjacentes que podem ser combinadas. No CSV, sem metadados colunares, um job é uma fronteira de scan cobrindo uma faixa fixa de bytes; suas tarefas de busca carregam o buffer inicial (se ainda não estiver em memória) e, quando a fronteira atinge o fim desse buffer, carregam também o buffer seguinte para tratar linhas quebradas entre dois buffers.

A fila de read-ahead do DuckDB elimina a complexidade e o gargalo de uma thread produtora dedicada. Sempre que qualquer worker regular chega procurando trabalho de scan, ele primeiro completa a fila até o limite permitido pelo número de slots configurado ou pelo orçamento dinâmico de memória. Para cada vaga disponível, o worker cria o job e suas tarefas de busca, agenda essas buscas imediatamente no pool `ASYNC` antes de admitir o job na fila e enfileira o job em ordem de reivindicação (batch/claim order).

No lado de I/O, threads `ASYNC` executam tarefas individuais de busca de forma totalmente independente da ordem de reivindicação da fila. Várias tarefas de busca do mesmo job podem rodar simultaneamente em threads `ASYNC` arbitrárias sem garantia de afinidade. Todas as tarefas de busca de um mesmo job compartilham um contador regressivo (countdown) atômico; a tarefa que leva esse contador a zero conclui o I/O daquele job.

No lado de consumo, um worker regular reivindica o job mais antigo na frente da fila. O ato de reivindicar libera imediatamente uma vaga na fila, permitindo que qualquer worker regular buscando trabalho produza um job substituto no final da fila. O worker então verifica o contador do job: se já estiver em zero, inicia a decodificação na hora; se o I/O ainda estiver pendente, ele estaciona (parks) a tarefa de scan e fica livre para rodar outras tarefas de pipeline no pool `REGULAR`. Quando a última tarefa de busca `ASYNC` zera o contador, ela desbloqueia a tarefa estacionada, que pode retomar em qualquer worker regular disponível — não necessariamente o mesmo que a reivindicou.

### Princípio e Regra

- **Fila Autoabastecida + Parking Cooperativo Guiado por Contador:** Permita que workers reabasteçam oportunisticamente filas limitadas de read-ahead ao entrar no scan, sincronize jobs com múltiplas buscas via contador atômico compartilhado e estacione tarefas de scan incompletas para que threads de CPU nunca bloqueiem esperando I/O. *(Eliminar uma thread produtora dedicada remove gargalos de escalonamento de thread única e overhead ocioso, enquanto o parking baseado em contador desacopla a ordem de reivindicação da conclusão fora de ordem pela rede.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Job Parquet = 1 row group de 1 arquivo, dividido em 1+ tarefas de busca conforme projeções da query, filter pushdowns, localização física das colunas e combinação de faixas de bytes próximas.
- Job CSV = fronteira de scan cobrindo uma faixa fixa de bytes; as tarefas de busca carregam o buffer inicial (se não estiver em memória) e o buffer seguinte quando a fronteira atinge o fim do buffer inicial (ex.: linhas divididas entre dois buffers).
- Sem thread produtora dedicada: qualquer worker regular buscando trabalho de scan primeiro completa a fila até o limite de slots do usuário ou orçamento de memória, agendando as tarefas de busca imediatamente no pool `ASYNC` na admissão em ordem de lote.
- Threads `ASYNC` executam tarefas de busca independentemente da ordem de reivindicação da fila; buscas do mesmo job podem rodar em paralelo sem garantia de thread específica; todas compartilham um contador regressivo e a que o zera conclui o I/O do job.
- Um worker regular reivindica o job mais antigo, liberando imediatamente uma vaga na fila para que qualquer worker produza um job substituto no final.
- Se o contador for 0, o worker decodifica na hora; caso contrário estaciona a tarefa de scan (liberando o worker para outras tarefas do pipeline), e a última tarefa de busca desbloqueia a tarefa estacionada para retomar em qualquer worker regular.

**O que inferimos para engenharia:**
- Liberar a vaga da fila no momento da *reivindicação* em vez de após o *fim da decodificação* mantém o pipeline de pré-busca uma posição mais cheio durante o decode — evitando bolhas entre row groups consecutivos a 25 Gbit/s.
- Como a última tarefa de busca pode decrementar o contador ao mesmo tempo em que o worker reivindicador o verifica, a transição contador+parking exige um protocolo atômico de checagem e registro (ex.: compare-exchange ou bit de estado sob mutex) para evitar race condition de despertar perdido (lost wakeup).

*A máquina de estados de fila sem produtor e contador atômico abaixo é um blueprint original ilustrando o ciclo seguro de reivindicação, parking e desbloqueio do DuckDB.*

### Exemplo Prático (Exemplo Criado para Ensino): Fila de Read-Ahead Sem Produtor com Contador Atômico e Proteção Contra Lost Wakeup

- **Cenário:** Um scanner colunar precisa sobrepor 2 a 4 GETs por faixa no S3 por row group entre 64 workers sem criar thread produtora dedicada nem sofrer deadlocks de lost wakeup quando o I/O termina durante a reivindicação.
- **Implementação:** Cada `ReadAheadJob` rastreia `pending_fetches` e um ponteiro opcional `parked_task` sob uma pequena trava de estado por job (ou bitfield atômico). Ao entrar no scan, o worker reabastece até o orçamento, agenda buscas no `ASYNC`, reivindica o mais antigo, libera a vaga e decodifica ou estaciona atomicamente.

```text
struct ReadAheadJob {
  int pending_fetches;          // e.g., 2 coalesced Parquet range GETs
  ScanTask* parked_task = nullptr;
  std::mutex state_mu;
};

void on_fetch_complete(ReadAheadJob* job, TaskQueue& regular_q) {
  ScanTask* to_resume = nullptr;
  {
    std::lock_guard lk(job->state_mu);
    if (--job->pending_fetches == 0 && job->parked_task) {
      to_resume = std::exchange(job->parked_task, nullptr);
    }
  }
  if (to_resume) regular_q.push(to_resume); // May resume on ANY regular worker
}

void worker_enter_scan(ReadAheadQueue& q, ScanTask* task) {
  q.top_up_within_budget();                 // No dedicated producer thread!
  ReadAheadJob* job = q.claim_oldest_and_free_slot();
  {
    std::lock_guard lk(job->state_mu);
    if (job->pending_fetches > 0) {
      job->parked_task = task;              // Park safely; worker runs other tasks
      return;
    }
  }
  task->decode_immediately(job);            // I/O already done!
}
```

- **Resultado:** Zero overhead de thread produtora dedicada, zero lost wakeups entre workers reivindicadores e buscas `ASYNC` concluindo, e reabastecimento imediato da fila assim que um job é reivindicado.

### Como Aplicar Passo a Passo

1. Defina jobs independentes sensíveis ao formato: 1 row group com faixas de bytes de colunas combinadas no Parquet, ou fronteiras fixas de bytes mais sobreposição do buffer seguinte para linhas quebradas no CSV.
2. Dispare o reabastecimento da fila oportunisticamente sempre que qualquer worker regular pedir trabalho de scan, agendando tarefas de busca no pool `ASYNC` imediatamente na inserção.
3. Sincronize todas as buscas de um job com um contador atômico compartilhado e proteja a transição checagem+parking para que conclusões fora de ordem nunca percam uma tarefa estacionada.
4. Libere a vaga da fila imediatamente ao reivindicar o job mais antigo (não após decodificar) para que outro worker enfileire o job substituto enquanto a decodificação roda.

- **Onde usar:** Scanners analíticos multithread, leitores de ETL e decodificadores de arquivos em blocos puxando faixas de object stores remotos ou armazenamento de alta latência.
- **Quando evitar:** Decodificadores sequenciais de fluxo único onde fronteiras de blocos não podem ser determinadas previamente (como CSV comprimido com gzip ou fluxos JSON sem índice).
- **Verificação:** Teste de estresse a corrida claim/park/complete sob alta concorrência com latências de busca aleatórias (0 ms a 50 ms) e valide zero deadlocks, zero lost wakeups e ocupação limitada da fila.

### Trade-Offs

- **Reabastecimento oportunista sem produtor vs. thread produtora dedicada?** O reabastecimento oportunista evita dedicar uma thread extra do SO e escala naturalmente com workers ativos, exigindo apenas sincronização leve na admissão da fila para que vários workers não ultrapassem o orçamento.
- **Combinar faixas de bytes próximas no Parquet vs. uma requisição HTTP por column chunk?** Combinar faixas reduz overhead de requisições HTTP e amplificação de latência no S3, ao custo mínimo de transferir pequenas lacunas ignoradas entre colunas projetadas adjacentes.

### Erros Comuns e Anti-Padrões

- Manter uma thread worker `REGULAR` bloqueada em uma condition variable esperando a busca no S3 terminar em vez de estacionar a tarefa de scan.
- Esperar o término da decodificação de um row group para só então liberar sua vaga na fila de read-ahead, introduzindo bolhas de vazão entre buscas.

### Conexões no Cérebro

- **[confirms] philosophy-design** (pull-complexity-downwards): Puxa contadores de múltiplas buscas, emenda de fronteiras de buffer e parking cooperativo para dentro da fila de scan para que operadores a jusante nem percebam a latência de I/O remoto.
- **[confirms] pragmatic-programmer** (concurrency): Usa pontos de sincronização explícitos e estreitos (fila em ordem de reivindicação + contador por job) para coordenar I/O concorrente fora de ordem com segurança.

---

## 3. Governança de Memória Assíncrona, `read_ahead_depth` e Nuances de RSS do Alocador

- **Seção original:** ### Memory Management & #### Concurrent Queries (Memory Limits)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/duckdb-asynchronous-io#memory-governed-backpressure

> **Em linguagem simples:** Pré-busca compra vazão de rede com RAM: se a rede for mais rápida que a decodificação, read-ahead sem controle gera falhas de OOM. O DuckDB resolve isso com o padrão `read_ahead_depth = -1` (negociado dinamicamente com o gerenciador de memória temporária compartilhado por joins, ordenações e janelas), reduzindo automaticamente para ~1 job sob pressão — revelando ainda uma nuance importante do `jemalloc`, onde páginas recém-liberadas permanecem residentes por ~1 segundo.

### Teoria Completa e Raciocínio

Cada job pré-buscado aguardando na fila de read-ahead mantém bytes remotos em buffer na RAM até que um worker regular os decodifique e libere. Sempre que a banda de rede supera a taxa de decodificação da query ou operadores concorrentes consomem grandes conjuntos de trabalho, uma fila de read-ahead sem limite pode esgotar a memória da máquina rapidamente e disparar OOM.

O DuckDB expõe controle explícito pela opção `read_ahead_depth` (configurada via `SET read_ahead_depth = 5;`), com três modos distintos: `-1` (padrão) permite profundidade ilimitada de jobs restrita estritamente por orçamento de memória; `N > 0` permite no máximo `N` jobs à frente sem orçamento de memória; e `0` desliga o read-ahead, fazendo cada tarefa de scan agendar I/O apenas para o próprio job.

No modo padrão `-1`, o read-ahead não usa um teto estático isolado — ele negocia reservas diretamente com o gerenciador de memória temporária do DuckDB, exatamente o mesmo coordenador que divide RAM entre joins, ordenações e operadores de janela concorrentes. Quando um operador pesado em memória (como o estado de agregação/join da TPC-H Q18) consome quase todo o orçamento, novas reservas da fila estouram o limite na hora: na prática, a fila encolhe para permitir apenas um job por vez, degradando o scan de forma segura para comportamento quase síncrono em vez de derrubar o processo. Assim que o operador pesado termina e devolve memória, o gerenciador libera orçamento e a fila volta a encher automaticamente.

Os benchmarks concorrentes (TPC-H Q1, Q6, Q9 e Q18 sob limites padrão, 16 GB e 8 GB) comprovam essa governança na prática: reduzir o limite de memória do DuckDB derruba o pico de RSS do processo de 20,1 GB (padrão) para 15,7 GB (limite 16 GB) e 11,5 GB (limite 8 GB), conforme o governador reduz o backlog de read-ahead e a Q18 faz spill para disco — mantendo ainda a saturação da NIC de 25 Gbit/s (picos de 24,8–25,0 Gbit/s). Crucialmente, o autor explica por que o limite de 8 GB ainda atinge pico de 11,5 GB de RSS (e 10,4 GB na v1.5.5): o `jemalloc` mantém páginas recém-liberadas residentes por cerca de um segundo para reuso rápido; essa memória não é mais contabilizada pelo gerenciador do DuckDB, exigindo margem extra em limites de cgroup/contêiner.

### Princípio e Regra

- **Contrapressão Unificada de Memória Acima de Buffers Estáticos:** Vincule a pré-busca de read-ahead ao gerenciador global de memória temporária do motor em vez de um contador fixo isolado, e dimensione a margem de memória do SO/contêiner acima do limite do motor para absorver janelas de retenção do alocador. *(Contagens fixas de jobs (`N > 0`) ignoram tamanhos variáveis de row groups e picos de joins/ordenações concorrentes — arriscando OOM — enquanto a negociação dinâmica reduz o I/O suavemente para 1 job sob pressão e recupera sozinha quando a memória é liberada.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Read-ahead compra vazão segurando memória; decodificação lenta + rede rápida podem acumular dados pré-buscados e causar OOM.
- Opções de `read_ahead_depth` (via `SET read_ahead_depth = 5;`): `-1` (padrão, profundidade ilimitada limitada por memória), `N > 0` (no máximo `N` jobs à frente, SEM orçamento de memória), `0` (read-ahead desligado, cada tarefa de scan agenda I/O apenas para o próprio job).
- No modo padrão (`-1`), o orçamento é negociado com o gerenciador de memória temporária compartilhado com joins, ordenações e operadores de janela concorrentes.
- Sob forte pressão de memória, reservas da fila estouram o orçamento na hora -> a fila permite apenas 1 job por vez (comportamento próximo ao scan síncrono); quando o operador pesado termina, o orçamento aumenta e a fila volta a encher.
- O pico de RSS em Q1/Q6/Q9/Q18 concorrentes na v2.0.0-dev cai de 20,1 GB (padrão) para 15,7 GB (limite 16 GB) e 11,5 GB (limite 8 GB), com spill em disco na Q18 enquanto a banda de pico permanece em 24,8–25,0 Gbit/s.
- O limite de 8 GB atinge pico de 11,5 GB de RSS (e 10,4 GB na v1.5.5) porque o `jemalloc` mantém páginas recém-liberadas residentes por cerca de 1 segundo para reuso, memória que não é mais contada pelo gerenciador do DuckDB.

**O que inferimos para engenharia:**
- Como `N > 0` desliga explicitamente o orçamento de memória, fixar um `read_ahead_depth` alto (como 64) só é seguro quando o tamanho dos row groups e o consumo concorrente das queries são previsíveis (ex.: ETL dedicado de query única ou tuning de benchmark) — não em clusters ad-hoc multi-tenant.
- Em pods Kubernetes com OOM-killer rígido por cgroup, igualar o `memory_limit` do DuckDB ao limite do contêiner causará OOMKill em rajadas devido à janela de retenção de ~1 segundo do jemalloc (~30–45% de overshoot temporário de RSS observado no limite de 8 GB: 10,4–11,5 GB).

*O perfil de configuração seguro para contêineres abaixo é um template operacional original sintetizando a semântica de `read_ahead_depth` do DuckDB e o overshoot de RSS do jemalloc observado no artigo.*

### Exemplo Prático (Exemplo Criado para Ensino): Configuração Segura com Governança de Memória no DuckDB para Workers em Contêiner

- **Cenário:** Você implanta o DuckDB v2.0 em um pod Kubernetes de 16 GB executando joins analíticos concorrentes (como TPC-H Q18) e scans Parquet no S3, buscando alta vazão de rede sem OOMKills por cgroup.
- **Implementação:** Mantenha `read_ahead_depth = -1` para que o gerenciador de memória temporária encolha o read-ahead dinamicamente durante joins pesados, ajuste o `memory_limit` do DuckDB em ~65–70% do teto do cgroup do pod (deixando folga para a retenção de ~1 segundo do jemalloc) e aponte `temp_directory` para NVMe local rápido para spill de operadores.

```text
-- Pod cgroup memory limit: 16 GB
-- Reserve ~30-35% headroom for jemalloc ~1s freed-page residency + OS overhead
SET memory_limit = '10GB';
SET temp_directory = '/mnt/nvme/duckdb_tmp';

-- Default (-1): dynamic backpressure negotiated with temporary memory manager
SET read_ahead_depth = -1;

-- ONLY override to fixed N > 0 on dedicated, memory-abundant single-query nodes:
-- SET read_ahead_depth = 64; -- Warning: disables memory budget on read-ahead!
```

- **Resultado:** Scans concorrentes seguem saturando a banda de rede quando há memória livre, reduzem o read-ahead automaticamente para ~1 job durante picos de join e mantêm o pico de RSS com folga abaixo do limite de OOM de 16 GB do pod.

### Como Aplicar Passo a Passo

1. Mantenha `read_ahead_depth = -1` como padrão em produção para que a pré-busca coopere com joins, ordenações e janelas pelo gerenciador de memória temporária.
2. Dimensione `memory_limit` de forma conservadora abaixo da RAM física do contêiner/VM (tipicamente 65%–75% do limite do cgroup) para acomodar a cauda de ~1 segundo de páginas residentes do jemalloc.
3. Configure disco local rápido de scratch (`temp_directory`) para que operadores pesados façam spill limpo enquanto o read-ahead reduz o ritmo.
4. Use `read_ahead_depth = N > 0` estritamente em tuning controlado de query única com tamanhos de row group conhecidos e ampla folga de RAM; use `0` apenas para diagnósticos de baseline síncrono.

- **Onde usar:** Servidores analíticos multiquery, contêineres/pods com memória restrita e cargas mistas que combinam scans remotos extensos com grandes hash joins, ordenações ou funções de janela.
- **Quando evitar:** Não configure valores fixos altos de `read_ahead_depth = N > 0` em workers multi-tenant ou com RAM apertada, onde um row group de 300 MB–1,5 GB pode multiplicar o consumo de RAM por `N` sem proteção do gerenciador de memória.
- **Verificação:** Execute uma carga mista de scan + join pesado sob um `memory_limit` explícito, registre tanto a memória reportada pelo DuckDB quanto o pico de RSS no SO e confirme zero OOMKills com saturação sustentada da NIC.

### Trade-Offs

- **Profundidade governada por memória (`-1`) vs. profundidade fixa em jobs (`N > 0`)?** O modo dinâmico (`-1`) elimina risco de OOM em cargas mistas ao custo modesto de ~20% frente ao ajuste manual (2,844 s vs. 2,227 s na Q6), enquanto `N > 0` fixo maximiza a saturação em regime permanente ao custo de desligar o orçamento de memória para buffers pré-buscados.
- **`memory_limit` apertado (8 GB) vs. alocação generosa de RAM (padrão)?** Limites mais apertados cortam o pico de RSS quase pela metade (20,1 GB → 11,5 GB) mantendo pico de ~25 Gbit/s na rede, mas o spill em disco e o read-ahead menor reduzem o uso médio de CPU (48,1 → 30,3 núcleos) e aumentam o tempo total (15,6 s → 24,2 s).

### Erros Comuns e Anti-Padrões

- Configurar `read_ahead_depth = 64` globalmente em produção achando que ainda respeita o orçamento de memória do DuckDB — isso desativa explicitamente o orçamento de memória do read-ahead.
- Dimensionar o limite de memória do contêiner igual ao `memory_limit` do DuckDB sem prever a retenção de ~1 segundo de páginas liberadas do jemalloc (que gerou 11,5 GB de RSS sob limite de 8 GB).

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Ilustra governança em tempo de execução para estabilidade de memória e a necessidade de medir RSS real no nível do SO junto com métricas internas do motor.
- **[confirms] philosophy-design** (designing-for-performance): Demonstra como otimizações de performance (read-ahead) precisam ser limitadas por invariantes do sistema (segurança de memória) em vez de perseguir benchmarks de pico às cegas.

---

## 4. Saturando Links S3 de 25 Gbit/s: Parquet, Parâmetros de Tuning, Arquivos Pequenos, SSD Local e CSV 20× Mais Rápido

- **Seção original:** ## Benchmarks — ### Parquet, #### Local Disk, #### Small Files & ### CSV
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/duckdb-asynchronous-io#s3-bandwidth-saturation-and-tuning

> **Em linguagem simples:** No TPC-H Q6 SF100 (600M linhas) em uma EC2 `r7i.16xlarge` (64 vCPUs, 25 Gbit/s), o DuckDB v2.0.0-dev acelera Parquet único em ~3× de fábrica (8,230 s → 2,844 s) e ~3,7× com ajuste fino (2,227 s), repete o ganho de ~3× em 976 arquivos particionados pequenos (9,344 s → 2,945 s), acelera leituras frias em SSD local M4 Max em ~1,5× (1,321 s → 0,883 s) e reduz um scan CSV de 80,89 GB em quase 20× (877,563 s → 45,264 s).

### Teoria Completa e Raciocínio

Para quantificar o impacto real sem artefatos de cache, o DuckDB executou o benchmark TPC-H Query 6 em SF100 (`lineitem` = 600.037.902 linhas, gravado em arquivo único por tabela nas rodadas principais de Parquet e CSV) armazenado no S3 e consultado de uma EC2 `r7i.16xlarge` na mesma região (64 vCPUs, 512 GB RAM, NIC de 25 Gbit/s). Cada teste rodou 5 vezes reportando o tempo médio com `SET enable_external_file_cache = false;` para garantir leitura direta do S3 em toda execução. A vazão da NIC foi amostrada do contador de bytes recebidos a cada 50 ms, e o teto de 25 Gbit/s foi confirmado de forma independente tanto por leitura completa no DuckDB quanto com o utilitário `s5cmd`.

No arquivo Parquet único de ~22 GB (~4.880 row groups, ~122.880 linhas/RG), o DuckDB v1.5.5 síncrono ficou preso em ~5 Gbit/s e levou 8,230 s por não manter requisições suficientes em voo. A v2.0.0-dev padrão com governança de memória derrubou a média para 2,844 s (quase 3× mais rápida), subindo para ~17–18 Gbit/s e depois 22–25 Gbit/s. O ajuste fino para a máquina — travando read-ahead em 64 jobs em voo mais `SET async_threads=48; SET http_retries=8; SET http_retry_wait_ms=50; SET http_retry_backoff=2` — manteve menos conexões mais quentes com retries baratos, eliminando variância e cravando os 25 Gbit/s quase continuamente para atingir 2,227 s (21,7% mais rápido que a v2.0.0-dev padrão e ~3,7× sobre a v1.5.5). Em todas as execuções, os traces da NIC também revelaram latência inicial antes da transferência principal: algumas centenas de milissegundos para abrir conexão, realizar o primeiro handshake TLS e abrir o arquivo, um pequeno pico baixando o footer Parquet e mais algumas centenas de milissegundos processando os metadados do footer — apontados como alvo de otimização antes da v2.0.

Dois cenários contrastantes de Parquet delimitam onde o I/O assíncrono brilha. Primeiro, em arquivos particionados pequenos — 976 arquivos Parquet com 5 row groups cada (~615.000 linhas e ~22 MB por arquivo) — a v2.0.0-dev reduziu a Q6 de 9,344 s para 2,945 s (~3× mais rápida), provando que o read-ahead paraleliza bem entre quase mil arquivos sem engargalar em abertura de arquivos ou leitura de footers. Segundo, em leituras frias de SSD local (MacBook Pro Apple M4 Max, 14 núcleos, 36 GB RAM, limpando o cache do SO com o comando `purge` do macOS entre rodadas), o tempo caiu de 1,321 s para 0,883 s (~1,5× mais rápido, redução de ~33%) — ganho bem menor que no EC2/S3 pela latência muito menor e banda maior do SSD, sendo desprezível em execuções quentes com cache do SO.

O maior ganho ocorreu no arquivo CSV SF100 de 80,89 GB: o tempo médio despencou de 877,563 s (~878 s) na v1.5.5 para 45,264 s (~45 s) na v2.0.0-dev — quase 20× mais rápido — mesmo usando o read-ahead padrão governado por memória (sem ajuste fino para saturar 25 Gbit/s na média). Como o CSV é orientado a linhas, a Q6 precisa transferir muito mais bytes em leituras de buffers de tamanho fixo sem poda de colunas, amplificando o valor das leituras remotas concorrentes.

### Princípio e Regra

- **Faça Benchmark Contra o Teto da NIC e Calibre Conexões Quentes e Retries:** Sempre valide otimizações de scan remoto com cache desligado contra um teto de banda da NIC verificado independentemente, e então calibre número de conexões e backoff de retries para minimizar variância em regime permanente e expor lacunas ocultas de startup/footer. *(Médias de tempo total escondem se o atraso está no startup TLS/footer, rampa lenta, rotatividade de conexões ou travamentos em retries; telemetria de 50 ms da NIC aponta exatamente qual fase é o gargalo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Setup de benchmark: TPC-H Q6 em SF100 (`lineitem` = 600.037.902 linhas, arquivo único por tabela nas rodadas principais) no S3, EC2 `r7i.16xlarge` (64 vCPUs, 512 GB RAM, mesma região), média de 5 execuções, `SET enable_external_file_cache=false;`.
- Parquet único (~22 GB, ~4.880 RGs, ~122.880 linhas/RG): v1.5.5 = 8,230 s (~5 Gbit/s), v2.0.0-dev padrão = 2,844 s (~3×), v2.0.0-dev ajustado = 2,227 s (-21,7% sobre o padrão, ~3,7× sobre v1.5.5).
- Parâmetros ajustados: limite de 64 jobs em voo (`read_ahead_depth=64`) + `SET async_threads=48; SET http_retries=8; SET http_retry_wait_ms=50; SET http_retry_backoff=2` -> menos conexões mais quentes + retries baratos reduzem variância e quase saturam 25 Gbit/s.
- Amostragem da NIC: contador de bytes recebidos amostrado a cada 50 ms; capacidade de 25 Gbit/s verificada independentemente via leitura completa no DuckDB e com `s5cmd`.
- Overhead inicial observado em todos os experimentos: algumas centenas de ms para conexão + primeiro handshake TLS + abertura do arquivo -> pequeno pico baixando footer -> mais algumas centenas de ms processando o footer antes da transferência principal.
- Disco local frio (MacBook Pro Apple M4 Max, 14 núcleos, 36 GB RAM, `purge` do macOS): v1.5.5 = 1,321 s vs v2.0.0-dev = 0,883 s (~1,5× mais rápido, ~33% de redução); desprezível em execuções quentes com cache.
- Arquivos pequenos (976 arquivos Parquet × 5 RGs, ~615.000 linhas, ~22 MB/arquivo): v1.5.5 = 9,344 s vs v2.0.0-dev = 2,945 s (~3× mais rápido).
- CSV (80,89 GB, read-ahead padrão governado por memória sem tuning): v1.5.5 = 877,563 s vs v2.0.0-dev = 45,264 s (quase 20× mais rápido).

**O que inferimos para engenharia:**
- Assim que a transferência em regime permanente satura 25 Gbit/s (concluindo as leituras projetadas de ~22 GB em ~1,7 s de transferência efetiva), os ~0,5 s de handshake TLS + download e parsing do footer viram ~20%–25% da latência total da query — tornando cache de metadados e pool de conexões as próximas alavancas de maior retorno para queries curtas.
- Reduzir `async_threads` de 256 (padrão `4 * 64`) para 48 melhorou a vazão porque 48 conexões HTTP/TLS aquecidas evitam picos de throttling no S3 e rotatividade de handshakes TLS, mantendo ainda folga acima do produto banda-atraso de um link de 25 Gbit/s na mesma região.

*O harness de benchmark e verificação da NIC a cada 50 ms abaixo é um script original reproduzindo a metodologia do DuckDB (baseline com `s5cmd`, queries frias sem cache e flags ajustadas de S3).*

### Exemplo Prático (Exemplo Criado para Ensino): Harness de Verificação de Saturação de NIC (50 ms) e Tuning de S3

- **Cenário:** Você atualizou um worker analítico em EC2 para o DuckDB v2.0 e quer verificar se os scans Parquet no S3 estão saturando a NIC de 25 Gbit/s da instância ou perdendo tempo em rotatividade de conexões e retries.
- **Implementação:** Primeiro meça o teto de hardware com `s5cmd`, depois amostre `/sys/class/net/<iface>/statistics/rx_bytes` a cada 50 ms comparando configurações padrão e ajustadas do DuckDB com `enable_external_file_cache = false`.

```text
# 1. Establish true hardware ceiling on EC2 -> same-region S3
s5cmd cp s3://bucket/sf100/lineitem.parquet /dev/null

# 2. Sample NIC rx_bytes every 50 ms (outputs Gbit/s time series)
python3 -c '
import time
p = "/sys/class/net/ens5/statistics/rx_bytes"
prev = int(open(p).read()); t0 = time.monotonic()
for _ in range(100):
    time.sleep(0.05)
    cur = int(open(p).read())
    print(f"{time.monotonic()-t0:5.2f}s  {(cur-prev)*8/0.05/1e9:5.2f} Gbit/s")
    prev = cur
' &

# 3. Cold remote scan comparison (disable external cache!)
duckdb -c "
SET enable_external_file_cache = false;
SET read_ahead_depth = 64;
SET async_threads = 48;
SET http_retries = 8;
SET http_retry_wait_ms = 50;
SET http_retry_backoff = 2;
SELECT sum(l_extendedprice * l_discount) FROM read_parquet('s3://bucket/sf100/lineitem.parquet') WHERE ...;
"
```

- **Resultado:** Produz uma curva exata em Gbit/s a cada 50 ms evidenciando lacunas de startup TLS/footer, rampa de subida e se a transferência em regime permanente crava o limite físico da NIC.

### Como Aplicar Passo a Passo

1. Meça primeiro o teto real de banda da instância contra o object storage usando uma linha de base independente como `s5cmd` antes de avaliar a velocidade da query.
2. Desligue caches em benchmarks frios (`SET enable_external_file_cache = false;` para S3 remoto; limpeza de cache do SO como `purge` no macOS para SSD local) e calcule a média em >=5 rodadas.
3. Amostre contadores de bytes recebidos da NIC a cada 50 ms para separar latência inicial de TLS/footer da saturação em regime permanente.
4. Em nós dedicados de alta banda onde o I/O assíncrono padrão exibir variância de vazão, teste menos `async_threads` mais quentes (ex.: 48 em 64 vCPUs) com retries exponenciais baratos (`http_retries=8`, `http_retry_wait_ms=50`, `http_retry_backoff=2`).

- **Onde usar:** Consultas de data lake na nuvem sobre S3/GCS/Blob (Parquet único grande, centenas de arquivos Parquet particionados de ~20 MB ou grandes exportações em CSV UTF-8 não comprimido) e pipelines frios em SSD local.
- **Quando evitar:** Não espere grandes ganhos em cargas quentes já cacheadas pelo SO em SSD local, e não aplique cegamente `read_ahead_depth = 64` em servidores compartilhados multi-tenant com pouca RAM.
- **Verificação:** Confirme que a curva de 50 ms da NIC atinge >=85%–95% do teto medido com `s5cmd` durante o corpo do scan e que o tempo total melhora de forma consistente em 5 iterações sem cache.

### Trade-Offs

- **Parquet vs. CSV em object storage remoto com I/O assíncrono?** Embora o CSV obtenha o ganho relativo mais chamativo (~20×: 877,563 s → 45,264 s), o Parquet ainda termina ~16× mais rápido em tempo absoluto (2,844 s vs. 45,264 s) porque compressão colunar e poda de projeções reduzem o tráfego de 80,89 GB para uma fração de 22 GB.
- **Arquivo único de 22 GB vs. 976 arquivos particionados pequenos (~22 MB) no S3?** Com I/O assíncrono, 976 arquivos pequenos rodam em 2,945 s contra 2,844 s do arquivo único (apenas ~3,5% de overhead), eliminando a penalidade pesada de arquivos pequenos do I/O síncrono (9,344 s vs. 8,230 s) desde que os arquivos ainda contenham vários row groups (~22 MB).

### Erros Comuns e Anti-Padrões

- Deixar `enable_external_file_cache` ou o cache de páginas do SO aquecido durante benchmarks de I/O, confundindo velocidade de RAM com vazão de armazenamento remoto.
- Assumir que mais `async_threads` sempre traz mais vazão no S3 — 256 threads frias podem render menos do que 48 conexões mais quentes com retries rápidos.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Reforça a regra de Ousterhout de medir o caminho crítico real (contadores NIC de 50 ms, lacunas TLS/footer, teto `s5cmd`) em vez de otimizar às cegas.
- **[updates] arch-hard-parts** (managing-analytical-data): Fornece evidência empírica de 2026 de que read-ahead assíncrono lida com quase 1.000 arquivos Parquet particionados de 22 MB no S3 com <4% de overhead frente a um arquivo único.

---

## 5. Abismos de Paralelismo em Row Groups Parquet e Aproveitamento de Núcleos em Queries Concorrentes

- **Seção original:** #### Large Row Groups & #### Concurrent Queries
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/duckdb-asynchronous-io#row-group-parallelism-and-concurrency

> **Em linguagem simples:** I/O assíncrono não consegue inventar paralelismo que o layout do arquivo destruiu: como um row group Parquet é a unidade de paralelismo de scan no DuckDB, reduzir um arquivo de 306 row groups para 1 row group gigante encolhe o arquivo quase pela metade (~21,4 GB → ~12,3 GB), mas desacelera a Q6 em 12× (2,11 s → 25,26 s). Quando o paralelismo é preservado em 4 queries TPC-H concorrentes, o I/O assíncrono resgata ~90% de CPUs ociosas (5,9 → 48,1 núcleos em média) e corta o tempo total em mais da metade (35,8 s → 15,6 s).

### Teoria Completa e Raciocínio

Para mapear os limites do layout físico Parquet sob I/O assíncrono, o DuckDB gerou seis versões em arquivo único da tabela SF100 `lineitem` (600.037.902 linhas) variando apenas o tamanho solicitado do row group (RG) e rodou a TPC-H Q6 no DuckDB v2.0.0-dev (EC2 `r7i.16xlarge` de 64 vCPUs): (1) 122.880 linhas/RG (4.886 RGs, ~4 MB/RG, ~21.600 MB totais) → 2,74 s; (2) 1.966.080 linhas/RG (306 RGs, ~70 MB/RG, ~21.400 MB totais) → 2,11 s (mais rápido); (3) 9.375.593 linhas/RG (64 RGs, ~320 MB/RG, ~20.500 MB totais) → 2,27 s; (4) 62.914.560 linhas/RG (10 RGs, ~1.500 MB/RG, ~14.700 MB totais) → 3,69 s; (5) 150.009.476 linhas/RG (4 RGs, ~3.200 MB/RG, ~12.800 MB totais) → 8,01 s; e (6) 600.037.902 linhas/RG (1 RG, ~12.300 MB/RG, ~12.300 MB totais) → 25,26 s.

Essa curva em U revela uma lei fundamental de analytics na nuvem. Aumentar row groups de ~4 MB para ~70 MB amortiza a latência das requisições HTTP no S3 em transferências maiores, reduzindo a Q6 de 2,74 s para 2,11 s. Porém, um row group é a unidade de paralelismo de scan Parquet no DuckDB, logo o scan deve idealmente expor pelo menos um row group por thread do sistema (64 RGs em 64 vCPUs ainda concluem em 2,27 s). Abaixo de um row group por thread de CPU, o paralelismo colapsa: como as projeções e o layout físico das colunas na Q6 geram duas requisições de busca por row group, 4 RGs expõem apenas ~8 fluxos concorrentes no S3 (8,01 s), e 1 RG reduz o I/O a apenas dois fluxos gigantes (25,26 s). Essa desaceleração de 12× ocorre mesmo com a compressão maior encolhendo o arquivo quase pela metade (~12.300 MB vs. ~21.600 MB) — provando que a banda extra de row groups moderados custa muito menos do que perder paralelismo de fluxos.

O retorno de preservar o paralelismo se amplifica drasticamente sob cargas multiquery concorrentes. Executar simultaneamente as queries TPC-H Q1, Q6, Q9 e Q18 contra o dataset Parquet SF100 no S3 em uma única instância do DuckDB (combinando scans, agregações e joins com perfis distintos de CPU/memória) expôs o quanto o I/O síncrono desperdiça hardware moderno na nuvem. Com memória padrão, a v1.5.5 levou 35,8 s mantendo em média apenas 5,9 dos 64 núcleos ocupados (pico 35,7 núcleos, pico 10,7 Gbit/s, pico RSS 14,5 GB) — ou seja, ~90% da máquina ficou ociosa esperando leituras síncronas no S3. A v2.0.0-dev concluiu as quatro queries em 15,6 s (menos da metade do tempo), com média de 48,1 núcleos, pico em todos os 64,0 núcleos e saturação de 24,9 Gbit/s (pico RSS 20,1 GB).

Sob limites restritos de memória, a mesma carga concorrente permaneceu substancialmente mais rápida com I/O assíncrono: com limite de 16 GB, a v2.0.0-dev terminou em 22,7 s (média 35,2 / pico 63,4 núcleos, 24,8 Gbit/s, 15,7 GB RSS) contra 35,6 s da v1.5.5 (média 6,1 / pico 25,7 núcleos, 17,4 Gbit/s, 14,1 GB RSS); com limite de 8 GB, a v2.0.0-dev terminou em 24,2 s (média 30,3 / pico 63,7 núcleos, 25,0 Gbit/s, 11,5 GB RSS) contra 35,9 s da v1.5.5 (média 6,9 / pico 38,8 núcleos, 16,8 Gbit/s, 10,4 GB RSS). Mesmo quando a governança de memória reduz o read-ahead e a Q18 faz spill em disco, o I/O assíncrono continua alcançando o teto de 25 Gbit/s e mantém de 4,4× a 5,8× mais núcleos produtivos.

### Princípio e Regra

- **Exponha Pelo Menos Um Row Group por Thread de Computação:** Dimensione row groups Parquet equilibrando amortização de latência HTTP (~70–320 MB) com o número de núcleos para que todo scan analítico exponha >= 1 row group por vCPU — nunca sacrificando paralelismo de scan por compressão marginal de tamanho. *(A largura de banda em object storage escala com fluxos HTTP concorrentes; quando a contagem de row groups cai abaixo do número de threads, tanto os fluxos de rede quanto os núcleos de CPU colapsam mesmo com menos bytes em disco.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Varredura de Large Row Groups em SF100 `lineitem` (DuckDB 2.0.0-dev, 64 vCPUs): 122.880 linhas/RG (4.886 RGs, ~4 MB, ~21.600 MB) = 2,74 s; 1.966.080 linhas/RG (306 RGs, ~70 MB, ~21.400 MB) = 2,11 s; 9.375.593 linhas/RG (64 RGs, ~320 MB, ~20.500 MB) = 2,27 s; 62.914.560 linhas/RG (10 RGs, ~1.500 MB, ~14.700 MB) = 3,69 s; 150.009.476 linhas/RG (4 RGs, ~3.200 MB, ~12.800 MB) = 8,01 s; 600.037.902 linhas/RG (1 RG, ~12.300 MB, ~12.300 MB) = 25,26 s.
- Um row group é a unidade de paralelismo de scan Parquet no DuckDB; idealmente exponha pelo menos 1 row group por thread do sistema.
- Na Q6, projeções e localização física das colunas geram 2 requisições de busca por RG: 4 RGs expõem apenas ~8 fluxos concorrentes no S3 (8,01 s), e 1 RG reduz o I/O a 2 fluxos gigantes (25,26 s), mesmo comprimindo o arquivo para pouco mais da metade do arquivo de 4.886 RGs.
- TPC-H Q1, Q6, Q9 e Q18 concorrentes em uma instância DuckDB (memória padrão): v1.5.5 = 35,8 s (5,9 média / 35,7 pico CPU, 10,7 Gbit/s pico, 14,5 GB RSS — ~90% ocioso) vs v2.0.0-dev = 15,6 s (48,1 média / 64,0 pico CPU, 24,9 Gbit/s pico, 20,1 GB RSS).
- Q1/Q6/Q9/Q18 concorrentes sob limite de 16 GB: v1.5.5 = 35,6 s (6,1 média / 25,7 pico CPU, 17,4 Gbit/s, 14,1 GB RSS) vs v2.0.0-dev = 22,7 s (35,2 média / 63,4 pico CPU, 24,8 Gbit/s, 15,7 GB RSS).
- Q1/Q6/Q9/Q18 concorrentes sob limite de 8 GB: v1.5.5 = 35,9 s (6,9 média / 38,8 pico CPU, 16,8 Gbit/s, 10,4 GB RSS) vs v2.0.0-dev = 24,2 s (30,3 média / 63,7 pico CPU, 25,0 Gbit/s, 11,5 GB RSS).

**O que inferimos para engenharia:**
- Como o faturamento em nuvem é dominado por segundos de instância de computação muito mais do que economias marginais de armazenamento no S3, compactar tabelas de lakehouse em row groups gigantes de vários GB para economizar ~40% em storage pode paradoxalmente multiplicar o custo de computação em >10× em nós analíticos de 64 vCPUs.
- Escolher cerca de 1M–2M linhas por row group (~70–128 MB comprimidos) atinge o ponto de equilíbrio resiliente: grande o bastante para amortizar latência por requisição no S3 e evitar milhares de GETs minúsculos, mas pequeno o bastante para expor centenas de jobs paralelos em nós de 64–128 vCPUs e manter modesta a memória de pré-busca por job.

*A query SQL de auditoria de layout Parquet abaixo é um diagnóstico original para detectar row groups gigantes sub-particionados antes que estrangulem silenciosamente motores analíticos na nuvem.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria de Paralelismo de Row Groups Parquet e Gate de Recompactação

- **Cenário:** Um time de engenharia de dados compactou uma tabela Parquet no S3 com row groups enormes para reduzir a conta de storage, e a latência das queries em workers DuckDB v2.0 de 64 vCPUs regrediu subitamente em 5×–10×.
- **Implementação:** Inspecione `parquet_metadata()` no dataset do S3 para comparar a contagem total de row groups com o número de vCPUs dos workers e o tamanho comprimido mediano por RG, reescrevendo partições fora do padrão visando ~1M–2M linhas/RG (~70–128 MB).

```text
-- Audit row-group parallelism for a 64-vCPU cloud worker
WITH rg_stats AS (
  SELECT
    file_name,
    row_group_id,
    max(row_group_num_rows) AS rg_rows,
    sum(total_compressed_size) / (1024.0 * 1024.0) AS rg_mb
  FROM parquet_metadata('s3://bucket/lake/lineitem/*.parquet')
  GROUP BY file_name, row_group_id
)
SELECT
  count(*) AS total_row_groups,
  round(avg(rg_rows)) AS avg_rows_per_rg,
  round(median(rg_mb), 1) AS median_rg_mb,
  CASE
    WHEN count(*) < 64 THEN 'FAIL: fewer RGs than 64 vCPUs (parallelism cliff)'
    WHEN median(rg_mb) > 512 THEN 'WARN: oversized RGs hurt prefetch memory & streams'
    ELSE 'OK: healthy scan parallelism'
  END AS layout_status
FROM rg_stats;

-- Rewrite toward the ~70 MB / ~2M-row sweet spot
COPY (SELECT * FROM read_parquet('s3://bucket/lake/lineitem/*.parquet'))
TO 's3://bucket/lake/lineitem_opt.parquet'
(FORMAT PARQUET, ROW_GROUP_SIZE 1966080);
```

- **Resultado:** Detecta automaticamente row groups gigantes com baixo paralelismo durante a compactação de tabelas, restaurando >=1 RG por vCPU para que o I/O assíncrono sature todos os 64 núcleos e o link de 25 Gbit/s.

### Como Aplicar Passo a Passo

1. Audite os metadados Parquet (`parquet_metadata`) das tabelas quentes do lakehouse para garantir total de row groups >= número máximo de vCPUs dos workers (idealmente 2×–5× vCPUs para balanceamento).
2. Mire em row groups comprimidos de ~70–320 MB (~1M–2M linhas em tabelas fato típicas) em vez de row groups gigantes de vários GB ou fragmentos menores que 5 MB.
3. Meça concorrência multiquery (não apenas latência de query isolada) acompanhando tempo total, núcleos de CPU médios/pico, banda de pico na NIC e pico de RSS no SO.
4. Impeça que jobs de compactação focados em storage fundam row groups acima de 512 MB, salvo em tabelas estritamente arquivísticas raramente consultadas.

- **Onde usar:** Pipelines de compactação de lakehouses (DuckLake, Iceberg, Delta, Parquet puro no S3) alimentando motores analíticos multicore (16–128+ vCPUs) e clusters concorrentes de BI/analytics.
- **Quando evitar:** Tabelas frias de arquivamento/compliance consultadas raramente onde o custo de armazenamento supera o tempo de query, ou tabelas minúsculas (<50 MB no total) em que um único row group já termina em milissegundos.
- **Verificação:** Verifique `total_row_groups >= worker_vcpus` em `parquet_metadata()` e confirme que executar 4 queries concorrentes utiliza >50% dos núcleos de CPU em média enquanto atinge pico próximo ao limite de banda da NIC.

### Trade-Offs

- **Compressão máxima Parquet (1–4 RGs gigantes) vs. RGs paralelizáveis (64–306 RGs)?** Colapsar `lineitem` SF100 para 1 RG reduz o storage de ~21,4 GB para ~12,3 GB (~42% menor), mas destrói o paralelismo de fluxos e infla a Q6 em 12× (2,11 s → 25,26 s). Em tabelas analíticas ativas, pagar por arquivos moderadamente maiores economiza muito mais em latência e custo de computação.
- **Row groups minúsculos (~4 MB / 4.886 RGs) vs. row groups médios (~70 MB / 306 RGs)?** Row groups muito pequenos preservam alto paralelismo e poda fina por min/max, mas pagam latência extra por requisição no S3 e maior overhead de metadados no footer (2,74 s vs. 2,11 s com RGs de ~70 MB).

### Erros Comuns e Anti-Padrões

- Otimizar compactação de tabelas Parquet apenas para o menor tamanho de arquivo no S3, reduzindo sem perceber os row groups abaixo do número de vCPUs e causando regressão de 4×–12× na latência.
- Avaliar uma atualização de motor de banco em uma única query trivial sem testar cargas mistas concorrentes (scans + joins + agregações) sob limites realistas de memória.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (managing-analytical-data): Adiciona uma invariante concreta de layout físico para lakehouses na nuvem: a contagem de row groups Parquet deve permanecer >= contagem de threads de computação para que o armazenamento desacoplado não colapse em I/O de fluxo único.
- **[confirms] philosophy-design** (designing-for-performance): Confirma que sub-otimizações locais (maximizar taxa de compressão isoladamente) podem degradar severamente a performance ponta a ponta quando quebram o paralelismo.

---

## Diagramas e Modelos Visuais

### Figure 4 (Inspected Read-Ahead Cycle SVG) — Ciclo da Fila de Read-Ahead Sem Produtor e Parking Cooperativo no DuckDB

- **O que mostra:** O ciclo de vida ponta a ponta de um job de read-ahead: qualquer worker regular buscando trabalho de scan produz o job 14 (2 tarefas de busca agendadas imediatamente antes da admissão na fila), os jobs [13, 12, 11] ficam em ordem de reivindicação, dois workers `ASYNC` executam as buscas do job 11 bloqueados no S3 até o contador de I/O do job 11 chegar a 0, desbloqueando a tarefa estacionada reivindicada por um worker regular — enquanto a reivindicação libera na hora uma vaga na fila para qualquer worker reabastecer.
- **Como ler:** Siga no sentido horário a partir do topo esquerdo: o worker regular de CPU produz um job e despacha as buscas imediatamente → o job entra no final da fila em ordem de reivindicação → as buscas do job da frente rodam em paralelo no pool `ASYNC` (bloqueadas no S3) → um worker regular reivindica o job mais antigo (liberando uma vaga pela seta tracejada de retorno) e decodifica ou estaciona até o contador zerar (seta de desbloqueio).
- **Insight central:** Não existe thread produtora dedicada e nenhum worker regular dorme esperando o S3: o reabastecimento de vagas é oportunista na reivindicação, a conclusão das buscas é fora de ordem via contador atômico e tarefas estacionadas podem retomar em qualquer worker regular.

```text
+------------------------+     produces job 14      +-----------------------------------------+
|   any regular worker   | --(2 fetch tasks sched   |     read-ahead job queue (claim order)  |
| looking for scan work  |   before queue admit)--> |  back: [job 13] -> [job 12] -> [job 11] |
+------------------------+                          +--------------------+-----------+--------+
            ^                                                            |           |
            |       claim releases the slot; any worker may refill       |           | job 11's
            +------------------------------------------------------------+           | fetch tasks
                                                                         |           v
                                                    claim oldest         |  +---------------------+
                                                          |              |  | ASYNC worker (S3)   |
                                                          v              |  | ASYNC worker (S3)   |
                                     +---------------------------------+ |  +----------+----------+
                                     |  regular worker runs scan task  | |             |
                                     | claims job 11; decodes after IO | |             v
                                     | (if pending: parks; resumes on  | |  +---------------------+
                                     |       ANY regular worker)       | |  | job 11 countdown=0  |
                                     +----------------+----------------+ |  +----------+----------+
                                                      ^                  |             |
                                                      +--- unblocks parked scan task --+
```

### Figure 5 (Inspected 3-Way Network Throughput SVG) — Vazão de Rede S3 no TPC-H Q6 SF100: Síncrono v1.5.5 vs. Assíncrono v2.0.0-dev Padrão e Ajustado

- **O que mostra:** Vazão da NIC (0–25 Gbit/s, amostrada a cada 50 ms) ao longo do tempo em três execuções na EC2 `r7i.16xlarge` (limite de 25 Gbit/s): v2.0-dev ajustado (verde) crava platô plano de 25 Gbit/s (~0,5–2,2 s, média 2,227 s); v2.0-dev padrão governado por memória (azul) sobe para ~17–18 Gbit/s e depois ~22–25 Gbit/s (~0,6–2,6 s, média 2,844 s); v1.5.5 síncrono (laranja) oscila em torno de ~5 Gbit/s até ~9,1 s (média 8,230 s), com todos exibindo o pequeno pico inicial de download do footer e lacunas de startup.
- **Como ler:** Leia da esquerda para a direita do início (0 s) ao fim da query: observe a lacuna inicial de ~0,1–0,6 s (conexão/TLS → pequeno pico do footer → parsing do footer) e compare a altura vertical (saturação em Gbit/s) e a extensão horizontal (tempo de execução) das três curvas frente ao teto tracejado de 25 Gbit/s.
- **Insight central:** O I/O síncrono desperdiça 80% do link de 25 Gbit/s (~5 Gbit/s); o I/O assíncrono padrão recupera ~3× de velocidade automaticamente, e ajustar conexões mais quentes + retries baratos elimina rampa e variância para cravar os 25 Gbit/s — deixando o startup TLS/footer como próximo gargalo visível.

```text
Gbit/s
 25 |--[Network limit: 25 Gbit/s (r7i.16xlarge NIC)]-------------------------
    |      /============\   <-- v2.0-dev Tuned (2.227 s, flat 25 Gbit/s)
 20 |     |       /^^^\ |
    |     |  /^^^/     \|   <-- v2.0-dev Default (2.844 s, 17-18 -> 22-25)
 15 |     | |           |
 10 |     | |           |
  5 |     | |  /\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\  v1.5.5
    |  ^  | | /  (sync ~5 Gbit/s, mean 8.230 s)                    \
  0 +--+--+-+-+---------+---------+---------+---------+-------------+--> Time (s)
    0  ^    1           2         4         6         8             9
       +-- TLS/open gap -> footer bump -> footer-parse gap
```

## DuckDB v1.5.5 (Síncrono) vs. v2.0.0-dev (I/O Assíncrono) nas Cargas TPC-H SF100

| Carga e Armazenamento | v1.5.5 (Síncrono) | v2.0.0-dev (Assíncrono) | Ganho e Mecanismo Principal |
| --- | --- | --- | --- |
| Parquet único (~22 GB, S3, EC2 r7i.16xlarge) | 8,230 s (~5 Gbit/s) | 2,844 s padrão / 2,227 s ajustado | ~3× padrão / ~3,7× ajustado (25 Gbit/s saturado com 64 jobs, 48 threads async, retries baratos) |
| 976 Arquivos Parquet Pequenos (~22 MB cada, S3) | 9,344 s | 2,945 s | ~3× mais rápido; read-ahead paraleliza entre arquivos sem gargalo em abertura/footer |
| SSD Local Frio (M4 Max, 14 núcleos, `purge`) | 1,321 s | 0,883 s | ~1,5× mais rápido (~33% redução); ganho menor pela baixa latência do SSD, desprezível quente |
| Concorrentes Q1+Q6+Q9+Q18 (S3, padrão / 16 GB / 8 GB) | 35,8 s / 35,6 s / 35,9 s (~6 núcleos médios) | 15,6 s / 22,7 s / 24,2 s (48,1 / 35,2 / 30,3 núcleos) | >2× mais rápido no padrão; resgata ~90% de CPUs ociosas; governador reduz RSS (20,1→15,7→11,5 GB) a ~25 Gbit/s |
| CSV Único (80,89 GB UTF-8, S3, sem tuning) | 877,563 s | 45,264 s | Quase 20× mais rápido; volume orientado a linhas e buffers de tamanho fixo amplificam concorrência remota |
| Extremo de Row Groups Parquet (306 RGs vs. 1 RG, S3) | — (varredura v2.0.0-dev) | 2,11 s (306 RGs, ~21,4 GB) vs. 25,26 s (1 RG, ~12,3 GB) | Penalidade de 12× quando RGs < vCPUs (2 fluxos gigantes); paralelismo vence compressão |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] arch-hard-parts#managing-analytical-data** (2026-07-31): Atualiza o Cap. 14 de SAHP sobre data lakes desacoplados na nuvem com evidência empírica de 2026 do DuckDB v2.0: separar computação (EC2) de object storage (S3) deixa ~90% dos núcleos de CPU ociosos sob leituras síncronas, a menos que o motor use read-ahead assíncrono governado por memória E as tabelas mantenham >=1 row group Parquet por vCPU (faixa ótima de ~70–320 MB).
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-07-31): Confirma o princípio de performance no caminho crítico de Ousterhout: perfilar contadores reais de NIC a cada 50 ms contra uma linha de base de 25 Gbit/s no `s5cmd` identifica na hora inanição por I/O síncrono, lacunas de startup TLS/footer e o paradoxo em que maximizar compressão Parquet (1 RG gigante) desacelera queries em 12× ao destruir o paralelismo.
- **[CONFIRMS] pragmatic-programmer#concurrency** (2026-07-31): Confirma o design de concorrência do Cap. 6 de PRAG por meio da separação limpa no DuckDB entre workers de computação `REGULAR` e threads de I/O `ASYNC` superdimensionadas, coordenadas por fila sem produtor, contadores atômicos por job e parking cooperativo de tarefas.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-07-31): Confirma o Cap. 6 de FSA2 sobre governança ativa e fidelidade de medição: o DuckDB governa segurança de memória dinamicamente por um gerenciador compartilhado que reduz o read-ahead sob pressão, ao mesmo tempo provando que medições de RSS no SO precisam considerar detalhes do alocador como a retenção de ~1 segundo de páginas liberadas do jemalloc.
