# ART-36 · Fazendo fencing de um primário Postgres que ainda pode estar vivo

> Como o ClickHouse Managed Postgres e a Ubicloud colocam lockouts dentro do guest em corrida com cortes de veth em bare metal, detach forçado de NIC secundária na AWS e exclusão de Dynamic NIC no GCP para evitar split-brain sem explodir o downtime de failover.

- **Autor / Organização:** Furkan Sahin · ClickHouse
- **Publicado em:** 2026-11-04
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://clickhouse.com/blog/fencing-a-postgres-primary-that-might-still-be-alive
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-fencing-postgres-primary
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/18 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Durante um failover de PostgreSQL, um primário inalcançável pelo plano de controle pode continuar vivo atendendo clientes particionados. Promover um standby e atualizar o DNS não impede escritas no primário antigo — mesmo com replicação síncrona —, enquanto técnicas ingênuas de fencing em nuvem ou no guest deixam conexões TCP abertas, ressuscitam o primário no reboot ou adicionam dezenas de segundos diretamente ao downtime de failover.
- **Público-alvo:** Engenheiros de confiabilidade de banco de dados (DBREs), engenheiros de plano de controle de bancos gerenciados, arquitetos de infraestrutura em nuvem e times de backend/SRE operando PostgreSQL em alta disponibilidade em bare metal, AWS ou GCP.
- **Argumento central:** Um failover rápido e seguro contra split-brain no PostgreSQL exige tratar o fencing como uma corrida paralela de mecanismos heterogêneos cuja camada fora do guest corta a rede do plano de dados na infraestrutura — usando topologias dual-NIC invertidas em que a NIC de usuário pode ser desconectada a quente (NIC secundária índice 1 na AWS, Dynamic NIC na VLAN 2 no GCP) ou corte de link veth no host em bare metal — combinadas com uma política explícita e coberta por teste de fail-open vs. fail-closed quando todos os mecanismos falham.
- **Progressão:** O artigo abre com o pipeline de failover em 7 passos e prova por que promoção mais troca de DNS ainda permite escritas em split-brain em três cenários de commit do PostgreSQL, explica por que o fencing paralelo reduz downtime, expõe as falhas das ferramentas via SSH no guest (`pg_stop` e `hba`), detalha os cortes de rede fora do guest em bare metal (`veth`), AWS (detach forçado de NIC secundária invertida com logs reais de produção) e GCP (exclusão de Dynamic NIC com medições empíricas), e encerra com a máquina de estados fail-open e lições portáveis.

### Como Explicar para Humanos

Pense em um banco primário inalcançável como um caixa nos fundos cujo interfone quebrou: abrir um segundo caixa na frente não impede que clientes lá dentro continuem pagando no antigo. Pedir educadamente ao caixa antigo para fechar (`pg_stop` ou `pg_hba.conf`) falha se o interfone morreu, se clientes já estão no balcão ou se o caixa reinicia e volta a atender. Por isso, você dá a cada VM em nuvem duas portas — uma porta de serviço fixa para administradores (NIC 0) e uma porta removível para clientes (NIC 1 na AWS ou Dynamic NIC no GCP) — e no failover arranca a porta dos clientes da parede em ~1–2 segundos mantendo a porta de serviço aberta para coletar logs de diagnóstico.

### Como Operacionalizar em LLMs

Aplique esta arquitetura ao projetar ou auditar failover de alta disponibilidade em PostgreSQL: nunca assuma que `pg_promote`, TTL de DNS ou `synchronous_commit` impedem escritas split-brain em um primário particionado; execute fences dentro do guest (`pg_stop`, `hba`) e fora do guest em paralelo avançando no primeiro sucesso; evite firewalls/security groups stateful (que poupam sessões TCP estabelecidas) e paradas lentas de VM; provisione primários em nuvem com layout dual-NIC invertido onde índice-0/`nic0` carrega apenas SSH de gestão e uma NIC de usuário removível a quente (ENI secundária na AWS ou Dynamic NIC na VLAN 2 no GCP) carrega clientes, replicação e uploads de WAL; audite o `start.conf` do `postgresql-common` para reboots; e torne a política fail-open vs. fail-closed explícita e testada.

## Princípios Centrais

- **Promoção de Standby e Troca de DNS Nunca Fazem Fencing do Primário Antigo:** Como clientes mantêm conexões TCP persistentes, TTLs de DNS atrasam e o PostgreSQL permite que escritas fiquem visíveis via replicação assíncrona, overrides de `synchronous_commit`, quórum `ANY 1` ou commits já no WAL após cancelamento/restart, o primário antigo precisa ser isolado antes da promoção.
- **Coloque Fences Internos e Externos em Corrida Paralela:** Como o fencing está diretamente no caminho crítico do downtime de failover e mecanismos individuais falham em modos de falha distintos (SIGKILL, SSH inalcançável, SO travado), dispare todos os fences aplicáveis em paralelo e avance assim que o primeiro vencer.
- **Inverta o Layout Dual-NIC na Nuvem para Tornar o Plano de Dados Removível a Quente:** Coloque o SSH do plano de controle na NIC primária permanente (índice 0 / `nic0`) e coloque clientes, replicação e uploads de WAL em uma NIC removível a quente (ENI secundária na AWS ou Dynamic NIC no GCP) para cortar todos os fluxos TCP ativos em segundos preservando acesso diagnóstico.
- **Nunca Confie em Filtros de Nova Conexão ou Stateful para Isolar Escritores Ativos:** `pg_hba.conf`, AWS Security Groups e regras de bloqueio do Firewall do GCP poupam sessões TCP já estabelecidas — incluindo conexões de longa duração do PgBouncer — tornando-os insuficientes como fence isolado.
- **Torne Explícita e Testada a Política para Quando Todos os Fences Falham:** Todo plano de controle precisa escolher conscientemente entre fail-open (promover pela disponibilidade mesmo se todos os fences falharem, travado por testes) e fail-closed (acionar plantão e aceitar indisponibilidade prolongada de escrita); nunca deixe esse ramo acidental.

---

## 1. Por Que Promoção, Troca de DNS e Até Replicação Síncrona Ainda Permitem Split-Brain

- **Seção original:** Why do we need to fence, if we are already promoting a standby?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-fencing-postgres-primary#why-promotion-alone-risks-split-brain

> **Em linguagem simples:** Quando o plano de controle perde contato com um primário Postgres, clientes do outro lado de uma partição de rede podem continuar escrevendo nele. Simplesmente rodar `pg_promote` em um standby e atualizar o DNS não para essas escritas — mesmo com replicação síncrona ativa —, portanto isolar o primário antigo antes da promoção é obrigatório para evitar split-brain e perda de escritas.

### Teoria Completa e Raciocínio

Furkan Sahin estrutura o failover de PostgreSQL gerenciado como um pipeline de sete passos que executa exatamente o mesmo código de orquestração em bare metal, AWS e GCP: (01) Detectar, (02) Confirmar, (03) Escolher um standby, (04) Fazer fencing do primário antigo, (05) Promover, seguido imediatamente em paralelo por (06) Troca de DNS e (07) Preencher o arquivo de WAL. O passo 04 existe porque um primário inalcançável sob o ponto de vista do plano de controle pode continuar vivo e totalmente acessível para clientes de aplicação em uma partição de rede.

Sem o passo 04, a promoção consiste em rodar `SELECT pg_promote(true, 300)` no standby escolhido (momento em que esse standby para de confirmar commits do primário antigo) e atualizar os registros DNS para que novas conexões vão ao novo primário. Nenhum desses passos impede o primário antigo de aceitar escritas. No lado do DNS, novos clientes continuam sendo roteados ao primário antigo até o vencimento do TTL em cache, e clientes com conexões TCP já abertas permanecem conectados ao primário antigo indefinidamente.

De forma decisiva, interromper as confirmações de commit do standby promovido também não bloqueia escritas em três cenários concretos do PostgreSQL. Primeiro, em um cluster com único standby, a replicação é configurada como assíncrona, então o primário não espera por ele; mesmo com dois standbys síncronos, qualquer sessão de cliente pode desligar a espera para si executando `SET synchronous_commit = local` ou `SET synchronous_commit = off`. Segundo, em um cluster com dois standbys configurados com commit por quórum (`ANY 1`), promover um standby ainda deixa o segundo standby confirmando commits, permitindo que o primário antigo siga comitando normalmente.

Terceiro, mesmo se ambos os standbys estiverem totalmente desconectados, um cliente conectado que envia `COMMIT` esbarra em um comportamento conhecido da replicação síncrona do PostgreSQL: o registro de commit já foi gravado no WAL local do primário antigo antes de aguardar o ACK do standby. Se o cliente cancelar a query em espera (por exemplo com `Ctrl+C` no `psql`), ou se o primário antigo sofrer crash e reiniciar, toda sessão no primário antigo passará a enxergar aquele commit como efetivado. Logo, o plano de controle precisa bloquear ativamente qualquer escrita no primário antigo antes de promover o standby.

### Princípio e Regra

- **Faça Fencing Antes de Promover — Nunca Confie em Desconexão de Standby ou DNS:** Imponha uma etapa explícita de fencing do primário estritamente antes de invocar `pg_promote`, independentemente de o cluster usar replicação síncrona, commits por quórum ou TTLs curtos de DNS. *(Commits do PostgreSQL são gravados no WAL local antes de esperar ACKs de standby, sessões podem rebaixar `synchronous_commit` localmente, quóruns `ANY 1` sobrevivem à perda de um standby e sockets TCP existentes ignoram atualizações de DNS.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O artigo é baseado na palestra de Furkan Sahin na PGConf.EU 2026 'The Primary Is Down. Are You Sure?' (publicado em 04/11/2026, leitura de 14 minutos).
- O diagrama de failover mostra 7 passos: 01 Detect -> 02 Confirm -> 03 Pick a standby -> 04 Fence the old primary -> 05 Promote -> em paralelo 06 DNS cutover e 07 Fill the WAL archive; o mesmo código roda em bare metal, AWS e GCP.
- A promoção do standby executa `SELECT pg_promote(true, 300)` e atualiza o DNS; o TTL do DNS permite que novos clientes caiam no primário antigo enquanto conexões existentes permanecem abertas.
- Três motivos pelos quais parar ACKs do standby promovido não impede escritas: (1) standby único usa replicação assíncrona, e mesmo com dois standbys qualquer sessão pode rodar `SET synchronous_commit = local` ou `off`; (2) dois standbys usam commit por quórum (`ANY 1`), então o outro standby continua dando ACK; (3) mesmo com ambos os standbys desconectados, um cliente cancelando o `COMMIT` (`Ctrl+C` no `psql`) ou um crash/restart do primário torna o commit já gravado no WAL visível para toda sessão no primário antigo.

**O que inferimos para engenharia:**
- O comportamento de visibilidade de commits já gravados no WAL local do PostgreSQL significa que a replicação síncrona garante apenas durabilidade de commits confirmados — ela NÃO é um lock distribuído de exclusão mútua e não substitui fencing em nível de infraestrutura.
- Executar o passo 06 (DNS cutover) e o passo 07 (Fill the WAL archive) em paralelo logo após a promoção reduz o tempo até retomar escritas enquanto restaura rapidamente a continuidade de point-in-time recovery (PITR) na nova timeline.

*O roteiro de reprodução de split-brain abaixo é uma criação pedagógica original ilustrando os três cenários de vazamento de escritas no PostgreSQL descritos por Furkan Sahin.*

### Exemplo Prático (Exemplo Criado para Ensino): Por Que uma Promoção Sem Fencing Vaza Escritas Sob Replicação Síncrona

- **Cenário:** Uma partição de rede isola seu plano de controle do primário antigo (`pg-old`), enquanto servidores de aplicação e pools do PgBouncer continuam alcançando `pg-old`. Um operador propõe pular o fencing porque o cluster tem dois standbys com `synchronous_standby_names = 'ANY 1 (stby1, stby2)'`.
- **Implementação:** Acompanhe o que acontece em `pg-old` quando `stby1` executa `SELECT pg_promote(true, 300)` sem fazer fencing de `pg-old` antes — cobrindo tanto o caso do quórum sobrevivente com `stby2` quanto o caso de desconexão total com cancelamento/crash.

```text
-- Scenario A: Quorum ANY 1 (stby1 promoted, stby2 still connected to pg-old)
-- On stby1 (new primary): SELECT pg_promote(true, 300);
-- On pg-old (stale client connection bypassing DNS):
INSERT INTO orders(id, total) VALUES (9001, 150.00); -- stby2 ACKs -> COMMITTED on pg-old!

-- Scenario B: Session override (works even if all standbys are sync)
SET synchronous_commit = local;
INSERT INTO orders(id, total) VALUES (9002, 200.00); -- Skips standby wait -> COMMITTED!

-- Scenario C: Both standbys disconnected, default synchronous_commit = on
BEGIN;
INSERT INTO orders(id, total) VALUES (9003, 300.00);
COMMIT; -- Written to pg-old local WAL; waiting for standby ACK...
-- Client presses Ctrl+C (query cancel) OR pg-old crashes & restarts:
-- New query on pg-old: SELECT * FROM orders WHERE id = 9003; -> ROW IS VISIBLE (split-brain!)
```

- **Resultado:** Demonstra concretamente que os três caminhos efetivam linhas divergentes em `pg-old` depois que `stby1` já está aceitando escritas como novo primário, perdendo escritas de forma irreversível ou corrompendo invariantes de negócio.

### Como Aplicar Passo a Passo

1. Modele sua máquina de estados de failover com uma barreira explícita `fence_old_primary` estritamente antes de `SELECT pg_promote(true, 300)`.
2. Audite todo runbook de failover e ferramenta de HA automatizada para verificar que não dependem de vencimento de TTL de DNS, reconexões do PgBouncer ou `synchronous_standby_names` para parar escritas.
3. Teste o failover especificamente sob uma partição assimétrica (plano de controle bloqueado do primário, escritor sintético ainda conectado ao primário) em vez de testar apenas desligamentos limpos de VM.
4. Dispare a troca de DNS e o preenchimento do arquivo de WAL em paralelo logo após a promoção concluir para reduzir a janela total de recuperação.

- **Onde usar:** Qualquer implantação de PostgreSQL em alta disponibilidade autogerenciada ou gerenciada (bare metal, VMs em nuvem ou operadores Kubernetes) que realize promoção automatizada ou semiautomatizada de standby.
- **Quando evitar:** Switchovers planejados e graciosos em que o primário antigo está saudável, acessível e é drenado/rebaixado de forma limpa antes da promoção do standby (embora o fencing ainda sirva de rede de segurança se a drenagem travar).
- **Verificação:** Durante um teste de caos com partição assimétrica e escritor contínuo (incluindo uma sessão com `SET synchronous_commit = local`), confirme que zero escritas têm sucesso no primário antigo após o novo primário abrir para tráfego.

### Trade-Offs

- **Fazer fencing antes de promover vs. promover imediatamente e limpar o primário antigo depois?** Promover imediatamente economiza alguns segundos no downtime de failover, mas garante uma janela de split-brain em que clientes vivos seguem comitando no primário antigo; fazer fencing primeiro troca 1–7 segundos de downtime limitado por integridade de dados.
- **Commit por quórum (`ANY 1` em 2 standbys) vs. sincronismo estrito em todos (`FIRST 2`)?** `ANY 1` preserva disponibilidade de escrita quando um standby atrasa ou falha, enquanto exigir ambos trava escritas a qualquer oscilação de um standby; porém, `ANY 1` implica explicitamente que promover um standby NÃO trava commits no primário antigo, tornando o fencing externo obrigatório.

### Erros Comuns e Anti-Padrões

- Assumir que `synchronous_commit = on` torna o split-brain impossível sem fencing, ignorando overrides locais por sessão, pares de quórum `ANY 1` e visibilidade de commits gravados no WAL após cancelamento de query ou crash recovery.
- Testar failover de HA apenas derrubando a VM primária de forma limpa, o que esconde partições assimétricas de rede em que o primário continua vivo e conectado aos pools de aplicação.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (data-ownership-distributed-transactions): Ancora os invariantes distribuídos de dono único de escrita de SAHP na mecânica exata de replicação do PostgreSQL (`pg_promote`, quórum `ANY 1`, visibilidade de commit no WAL).
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Mostra como uma análise profunda de risco revela semânticas ocultas do motor de banco (como visibilidade de commit após `Ctrl+C` na replicação síncrona do PostgreSQL) que invalidam diagramas ingênuos de HA.

---

## 2. Fencing em Paralelo para Minimizar Downtime — e Por Que `pg_stop` e `hba` no Guest Não Bastam

- **Seção original:** Minimizing downtime during fencing & Common fencing mechanisms across environments
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-fencing-postgres-primary#parallel-fencing-and-in-guest-limits

> **Em linguagem simples:** Como a promoção precisa esperar o fencing, cada segundo gasto prolonga a indisponibilidade. O plano de controle da Ubicloud coloca múltiplos métodos de fencing em corrida paralela, combinando ferramentas via SSH no guest (`pg_stop` e `hba`) com fences fora do guest — pois `pg_stop` é desfeito por reboots da VM, `hba` ignora conexões já abertas (como PgBouncer) e ambos falham quando o SSH está inalcançável.

### Teoria Completa e Raciocínio

O fencing é estritamente crítico em tempo: o plano de controle não pode promover um standby antes de concluir o fencing, então cada segundo gasto ali vira downtime de escrita na proporção de um para um. Para encurtar esse caminho crítico, o ClickHouse Managed Postgres — que roda sobre o plano de controle open source da Ubicloud, construído em conjunto por Ubicloud e ClickHouse (incluindo engenheiros que constroem Postgres gerenciado juntos desde os tempos de Citus Data e Microsoft) — dispara múltiplos mecanismos de fencing simultaneamente nos seus três ambientes suportados (bare metal, AWS e GCP) e avança o failover assim que o primeiro mecanismo relata sucesso.

Nos três ambientes, dois mecanismos comuns rodam dentro do guest sempre que o plano de controle ainda tem acesso SSH à VM subjacente (mesmo com o PostgreSQL não saudável): `pg_stop` e `hba`. Cada um tem uma virtude complementar clara e um ponto cego estrutural fatal.

O `pg_stop` para o cluster PostgreSQL via `pg_ctlcluster` (invocado em produção como `timeout 10 sudo pg_ctlcluster 18 main stop -m immediate`). Isso derruba sessões abertas imediatamente — mas falha em reboots. Em sistemas que usam `postgresql-common`, o arquivo `start.conf` vem por padrão com inicialização automática (`auto`), e a Ubicloud mantém isso intencionalmente porque, na operação normal, quer que o Postgres suba sozinho se a VM reiniciar. Porém, esse mesmo padrão faz com que um primário parado por `pg_stop` volte a rodar e aceitar escritas caso a VM reinicie por qualquer motivo.

O mecanismo `hba` (`lockout-hba`) resolve a persistência após reboot escrevendo um `pg_hba.conf` restritivo e recarregando o PostgreSQL para que o bloqueio sobreviva a reinicializações. Contudo, como diz a própria documentação do PostgreSQL para cada tipo de registro, o `pg_hba.conf` apenas 'casa tentativas de conexão' ('matches connection attempts'). Sessões já abertas — incluindo explicitamente conexões de servidor de longa duração do PgBouncer — nunca passam novamente pela validação de `pg_hba.conf`, então o `hba` não protege nada contra escritores já conectados. Pior: tanto `pg_stop` quanto `hba` dependem totalmente de conectividade SSH até o guest; quando a VM em si está inalcançável ou o SO travou, o plano de controle precisa de um mecanismo fora do guest específico para o provedor de VM.

### Princípio e Regra

- **Combine Fences Complementares em Paralelo — Nunca Dependa Apenas do Guest:** Execute fences dentro do guest (`pg_stop` + reload de `pg_hba.conf`) em paralelo com um fence de infraestrutura fora do guest, e nunca trate `pg_stop` nem `pg_hba.conf` isoladamente como isolamento completo. *(`pg_stop` derruba sessões ativas mas é revertido no reboot da VM pelo `start.conf` com auto-start, `pg_hba.conf` sobrevive a reboots mas ignora sockets abertos do PgBouncer/clientes, e ambos falham quando SSH ou o reload do PostgreSQL falha.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O fencing é crítico em tempo porque a promoção do standby depende dele; a Ubicloud roda múltiplas abordagens de fencing em paralelo e avança assim que a primeira conclui.
- O ClickHouse Managed Postgres roda no plano de controle open source da Ubicloud (construído em conjunto por Ubicloud e ClickHouse, com engenheiros que trabalham com Postgres gerenciado desde Citus Data e Microsoft) em bare metal, AWS e GCP.
- `pg_stop` usa `pg_ctlcluster` (`stop -m immediate`), mas o `start.conf` do `postgresql-common` traz auto-start embutido (mantido intencionalmente para reboots normais de VM), então um reboot ressuscita o primário parado.
- `hba` escreve um novo `pg_hba.conf` e recarrega o Postgres para persistir após reboot, mas a documentação do Postgres confirma que o `pg_hba.conf` só 'casa tentativas de conexão' — sessões abertas, incluindo conexões de longa duração do PgBouncer, não são afetadas.
- Tanto `pg_stop` quanto `hba` exigem acesso SSH à VM; se a VM estiver inalcançável, é preciso um mecanismo fora do guest específico do provedor.

**O que inferimos para engenharia:**
- Rodar `pg_stop` e `hba` sequencialmente em vez de em paralelo desperdiça até o timeout inteiro de SSH (10 s por mecanismo) durante um travamento do host, dobrando a latência de failover antes mesmo de chamar a API da nuvem.
- Em servidores Postgres Debian/Ubuntu autogerenciados sem um plano de controle de nuvem externo, fazer fencing com `pg_ctlcluster stop` também precisa alterar `/etc/postgresql/<ver>/<cluster>/start.conf` de `auto` para `manual` (ou `disabled`) para que um reboot inesperado não reintroduza silenciosamente um primário zumbi.

*A matriz de corrida paralela e o snippet endurecido de lockout no guest abaixo são criações originais ilustrando como corrigir a armadilha de reboot do `start.conf` e combinar fences internos e externos.*

### Exemplo Prático (Exemplo Criado para Ensino): Endurecendo o Lockout no Guest (`start.conf` + `hba` + `stop`) Junto com Fence Fora do Guest

- **Cenário:** Você opera clusters Postgres 18 autogerenciados em Ubuntu com PgBouncer e precisa de um fencing no guest que não vaze sessões ativas do PgBouncer nem ressuscite o Postgres se a VM reiniciar — enquanto corre em paralelo com um fence externo de rede.
- **Implementação:** Altere o `start.conf` do `postgresql-common` para `manual`, substitua o `pg_hba.conf` por rejeição total, encerre sessões ativas com parada imediata do cluster e rode isso em paralelo com o corte de rede fora do guest.

```text
#!/usr/bin/env bash
# In-guest lockout (run in parallel with out-of-guest NIC/veth fence)
set -euo pipefail
PG_VER="${1:-18}" CLUSTER="${2:-main}"
CONF_DIR="/etc/postgresql/${PG_VER}/${CLUSTER}"

# 1) Prevent reboot resurrection (postgresql-common auto -> manual)
echo 'manual' | sudo tee "${CONF_DIR}/start.conf" >/dev/null

# 2) Persist connection rejection across any future manual start
printf 'local all postgres peer\nhost all all 0.0.0.0/0 reject\nhost all all ::/0 reject\n' \
  | sudo tee "${CONF_DIR}/pg_hba.conf" >/dev/null

# 3) Kill active client & long-lived PgBouncer connections immediately
timeout 10 sudo pg_ctlcluster "${PG_VER}" "${CLUSTER}" stop -m immediate
```

- **Resultado:** Fecha os dois pontos cegos dentro do guest (ressurreição no reboot via `start.conf` e conexões persistentes do PgBouncer sob `pg_hba.conf`), enquanto o fencing paralelo fora do guest cobre VMs inalcançáveis ou estados pós-`SIGKILL`.

### Como Aplicar Passo a Passo

1. Audite `/etc/postgresql/<version>/<cluster>/start.conf` em todo host com `postgresql-common` e verifique como seu runbook de failover impede ressurreição por auto-start após fencing.
2. Nunca confie apenas em reload de `pg_hba.conf` quando houver PgBouncer ou pools persistentes de aplicação; combine com encerramento de sessões e isolamento externo de rede.
3. Execute lockouts via SSH no guest e fences de infraestrutura fora do guest em paralelo com timeouts limitados (ex.: 10 s), avançando a promoção assim que um fence autoritativo concluir.
4. Mantenha o orquestrador de failover genérico, abstraindo apenas o adaptador de fence fora do guest específico por plataforma (bare metal, AWS, GCP).

- **Onde usar:** Planos de controle de PostgreSQL multi-cloud ou híbridos e qualquer frota de Postgres em HA usando empacotamento `postgresql-common` (Debian/Ubuntu) e pooling de conexões PgBouncer.
- **Quando evitar:** Evite alterar `start.conf` para desabilitar auto-start em primários saudáveis durante manutenções rotineiras — só altere `start.conf` quando o nó for definitivamente rebaixado ou marcado para destruição.
- **Verificação:** Verifique que recarregar um `pg_hba.conf` de rejeição total ainda permite escritas em uma sessão PgBouncer já aberta até o `pg_stop` ou o fence de rede atuar, e confirme que uma VM isolada não volta como primário gravável após reboot.

### Trade-Offs

- **Manter `start.conf = auto` para recuperação rápida vs. fixar `manual` permanentemente?** Manter `auto` permite que a VM se recupere sozinha de reboots rotineiros sem intervenção do plano de controle, motivo pelo qual a Ubicloud o mantém — mas obriga o sistema de failover a depender de lockouts persistentes de `hba` ou fencing externo de rede (e posterior destruição da VM) para que primários antigos reiniciados não voltem.
- **Corrida paralela de fences vs. escalonamento sequencial só se o SSH falhar?** Escalonamento sequencial evita chamadas de API mais agressivas quando o SSH funciona, mas soma o timeout inteiro de SSH (10 s+) ao downtime de failover sempre que a VM trava; correr todos os mecanismos em paralelo minimiza o downtime porque primários falhos serão destruídos de qualquer maneira.

### Erros Comuns e Anti-Padrões

- Assumir que um reload de `pg_hba.conf` isola imediatamente escritores ativos enquanto conexões de servidor de longa duração do PgBouncer permanecem abertas e continuam comitando.
- Parar o Postgres via `pg_ctlcluster` em um host com `postgresql-common` sem desabilitar auto-start nem cortar o acesso de rede externo, permitindo que um reboot ressuscite o primário antigo.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma engenharia defensiva: assuma que qualquer mecanismo isolado (`pg_stop`, `pg_hba.conf`, SSH) falhará sob falhas reais e combine salvaguardas independentes em paralelo.
- **[extends] philosophy-design** (define-errors-out-of-existence): Em vez de tentar remendar cada caso de borda ao reutilizar um primário isolado, nunca reutilizar primários falhos elimina uma classe inteira de bugs de ressurreição após reboot.

---

## 3. Fencing de Rede Fora do Guest: Corte de `veth` em Bare Metal e Detach Forçado de Dual-NIC Invertido na AWS

- **Seção original:** Fencing on bare metal & Fencing on AWS
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-fencing-postgres-primary#bare-metal-and-aws-nic-fencing

> **Em linguagem simples:** Quando não dá para confiar no SO do guest ou alcançá-lo, corte a rede por fora. Em bare metal, um único comando no host (`ip link set vetho<vm> down`) desconecta o namespace de rede da VM instantaneamente. Na AWS, onde parar a VM é lento e security groups poupam conexões ativas, a ClickHouse inverte o design dual-NIC padrão — colocando SSH no índice 0 e todo tráfego do banco no índice 1 removível — e força o detach da NIC de usuário.

### Teoria Completa e Raciocínio

Em bare metal, o plano de controle da Ubicloud gerencia o host físico que executa cada VM Postgres, dando controle direto de rede no host. Cada VM roda em seu próprio namespace de rede Linux conectado ao host por um par `veth`: `vethi<vm>` fica dentro do namespace e `vetho<vm>` permanece no host. O host roteia os endereços IPv4 e IPv6 públicos da VM para `vetho<vm>`, e a rede privada criptografada que carrega replicação também passa por esse mesmo par. O fencing se reduz a um único comando no host: `timeout 10 sudo ip link set vetho<vm> down`. Conforme a man page `veth(4)` ('When either device is down, the link state of the pair is down'), clientes, replicação, uploads de WAL para object storage e até o próprio SSH do plano de controle até a VM são cortados na hora. O Postgres pode continuar rodando dentro do namespace, mas nada de fora o alcança, e o plano de controle ainda consegue destruir a VM pelo host. A única fronteira de falha é a alcançabilidade do host: se o host físico não responder, todos os três mecanismos (corte de `veth`, `pg_stop` e `hba`) falham juntos, pois o SSH ao guest também passa por aquele host.

Na AWS, o plano de controle não tem acesso ao host e só atua fora do guest pela API do EC2. O time avaliou e rejeitou quatro opções da API do EC2 — agrupadas pelo autor em três categorias (parar instâncias, security groups e network ACLs), sem outras categorias testadas: (1) `stop-instances --force` é lento porque ainda espera um shutdown gracioso do SO; (2) `StopInstances` com o parâmetro `skipOsShutdown` (lançado em julho de 2025, que pula o desligamento do SO) também foi rejeitado porque desconectar a NIC é mais rápido e tempo de failover não pode ser desperdiçado; (3) Security Groups são rápidos, mas stateful, mantendo vivas conexões TCP já rastreadas; e (4) Network ACLs (NACLs) são mais complicadas e criam recursos adicionais que exigem limpeza posterior.

Em vez disso, a Ubicloud desconecta uma interface de rede (NIC), cortando imediatamente conexões existentes e novas. Como o EC2 impede desconectar a NIC primária no índice de dispositivo 0 de uma instância em execução — mas permite desconectar NICs secundárias a quente — toda VM Postgres na AWS é provisionada com duas NICs no arranjo inverso ao exemplo de rede de gestão da documentação da AWS (onde a interface primária recebe o tráfego público). O índice 0 é a **NIC de gestão** permanente, carregando apenas o SSH do plano de controle (`sshd` conectando localmente ao Postgres via Unix socket para health checks e lockout interno). O índice 1 é a **NIC de usuário**, que detém os endereços públicos e o registro DNS e carrega todo tráfego de clientes (`TCP 5432` para Postgres, `TCP 6432` para PgBouncer), replicação por streaming e uploads de WAL para object storage.

Para fazer fencing na AWS, o plano de controle chama `client.detach_network_interface(attachment_id: network_interface.attachment.attachment_id, force: true)`. Embora a referência da API da AWS alerte para usar `force: true` apenas como último recurso em instâncias falhas, isso é totalmente seguro aqui porque a Ubicloud nunca reutiliza primários falhos — nada volta a anexar a NIC de usuário, e a VM antiga é destruída depois. Logs reais de failover na AWS de 26 de agosto de 2026 comprovam o valor desse desenho após um `SIGKILL`: às `21:19:40`, `timeout 10 sudo pg_ctlcluster 18 main stop -m immediate` saiu com código 2 (`Cluster is not running.`) e `timeout 10 sudo postgres/bin/lockout-hba 18` saiu com código 1 (`sudo pg_ctlcluster 18 main reload` falhou com `CommandFail`). Apenas dois segundos depois, às `21:19:42`, `detach_nic` teve sucesso (`fenced_unresponsive_primary`), disparando `strand_hopped` de `wait_representative_lockout` para `prepare_taking_over`. Treze segundos depois, o plano de controle ainda salvou o log do kernel do primário antigo pela NIC de gestão sobrevivente (índice 0), confirmando o corte em nível PCIe: `2026-08-26T21:19:42,694874+00:00 pcieport 0000:26:00.1: pciehp: Slot(36): Button press: will power off in 5 sec`.

### Princípio e Regra

- **Separe NICs de Controle e Dados para Cortar Todo Tráfego de Usuário Sem Perder Diagnóstico:** Em bare metal, derrube a interface `veth` no lado do host; no AWS EC2, coloque o SSH de gestão no índice 0 permanente e todo o tráfego do banco (clientes, replicação, uploads de WAL) no índice 1 removível para que `detach_network_interface(..., force: true)` isole fluxos ativos em segundos mantendo acesso para pós-morte. *(A remoção de NIC em camada 2/PCIe derruba conexões TCP já estabelecidas imediatamente (ao contrário de security groups stateful), vence a latência de parada de VM (mesmo com `skipOsShutdown`), dispensa limpeza de NACLs e mantém o SSH de gestão vivo na AWS para coleta de logs.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Bare metal: cada VM tem seu próprio namespace de rede Linux conectado por um par veth (`vethi<vm>` no namespace, `vetho<vm>` no host) carregando IPv4/IPv6 públicos, replicação privada criptografada, uploads de WAL e SSH do plano de controle; o host executa `timeout 10 sudo ip link set vetho<vm> down` (`veth(4)`: quando qualquer lado cai, o estado do link do par cai).
- Ressalva em bare metal: o host ainda pode destruir a VM após derrubar a veth, mas se o host físico ficar inalcançável, todos os três mecanismos (`veth`, `pg_stop`, `hba`) falham.
- Opções rejeitadas na AWS (quatro opções específicas agrupadas nas três categorias de API EC2 citadas pelo autor — nenhuma outra categoria avaliada): (1) `stop-instances --force` é lento porque espera shutdown gracioso do SO; (2) `StopInstances` com `skipOsShutdown` (lançado em julho de 2025 — sem dia específico informado — que pula o shutdown do SO) foi rejeitado porque desconectar a NIC é mais rápido e tempo de failover não pode ser desperdiçado; (3) Security Groups são rápidos mas stateful e mantêm conexões rastreadas; (4) Network ACLs são mais complicadas e criam recursos adicionais que exigem limpeza.
- Layout dual-NIC invertido na AWS (oposto ao exemplo de rede de gestão da documentação da AWS, onde a interface primária recebe o tráfego público): índice 0 = NIC de gestão (SSH do plano de controle -> `sshd` -> Unix socket -> Postgres); índice 1 = NIC de usuário (IPs públicos, registro DNS, clientes TCP 5432 / PgBouncer 6432, replicação, uploads de WAL).
- API de fence na AWS: `client.detach_network_interface(attachment_id: network_interface.attachment.attachment_id, force: true)` — seguro porque primários falhos nunca são reutilizados nem reanexados antes da destruição.
- Logs de produção na AWS (26/08/2026): às 21:19:40 `timeout 10 sudo pg_ctlcluster 18 main stop -m immediate` saiu com 2 ('Cluster is not running.') e `timeout 10 sudo postgres/bin/lockout-hba 18` saiu com 1 (falha `CommandFail` em `sudo pg_ctlcluster 18 main reload`) após um SIGKILL; às 21:19:42 `detach_nic` isolou o primário e avançou `wait_representative_lockout` -> `prepare_taking_over`; 13 s depois a NIC de gestão salvou o log do kernel `pcieport 0000:26:00.1: pciehp: Slot(36): Button press: will power off in 5 sec`.

**O que inferimos para engenharia:**
- Manter a NIC de gestão viva na AWS traz um dividendo subestimado de confiabilidade: é possível coletar logs de crash do kernel e evidências de OOM/SIGKILL após o fencing sem jamais reabrir o plano de dados do banco.
- Como tanto o corte de `veth` em bare metal quanto o corte da NIC de usuário na AWS também cortam uploads de WAL para o object storage, o primário antigo não consegue disputar ou sobrescrever segmentos de WAL no arquivo contra o novo primário promovido.

*O blueprint de provisionamento dual-NIC no AWS EC2 e a guarda de detach forçado abaixo são criações originais capturando a topologia invertida de NICs e o invariante de nunca reanexar da ClickHouse/Ubicloud.*

### Exemplo Prático (Exemplo Criado para Ensino): Provisionamento Dual-NIC Invertido na AWS e Handler de Fence por Detach Forçado

- **Cenário:** Você está provisionando instâncias EC2 de PostgreSQL em HA e precisa de um fence fora do guest que derrube fluxos ativos de clientes, PgBouncer, replicação e upload de WAL em ~2 segundos sem depender de security groups stateful.
- **Implementação:** Anexe a ENI de gestão do plano de controle em `device_index = 0` (não removível) e a ENI de usuário do banco em `device_index = 1` (removível), vincule Postgres/PgBouncer e DNS estritamente ao índice 1 e faça o fencing com detach forçado do índice 1 marcando a VM como isolada de forma irreversível.

```text
# 1) EC2 Launch Layout (reversed from standard AWS management-NIC example)
# device_index 0 -> mgmt_eni (private mgmt subnet, SSH only from control plane; sshd -> Unix socket)
# device_index 1 -> user_eni (public/DNS IP, TCP 5432/6432, replication, WAL uploads to S3)

# 2) Control-Plane Fence Adapter (AWS EC2)
def fence_aws_primary(ec2_client, vm):
    vm.mark_terminally_fenced()  # Invariant: control plane NEVER re-attaches user_eni
    ec2_client.detach_network_interface(
        AttachmentId=vm.user_nic_attachment_id,
        Force=True,
    )
    # Management NIC (device_index 0) remains up -> pull dmesg / kernel logs post-failover

# 3) Control-Plane Fence Adapter (Bare Metal Host)
# timeout 10 sudo ip link set "vetho${VM_ID}" down
```

- **Resultado:** Corta todos os fluxos existentes e novos do plano de dados em ~2 segundos mesmo após um `SIGKILL` no guest quebrar `pg_stop` e `lockout-hba`, mantendo o índice 0 intacto na AWS para coleta de logs pós-falha.

### Como Aplicar Passo a Passo

1. Em bare metal, isole cada VM Postgres em seu próprio namespace de rede atrás de um par `veth` dedicado carregando IPs públicos, replicação e uploads de WAL, expondo `ip link set vetho<vm> down` ao plano de controle.
2. No AWS EC2, inverta a ordem padrão de NICs no provisionamento: anexe o SSH de gestão no índice de dispositivo 0 e todo o tráfego do banco (clientes, PgBouncer, replicação, uploads de WAL) no índice 1.
3. Aponte os registros DNS do banco exclusivamente para a NIC de usuário (índice 1) e garanta que o Postgres escute TCP na NIC de usuário enquanto ferramentas internas do plano de controle conectam via Unix socket local pelo `sshd`.
4. Imponha um invariante no plano de controle de que uma NIC de usuário desconectada à força nunca é reanexada e a VM primária isolada entra na fila de destruição após coletar logs diagnósticos pelo índice 0.

- **Onde usar:** Frotas de VMs em bare metal gerenciadas por plano de controle próprio e implantações de PostgreSQL no AWS EC2 que exigem isolamento contra split-brain abaixo de 5 segundos sem reaproveitar primários falhos no mesmo host.
- **Quando evitar:** Ambientes que tentam reabilitar e reanexar instâncias primárias falhas no mesmo lugar (a AWS alerta que detach com `force: true` é último recurso para instâncias falhas) ou instâncias EC2 legadas com NIC única que não podem ser reprovisionadas com uma ENI secundária de usuário.
- **Verificação:** Mate o Postgres com `SIGKILL` (ou bloqueie o SSH do guest), dispare o failover e confirme que `detach_network_interface(force: true)` derruba uma sessão TCP ativa de `psql`/PgBouncer em ~2–5 s enquanto o SSH de gestão no índice 0 ainda recupera `dmesg` mostrando a remoção `pciehp`.

### Trade-Offs

- **Detach forçado de dual-NIC invertido na AWS vs. `StopInstances` com `skipOsShutdown`?** O provisionamento dual-NIC adiciona complexidade inicial de VPC/ENI, mas desconecta mais rápido durante o failover e mantém a NIC de gestão índice 0 online para coleta de logs pós-falha (o que `StopInstances` elimina imediatamente).
- **Corte de `veth` no host em bare metal vs. fence de energia fora de banda via BMC/IPMI?** Executar `vetho<vm> down` é instantâneo e isola cirurgicamente uma única VM sem derrubar VMs vizinhas no host, enquanto desligar via IPMI mata o host físico inteiro; o trade-off é que, se o próprio host físico ficar inalcançável, o `veth` não consegue executar.

### Erros Comuns e Anti-Padrões

- Seguir o diagrama padrão de rede de gestão da AWS colocando o tráfego público do banco no índice de dispositivo 0 — o que torna a NIC de usuário impossível de desconectar com a instância EC2 rodando.
- Usar remoção de regras de AWS Security Group como mecanismo de fencing, esquecendo que Security Groups são stateful e permitem que conexões já estabelecidas de clientes e replicação continuem escrevendo.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (architecture-decisions): Exemplifica documentar restrições não óbvias de infraestrutura (impossibilidade de desconectar o índice 0 e SGs stateful) como decisões arquiteturais explícitas que invertem deliberadamente diagramas de referência do provedor.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Ilustra uma avaliação sistemática de trade-offs em nuvem comparando `StopInstances`, `skipOsShutdown`, Security Groups, NACLs e detach de ENI secundária.

---

## 4. Fencing no GCP com Dynamic NICs: Por Que Opções Padrão do Compute Engine Falham e Medições Empíricas de Corte

- **Seção original:** Fencing on Google Cloud
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-fencing-postgres-primary#gcp-dynamic-nic-fencing

> **Em linguagem simples:** A rede padrão do GCP Compute Engine não consegue copiar o truque da ENI secundária da AWS porque NICs secundárias regulares no GCP são fixadas na criação da VM e não podem ser removidas, regras de firewall poupam conexões existentes e parar a VM leva 16–19 segundos mesmo com `skipGuestOsShutdown`. As Dynamic NICs do GCP (GA em 30/10/2025) resolvem isso colocando o tráfego de usuário em uma subinterface VLAN 2 removível a quente que interrompe pacotes em 0,7–2,5 segundos.

### Teoria Completa e Raciocínio

No Google Cloud (GCP), assim como na AWS, o plano de controle não tem acesso ao host físico e precisa fazer fencing fora do guest pela API do Compute Engine. A Ubicloud avaliou sistematicamente quatro opções óbvias do Compute Engine e provou por que cada uma delas falha como fence rápido e completo de PostgreSQL: (1) uma regra de bloqueio (deny) no firewall da VPC falha porque, segundo a documentação do GCP, 'Existing connections persist, and their associated traffic remains unaffected' (conexões existentes persistem intactas); (2) remover o IP externo falha porque a replicação pelo endereço interno continua rodando e, em uma VM de NIC única, o plano de controle também perde o próprio SSH que usa esse endereço.

(3) Parar ou excluir a VM concede ao guest 'até no máximo 120 segundos' para desligamento gracioso e descarta os dados de Local SSD; embora `skipGuestOsShutdown` pule a espera do SO, os testes empíricos da Ubicloud mostraram que o Google ainda marcou a operação de parada como concluída 16 a 19 segundos após a chamada — lento demais para o caminho crítico de um failover de baixo downtime; e (4) adicionar uma NIC secundária regular falha porque o Compute Engine fixa NICs regulares na criação da VM e não permite desconectá-las de uma VM em execução.

A virada veio em 30 de outubro de 2025, quando as **Dynamic NICs** atingiram disponibilidade geral (GA) no GCP. Uma Dynamic NIC é uma subinterface VLAN de uma NIC pai regular que compartilha a largura de banda e as filas da NIC pai — e, crucialmente, como afirma a documentação do GCP, 'Adding or removing Dynamic NICs doesn't require restarting or recreating the instance'. A Ubicloud mapeia seu padrão dual-NIC de forma limpa sobre essa primitiva: `nic0` funciona como a NIC de gestão permanente em uma VPC separada que permite entrada SSH do plano de controle e nega todo o tráfego de saída (egress), enquanto a NIC de usuário é uma Dynamic NIC na VLAN 2 na sub-rede privada do banco, carregando endereços públicos, replicação e as rotas padrão.

O fencing no GCP se reduz então a uma única chamada na API do Compute Engine: `deleteNetworkInterface` mirando a Dynamic NIC de usuário na VLAN 2. Como a documentação do GCP cita apenas o atraso usual para adicionar uma Dynamic NIC e não informa quando o tráfego vivo efetivamente para após a exclusão, a Ubicloud mediu isso diretamente. Nos testes, o último pacote em qualquer fluxo de usuário chegou entre **0,7 e 2,5 segundos** após a requisição `deleteNetworkInterface`, e o Google marcou a operação como concluída entre **5,0 e 7,0 segundos** após a chamada — reduzindo a latência de fencing em cerca de 3× em comparação a parar a VM com `skipGuestOsShutdown`, preservando acesso pela VPC de gestão e sem descartar Local SSDs imediatamente.

### Princípio e Regra

- **Alinhe o Fence às Regras de Remoção a Quente da Nuvem — e Meça a Latência de Corte Não Documentada:** No GCP, use uma Dynamic NIC VLAN (nunca uma NIC secundária regular nem regra de firewall) como interface de usuário do banco e valide empiricamente tanto o corte real de pacotes no plano de dados quanto o tempo de conclusão da operação na API. *(Primitivas de rede em nuvem parecem enganosamente parecidas entre provedores, mas diferem drasticamente na removibilidade a quente; além disso, documentações raramente informam o tempo real de corte de pacotes necessário para orçar o downtime de failover.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Opções rejeitadas no GCP Compute Engine: (1) Regra deny no firewall — docs afirmam 'Existing connections persist, and their associated traffic remains unaffected'; (2) Remover IP externo — replicação interna continua e VM de 1 NIC perde SSH do plano de controle; (3) Parar/excluir VM — até 120 s de shutdown do guest e descarte de Local SSD; mesmo com `skipGuestOsShutdown`, o Google marcou a parada concluída em 16–19 s nos testes; (4) NIC secundária regular — não pode ser desconectada (NICs regulares são fixadas na criação da VM).
- Dynamic NICs do GCP entraram em GA em 30 de outubro de 2025; uma Dynamic NIC é uma subinterface VLAN de uma NIC regular que compartilha largura de banda e filas da NIC pai, removível sem reiniciar ou recriar a instância.
- Topologia no GCP: `nic0` é a NIC de gestão em uma VPC separada permitindo entrada SSH do plano de controle e negando todo egress; a NIC de usuário é uma Dynamic NIC na VLAN 2 na sub-rede privada do banco, carregando endereços públicos, replicação e rotas padrão.
- Chamada de fence: `deleteNetworkInterface`; testes medidos mostraram que o último pacote em qualquer fluxo de usuário chegou em 0,7–2,5 s após a requisição, e o Google marcou a operação como concluída em 5,0–7,0 s.

**O que inferimos para engenharia:**
- Negar todo o egress na VPC de gestão de `nic0` é uma escolha afiada de defesa em profundidade: assim que a Dynamic NIC de usuário na VLAN 2 (que detém as rotas padrão) é excluída, o primário antigo não consegue vazar uploads de WAL ou conexões de saída através de `nic0`.
- Como os últimos pacotes de usuário param em 0,7–2,5 s enquanto a operação da API do GCP termina em 5,0–7,0 s, aguardar a conclusão da operação da API oferece automaticamente uma folga de segurança de 2,5–4,5 s após o último pacote em trânsito antes de rodar `pg_promote`.

*A especificação de topologia de Dynamic NIC no GCP e o harness de medição de corte de pacotes abaixo são criações originais traduzindo a arquitetura de fencing no GCP e a metodologia de medição da Ubicloud.*

### Exemplo Prático (Exemplo Criado para Ensino): Blueprint de Fencing com VPC de Gestão + Dynamic NIC VLAN 2 no GCP e Benchmark de Corte

- **Cenário:** Você está portando um design de failover Postgres dual-NIC da AWS para o GCP Compute Engine e precisa atingir fencing abaixo de 10 segundos sem perder Local SSDs nem deixar conexões TCP estabelecidas vivas.
- **Implementação:** Provisione `nic0` em uma VPC de gestão com egress negado, anexe uma Dynamic NIC na VLAN 2 na sub-rede privada do banco para todo o tráfego de usuário/replicação/rotas padrão e meça tanto a chegada do último pacote quanto a conclusão da operação na API em `deleteNetworkInterface`.

```text
GCP PRIMARY VM TOPOLOGY:
  nic0 (parent regular NIC) -> mgmt-vpc
    - Firewall: ALLOW ingress TCP/22 from control-plane CIDR ONLY
    - Firewall: DENY ALL egress (prevents WAL/replication leak via nic0)
  nic0.2 (Dynamic NIC, VLAN 2) -> db-private-subnet
    - Holds public IP, DNS record, client TCP 5432/6432, replication, default routes
    - Shares parent nic0 bandwidth & queues; hot-removable without VM restart

FENCE OPERATION & EMPIRICAL VERIFICATION:
  1. Start continuous TCP writer + packet capture (t0 = API request timestamp)
  2. Call Compute Engine API: instances.deleteNetworkInterface(nic='nic0.2')
  3. Measure t_last_packet - t0   (Ubicloud trials: 0.7s – 2.5s)
  4. Measure t_op_done - t0       (Ubicloud trials: 5.0s – 7.0s vs 16–19s VM stop)
```

- **Resultado:** Entrega um fence determinístico de API em 5–7 segundos (com tráfego de usuário efetivamente morto em 0,7–2,5 s) que corta conexões ativas de forma limpa e preserva a coleta diagnóstica via SSH em `nic0`.

### Como Aplicar Passo a Passo

1. Provisione `nic0` no GCP dentro de uma VPC de gestão dedicada configurada para permitir apenas entrada SSH do plano de controle e negar todo tráfego de saída (egress).
2. Anexe uma Dynamic NIC (ex.: VLAN 2) na sub-rede privada do banco para endereços públicos, tráfego de clientes, replicação, uploads de WAL e rotas padrão.
3. Implemente o fence fora do guest no GCP via `deleteNetworkInterface` na Dynamic NIC em vez de regras deny de firewall, remoção de IP externo ou parada de VM.
4. Execute um teste com captura de pacotes em tempo real na sua região alvo do GCP para confirmar tanto o tempo de corte do último pacote quanto o tempo de conclusão da operação na API antes de assumir SLAs de produção.

- **Onde usar:** Clusters PostgreSQL em HA gerenciados ou autogerenciados no GCP Compute Engine onde baixo RTO de failover (<10 s) e preservação de Local SSDs durante diagnóstico importam.
- **Quando evitar:** Tipos de máquina ou configurações de VPC legadas no GCP que não suportam Dynamic NICs, ou cargas que exigem largura de banda/filas de NIC física separadas entre gestão e dados (já que Dynamic NICs compartilham largura de banda e filas da NIC pai).
- **Verificação:** Durante um teste de failover em homologação, confirme que `deleteNetworkInterface` derruba um fluxo de escrita TCP ativo do PgBouncer e a replicação interna em <3 s, conclui a operação na API do GCP em <10 s e bloqueia qualquer tráfego de saída por `nic0`.

### Trade-Offs

- **Dynamic NIC no GCP (`deleteNetworkInterface`) vs. parada de VM com `skipGuestOsShutdown`?** Excluir a Dynamic NIC exige configuração de subinterface VLAN e duas VPCs, mas corta o tráfego de usuário em 0,7–2,5 s (5–7 s na API) e preserva Local SSDs e SSH em `nic0`, enquanto `skipGuestOsShutdown` ainda leva 16–19 s e descarta os dados de Local SSD.
- **Largura de banda/filas compartilhadas da NIC pai (Dynamic NIC) vs. NICs regulares dedicadas?** Dynamic NICs compartilham a largura de banda e as filas de `nic0`, então saturação extrema do plano de dados poderia competir com o baixo volume do SSH de gestão; porém, NICs secundárias regulares do GCP simplesmente não podem ser removidas a quente, tornando Dynamic NICs a única opção viável de corte a quente.

### Erros Comuns e Anti-Padrões

- Assumir que o padrão de detach de ENI secundária da AWS se transfere literalmente para NICs secundárias regulares no GCP — NICs regulares do GCP são imutáveis após a criação da VM e não podem ser removidas.
- Confiar na documentação do provedor de nuvem sem medir empiricamente as latências não documentadas de corte no plano de dados (parada de pacotes vs. conclusão da operação no plano de controle).

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Demonstra verificação empírica acima de suposições: quando a documentação do GCP omitiu o tempo de corte de tráfego pós-exclusão, a Ubicloud mediu diretamente tanto a queda de pacotes (0,7–2,5 s) quanto a conclusão da API (5–7 s).
- **[confirms] arch-hard-parts** (no-best-practices): Prova que não existe 'melhor prática' universal em nuvem: o mecanismo ótimo de fencing depende estritamente da semântica de API e da linha do tempo de recursos de cada provedor (como Dynamic NICs do GCP em GA em out/2025).

---

## 5. A Máquina de Estados de Lockout Paralelo, Política Fail-Open Deliberada e Lições Portáveis

- **Seção original:** When all options fail & Conclusion
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/clickhouse-fencing-postgres-primary#fail-open-state-machine-and-portability

> **Em linguagem simples:** Quando todos os mecanismos de fencing falham — por exemplo, o host bare metal está inalcançável ou as APIs da nuvem retornam erro — um sistema de failover enfrenta uma escolha binária dura: ficar fora do ar e acionar plantão humano (fail-closed) ou promover mesmo assim (fail-open). Ubicloud/ClickHouse escolheram fail-open explicitamente pela disponibilidade, travaram esse comportamento com um teste e mantiveram a máquina de estados de failover idêntica em bare metal, AWS e GCP.

### Teoria Completa e Raciocínio

Em bare metal, AWS e GCP, o código de orquestração de failover é completamente idêntico; muda apenas a lista de mecanismos de lockout associada ao recurso primário em cada ambiente. Na máquina de estados da Ubicloud, o passo `lockout` chama `decr_lockout`, itera sobre `resource.lockout_mechanisms`, dispara um job filho concorrente por mecanismo via `bud Prog::Postgres::PostgresLockout, {"mechanism" => mechanism}` e transita via `hop_wait_lockout_attempt`.

Cada job filho tenta o mecanismo designado e reporta `lockout_succeeded` quando o comando ou chamada de API da nuvem retorna sem erro, ou `lockout_failed` diante de erro de SSH, comando falho ou expirado por timeout, ou erro da API do EC2/nuvem. Se algum filho tiver sucesso cedo, o failover avança de imediato. De forma decisiva, quando nenhum job filho resta em execução, o primário antigo passa a contar como bloqueado (`locked out`) **independentemente do que os filhos reportaram** — mesmo que todos os mecanismos tenham reportado `lockout_failed`. Enquanto isso, o standby consulta esse estado uma vez por segundo (`1 s`) e, assim que o primário conta como bloqueado, promove.

Sahin enfatiza que esse comportamento **fail-open** é totalmente intencional e explicitamente travado por um teste automatizado no repositório. A alternativa — um desenho **fail-closed** mais estrito — se recusaria a promover quando nenhum fence funcionasse e acionaria um engenheiro de plantão, deixando o banco sem nenhum primário gravável (indisponibilidade total de escrita) até a intervenção humana. Diante desse trade-off clássico de CAP entre disponibilidade e prevenção estrita de split-brain sob falha total do plano de controle/API, ClickHouse Managed Postgres e Ubicloud escolheram deliberadamente a disponibilidade.

Por fim, o artigo destila duas lições portáveis de engenharia válidas para qualquer time operando PostgreSQL mesmo fora do plano de controle da Ubicloud. Primeiro, em qualquer servidor empacotado com `postgresql-common`, inspecione sempre o `start.conf` e verifique o que um primário parado fará no próximo boot para que o auto-start nunca ressuscite um nó isolado. Segundo, qualquer design de fencing baseado em remoção de NIC depende estritamente de quais NICs o provedor de nuvem permite desconectar de uma VM em execução: na AWS, toda NIC exceto a do índice de dispositivo 0; no GCP, exclusivamente Dynamic NICs, porque NICs regulares são fixadas permanentemente na criação da VM.

### Princípio e Regra

- **Mantenha a Orquestração de Failover Unificada e Trave a Política de Falha Total em Código e Testes:** Isole diferenças de plataforma atrás de uma interface uniforme de fan-out `lockout_mechanisms` e escreva um teste de regressão explícito travando se a falha total dos fences promove (fail-open para disponibilidade) ou paralisa e aciona plantão (fail-closed para segurança estrita de escritor único). *(Tratar fail-open vs. fail-closed como um contrato testado evita inversões acidentais de política em refatorações e garante que operadores conheçam o raio de impacto exato quando uma queda de host ou API de nuvem coincide com um failover.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Trecho da máquina de estados: `label def lockout` chama `decr_lockout`, dispara um filho `Prog::Postgres::PostgresLockout` para cada item em `resource.lockout_mechanisms` via `bud` e transita via `hop_wait_lockout_attempt`.
- Cada filho reporta `lockout_succeeded` quando o comando/API retorna, ou `lockout_failed` em erro de SSH, comando falho/expirado ou erro da API do EC2.
- Quando nenhum filho resta, o primário antigo conta como bloqueado independentemente do que os filhos reportaram; o standby verifica uma vez por segundo e então promove.
- O fail-open é deliberado e travado por um teste no repositório; um desenho mais estrito acionaria uma pessoa deixando o banco sem primário até alguém agir — Ubicloud/ClickHouse escolheram disponibilidade.
- Conclusão: o código de failover é idêntico na AWS, bare metal e GCP (só o fence muda); duas lições portáveis: (1) verificar comportamento de reboot do `start.conf` no `postgresql-common`, e (2) NICs removíveis a quente dependem das regras do provedor (AWS: toda NIC exceto índice 0; GCP: apenas Dynamic NICs, pois NICs regulares são fixadas na criação da VM).

**O que inferimos para engenharia:**
- Livros-razão financeiros, sistemas de saúde ou cargas regulatórias estritas com tolerância zero a commits divergentes podem escolher racionalmente o ramo oposto (fail-closed + alerta automático + STONITH/lease de quórum externo), ainda reaproveitando exatamente a mesma arquitetura de fan-out paralelo de fences.
- Sempre que uma promoção fail-open efetivamente rodar após 100% de resultados `lockout_failed`, emitir um alerta de alta severidade continua essencial para que operadores verifiquem e encerrem manualmente qualquer primário zumbi sobrevivente.

*A máquina de estados com política configurável e o teste de regressão abaixo são criações originais adaptando o fan-out paralelo `PostgresLockout` da Ubicloud para asserir e alertar explicitamente sobre a política fail-open vs. fail-closed.*

### Exemplo Prático (Exemplo Criado para Ensino): Orquestrador Paralelo de Lockout Travado por Teste com Contrato Explícito Fail-Open / Fail-Closed

- **Cenário:** Seu time de plataforma roda um único orquestrador de failover em bare metal, AWS e GCP e quer impedir que refatorações futuras invertam acidentalmente o comportamento quando todos os fences paralelos falham.
- **Implementação:** Faça fan-out de todos os mecanismos configurados em paralelo, faça curto-circuito para `locked_out` no primeiro `lockout_succeeded` e trate a falha total por uma política explícita (`fail_open` vs. `fail_closed`) verificada por teste unitário.

```text
class LockoutCoordinator:
    def resolve(self, outcomes: list[str], policy: str) -> str:
        if "lockout_succeeded" in outcomes:
            return "PROMOTE_STANDBY"        # First success wins immediately
        if policy == "fail_open":
            emit_critical_alert("ALL_FENCES_FAILED_FAIL_OPEN_PROMOTE")
            return "PROMOTE_STANDBY"        # Ubicloud/ClickHouse availability choice
        emit_critical_page("ALL_FENCES_FAILED_MANUAL_INTERVENTION_REQUIRED")
        return "HALT_WAIT_OPERATOR"         # Fail-closed consistency choice

def test_all_fences_failed_policy_is_pinned():
    c = LockoutCoordinator()
    assert c.resolve(["lockout_failed", "lockout_failed", "lockout_failed"], "fail_open") == "PROMOTE_STANDBY"
    assert c.resolve(["lockout_failed", "lockout_failed", "lockout_failed"], "fail_closed") == "HALT_WAIT_OPERATOR"
```

- **Resultado:** Garante orquestração multi-cloud unificada, torna a escolha entre disponibilidade e consistência auditável em code review e assegura que falhas totais de fence sempre gerem visibilidade operacional.

### Como Aplicar Passo a Passo

1. Mantenha os passos 01–07 da sua máquina de estados de failover idênticos entre ambientes, injetando apenas a lista `lockout_mechanisms` específica de cada plataforma.
2. Dispare cada mecanismo em paralelo como jobs filhos isolados com timeouts limitados e faça curto-circuito para a promoção no primeiro `lockout_succeeded`.
3. Decida explicitamente com stakeholders de produto/SRE se sua camada usa fail-open (promover pela disponibilidade quando todos os fences falham) ou fail-closed (paralisar e acionar plantão), travando essa escolha com um teste automatizado.
4. Emita um alerta de alta severidade sempre que a promoção avançar via fail-open para que a engenharia de plantão verifique imediatamente o destino do primário antigo inalcançável.

- **Onde usar:** Planos de controle de bancos de dados multi-cloud, operadores de HA em Kubernetes e máquinas de estados customizadas de failover gerenciando primários com estado.
- **Quando evitar:** Aplicar fail-open cegamente em sistemas de liquidação financeira, livros-razão ou bancos sensíveis a gasto duplo onde um breve split-brain causa dano de negócio maior do que esperar confirmação humana.
- **Verificação:** Execute um teste automatizado em que todos os filhos `PostgresLockout` retornam `lockout_failed` (simulando timeout de SSH + erro 500 da API de nuvem) e verifique se a máquina de estados executa exatamente a política travada e emite o alerta de telemetria esperado.

### Trade-Offs

- **Promoção fail-open vs. paralisar e acionar plantão (fail-closed) quando todos os fences falham?** Fail-open maximiza o uptime durante quedas catastróficas de host ou de API da nuvem (evitando longo tempo sem primário esperando humanos), ao risco limitado de split-brain caso o primário inalcançável ainda esteja atendendo escritores particionados; fail-closed elimina split-brain ao custo de indisponibilidade indefinida de escrita até intervenção manual.
- **Polling de 1 segundo pelo standby do estado de lockout vs. callback push direto?** Um polling de 1 segundo adiciona no máximo ~1 segundo de jitter mantendo as transições de estado simples, resilientes a crashes e desacopladas entre strands independentes da máquina de estados (`PostgresServerNexus`), evitando sinais perdidos de wakeup.

### Erros Comuns e Anti-Padrões

- Deixar o comportamento para falha total de fences implícito ou sem testes, fazendo com que ninguém descubra até uma grande queda da nuvem se o failover vai promover ou travar para sempre.
- Duplicar a máquina de estados inteira de failover por provedor de nuvem em vez de compartilhar um fluxo unificado trocando apenas o adaptador de fencing.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Análise clássica de trade-offs no mundo real: nomear explicitamente disponibilidade vs. risco de split-brain, escolher fail-open para um Postgres gerenciado SaaS e travar a decisão em testes automatizados.
- **[confirms] philosophy-design** (modules-should-be-deep): Esconder a mecânica de `veth` em bare metal, ENI secundária na AWS e Dynamic NIC no GCP atrás de uma única abstração `lockout_mechanisms` mantém o motor de failover em 7 passos profundo e uniforme.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Visual) — Sequência de Failover em Sete Passos para PostgreSQL Gerenciado (Unificada em Bare Metal, AWS e GCP)

- **O que mostra:** Um pipeline direcionado de sete estágios executando código idêntico de orquestração em bare metal, AWS e GCP: 01 Detect -> 02 Confirm -> 03 Pick a standby -> 04 Fence the old primary (barreira crítica destacada) -> 05 Promote (`pg_promote(true, 300)`), que então ramifica em paralelo para 06 DNS cutover e 07 Fill the WAL archive.
- **Como ler:** Leia estritamente da esquerda para a direita da detecção de falha até a promoção; note que o passo 04 está diretamente no caminho crítico serial antes do passo 05 (cada segundo no fencing prolonga o downtime de escrita), enquanto os passos 06 e 07 iniciam em paralelo logo após a promoção.
- **Insight central:** O plano de controle mantém os passos 01–07 totalmente agnósticos à plataforma; apenas o passo 04 faz fan-out para adaptadores paralelos de fencing específicos do ambiente, correndo pelo primeiro sucesso para minimizar o downtime total.

```text
                                                                               +-----------------------+
                                                                            +->| 06 DNS cutover        |
+---------+   +---------+   +-----------+   +===============+   +---------+ |  +-----------------------+
| 01      |   | 02      |   | 03 Pick a |   | 04 FENCE THE  |   | 05      |-+  (06 & 07 start together)
| Detect  |-->| Confirm |-->| standby   |-->| OLD PRIMARY   |-->| Promote |-+  +-----------------------+
+---------+   +---------+   +-----------+   +===============+   +---------+ +->| 07 Fill WAL archive   |
                                            (parallel race:                    +-----------------------+
                                             pg_stop + hba +
                                             veth / AWS NIC /
                                             GCP Dynamic NIC)
[Same orchestration code runs on bare metal, AWS, and GCP]
```

### Figures 2 & 3 (Inspected Cloud & Bare-Metal Topologies) — Isolamento Dual-NIC em Nuvem (AWS/GCP) vs. Corte de Namespace `veth` em Bare Metal

- **O que mostra:** Os dois caminhos de rede entrando em uma VM Primária em nuvem — SSH do plano de controle na NIC de gestão permanente (`sshd` -> Unix socket local -> Postgres) vs. Clientes (`TCP 5432/6432` via DNS), replicação do Standby e uploads de WAL na NIC de usuário removível a quente — contrastados com bare metal, onde derrubar `vetho<vm>` no host desconecta o namespace inteiro da VM de uma vez.
- **Como ler:** Acompanhe o caminho superior (gestão) versus os três fluxos inferiores do plano de dados (clientes, standby, arquivo de WAL). Na AWS/GCP, cortar a `[X] user NIC` encerra os três caminhos de dados na hora mantendo o SSH de gestão vivo para logs pós-falha; em bare metal, derrubar `vetho<vm>` corta gestão e dados no namespace enquanto o host ainda consegue destruir a VM.
- **Insight central:** Separar o SSH de gestão na NIC primária não removível (`índice 0` / `nic0`) e colocar clientes, replicação e uploads de WAL em uma NIC removível a quente transforma a remoção de interface L2 na nuvem em um interruptor de corte contra split-brain de 1–7 segundos.

```text
CLOUD PRIMARY VM (AWS / GCP)                      +---- Primary VM ----------------------------+
+------------------+  SSH (health, lockout)       |                                            |
| Control plane    |----------------------------->| [mgmt NIC]-----> sshd                      |
+------------------+  (AWS idx 0 / GCP nic0)      |                   | (Unix socket)          |
                                                  |                   v                        |
+------------------+  TCP 5432/6432 (DNS)         |            +------------------------+      |
| Clients          |-----------------------+      |            | Postgres 5432          |      |
+------------------+                       |      |            | PgBouncer 6432         |      |
+------------------+  WAL replication      +----->| [X user]---+------------------------+      |
| Standby          |<----------------------+      |  NIC (AWS idx 1: force-detach;             |
+------------------+                       |      |       GCP VLAN 2 Dynamic NIC: delete)      |
+------------------+  WAL uploads          |      +--------------------------------------------+
| WAL archive (S3) |<----------------------+      BARE METAL: host runs `ip link set vetho<vm> down`
+------------------+                               -> severs vetho<vm><->vethi<vm> (cuts ALL traffic)
```

## Mecanismos de Fencing de Primário PostgreSQL Entre Ambientes

| Mecanismo / Plataforma | Corta Conexões Ativas? | Sobrevive a Reboot? | Funciona Sem SSH no Guest? | Velocidade e Ressalva Principal |
| --- | --- | --- | --- | --- |
| `pg_stop` (`pg_ctlcluster stop -m immediate`) — Todos | Sim | Não (`start.conf` com auto-start ressuscita) | Não | Rápido com SSH vivo; falha após `SIGKILL` (exit 2) ou SO travado |
| `hba` (reescrita + reload de `pg_hba.conf`) — Todos | Não (poupa sessões abertas e PgBouncer) | Sim | Não | Rápido se o Postgres recarrega; efeito zero em escritores ativos |
| `ip link set vetho<vm> down` no host — Bare Metal | Sim (clientes, replicação, WAL, SSH) | Sim (link no host segue derrubado) | Sim (exige acesso ao host) | Quase instantâneo; só falha se o próprio host físico cair |
| `detach_network_interface(force: true)` na NIC de usuário — AWS | Sim (clientes, replicação, WAL) | Sim (nunca reanexada) | Sim (API do EC2) | ~2 s em logs de produção; exige dual-NIC invertido (gestão=idx 0, usuário=idx 1) e não reutilizar a VM |
| `deleteNetworkInterface` em Dynamic NIC VLAN 2 — GCP | Sim (clientes, replicação, WAL) | Sim (NIC excluída) | Sim (API Compute Engine) | Último pacote em 0,7–2,5 s, op concluída em 5,0–7,0 s; GA em 30/10/2025; compartilha banda/filas de `nic0` |
| Firewalls/SGs Stateful ou Stop de VM (`skipGuestOsShutdown`) | Firewall/SG: Não · Stop de VM: Sim | Stop de VM: Sim (descarta Local SSD) | Sim (API da nuvem) | Firewalls/SGs poupam fluxos TCP rastreados; stop de VM no GCP leva até 120 s (16–19 s mesmo com `skipGuestOsShutdown`) |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] arch-hard-parts#data-ownership-distributed-transactions** (2026-11-04): Atualiza a garantia de dono único de escrita com mecânicas cloud-native de fencing para PostgreSQL de nov/2026: prova por que replicação síncrona (quórum `ANY 1`, overrides de sessão, visibilidade de commit no WAL após `Ctrl+C`/crash) não impede split-brain e introduz detach forçado de dual-NIC invertido (AWS) e exclusão de Dynamic NIC de out/2025 (GCP, corte de pacotes em 0,7–2,5 s) como fences rápidos fora do guest.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-11-04): Confirma arquitetura orientada a trade-offs por meio de duas decisões quantitativas explícitas no plano de controle da ClickHouse/Ubicloud: escolher exclusão de Dynamic NIC em 0,7–2,5 s em vez de paradas de VM com `skipGuestOsShutdown` em 16–19 s no GCP, e escolher política fail-open travada por teste (priorizando disponibilidade) em vez de plantão humano fail-closed quando todos os mecanismos falham.
- **[CONFIRMS] fundamentos-arq#analyzing-architecture-risk** (2026-11-04): Confirma análise profunda de risco arquitetural ao expor três modos de falha silenciosos em desenhos clássicos de failover: Security Groups stateful e regras deny de firewall no GCP poupando conexões TCP ativas, reloads de `pg_hba.conf` ignorando conexões longas do PgBouncer e o `start.conf` do `postgresql-common` ressuscitando primários parados após reboot.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-11-04): Confirma engenharia defensiva pragmática: nunca assuma que um nó inalcançável está morto, coloque fences internos e externos heterogêneos em corrida paralela e meça empiricamente comportamentos não documentados do provedor (0,7–2,5 s de queda de pacotes vs. 5–7 s de conclusão na API em Dynamic NICs do GCP) em vez de supor pela documentação.
