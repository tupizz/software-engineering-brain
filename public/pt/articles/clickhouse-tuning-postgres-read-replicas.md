# ART-30 · Mais carga é mais rápido: Fazendo tuning de réplicas de leitura no Postgres

> Por que réplicas de leitura do PostgreSQL baseadas em arquivamento de WAL exibem uma curva de lag em U — lentas quando ociosas, rápidas sob carga moderada — e os trade-offs exatos de rede, CPU e latência de cauda ao tuná-las para menos de um segundo.

- **Autor / Organização:** Colton Shepard · ClickHouse
- **Publicado em:** 2026-11-17
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://clickhouse.com/blog/tuning-postgres-read-replicas
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-tuning-postgres-read-replicas
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/17 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times de engenharia que testam réplicas de leitura do PostgreSQL baseadas em arquivamento de WAL em ambientes de baixo tráfego ou staging frequentemente enfrentam atrasos surpreendentes de 30 a 60 segundos e assumem que a arquitetura está quebrada — ou baixam agressivamente timeouts e intervalos de polling sem perceber que disparam contas enormes de rede cross-AZ em HA, picos de CPU na réplica e cascatas na latência de cauda p99.
- **Público-alvo:** Engenheiros de confiabilidade de banco de dados (DBREs), arquitetos de backend, times de plataforma operando PostgreSQL gerenciado ou próprio com backups WAL-G/object storage e engenheiros de performance equilibrando lag de replicação versus custo de infraestrutura.
- **Argumento central:** Réplicas de leitura do PostgreSQL alimentadas por arquivamento de WAL produzem uma curva de lag em U em função da taxa de escrita porque segmentos são enviados ao atingir 16 MB ou archive_timeout (60 s), o que vier primeiro: tráfego baixo espera o timer, carga moderada entra na zona ideal de sub-segundo a ~3 s e escrita extrema satura o upload do arquivo. Tuning sensato (archive_timeout=5s, wal_retrieve_retry_interval=500ms) resolve o lag sob baixa carga de forma segura, enquanto descer abaixo de ~1 s esbarra no piso de ~0,8 s de re-fetch do WAL-G, multiplica o tráfego cross-AZ de HA síncrono (>1 TB/dia em 2 s) e piora o p99 — mantendo o arquivamento como padrão mais seguro para réplicas de leitura, enquanto a replicação por streaming fica reservada aos standbys de HA.
- **Progressão:** O artigo parte de um relato de cliente sobre lag alto no ClickHouse Managed Postgres, faz benchmark do PG 18.6 padrão para revelar a curva em U de throughput versus lag, faz tuning sistemático de archive_timeout e wal_retrieve_retry_interval dissecando o ciclo de re-fetch de ~0,8 s do WAL-G e os custos de rede HA/CPU, avança para experimentos 'menos sensatos' com loops sub-segundo de pg_switch_wal() e hack do daemon WAL-G, e fecha comparando o melhor caso de arquivamento (~890–960 ms p99) contra replicação por streaming (20 ms p99) para justificar separar réplicas de leitura (arquivamento) de standbys de HA (streaming).

### Como Explicar para Humanos

Pense no envio de arquivos WAL como uma van de aeroporto que só sai quando enche os 16 lugares ou depois de esperar 60 segundos. Quando o terminal está vazio (staging ou baixa carga), um passageiro sozinho espera até um minuto — logo, colocar mais passageiros literalmente faz a viagem ficar mais rápida, até chegar gente demais e o despacho de bagagens (upload do arquivo) engarrafar. Baixar o timer de saída para 5 segundos resolve a espera no terminal vazio com segurança, mas despachar vans quase vazias a cada 250 milissegundos congestiona o embarque e explode sua conta de pedágio.

### Como Operacionalizar em LLMs

Aplique este artigo sempre que diagnosticar lag de réplica de leitura no PostgreSQL ou escolher entre arquivamento de WAL e replicação por streaming: primeiro meça sob vazão realista de escrita, pois o lag por arquivamento forma uma curva em U (lento ocioso por causa do archive_timeout, rápido entre 12–50 MB/s e lento novamente quando o upload satura). Use `archive_timeout=5s` e `wal_retrieve_retry_interval=500ms` como ponto de partida seguro; antes de reduzir mais, calcule a amplificação de rede em HA síncrono (16 MB × num_standbys / archive_timeout) e considere o re-fetch de segmento não persistido (~0,8 s de piso no WAL-G) e a CPU guiada por taxa de polling. Evite loops sub-segundo de `pg_switch_wal()` (que pioram o p99 e custam 12–17% de TPS no primário) e dependências externas de daemon no `restore_command`; use streaming para standbys de HA (20 ms p99) e mantenha arquivamento em réplicas de leitura, salvo quando frescor sub-segundo superar os riscos de bloat no VACUUM, disco cheio por slot, carga no primário e fragilidade em failover.

## Princípios Centrais

- **O Lag de Réplica por Arquivo WAL Segue uma Curva em U:** Como o PostgreSQL troca segmentos WAL ao atingir 16 MB ou archive_timeout (o que vier primeiro), o lag dispara nos dois extremos — tráfego ocioso trava no timer enquanto picos de escrita saturam o upload — tornando ambientes ociosos de staging um mau proxy do lag em produção.
- **Orce a Amplificação de Rede HA Cross-AZ e os Re-Fetches de Polling Antes de Baixar Timers:** Cada troca forçada de WAL envia um segmento completo de 16 MB para cada standby de HA síncrono, e cada polling sem novo arquivo baixa e descompacta novamente o segmento anterior na réplica — transformando tuning agressivo de timers em conta oculta de rede e gasto fixo de CPU.
- **Troca Forçada Sub-Segundo de WAL Inverte a Latência de Cauda p99:** Quando as trocas de WAL ficam mais rápidas que a latência de busca por segmento (~0,8 s no ciclo sequencial de polling), atrasos transitórios viram cascatas de segmentos enfileirados — melhorando brevemente a mediana enquanto pioram o p99 e custam ~12–17% do throughput do primário.
- **Combine o Mecanismo de Replicação ao Papel do Nó: Arquivo para Réplicas de Leitura, Streaming para HA:** Use arquivamento de WAL para réplicas de leitura para isolar o primário de bloat no VACUUM, slots travados, carga extra e quebra em failover; reserve a replicação por streaming para standbys de HA sem leituras e com hardware idêntico, onde 20 ms de lag minimizam o tempo fora do ar.

---

## 1. Por Que Carga Baixa Deixa Réplicas de Leitura por Arquivo Mais Lentas no Postgres

- **Seção original:** TL;DR & Introduction (L65-L74)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-tuning-postgres-read-replicas#archive-shipping-and-low-load-paradox

> **Em linguagem simples:** Quando uma réplica de leitura do Postgres se sincroniza lendo arquivos WAL do object storage de backup em vez de fazer streaming direto do primário, o Postgres só envia um segmento WAL ao acumular 16 MB de escritas ou passar 60 segundos. Em um banco ocioso de staging, mudanças ficam retidas por até um minuto — logo, a réplica literalmente fica mais rápida quando chega carga real de escrita.

### Teoria Completa e Raciocínio

Réplicas de leitura relacionais separam tráfego somente-leitura das escritas no primário ou escalam capacidade de leitura espelhando as mutações do primário em um ou mais standbys. O PostgreSQL oferece dois mecanismos clássicos: replicação por streaming (enviando mudanças de WAL quase em tempo real por conexão direta entre primário e réplica) e envio por arquivamento de WAL (reaproveitando os segmentos WAL já enviados ao object storage para backups). O ClickHouse Managed Postgres escolhe intencionalmente o arquivamento de WAL como padrão para réplicas de leitura porque o streaming impõe riscos operacionais ao primário detalhados adiante.

O envio por arquivamento traz duas consequências arquiteturais imediatas. Primeiro, é naturalmente mais lento que um stream TCP ao vivo, pois as mudanças precisam fechar um segmento, subir ao object storage e ser buscadas e restauradas pela réplica. Segundo, sem uma conexão de streaming de volta ao primário, a réplica não pode usar `hot_standby_feedback`; consequentemente, consultas longas na réplica bloqueiam o replay de WAL até terminarem ou atingirem timeout.

O paradoxo contra-intuitivo de que 'mais carga é mais rápido' nasce diretamente da regra de eficiência de segmentos WAL do PostgreSQL. Nos padrões embarcados do ClickHouse Managed Postgres, o PostgreSQL troca e arquiva um segmento WAL a cada 16 MB de alterações ou 60 segundos, o que ocorrer primeiro. Em produção com tráfego moderado, as escritas preenchem 16 MB rapidamente — os segmentos são despachados continuamente e o lag costuma ficar em poucos segundos. Já em testes iniciais de plataforma, staging ou cenários de baixa escrita, os 16 MB demoram a encher e uma escrita pode ficar presa no primário por até 60 segundos antes de ser arquivada.

O resumo inicial de Colton Shepard enquadra toda a investigação: o lag padrão é menor do que o senso comum sugere quando há tráfego real; um ponto de partida relativamente seguro para quem se importa com lag é `archive_timeout=5s` combinado com `wal_retrieve_retry_interval=500ms`; é possível alcançar lags drasticamente menores aceitando trade-offs pesados; e algumas dessas opções podem gerar contas altas de rede em configurações de HA síncrono.

### Princípio e Regra

- **Separe Lag de Ociosidade Limitado por Timer de Lag em Regime Permanente:** Nunca diagnostique nem descarte uma réplica de leitura por arquivo WAL com base apenas em testes ociosos ou de baixa escrita em staging; verifique antes se o lag observado está limitado pelo gatilho de 16 MB / `archive_timeout`. *(Arquiteturas de envio por lote-ou-timeout sofrem naturalmente o pior atraso de agrupamento quando o tráfego tende a zero, mascarando sua latência real abaixo de 3 segundos sob taxas normais de escrita em produção.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A investigação foi motivada por um usuário do ClickHouse Managed Postgres relatando atraso inesperado em réplica de leitura, algo tipicamente descoberto em fases iniciais de teste com baixa vazão.
- O ClickHouse Managed Postgres adota arquivamento de WAL por padrão (reutilizando o WAL de backup) em vez de streaming; sem conexão de streaming não há `hot_standby_feedback`, logo consultas longas na réplica bloqueiam o replay até concluírem ou darem timeout.
- A configuração padrão troca segmentos WAL a cada 16 MB de mudanças ou 60 segundos, o que vier primeiro; carga moderada em produção atinge 16 MB rápido (poucos segundos de lag), enquanto baixo throughput pode esperar até 60 segundos.
- Ponto de partida seguro no TL;DR: `archive_timeout=5s` e `wal_retrieve_retry_interval=500ms`; alerta que algumas opções geram contas altas de rede com HA síncrono.

**O que inferimos para engenharia:**
- Em qualquer pipeline de lote-mais-timeout (linger.ms no Kafka, arquivamento WAL, coletores de log), times de QA avaliando latência com transações sintéticas isoladas medirão sistematicamente o teto do timeout em vez da latência real de produção.
- Como réplicas por arquivo não têm `hot_standby_feedback`, times rodando consultas analíticas pesadas nelas devem calibrar explicitamente `max_standby_archive_delay` para escolher entre cancelar consultas longas ou aceitar pausas no replay.

*A verificação SQL diagnóstica abaixo é uma criação original para diferenciar rapidamente o atraso por timer de arquivamento em ociosidade de travamentos reais no replay da réplica.*

### Exemplo Prático (Exemplo Criado para Ensino): Diagnosticando Lag de Timer Ocioso vs. Conflito de Replay em Réplica de Leitura

- **Cenário:** Um desenvolvedor testando uma réplica de leitura recém-provisionada em staging insere uma linha e reclama que ela levou ~45 segundos para aparecer na réplica.
- **Implementação:** Inspecione `archive_timeout`, a taxa de geração de WAL (MB/s) e a cadência de arquivamento no primário junto com `wal_retrieve_retry_interval` e consultas longas ativas na réplica antes de mudar a arquitetura de replicação.

```text
-- On PRIMARY: inspect timer config & recent WAL fill rate
SHOW archive_timeout;
SHOW wal_segment_size;
SELECT archived_count, last_archived_wal, last_archived_time,
       now() - last_archived_time AS time_since_last_archive
FROM pg_stat_archiver;

-- Compute current WAL generation rate (sample over 10s)
-- If WAL rate << 16 MB / archive_timeout (e.g. < 0.27 MB/s @ 60s),
-- lag is timer-bound, NOT a replica throughput bottleneck.

-- On REPLICA: check poll interval & replay-blocking queries
SHOW wal_retrieve_retry_interval;
SHOW max_standby_archive_delay;
SELECT now() - pg_last_xact_replay_timestamp() AS replay_lag,
       pg_is_wal_replay_paused();
```

- **Resultado:** Confirma imediatamente se o lag vem de baixo volume de WAL batendo no timer de 60 s (resolvível com `archive_timeout=5s` + `wal_retrieve_retry_interval=500ms`) ou de consultas longas bloqueando o replay de arquivo.

### Como Aplicar Passo a Passo

1. Verifique se suas réplicas de leitura usam envio de arquivo WAL (`restore_command` sem `primary_conninfo`) ou replicação por streaming.
2. Meça a taxa de geração de WAL no primário em MB/s e compare com `16 MB / archive_timeout` (0,27 MB/s em 60 s) antes de escalar um incidente de lag.
3. Verifique se consultas longas na réplica estão bloqueando o replay devido à ausência de `hot_standby_feedback`.
4. Se frescor sob baixa carga for necessário (ex.: staging ou UX de leitura após escrita em horários calmos), comece com `archive_timeout=5s` e `wal_retrieve_retry_interval=500ms`.

- **Onde usar:** Qualquer cluster PostgreSQL que use arquivamento de WAL (WAL-G, pgBackRest, S3/GCS) para alimentar réplicas de leitura — especialmente durante onboarding, validação em staging ou janelas noturnas de baixa escrita.
- **Quando evitar:** Clusters que já rodam réplicas de leitura por streaming síncrono ou assíncrono (onde os bytes de WAL fluem continuamente sem esperar o fechamento de segmentos de 16 MB).
- **Verificação:** Confirme via `pg_stat_archiver` que `last_archived_time` avança a cada ~5 s sob carga ociosa após o tuning e que o lag da réplica cai da faixa de ~30–60 s para ~3–6 s.

### Trade-Offs

- **Manter `archive_timeout` padrão de 60 s vs. baixar para 5 s para frescor sob baixa carga?** Manter 60 s minimiza a troca de segmentos WAL quase vazios e tráfego HA cross-AZ em baixa carga, confiando no volume de produção para reduzir o lag naturalmente; baixar para 5 s corta o lag ocioso em ~10× (para ~3,1 s p50 / 5,7 s p99) com custo modesto de CPU e rede.
- **Aceitar bloqueio de replay em consultas longas na réplica vs. habilitar streaming + `hot_standby_feedback`?** O arquivamento protege totalmente o primário contra bloat de VACUUM, deslocando o trade-off para a réplica (onde consultas longas ou pausam o replay ou são canceladas por timeout).

### Erros Comuns e Anti-Padrões

- Fazer benchmark de uma réplica por arquivamento com um único INSERT manual em staging vazio e concluir que a arquitetura tem lag permanente de 60 segundos.
- Trocar toda a frota de produção para réplicas de leitura por streaming apenas para resolver um atraso em staging ocioso, ignorando bloat de VACUUM e risco de disco cheio por slots no primário.

### Conexões no Cérebro

- **[extends] arch-hard-parts** (distributed-data-access): Adiciona um mecanismo concreto de envio de WAL no PostgreSQL aos padrões de replicação de leitura de SAHP, mostrando como semânticas de lote (16 MB ou timeout) criam lag não monotônico.

---

## 2. A Curva Base em U: Medindo o Lag em Todos os Regimes de Throughput

- **Seção original:** Baseline tests (L76-L82)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-tuning-postgres-read-replicas#baseline-u-shaped-lag-curve

> **Em linguagem simples:** O benchmark do PostgreSQL 18.6 padrão, de ocioso até sem limite (~123 MB/s), revelou uma curva clássica em U: o lag começa alto em 31 s de mediana (62 s p99) quando ocioso, despenca para a zona ideal de 730–940 ms entre 25 e 50 MB/s e volta a subir para 31 s quando o upload do arquivo não acompanha acima de 100 MB/s.

### Teoria Completa e Raciocínio

Para medir o atraso de replicação com precisão sob estresse real sem esconder gargalos atrás de máquinas superdimensionadas, Colton Shepard provisionou instâncias do ClickHouse Managed Postgres em hardware propositalmente pequeno: um primário e uma réplica de leitura, cada um em instâncias `i8g.large` com 16 GB de RAM, 2 vCPUs e 468 GB de SSD NVMe local rodando PostgreSQL 18.6. A carga simulada de escrita foi gerada com `pgbench`, enquanto o lag ponta a ponta foi medido por uma ferramenta de heartbeat que gravava uma linha no primário a cada 200 ms e fazia polling contínuo da mesma tabela na réplica. Assim, até o ponto 'ocioso' (idle) inclui tráfego trivial de heartbeat (1 escrita a cada ~200 ms) e zero carga do `pgbench`.

No meio dos testes, Shepard adicionou 2 standbys de HA com commit síncrono em quórum para refletir topologias de produção. O HA síncrono reduziu o throughput máximo do primário em cerca de 10% — derrubando o pico de geração de WAL de até ~120 MB/s (nota do gráfico: ~123 MB/s sem limite) para ~105 MB/s — sem causar qualquer efeito mensurável no lag da réplica de leitura. Mesmo com apenas 2 vCPUs, sustentar 105–120 MB/s de WAL estressou o mecanismo de arquivamento em nível equivalente a uma produção movimentada.

Com a configuração padrão (`archive_timeout=60s`, `wal_retrieve_retry_interval=5s`), o lag da réplica em função da taxa de escrita de WAL (dentro de ~20% dos alvos) desenha uma curva em U marcante em escala logarítmica. Na perna esquerda ('esperando `archive_timeout`'), a mediana (p50) cai continuamente à medida que a carga cresce: `idle` = 31 s (p99 = 62 s), `0,5 MB/s` = 19 s, `2 MB/s` = 6,7 s, `5 MB/s` = 3,8 s e `12 MB/s` = 2,7 s (o texto resume como ~3 s, já suficiente para a maioria dos casos de produção, com p99 em ~5,2 s).

Na faixa sombreada da 'zona ideal' (`25–50 MB/s`), os segmentos enchem rápido o bastante para serem enviados imediatamente sem sobrecarregar o arquivador: a mediana cai para `940 ms` em `25 MB/s` e atinge o mínimo de `730 ms` em `50 MB/s` (onde o p99 marca `1,9 s`). Passando desse ponto de inflexão, a perna direita do U ('upload do arquivo não acompanha') dispara conforme o upload ao object storage atrasa frente à geração de WAL: a mediana salta para `12 s` em `100 MB/s` e volta a `31 s` no `max` sem limite (~123 MB/s), com o p99 subindo novamente para a faixa de 45–55 s.

### Princípio e Regra

- **Varra Todos os Regimes de Carga para Revelar Gargalos Não Monotônicos:** Faça benchmarks de replicação e pipelines assíncronos por várias ordens de magnitude de vazão — do heartbeat ocioso até a saturação — para expor tanto a inanição por timer quanto o precipício de saturação de upload na mesma curva. *(Testar apenas um nível de tráfego ou dispara falsos alarmes em staging ocioso ou esconde o precipício de saturação de upload que estoura em cargas em lote e migrações.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Ambiente de teste: primário + 1 réplica de leitura no ClickHouse Managed Postgres, PG 18.6, i8g.large (16 GB RAM, 2 vCPU, 468 GB SSD NVMe local); carga via pgbench + heartbeat gravando a cada 200 ms e consultando a réplica continuamente.
- Adicionar 2 standbys de HA com commit síncrono em quórum no meio dos testes cortou o throughput em ~10% (taxa máxima de WAL caiu de ~120 MB/s [nota do gráfico: ~123 MB/s] para ~105 MB/s) sem efeito mensurável no lag da réplica.
- Gráfico 1 na config padrão (`archive_timeout=60s`, `retry=5s`), lag p50 por taxa de escrita WAL (dentro de ~20% do alvo): ocioso 31 s (p99 62 s), 0,5 MB/s 19 s, 2 MB/s 6,7 s, 5 MB/s 3,8 s, 12 MB/s 2,7 s (~3 s no texto), 25 MB/s 940 ms, 50 MB/s 730 ms (p99 1,9 s), 100 MB/s 12 s, máx 31 s.
- A zona ideal fica em 25–50 MB/s, onde segmentos são enviados na hora sem sobrecarregar o upload; a perna direita do U ocorre porque o upload do arquivo não consegue acompanhar.

**O que inferimos para engenharia:**
- Usar uma tabela dedicada de heartbeat consultada continuamente mede o lag real ponta a ponta de visibilidade de dados (incluindo fechamento do segmento, upload ao object storage, espera de polling, download, descompactação e replay), enquanto `pg_last_xact_replay_timestamp()` pode subestimar ou congelar quando não há transações chegando.
- Como o lado direito da curva em U é limitado pela largura de banda/concorrência de upload do arquivo WAL, backfills pesados ou criação de índices acima de 50–100 MB/s exigem maior concorrência de upload (como `WALG_UPLOAD_CONCURRENCY`, citado na nota do Gráfico 6) em vez de diminuir `archive_timeout`.

*O script de sonda de lag por heartbeat abaixo é uma recriação original da metodologia de escrita a cada 200 ms + polling contínuo descrita no artigo para mapear taxas de escrita.*

### Exemplo Prático (Exemplo Criado para Ensino): Sonda de Heartbeat de 200 ms para Medir a Curva em U de Lag Ponta a Ponta

- **Cenário:** Você precisa mapear o lag real p50 e p99 de visibilidade da sua réplica PostgreSQL entre ocioso, 2 MB/s, 12 MB/s, 50 MB/s e pico de escrita no `pgbench` antes de alterar parâmetros de produção.
- **Implementação:** Crie uma tabela pequena de heartbeat com sequência monotônica + timestamp UTC; rode um loop gravador inserindo a cada 200 ms no primário enquanto um loop leitor consulta a réplica continuamente e registra `now() - written_at` para cada novo ID observado.

```text
-- Schema (run once on primary)
CREATE TABLE IF NOT EXISTS replica_heartbeat (
  seq bigserial PRIMARY KEY,
  written_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

# Writer loop (every 200 ms on primary)
while true; do
  psql "$PRIMARY_DSN" -qc "INSERT INTO replica_heartbeat DEFAULT VALUES;"
  sleep 0.2
done &

# Poller loop (continuous on replica, records p50/p99 visibility lag)
LAST_SEQ=0
while true; do
  ROW=$(psql "$REPLICA_DSN" -Atc "
    SELECT seq, EXTRACT(EPOCH FROM (clock_timestamp() - written_at)) * 1000
    FROM replica_heartbeat ORDER BY seq DESC LIMIT 1;")
  SEQ=${ROW%%|*}; LAG_MS=${ROW##*|}
  if [[ "$SEQ" != "$LAST_SEQ" ]]; then
    echo "$(date -u +%FT%TZ),$SEQ,$LAG_MS" >> lag_samples.csv
    LAST_SEQ="$SEQ"
  fi
  sleep 0.02
done
```

- **Resultado:** Produz curvas exatas de p50/p99 em cada faixa de taxa de escrita, revelando tanto o teto do timer ocioso quanto o limiar exato em MB/s onde o upload do arquivo começa a saturar.

### Como Aplicar Passo a Passo

1. Implante um gravador de heartbeat a cada 200 ms + leitor contínuo na réplica para medir a visibilidade ponta a ponta em vez de depender só de estimativas por LSN.
2. Execute `pgbench` em degraus de taxa de escrita WAL (ex.: ocioso, 0,5, 2, 5, 12, 25, 50, 100 MB/s, máx) e plote p50 e p99 em escala logarítmica.
3. Identifique a inclinação da perna esquerda (timer), a zona ideal central e o limiar da perna direita (saturação de upload) no seu hardware e object storage reais.
4. Inclua standbys de HA síncrono realistas no ambiente de teste para que o teto de vazão reflita a produção (~10% menos pico de WAL no teste da ClickHouse).

- **Onde usar:** Planejamento de capacidade, benchmark de plataformas de banco de dados, revisões de prontidão staging-para-produção e diagnóstico de picos esporádicos de lag em migrações ou horários ociosos.
- **Quando evitar:** Executar varreduras de saturação com `pgbench` sem limite diretamente em primários de produção ativos sem um cluster isolado de teste.
- **Verificação:** Verifique se você coletou p50 e p99 em pelo menos 5 pontos de throughput (incluindo ocioso e carga de saturação de upload) e confirmou a sincronização de relógio entre os hosts primário e réplica.

### Trade-Offs

- **Fazer benchmark em hardware pequeno (2 vCPU) vs. instâncias de porte de produção (8+ vCPU)?** Instâncias pequenas de 2 vCPUs tornam barato e fácil saturar pipelines de WAL (atingindo 105–123 MB/s) e expõem regressões relativas de CPU cedo, mas exageram percentuais de custos fixos de CPU em comparação com nós de 8+ cores em produção.
- **Adicionar standbys de HA síncrono em quórum nos benchmarks vs. testar só primário + réplica?** Incluir 2 standbys de HA síncrono em quórum reduz ~10% do pico de vazão (123 → 105 MB/s) e expõe a amplificação massiva de rede cross-AZ de timers agressivos, mesmo sem alterar o lag da réplica por arquivamento.

### Erros Comuns e Anti-Padrões

- Assumir que o lag de réplica cresce linearmente com a carga de escrita — ignorando que carga ociosa pode gerar a mesma mediana de 31 segundos que saturação extrema de 123 MB/s por motivos totalmente opostos.
- Reduzir `archive_timeout` para corrigir lag da perna direita da curva em U durante cargas em lote (quando o gargalo real é banda/concorrência de upload do arquivo, não espera de fechamento de segmento).

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma o princípio de FSA2 de que características operacionais como frescor de dados precisam ser medidas empiricamente em vários regimes de carga com percentis, não presumidas pelos padrões.

---

## 3. Tuning Sensato: archive_timeout, Piso de Polling, Custo de Re-Fetch e Contas de Rede HA

- **Seção original:** Sensible tuning (L84-L106)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-tuning-postgres-read-replicas#sensible-archive-and-poll-tuning

> **Em linguagem simples:** Reduzir `archive_timeout` e `wal_retrieve_retry_interval` juntos derruba o lag ocioso de 31 s para ~1–3 s, mas bate em um piso rígido de ~0,8 s porque o Postgres não persiste localmente arquivos WAL restaurados do arquivo e baixa de novo o segmento N a cada polling sem novidade — enquanto timeouts curtos acumulam >1 TB/dia de tráfego cross-AZ em HA síncrono e elevam a CPU ociosa da réplica.

### Teoria Completa e Raciocínio

Alterar o tamanho de 16 MB do segmento WAL raramente é prático em clusters existentes: só pode ser definido na criação via `initdb --wal-segsize` ou em janela de manutenção com `pg_resetwal --wal-segsize`. Por isso, as duas alavancas práticas em réplicas por arquivamento são `archive_timeout` (tempo máximo de espera antes de forçar troca e arquivamento do segmento) e `wal_retrieve_retry_interval` (tempo de espera após não encontrar o próximo segmento WAL — na prática, o intervalo de polling da réplica).

Testar quatro combinações (`archive_timeout / wal_retrieve_retry_interval`) de ocioso até 12 MB/s trouxe ganhos fortes no início seguidos de retornos decrescentes (Gráfico 2): **Stock (`60s / 5s`)** = `31 s` p50 / `62 s` p99 ocioso; **Moderate (`5s / 500ms`)** = `3,1 s` p50 / `5,7 s` p99 ocioso (`2,1 s` p99 em 12 MB/s); **Aggressive (`2s / 200ms`)** = `1,5 s` p50 / `2,6 s` p99 ocioso; e **Extreme (`1s / 10ms`)** = `1 s` (`1,03 s`) p50 / `1,6 s` (`1,63 s`) p99 ocioso. Abaixo de cerca de um segundo, encurtar o retry deixa de compensar porque cada ciclo de polling falho consome ~0,8 s em chamadas sequenciais do WAL-G.

O detalhamento de tempos construído por Shepard mostra exatamente onde vão esses ~0,8 segundos: `t+0.00` busca segmento `N` -> `t+0.20` `wal-g` procura `N+1` (ainda não existe) -> `t+0.45` o Postgres **baixa o segmento `N` de novo** do arquivo -> `t+0.70` `wal-g` procura `N+1` novamente (segue ausente) -> `t+0.80` checagem de histórico de timeline (`00000002.history` por causa de `recovery_target_timeline=latest`) -> dorme `wal_retrieve_retry_interval` e repete. Por que esse re-fetch redundante? O PostgreSQL não persiste cópia local dos segmentos restaurados do arquivo; sempre que o próximo segmento ainda não está arquivado ou falha ao buscar, ele baixa e relê o segmento `N` (que contém o último registro válido) antes de tentar `N+1` de novo. Fixar `recovery_target_timeline` em vez de `latest` poderia eliminar a checagem `.history`, mas impediria a réplica de sobreviver a um failover de HA — troca que não vale a pena.

Os custos operacionais ocultos são pesados nos dois lados do cluster. No primário com HA síncrono, cada disparo de `archive_timeout` força o envio de um segmento inteiro de 16 MB para cada standby de HA — um `archive_timeout` de `2 s` gera `17 MB/s` e passa de `1 TB/dia` com 2 standbys, ficando caríssimo em tráfego cross-AZ na nuvem. Na réplica de leitura, cada polling falho baixa e descompacta novamente o segmento `N` do object storage, fazendo a CPU ociosa acompanhar diretamente a taxa de buscas falhas por segundo (Gráfico 3, 2 vCPUs user+system): Stock `~6%` (`0,5 buscas falhas/s`), Moderate `~20%` (`4,1/s`), Aggressive `~31%` (`7,0/s`) e Extreme `22–30%` (`5,9/s` — menos falhas que Aggressive porque chega um segmento novo a cada 1 s). Como essa descompactação de re-fetch é um custo fixo de CPU independente do porte da máquina ou volume de dados, Shepard espera que desapareça no ruído de fundo em servidores de produção de 8+ cores, embora ressalve explicitamente que não teve tempo de testar hardware maior.

### Princípio e Regra

- **Pare o Tuning no Piso Sequencial de Polling do Protocolo:** Antes de reduzir `archive_timeout` abaixo de 5 s ou `wal_retrieve_retry_interval` abaixo de 500 ms, calcule tanto o tráfego cross-AZ em HA síncrono (`16 MB × standbys / archive_timeout`) quanto o custo fixo de CPU de re-fetch por polling na réplica. *(O loop sem estado de restauração por arquivo do PostgreSQL impõe um piso sequencial de ~0,8 s de busca/re-busca/histórico, de modo que baixar muito os timers entrega ganhos decrescentes enquanto infla linearmente rede e CPU de descompactação.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O tamanho de 16 MB do segmento WAL só muda na criação (`initdb --wal-segsize`) ou em manutenção (`pg_resetwal --wal-segsize`), sendo impraticável em ambientes existentes.
- Gráfico 2 — presets ocioso (`archive_timeout / wal_retrieve_retry_interval`): Stock 60s/5s = 31s p50 / 62s p99; Moderate 5s/500ms = 3,1s p50 / 5,7s p99; Aggressive 2s/200ms = 1,5s p50 / 2,6s p99; Extreme 1s/10ms = 1s p50 / 1,6s p99.
- Cada ciclo de polling consome ~0,8 s em chamadas sequenciais do WAL-G (trace construído: t+0.00 busca N, t+0.20 N+1 ausente, t+0.45 re-busca N, t+0.70 N+1 ausente, t+0.80 checagem 00000002.history com `recovery_target_timeline=latest`, depois dorme); o Postgres não persiste cópia local de segmentos restaurados do arquivo.
- Fixar `recovery_target_timeline` poderia omitir a checagem de histórico, mas faria a réplica não sobreviver a failover de HA.
- Custo em HA síncrono: enviar 16 MB a cada `archive_timeout` para cada standby atinge 17 MB/s e >1 TB/dia em 2 s com 2 standbys (caro em cross-AZ).
- Gráfico 3 — CPU ociosa da réplica (% de 2 vCPUs) vs buscas falhas/s: Stock ~6% (0,5/s), Moderate ~20% (4,1/s), Aggressive ~31% (7,0/s), Extreme 22–30% (5,9/s); custo fixo independente do porte da instância ou volume de dados, esperado diluir em 8+ cores (explicitamente não testado).

**O que inferimos para engenharia:**
- Veja por que um `archive_timeout` de 2 s com 2 standbys chega a ~17 MB/s (>1,4 TB/dia): 16 MB / 2 s × 2 standbys = 16 MB/s base mais overhead de protocolo (~17 MB/s), significando que em cobrança cross-AZ na nuvem um único timeout agressivo em banco ocioso pode gerar centenas de dólares por mês por cluster apenas transferindo WAL vazio.
- Monitorar contagem de requisições `GET` no object storage junto com CPU da réplica é essencial: 7,0 buscas falhas/s equivalem a ~18 milhões de chamadas `GET` por mês por réplica, sem contar os re-downloads do segmento N.

*A calculadora de custo de capacidade abaixo é uma criação original codificando a fórmula exata de amplificação de 16 MB em HA e a configuração recomendada de `5s / 500ms`.*

### Exemplo Prático (Exemplo Criado para Ensino): Orçamento Prévio de Custo e Parâmetros para Tuning de Réplica por Arquivo

- **Cenário:** Seu cluster PostgreSQL de produção roda 2 standbys de HA síncrono cross-AZ e 2 réplicas de leitura por arquivamento (4 vCPUs cada). Produto pede para baixar o lag ocioso de ~30 s para menos de 5 s.
- **Implementação:** Compare Moderate (`5s / 500ms`) contra Aggressive (`2s / 200ms`) usando a matemática exata de transferência cross-AZ em HA e orçamento de GETs no object storage antes de aplicar `ALTER SYSTEM`.

```text
# Sync HA worst-case idle network formula:
#   MB_per_sec = (16 MB / archive_timeout_s) * sync_ha_standbys
#   TB_per_day = MB_per_sec * 86400 / 1_000_000
#
# Preset: Moderate (5s / 500ms), 2 sync HA standbys
#   -> 6.4 MB/s (~0.55 TB/day worst-case idle), ~3.1s p50 / 5.7s p99
#   -> ~4.1 failed lookups/s/replica (~10% of 4 vCPU, ~20% of 2 vCPU)
#
# Preset: Aggressive (2s / 200ms), 2 sync HA standbys
#   -> ~16–17 MB/s (>1.38 TB/day worst-case idle), ~1.5s p50 / 2.6s p99
#   -> ~7.0 failed lookups/s/replica (~31% of 2 vCPU)

-- Safe production starting point (keep recovery_target_timeline = 'latest'!)
-- On PRIMARY:
ALTER SYSTEM SET archive_timeout = '5s';
SELECT pg_reload_conf();

-- On READ REPLICA:
ALTER SYSTEM SET wal_retrieve_retry_interval = '500ms';
SELECT pg_reload_conf();
```

- **Resultado:** Alcança ~3,1 s de lag mediano (~5,7 s p99 ocioso, ~2,1 s p99 sob carga moderada) evitando contas de >1 TB/dia de tráfego HA cross-AZ e mantendo o rastreamento de timeline em failover intacto.

### Como Aplicar Passo a Passo

1. Comece com o preset Moderate: `archive_timeout = '5s'` no primário e `wal_retrieve_retry_interval = '500ms'` nas réplicas de leitura.
2. Calcule a banda ociosa de pior caso em HA síncrono (`16 MB / archive_timeout × num_standbys`) e precifique frente às tarifas cross-AZ da sua nuvem antes de baixar de 5 s.
3. Mantenha `recovery_target_timeline = 'latest'` nas réplicas para que failovers de HA não deixem réplicas de leitura órfãs silenciosamente.
4. Monitore uso de CPU da réplica, buscas falhas de arquivo/seg e volume de requisições `GET` no object storage — especialmente em réplicas pequenas (2–4 vCPUs).

- **Onde usar:** Clusters PostgreSQL com arquivamento de WAL em produção e staging que precisam de frescor na casa de poucos segundos mesmo em períodos de baixa escrita.
- **Quando evitar:** Clusters de HA cross-AZ sensíveis a custo de rede onde 30–60 s de lag ocioso são aceitáveis, ou cargas que exigem garantia sub-segundo (<1 s), onde streaming é o mecanismo adequado.
- **Verificação:** Confirme que `pg_reload_conf()` aplicou ambos os parâmetros sem reinício, que o lag p99 ocioso fica em ~5–6 s, que a CPU da réplica segue dentro do orçamento e que o volume diário cross-AZ de HA bate com o projetado.

### Trade-Offs

- **Moderate (`5s / 500ms`) vs. Aggressive (`2s / 200ms`) vs. Extreme (`1s / 10ms`)?** Moderate captura ~90% da redução de latência (31 s -> 3,1 s p50; 62 s -> 5,7 s p99) com 2,5× menos tráfego de rede HA que Aggressive e ~35% menos CPU ociosa em 2 vCPUs; ir para 2 s ou 1 s traz retornos decrescentes enquanto ultrapassa >1 TB/dia em HA cross-AZ.
- **Manter `recovery_target_timeline = 'latest'` vs. fixar um ID de timeline para economizar ~100 ms por polling?** Economizar ~0,1 s na checagem `.history` é irrelevante frente aos ~0,7 s de busca/re-busca do segmento, enquanto fixar a timeline quebra a continuidade automática da réplica em failovers de HA.

### Erros Comuns e Anti-Padrões

- Configurar `wal_retrieve_retry_interval` em 10 ms esperando 10 ms de lag enquanto ignora o piso sequencial de ~0,8 s de busca + re-busca do WAL-G.
- Baixar `archive_timeout` para 1–2 s em um cluster HA síncrono multi-AZ sem calcular o multiplicador de tráfego `16 MB / timeout × standbys`.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Ilustra diretamente a regra de Ousterhout de medir e dissecar o caminho crítico antes de otimizar: rastrear a sequência de 0,8 s expôs imediatamente o re-fetch de segmento não persistido do Postgres como o verdadeiro piso.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifica a análise quantitativa de trade-offs entre latência (p50/p99), egresso em nuvem (>1 TB/dia) e CPU da réplica (~6% a ~31%).

---

## 4. Tuning Menos Sensato: Loops de pg_switch_wal(), Cascatas no p99 e o Hack do Daemon WAL-G

- **Seção original:** Less sensible tuning (L108-L124)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-tuning-postgres-read-replicas#forced-wal-switching-and-walg-daemon

> **Em linguagem simples:** Como `archive_timeout` não aceita menos de 1 segundo, forçar trocas sub-segundo em loop com `pg_switch_wal()` reduz brevemente a mediana (630 ms no loop de 250 ms), mas piora o p99 (1,9 s → 2,6 s) por acúmulo em cascata de segmentos e custa ~15% do TPS do primário. Rotear `restore_command` por um daemon WAL-G já ativo economiza 55–85 ms por busca e corta o p99 pela metade no loop de 250 ms (1,91 s → 0,88 s), mas adiciona uma dependência externa arriscada no caminho de replay.

### Teoria Completa e Raciocínio

O parâmetro `archive_timeout` do PostgreSQL aceita apenas inteiros em segundos, limitando o timer nativo a `1 s`. Para testar até onde o envio por arquivo poderia ser empurrado abaixo de 1 segundo, Shepard criou um loop chamando a função `pg_switch_wal()` do PostgreSQL em intervalos de `250 ms` e `100 ms` (rodando sobre `archive_timeout=1s` e `wal_retrieve_retry_interval=10ms`).

Os resultados (Gráfico 4) revelam uma armadilha clássica de teoria das filas: retornos decrescentes viram **inversão de latência de cauda**. Em relação ao Extreme `1 s` (`1 s` p50, `1,6 s` p99), o loop de `250 ms` melhorou a mediana ociosa para `630 ms`, mas **piorou** o p99 para `1,9 s`. Empurrar ainda mais para `100 ms` degradou **ambos** os percentis (`760 ms` p50 e `2,6 s` p99 — anotado no gráfico como 'a mediana continua melhorando, mas a cauda piora'). Como cada segmento forçado paga seu próprio overhead de busca no WAL-G, encurtar o intervalo abaixo do tempo de processamento faz qualquer pequeno atraso ou falha gerar uma cascata de segmentos empilhados. Pior ainda: cada troca forçada envia um segmento de 16 MB para cada standby de HA (custo severo em cross-AZ/cross-cloud) e derruba o throughput do primário em cerca de `15%` (a nota do Gráfico 6 detalha `12–17% de TPS no primário`).

Para atacar diretamente o gargalo por busca do WAL-G, Shepard percebeu que um novo processo do `wal-g` era inicializado a cada chamada de `restore_command`, mesmo já existindo um daemon do WAL-G rodando na máquina. Trocar `restore_command` para `'/usr/bin/walg-daemon-client /tmp/wal-g wal-fetch %f %p'` eliminou o custo de inicialização de processo, reduzindo a latência por busca em `~55 ms` em acerto (`121 -> 65 ms`, conforme nota do Gráfico 5) e `~85 ms` em falha (`166 -> 81 ms`).

O Gráfico 5 mostra com clareza onde o daemon realmente ajuda — e onde é desperdício puro. Em **Moderate (`5s / 500ms`)**, o daemon não trouxe nenhum benefício real (`3,13 s -> 3,23 s` p50; `5,69 s -> 5,68 s` p99), pois a espera do timer de 5 s domina tudo. No **timer de 1 s (`10 ms` retry)**, o ganho foi modesto (`1,03 s -> 0,86 s` p50; `1,63 s -> 1,41 s` p99). Somente no **loop de 250 ms** remover 55–85 ms por chamada destravou a cascata de fila, baixando o p50 de `0,63 s` para `0,48 s` e cortando o p99 em mais da metade, de `1,91 s` para `0,88 s`. Ainda assim, Shepard alerta contra usar isso em produção: adicionar uma dependência externa de daemon no caminho crítico de replay de WAL aumenta a fragilidade operacional.

### Princípio e Regra

- **Nunca Dispare Flushes Forçados Mais Rápido que o Tempo de Serviço a Jusante:** Não agende loops artificiais de `pg_switch_wal()` mais rápidos que o tempo de restauração por segmento da réplica, e só otimize o overhead por chamada (como usar daemon WAL-G) quando a latência por chamada — e não a espera do timer — dominar o caminho crítico. *(Ultrapassar a taxa de serviço a jusante gera cascatas de fila de segmentos que destroem o p99 e queimam ~15% do TPS no primário, enquanto otimizar menos de 100 ms de startup sob um timer de 5 s adiciona modos de falha sem ganho visível.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- `archive_timeout` só aceita parâmetros inteiros (mínimo 1 s), motivando testes de loops de `pg_switch_wal()` em 250 ms e 100 ms sobre `archive_timeout=1s` e retry de `10 ms`.
- Gráfico 4 (ocioso): loop de 250 ms = 630 ms p50 / 1,9 s p99; loop de 100 ms = 760 ms p50 / 2,6 s p99 (cauda pior que 1,6 s p99 do Extreme 1 s porque atrasos/falhas geram cascata de segmentos represados).
- Loops de troca forçada enviam 16 MB para cada standby HA a cada troca e derrubam o throughput do primário em ~15% (nota do Gráfico 6: 12–17% de TPS no primário).
- Configuração do daemon: `restore_command = '/usr/bin/walg-daemon-client /tmp/wal-g wal-fetch %f %p'`; economizou ~55 ms em acerto (121 -> 65 ms) e ~85 ms em falta (166 -> 81 ms).
- Gráfico 5 (ocioso, novo processo vs daemon): Moderate 5s/500ms = 3,13s->3,23s p50, 5,69s->5,68s p99; 1s/10ms = 1,03s->0,86s p50, 1,63s->1,41s p99; loop 250ms = 0,63s->0,48s p50, 1,91s->0,88s p99.
- Alerta explicitamente que aumentar dependências externas no caminho de replay não é uma boa ideia em produção.

**O que inferimos para engenharia:**
- Um loop de `pg_switch_wal()` a cada 250 ms força 4 × 16 MB = 64 MB/s de segmentos WAL mesmo em um banco totalmente ocioso — equivalendo a 128 MB/s (>11 TB/dia!) de tráfego síncrono entre 2 standbys HA, explicando tanto a queda de ~15% no TPS do primário quanto por que o experimento é estritamente 'não razoável' para produção.
- A Lei de Amdahl explica o Gráfico 5 perfeitamente: cortar 55–85 ms de uma busca de 121–166 ms (~48–51% mais rápido por chamada) é invisível dentro de uma espera de 5.000 ms, mas corta pela metade a instabilidade de fila quando segmentos chegam a cada 250 ms.

*A barreira de decisão abaixo é uma criação original mostrando como avaliar pedidos de tuning sub-segundo em arquivamento e por que gates de p99 + TPS do primário desqualificam loops de `pg_switch_wal()`.*

### Exemplo Prático (Exemplo Criado para Ensino): Barreira de Amdahl e Filas: Rejeitando Loops Sub-Segundo de pg_switch_wal() em Produção

- **Cenário:** Um engenheiro propõe adicionar um worker em background rodando `SELECT pg_switch_wal()` a cada 250 ms mais um `restore_command` via `walg-daemon-client` para conseguir lag sub-segundo em uma réplica por arquivamento.
- **Implementação:** Execute um gate de engenharia em 4 checagens comparando o hack proposto contra (a) tuning Moderate `5s / 500ms` e (b) replicação por streaming dedicada.

```text
SUB-SECOND ARCHIVE TUNING GATE (4 HARD CHECKS):
[1] Arrival vs Service Rate : Switch interval (250 ms) < single-process poll cycle (~800 ms)
                              -> RISK: Segment backlog cascade (p99 jumps 1.6s -> 1.9s; @100ms -> 2.6s)
[2] Primary TPS Tax         : Forced switching costs 12-17% (~15%) primary TPS
                              -> VIOLATES read-replica goal of offloading the primary
[3] Sync HA Bandwidth       : 64 MB/s * 2 HA standbys = 128 MB/s (~11 TB/day idle!)
                              -> UNACCEPTABLE cross-AZ cloud bill
[4] Replay Path Reliability : External WAL-G daemon socket (/tmp/wal-g) in restore_command
                              -> Adds single-point daemon failure to crash/replica recovery

DECISION: REJECT pg_switch_wal() loop & daemon hack.
  - If <=3-6 s lag is acceptable -> use Moderate archive (5s / 500ms)
  - If <1 s lag is mandatory     -> evaluate streaming replication with max_slot_wal_keep_size
```

- **Resultado:** Evita um hack frágil e caro em produção e direciona o time ou para o tuning seguro de 5 s / 500 ms por arquivamento ou para replicação por streaming adequadamente protegida.

### Como Aplicar Passo a Passo

1. Trate `archive_timeout = '1s'` como o piso prático rígido para réplicas por arquivamento; não agende loops periódicos de `pg_switch_wal()` em produção.
2. Sempre inspecione o p99 junto com o p50 ao testar tuning agressivo — melhorar a mediana enquanto o p99 infla é sinal de cascata de fila.
3. Mantenha o `restore_command` sem estado e autocontido em vez de acoplar sockets de daemon local no caminho crítico de recuperação de WAL.
4. Se uma aplicação realmente exige frescor sub-segundo garantido (<1 s p99), mude o mecanismo para replicação por streaming em vez de lutar contra a física do arquivamento.

- **Onde usar:** Revisões de performance, RFCs de arquitetura de banco e prevenção de incidentes quando times tentam extrair SLA sub-segundo do envio de WAL via object storage.
- **Quando evitar:** Experimentos controlados de laboratório feitos explicitamente para mapear os limites do software (como Shepard fez aqui para entender o teto exato do arquivamento).
- **Verificação:** Confirme que nenhum cron ou loop chama `pg_switch_wal()` em produção, que `restore_command` não depende de daemons locais desnecessários e que o lag p99 não diverge para cima nos testes de carga.

### Trade-Offs

- **Subir processo `wal-g` novo por busca vs. falar com um socket de daemon WAL-G persistente?** O daemon economiza 55 ms por acerto e 85 ms por falta (cortando o p99 pela metade em loops de 250 ms), mas entrega ganho zero em configurações sensatas de 5 s / 500 ms enquanto introduz uma dependência externa com estado na recuperação de WAL.
- **Forçar arquivamento para sub-segundo via `pg_switch_wal()` vs. mudar para replicação por streaming?** Mesmo a pilha mais extrema só de arquivamento (timeout 1 s + loop 250 ms + daemon + concorrência de upload 8) ainda custa 12–17% de TPS no primário e só chega a ~890–960 ms p99 — 45× mais lenta que os 20 ms p99 do streaming.

### Erros Comuns e Anti-Padrões

- Comemorar uma mediana (p50) menor de lag após encurtar intervalos de troca sem notar que a latência de cauda p99 saltou de 1,6 s para 2,6 s.
- Otimizar a inicialização de processo do `restore_command` (55–85 ms) quando `archive_timeout` (5.000 ms) responde por >95% do atraso de replicação.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Demonstra por que micro-otimizar o que não é gargalo (usar daemon WAL-G sob `archive_timeout` de 5 s) adiciona complexidade ao sistema para ganho ponta a ponta zero.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reforça manter caminhos de recuperação de falhas e replay de WAL mínimos e livres de dependências em vez de acoplar a recuperação a daemons locais auxiliares.

---

## 5. Envio por Arquivo vs. Replicação por Streaming: Separando Réplicas de Leitura de Standbys HA

- **Seção original:** Archive shipping vs. streaming replication (L125-L134)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-tuning-postgres-read-replicas#archive-shipping-vs-streaming-replication

> **Em linguagem simples:** Nenhum tuning de arquivamento bate os 20 ms p99 constantes da replicação por streaming — a pilha mais extrema só de arquivo atinge ~890–960 ms p99 pagando 12–17% do TPS do primário. Ainda assim, a ClickHouse mantém o arquivamento como padrão para réplicas de leitura para blindar o primário contra bloat de VACUUM, slots travados, carga extra e failovers frágeis, reservando o streaming para standbys de HA sem leituras e com hardware idêntico.

### Teoria Completa e Raciocínio

O Gráfico 6 encerra a corrida de latência bruta entre `idle`, `2`, `12` e `50 MB/s` usando o pior 1% (p99) de lag. O **Stock archive** parte de `62 s` ocioso e cai para `1,9 s` em `50 MB/s`; o **Moderate archive (`5s / 500ms`)** derruba o p99 ocioso para `5,7 s` e chega a `2,1 s` em `12 MB/s`; e a configuração **Best archive-only** — combinando `archive_timeout` de `1 s`, loop `pg_switch_wal()` de `250 ms`, busca via daemon WAL-G e `concorrência de upload WAL-G 8` (custando `12–17%` do TPS do primário) — alcança p99 sub-segundo em toda a faixa: `960 ms` ocioso e `890 ms` em `50 MB/s`. Ainda assim, a **replicação por streaming** vence em latência com folga, mantendo `20 ms` p99 constantes em ocioso, `2 MB/s` e `12 MB/s`.

De forma decisiva, perder no benchmark de latência **não** torna o streaming o padrão certo para réplicas de leitura. Para a maioria dos casos de escala de leitura e offload analítico, de 1 a 3 segundos de lag são mais que suficientes, enquanto réplicas de leitura por streaming expõem o banco primário a quatro riscos bem conhecidos em produção:

(1) **Bloat no primário via `hot_standby_feedback`**: manter tuplas mortas vivas no primário para não cancelar consultas longas na réplica pode impedir o `VACUUM` de liberar linhas recém-mortas, degradando armazenamento e performance do primário. (2) **Esgotamento de disco por slot de replicação travado**: se uma réplica por streaming travar ou atrasar, seu slot retém WAL no primário até lotar o disco e derrubar o banco — salvo quando `max_slot_wal_keep_size` está configurado. (3) **Sobrecarga direta no primário**: atender conexões de replicação soma carga ao primário, prejudicando exatamente os sistemas com restrição de recursos que mais precisam de réplicas de leitura. (4) **Fragilidade em failover de HA**: topologias de réplicas de leitura por streaming são fáceis de configurar de modo que um failover de HA quebre a réplica.

Isso fundamenta a **separação limpa de replicação por papel** do ClickHouse Managed Postgres: réplicas de leitura usam arquivamento de WAL por padrão (protegendo o primário contra consultas imprevisíveis, hardware heterogêneo nas réplicas e complexidade de failover), enquanto **standbys de HA** usam replicação por streaming. Nos standbys de HA, a ausência de leituras de usuários elimina conflitos de `hot_standby_feedback`/VACUUM, a paridade garantida de hardware com o primário evita atrasos de consumidor lento e o lag sub-segundo (`~20 ms`) é vital para minimizar o tempo de indisponibilidade no failover.

### Princípio e Regra

- **Escolha a Topologia de Replicação pelo Raio de Impacto, Não Só pela Latência:** Configure réplicas de leitura por padrão em arquivamento desacoplado de WAL para proteger a estabilidade do primário, e use replicação por streaming seletivamente em standbys de HA sem leituras e com hardware equivalente — ou em réplicas de leitura apenas quando lag sub-segundo for obrigatório e protegido por `max_slot_wal_keep_size`. *(Desacoplar réplicas de leitura via object storage elimina bloat de VACUUM no primário, quedas por disco cheio em slots, carga de replicação no primário e quebras em failover, mantendo lag p99 na casa de ~2–6 s.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Gráfico 6 (comparação p99): Stock archive (62s ocioso -> 1,9s em 50 MB/s); Moderate archive 5s/500ms (5,7s ocioso -> 2,1s em 12 MB/s); Best archive-only = archive_timeout 1s + loop pg_switch_wal() 250ms + daemon + concorrência de upload WAL-G 8 custando 12–17% de TPS no primário (960ms ocioso -> 890ms em 50 MB/s); Streaming = 20ms constantes em ocioso, 2 e 12 MB/s.
- O envio por arquivo não venceu o streaming e não precisa vencer: 1 a 3 s de lag bastam para a maioria dos casos.
- Quatro desvantagens do streaming em réplicas de leitura: (1) `hot_standby_feedback` pode impedir o VACUUM de remover linhas recém-mortas no primário; (2) slot de replicação travado ou atrasado pode encher o disco do primário e causar indisponibilidade sem `max_slot_wal_keep_size`; (3) overhead de replicação adiciona carga ao primário, prejudicando quem mais precisa de réplicas; (4) failovers de HA são delicados e quebram facilmente réplicas de leitura por streaming.
- A ClickHouse usa réplicas por streaming para standbys de HA, onde a ausência de leituras e o hardware idêntico ao primário mitigam as desvantagens e o lag sub-segundo minimiza o downtime.

**O que inferimos para engenharia:**
- Note o detalhe crucial na nota do Gráfico 6: alcançar 890 ms p99 em 50 MB/s também exigiu elevar a `concorrência de upload do WAL-G` para `8`, reforçando que paralelismo de upload é a alavanca do lado direito da curva em U (alto throughput), enquanto `archive_timeout` governa o lado esquerdo (baixo throughput).
- Para aplicações que realmente precisam de leitura imediata da própria escrita (read-your-own-writes), rotear apenas a janela curta pós-escrita daquele usuário para o primário costuma ser muito mais seguro e barato do que converter todas as réplicas de leitura para streaming ou rodar loops de `pg_switch_wal()`.

*O blueprint de arquitetura de replicação em duas camadas abaixo é uma síntese original modelando a separação da ClickHouse entre standbys de HA por streaming e réplicas de leitura por arquivo WAL.*

### Exemplo Prático (Exemplo Criado para Ensino): Topologia de Replicação em Duas Camadas: Standbys HA por Streaming + Réplicas por Arquivo

- **Cenário:** Você está projetando uma topologia PostgreSQL de produção que exige failover quase sem downtime E réplicas isoladas para BI/escala de leitura rodando consultas analíticas longas sem nunca arriscar uma queda do primário.
- **Implementação:** Configure 2 standbys de HA síncronos em quórum por streaming sem leituras e com hardware idêntico (20 ms de lag) protegidos por `max_slot_wal_keep_size`, e alimente todas as réplicas de leitura de forma assíncrona a partir do arquivo WAL-G em object storage com `archive_timeout=5s`, `wal_retrieve_retry_interval=500ms` e `recovery_target_timeline='latest'`.

```text
# PRIMARY (postgresql.conf)
archive_mode = on
archive_timeout = '5s'                    # Safe low-load freshness (~3.1s p50 / 5.7s p99)
synchronous_commit = on
synchronous_standby_names = 'ANY 1 (ha_standby_1, ha_standby_2)'
max_slot_wal_keep_size = '50GB'           # Hard cap preventing primary disk fill
# WAL-G env: WALG_UPLOAD_CONCURRENCY=4..8 # Prevents right-side U-curve saturation

# HA STANDBYS (ha_standby_1, ha_standby_2 — identical hardware, NO user reads)
# -> Streaming replication (~20 ms p99), zero hot_standby_feedback risk

# READ REPLICAS (read_replica_1..N — flexible sizing, heavy/long queries allowed)
restore_command = 'wal-g wal-fetch %f %p'
wal_retrieve_retry_interval = '500ms'
recovery_target_timeline = 'latest'       # Survives HA failover automatically
# No primary_conninfo -> zero primary replication load, zero VACUUM bloat impact
```

- **Resultado:** Entrega prontidão de failover HA em 20 ms junto com réplicas de leitura desacopladas com ~2–6 s de lag p99, zero bloat de VACUUM no primário, zero quedas por disco cheio causadas por nós analíticos lentos e sobrevivência automática em failovers de HA.

### Como Aplicar Passo a Passo

1. Audite o papel real de cada réplica: separe standbys de failover HA (zero consultas de usuário, hardware idêntico, lag sub-segundo obrigatório) de réplicas de escala de leitura/relatórios.
2. Adote arquivamento de WAL como padrão para réplicas de leitura (`archive_timeout=5s`, `wal_retrieve_retry_interval=500ms`, `recovery_target_timeline='latest'`) para desacoplar a estabilidade do primário do comportamento das consultas.
3. Use replicação por streaming para standbys de HA visando ~20 ms p99 e menor downtime em failover.
4. Para qualquer carga que realmente exija réplicas de leitura por streaming, imponha `max_slot_wal_keep_size`, monitore bloat de tuplas mortas no primário (`pg_stat_user_tables.n_dead_tup`) se `hot_standby_feedback` estiver ativo e teste explicitamente o re-following após failover de HA.

- **Onde usar:** Qualquer frota PostgreSQL de produção equilibrando alta disponibilidade, escala de leitura, isolamento de BI/relatórios e simplicidade operacional.
- **Quando evitar:** Cargas em que consistência estrita de leitura após escrita abaixo de 100 ms em todas as réplicas de leitura é requisito rígido de produto e não pode ser resolvida com roteamento temporário ao primário.
- **Verificação:** Execute um exercício controlado de failover de HA e verifique se o HA promove com continuidade sub-segundo enquanto as réplicas de leitura por arquivamento seguem automaticamente a nova timeline (`recovery_target_timeline='latest'`) sem quebrar.

### Trade-Offs

- **Réplicas de leitura por arquivamento WAL vs. réplicas de leitura por streaming?** O streaming entrega 20 ms p99 contra ~2,1–5,7 s p99 do arquivamento Moderate, mas acopla a saúde da réplica e consultas longas diretamente ao primário via bloqueio de VACUUM, retenção de WAL em slots, sobrecarga de CPU/IO no primário e failovers frágeis.
- **Ajustar concorrência de upload do WAL-G vs. reduzir `archive_timeout` sob alta carga de escrita?** Sob escrita pesada (>50 MB/s), `archive_timeout` nem chega a disparar porque segmentos de 16 MB enchem em <0,3 s; elevar a concorrência de upload do WAL-G (ex.: para 8) evita diretamente o precipício do lado direito da curva em U sem inflar o tráfego HA cross-AZ em ociosidade.

### Erros Comuns e Anti-Padrões

- Implantar slots de replicação por streaming para réplicas de leitura sem configurar `max_slot_wal_keep_size`, transformando uma réplica analítica travada em queda do primário por disco cheio.
- Habilitar `hot_standby_feedback` para consultas longas de BI em uma réplica por streaming sem monitorar bloat de tabelas no primário e idade de freeze do `VACUUM`.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (distributed-data-access): Fornece evidência empírica de 2026 no PG 18.6 (20 ms em streaming vs. 890 ms–5,7 s em arquivo) esclarecendo por que desacoplar réplicas de leitura via WAL em object storage vence o streaming em isolamento de falhas do primário.
- **[confirms] arch-hard-parts** (discerning-coupling): Ilustra acoplamento operacional oculto: réplicas de leitura por streaming acoplam o progresso do VACUUM, a capacidade de disco e a correção de failover do primário ao comportamento da réplica.

---

## Diagramas e Modelos Visuais

### Figure 1 (Chart 1: Baseline U-Curve) — Lag da Réplica por Arquivo WAL Padrão vs. Taxa de Escrita (Curva em U)

- **O que mostra:** Gráfico em escala logarítmica do lag mediano (p50) e pior 1% (p99) da réplica em taxas de escrita WAL desde ocioso (apenas heartbeat de 200 ms), passando por 0,5, 2, 5, 12, 25, 50, 100 MB/s até o máximo sem limite (~123 MB/s; ~105 MB/s com HA síncrono) nos padrões 60 s / 5 s.
- **Como ler:** Leia da esquerda para a direita em três regimes: à esquerda (ocioso até 12 MB/s), o lag cai rapidamente conforme as escritas enchem segmentos de 16 MB antes do `archive_timeout` de 60 s; no centro sombreado (25–50 MB/s), o lag atinge a zona ideal de 730–940 ms p50; à direita (100 MB/s até máx), o lag volta a disparar para 12–31 s p50 quando o upload do arquivo atrasa.
- **Insight central:** Staging ocioso (31 s p50) e carga máxima saturada (31 s p50) produzem a mesma mediana de lag por razões opostas — espera de timer versus saturação de upload do arquivo.

```text
Replica Lag (log scale) — Stock Config (archive_timeout=60s, retry=5s)
  60s | *p99(62s)                                                  *p99(~55s)
  30s | o 31s                                                  *   o 31s
  10s |      o 19s                                        o 12s
   5s |           *    *    *p99(~5.2s) *                  /
   2s |           o6.7s o3.8s o2.7s      \    *p99(1.9s)  /
   1s |                                   o940ms         /
 500ms|                                       \__o730ms_/
      +----+----+----+----+----+--------+--------+-------+---------+
          idle  0.5   2    5   12   |   25       50  |  100   max(~123)
                 WAL Write Rate (MB/s)
      |<-- waiting on archive_timeout ->| SWEET SPOT |<- upload can't keep up ->|
```

### Figure 2 (Chart 6 + 0.8s Poll Trace Synthesis) — O Piso de 0,8 s de Re-Fetch no WAL-G e Comparação p99: Arquivamento vs. Streaming

- **O que mostra:** O painel superior rastreia por que cada ciclo falho de polling leva ~0,8 s (busca N, falta N+1, re-busca N porque o Postgres não persiste segmentos de arquivo, falta N+1 de novo, checa `.history` por `latest`). O painel inferior compara o lag p99 entre Stock archive, Moderate archive, Best archive-only e replicação por Streaming.
- **Como ler:** Siga a linha do tempo de cima para baixo para ver por que retries sub-segundo batem no teto de ~0,8 s e queimam CPU em falhas; depois compare horizontalmente as quatro faixas de p99 para ver que Moderate (5 s / 500 ms) entrega ~2–6 s de forma limpa, enquanto o Streaming fica plano em 20 ms sem o imposto de 12–17% de TPS do Best archive-only.
- **Insight central:** Mesmo o tuning extremo de arquivo (timeout 1 s + loop 250 ms + daemon + concorrência 8) fica em ~890–960 ms p99 custando 12–17% de TPS — 45× mais lento que os 20 ms do streaming — logo, use arquivo para isolar réplicas de leitura e streaming para standbys HA.

```text
1) WHY ARCHIVE POLLING FLOORS AT ~0.8s (Constructed WAL-G Sequence):
   t+0.00s  fetch WAL N             [121ms proc / 65ms daemon]
   t+0.20s  fetch WAL N+1 -> MISS   [166ms proc / 81ms daemon]
   t+0.45s  RE-FETCH WAL N (again!) [Postgres does not persist restored archive files]
   t+0.70s  fetch WAL N+1 -> MISS
   t+0.80s  check 00000002.history  [recovery_target_timeline=latest -> survives HA]
   sleep    wal_retrieve_retry_interval (e.g., 500ms or 5s) -> repeat

2) WORST 1% (p99) LAG COMPARISON ACROSS WRITE RATES:
   Mode                                 |  idle   | 12 MB/s | 50 MB/s | Primary TPS Tax
   -------------------------------------+---------+---------+---------+-----------------
   Stock archive (60s / 5s)             |   62 s  |  ~5.2 s |   1.9 s | 0%
   Moderate archive (5s / 500ms) [SAFE] |  5.7 s  |   2.1 s |    —    | minimal
   Best archive-only* (250ms+daemon+c8) |  960 ms |  ~900ms |  890 ms | -12% to -17% TPS
   Streaming replication (HA standbys)  |   20 ms |   20 ms |    —    | primary load/slot
```

## Matriz de Tuning de Réplicas de Leitura PostgreSQL: Lag, CPU, Custo de Rede e Adequação em Produção

| Configuração | Lag Ocioso (p50 / p99) | CPU Ociosa da Réplica (2 vCPU) | Custo no Primário e HA | Recomendação em Produção |
| --- | --- | --- | --- | --- |
| Archive Padrão (`60s / 5s`) | 31 s / 62 s (730 ms p50 em 50 MB/s) | ~6% (0,5 buscas falhas/s) | Tráfego HA ocioso mínimo; 0% custo TPS | Bom padrão quando há carga moderada de escrita (>=12 MB/s) |
| Archive Moderado (`5s / 500ms`) | 3,1 s / 5,7 s (2,1 s p99 em 12 MB/s) | ~20% (4,1 buscas falhas/s) | Tráfego HA modesto (~6,4 MB/s c/ 2 standbys) | Ponto de partida seguro recomendado quando frescor em baixa carga importa |
| Agressivo (`2s / 200ms`) e Extremo (`1s / 10ms`) | 1,5 s / 2,6 s (2s); 1,0 s / 1,6 s (1s) | ~31% (7,0/s) a 22–30% (5,9/s) | Conta alta HA cross-AZ: 17 MB/s (>1 TB/dia) em 2s | Usar só após orçar egresso HA cross-AZ e réplicas com mais vCPUs |
| Loop `pg_switch_wal()` (`250ms` / `100ms` ± daemon WAL-G) | 630 ms / 1,9 s (250ms proc); 480 ms / 880 ms (daemon); 760 ms / 2,6 s (100ms) | Alta pressão de polling/replay; dep. frágil de daemon | -12% a -17% (~15%) TPS no primário; rajadas massivas de 16 MB em HA | Evitar em produção: cascatas p99, alto custo de TPS/rede, replay frágil |
| Replicação por Streaming | 20 ms p99 constantes (ocioso a 12 MB/s) | Baixo overhead de polling; stream direto de WAL | Carga no primário, risco de bloat VACUUM, disco cheio em slot, failover frágil | Padrão para standbys HA (sem leituras, HW idêntico); opt-in para réplicas de leitura |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] arch-hard-parts#distributed-data-access** (2026-11-17): Adiciona evidência empírica de nov/2026 no PostgreSQL 18.6 mostrando que réplicas de leitura por arquivo WAL seguem uma curva de lag em U (31 s ocioso -> 730 ms em 50 MB/s -> 31 s saturado) e provando por que separar replicação por streaming (standbys HA, 20 ms p99) de envio por arquivo (réplicas de leitura, 2,1–5,7 s p99 com 5 s / 500 ms) protege melhor a estabilidade do primário.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-11-17): Confirma que otimizar uma única métrica (lag de réplica) sem matriz multidimensional de trade-offs esconde custos secundários severos: >1 TB/dia de tráfego HA cross-AZ com `archive_timeout=2s`, 31% de CPU ociosa em réplica de 2 vCPUs, perda de 12–17% de TPS no primário e inversão de latência de cauda p99 em loops sub-segundo de `pg_switch_wal()`.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-11-17): Confirma o princípio de Ousterhout de medir antes de otimizar: rastrear a sequência exata de 0,8 s do polling WAL-G expôs o piso de re-fetch de segmentos não persistidos do Postgres e provou que usar daemon WAL-G (-55 ms/acerto, -85 ms/falta) gera ganho zero sob tuning sensato de 5 s / 500 ms, cortando o p99 pela metade apenas dentro de um loop agressivo de 250 ms.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-11-17): Confirma que o frescor de replicação deve ser governado com sondas de heartbeat ponta a ponta por toda a faixa de vazão e com percentis p50 e p99 — pois testes ociosos em staging sinalizam falsamente atrasos de 60 s enquanto loops agressivos mascaram piora do p99 atrás de medianas melhores.
