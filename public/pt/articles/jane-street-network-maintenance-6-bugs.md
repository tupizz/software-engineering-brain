# ART-31 · Como manutenções recorrentes de rede expuseram 6 bugs

> Como partições rotineiras de 15 a 25 minutos nos fins de semana se propagaram em cascata por glibc, biblioteca de sockets OCaml, Async, cliente Kafka e uma migração para systemd — expondo dois bugs de mais de uma década.

- **Autor / Organização:** Adam Yi (Core Services) · Jane Street
- **Publicado em:** 2026-10-02
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://blog.janestreet.com/how-recurring-network-maintenance-exposed-6-bugs/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/jane-street-network-maintenance-6-bugs
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 18/21 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Relays internos do Kafka e monitores de consumer groups, projetados para sobreviver a manutenções rotineiras de rede de 15 a 25 minutos, passaram a sofrer segfaults em abril, vazar ~345 mil sockets UDP sem bind em maio e cair em uma debandada de 474.033 conexões TCP em julho — com cada falha escondendo um defeito mais acima na cadeia até que os seis bugs interagindo fossem descobertos.
- **Público-alvo:** Engenheiros de confiabilidade (SREs), engenheiros de sistemas e redes, arquitetos de sistemas distribuídos, desenvolvedores backend que implementam retries/timeouts e times de infraestrutura que gerenciam limites no Linux e migrações de serviços.
- **Argumento central:** Incidentes graves em produção raramente vêm de uma única linha quebrada; eles emergem quando defeitos latentes em múltiplas camadas — timeouts que não cancelam trabalho, timeouts que ignoram DNS, inicialização não atômica, descoberta concorrente sem throttle e quedas silenciosas de limites do SO — convergem sob partição de rede. Desenrolar essa cadeia exige modelar recursos no seu escopo real de compartilhamento, validar hipóteses com previsões quantitativas exatas e testar caminhos de falha de forma determinística via injeção de falhas.
- **Progressão:** Seguindo a ordem cronológica real da investigação (das folhas até a raiz), o relato apresenta a arquitetura de host/DNS e percorre o Ato I (segfault em `sock_eq` na glibc em abril por um bug de 11 anos em `res_init`), o Ato II (vazamento de 345 mil sockets UDP em maio por exaustão global de portas efêmeras), o Ato III (thundering herd de 474 mil sockets TCP em julho causado por retries sem cancelamento e uma regressão de 14 anos no timeout de DNS da Async, mais a provável causa do tráfego UDP via `dns-lib` sem throttle), explica por que tudo explodiu em abril (migração para systemd cortando o limite de FDs em 8× de 262.144 para 32.768), integra o grafo causal completo com correções em camadas e destila seis lições duradouras de confiabilidade.

### Como Explicar para Humanos

Pense nisso como uma história de detetive com seis dominós empilhados em cinco camadas de software — da aplicação até a glibc e o systemd. Toda manutenção de fim de semana travava o DNS por alguns minutos. Uma tempestade de retries acertou dois caminhos de DNS: um enfileirou 27.000 tentativas TCP abandonadas por relay que estouraram juntas na recuperação, e o outro esgotou as 28.232 portas efêmeras UDP compartilhadas do host, vazando 345.000 sockets. Tudo já estava lá há anos, mascarado por uma folga de 262 mil descritores de arquivo — até uma migração silenciosa para systemd cortar essa folga em 8× para 32 mil, batendo no teto e disparando um crash de 11 anos na glibc.

### Como Operacionalizar em LLMs

Use este incidente como checklist canônico sempre que auditar clientes de rede, runtimes assíncronos ou migrações de serviços no SO: valide se timeouts de conexão começam antes da resolução DNS e propagam cancelamento ao trabalho em andamento; faça coalescência de buscas concorrentes de descoberta; torne inicializações em múltiplas etapas (`socket`+`bind`, reinicialização de resolver) atômicas contra falhas; modele cotas compartilhadas pelo host (`ip_local_port_range`) junto com limites por processo (`RLIMIT_NOFILE`); verifique paridade de limites em migrações de job runner; e comprove hipóteses com contas exatas e injeção determinística local de falhas (`setrlimit`, `LD_PRELOAD`, pool de 1 thread).

## Princípios Centrais

- **Timeout Sem Cobertura Total e Sem Cancelamento É um Vazamento Adiado:** Um prazo só limita consumo de recursos se começar antes de todas as fases bloqueantes (inclusive resolução DNS) e cancelar ou descartar conclusões tardias para que tentativas abandonadas nunca abram conexões após o chamador desistir.
- **Torne Inicializações em Etapas Atômicas Contra Falhas e Injete Falhas Diretamente:** Inicializações em múltiplas etapas (`socket` e depois `bind`, desmontar estado de resolver antes de reconstruir) devem limpar recursos ou preservar estado válido em falhas parciais — e ser testadas deterministicamente com injeção local de falhas (`setrlimit`, `LD_PRELOAD`, pool de 1 thread) sem esperar quedas reais.
- **Faça Toda Hipótese de Causa Raiz Prever um Número Concreto:** Uma narrativa plausível só vira prova sólida de engenharia quando contas rápidas preveem contagens e tempos exatos observados (como 18 ciclos × 1.500 grupos ≈ 27.000 tentativas e dreno de 600s) e refutam explicações concorrentes.
- **Modele Recursos no Escopo Real Onde São Compartilhados:** Folga por processo esconde gargalos globais do host: 79 processos individualmente razoáveis dividindo 28.232 portas efêmeras UDP deixam apenas ~358 portas por processo, tornando telemetria por segundo no nível do host (`sar`) essencial para diagnosticar exaustão agregada.
- **Código de Uma Década em Produção Ainda Tem Caminhos de Falha Não Testados:** Bibliotecas maduras como a glibc e primitivas centrais de concorrência podem abrigar defeitos de 11 a 14 anos que condições normais nunca exercitam; inspecione sempre uma camada abaixo do código da aplicação em vez de assumir que a base é infalível.
- **Redundância Compra Fôlego para Perseguir a Causa Raiz Além das Folhas:** Quando incidentes são sobrevivíveis, o time evita remendar sintomas no pânico das folhas e consegue rastrear cadeias de falha em múltiplos atos até tempestades de retry e regressões silenciosas de limites de infraestrutura.

---

## 1. Topologia do Host, Dois Caminhos de DNS e Orçamento Compartilhado de Portas Efêmeras

- **Seção original:** Background: the cast of characters
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/jane-street-network-maintenance-6-bugs#dual-dns-paths-and-host-resources

> **Em linguagem simples:** Cada máquina de suporte ao Kafka concentrava dezenas de processos de relay e monitoramento (79 em um único host) resolvendo nomes por duas pilhas de DNS independentes — uma com throttle via glibc e outra sem throttle via UDP direto — enquanto todos disputavam o mesmo conjunto global de 28.232 portas efêmeras do host.

### Teoria Completa e Raciocínio

A Jane Street realiza manutenções frequentes de rede nos fins de semana em que um rack pode perder conectividade por 15 a 25 minutos. Sua camada interna de suporte ao Kafka — composta por relays do Kafka (que copiam mensagens entre clusters) e monitores de consumer groups (que acompanham o progresso de leitura dos grupos) — foi projetada para tolerar essas partições e reconectar quando a rede volta. Em vez disso, durante vários meses de 2026, essas manutenções causaram segfaults, vazamentos de centenas de milhares de sockets e quedas sob meio milhão de conexões TCP, revelando seis bugs distribuídos entre glibc, biblioteca de sockets OCaml, Async, cliente Kafka e um job runner interno.

Entender por que as partições derrubaram essa camada começa pela densidade de processos e pela rotatividade de conexões. A Jane Street executa dezenas de relays e monitores de consumer groups por servidor — 79 processos na máquina analisada em um dos incidentes. Cada processo mantém pools de conexões ativas para vários brokers (upstream e downstream) enquanto atualiza continuamente metadados dos brokers e resolve novamente hostnames conforme liderança e composição do cluster mudam. Mesmo em dias calmos, um único servidor mantém milhares de sockets e um fluxo constante de consultas DNS.

Um ponto decisivo é que processos OCaml na Jane Street resolvem hostnames rotineiramente por dois caminhos de código independentes dentro do mesmo binário: (1) o resolver da glibc via `{Core,Async}_unix` (`Unix.Host.getbyname` e afins, que chamam `gethostbyname_r` da glibc no thread pool da Async), e (2) a `dns-lib`, um cliente DNS interno em OCaml usado pela camada de descoberta de serviços e outros sistemas, que cria seus próprios sockets UDP e fala diretamente com os nameservers.

Esses dois caminhos falham de maneiras totalmente distintas durante um apagão de DNS devido a duas fronteiras assimétricas de recursos. Primeiro, após um incidente anterior em que consultas DNS travadas esgotaram todo o thread pool da Async e derrubaram servidores de monitoramento, a Async colocou todas as consultas glibc atrás de um throttle limitado a metade do pool — fazendo com que consultas glibc enfileirem sem matar o resto do processo, enquanto a `dns-lib` não passa por esse throttle. Segundo, portas efêmeras no Linux são um recurso compartilhado por todo o host, regido pelo padrão do kernel `net.ipv4.ip_local_port_range = 32768 60999`: apenas 28.232 portas divididas entre todos os processos da máquina. Esgotando essa faixa, `bind(0.0.0.0:0)` passa a falhar imediatamente com `EADDRINUSE`.

### Princípio e Regra

- **Mapeie Todos os Caminhos Paralelos e Cotas Compartilhadas do Host:** Antes de assumir que uma camada cliente é resiliente a partições, inventarie cada caminho independente que realiza o mesmo tipo de I/O (como pilhas duplas de DNS), verifique se os throttles cobrem todos eles e calcule o orçamento por processo frente aos pools globais do kernel. *(Uma proteção aplicada a apenas um caminho de código (como o throttle da Async para DNS via glibc) deixa caminhos irmãos sem throttle livres para saturar recursos globais do host (`ip_local_port_range`) e derrubar todos os processos co-locados.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Manutenções de rede nos fins de semana podem isolar um rack por 15 a 25 minutos; a infraestrutura interna de Kafka deveria sobreviver às partições e reconectar.
- Seis bugs foram encontrados em glibc, biblioteca de rede/sockets OCaml da Jane Street, Async, cliente Kafka e job runner; dois existiam havia mais de uma década.
- Relays do Kafka copiam mensagens entre clusters e monitores de consumer groups rastreiam o progresso dos grupos; dezenas rodam por host (79 no host de um dos incidentes).
- Um único processo OCaml usa rotineiramente os dois caminhos de DNS: glibc via `{Core,Async}_unix` (`Unix.Host.getbyname` -> `gethostbyname_r` no thread pool da Async atrás de um throttle de metade do pool) e `dns-lib` interna sem throttle (sockets UDP diretos).
- A faixa padrão de portas efêmeras do kernel `net.ipv4.ip_local_port_range = 32768 60999` oferece 28.232 portas compartilhadas por todos os processos do host; a exaustão faz `bind(0.0.0.0:0)` falhar com `EADDRINUSE`.

**O que inferimos para engenharia:**
- Sempre que um processo embute duas bibliotecas resolvendo o mesmo problema (como resolver glibc + cliente DNS assíncrono próprio), políticas globais de resiliência como throttles ou circuit breakers precisam valer em todos os caminhos, e não apenas em uma biblioteca.
- Co-locar 79 processos intensivos em conexões na mesma máquina amplifica de forma não linear a contenção em tabelas globais do kernel (`ip_local_port_range`, conntrack, memória de sockets) durante falhas correlacionadas.

*O script de auditoria de orçamento de recursos do host abaixo é uma criação original traduzindo o contexto arquitetural da Jane Street em uma verificação repetível pré-deploy no Linux.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria de Portas Efêmeras e Orçamento de Co-Locação no Host

- **Cenário:** Você planeja concentrar ~80 workers ou relays Kafka em um host Linux compartilhado e precisa verificar se retries correlacionados de DNS ou conexões podem esgotar as portas efêmeras globais durante uma partição de 20 minutos.
- **Implementação:** Leia a faixa de portas efêmeras do kernel, divida pela quantidade de processos co-locados e pelo fan-out por consulta (ex.: 3 nameservers em paralelo) e compare com o teto de concorrência de cada pilha DNS/rede e com o `RLIMIT_NOFILE` por processo.

```text
#!/usr/bin/env bash
set -euo pipefail
read -r LOW HIGH < /proc/sys/net/ipv4/ip_local_port_range
PORTS=$((HIGH - LOW + 1))
PROCS="${1:-79}"
NS_FANOUT="${2:-3}"
PER_PROC=$((PORTS / PROCS))
MAX_CONCURRENT_QUERIES=$((PER_PROC / NS_FANOUT))

echo "Host ephemeral ports : ${PORTS} (${LOW}-${HIGH})"
echo "Co-located processes : ${PROCS}"
echo "Budget per process   : ${PER_PROC} sockets"
echo "Max parallel DNS reqs: ${MAX_CONCURRENT_QUERIES} per proc (at ${NS_FANOUT}x nameserver fan-out)"
echo "Verify ALL DNS/socket paths enforce concurrency <= $((MAX_CONCURRENT_QUERIES / 2))"
```

- **Resultado:** Expõe imediatamente que 28.232 portas divididas por 79 processos deixam apenas ~358 portas/processo (~119 consultas DNS simultâneas com 3 nameservers) antes de disparar `EADDRINUSE` em todo o servidor.

### Como Aplicar Passo a Passo

1. Inventarie todos os caminhos de código no binário que fazem resolução DNS ou abrem sockets de saída (resolver padrão da libc/runtime e qualquer cliente UDP/DNS ou discovery próprio).
2. Verifique se todos os caminhos são limitados por um throttle explícito ou semáforo dimensionado para o pool compartilhado do host, e não apenas para o thread pool de uma biblioteca.
3. Calcule os orçamentos globais do host para `net.ipv4.ip_local_port_range` dividido pelo pico de processos co-locados e pelo fan-out por requisição (ex.: 3 nameservers em paralelo).
4. Documente como cada caminho falha em um apagão de DNS de 25 minutos (enfileiramento vs. erro imediato vs. exaustão de portas) antes de operar hosts densos com muitos processos.

- **Onde usar:** Hosts Linux de alta densidade rodando dezenas de daemons intensivos em conexões (relays Kafka, proxies, sidecars, coletores de monitoramento) que dependem de service discovery e DNS dinâmicos.
- **Quando evitar:** Hosts de processo único com endpoints IP estáticos ou jobs batch curtos onde contenção de portas efêmeras entre processos co-locados não ocorre.
- **Verificação:** Confirme que toda biblioteca de DNS/sockets presente no binário está mapeada com um limite superior comprovado de sockets concorrentes estritamente abaixo de `(portas_efêmeras / max_processos_por_host) * 0,5`.

### Trade-Offs

- **Aplicar throttle em DNS bloqueante vs. permitir DNS UDP assíncrono sem throttle?** Limitar DNS da glibc a metade do thread pool evitou inanição de threads em quedas, mas transformou a demanda em fila acumulada para a recuperação — enquanto deixar `dns-lib` sem throttle evitou bloqueio de threads ao custo de esgotar as portas efêmeras UDP do host.
- **Empacotar dezenas de relays em um host grande vs. isolar em nós menores ou namespaces de rede?** Alta densidade por host melhora o uso de hardware e simplifica a gestão da frota, mas elimina o isolamento de raio de impacto para recursos compartilhados do kernel como `ip_local_port_range` (28.232 portas para 79 processos).

### Erros Comuns e Anti-Padrões

- Assumir que um throttle no resolver padrão da libc/runtime protege o processo quando uma segunda biblioteca interna de DNS contorna esse throttle.
- Dimensionar orçamentos de recursos apenas por processo ignorando pools globais do kernel (`net.ipv4.ip_local_port_range`) durante retries correlacionados em partições.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Confirma o Cap. 22 de FSA2: gargalos ocultos de recursos compartilhados entre componentes co-locados são riscos arquiteturais de alto impacto que ficam invisíveis até falhas correlacionadas exercitá-los.
- **[confirms] pragmatic-programmer** (concurrency): Reforça o Cap. 6 de PRAG sobre explicitar recursos compartilhados e fronteiras de concorrência em todos os caminhos de execução.

---

## 2. Ato I: Um Bug de 11 Anos em `res_init` da glibc Disparado Entre Duas Bibliotecas

- **Seção original:** Act I: The segfaults
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/jane-street-network-maintenance-6-bugs#glibc-res-init-segfault

> **Em linguagem simples:** Na manutenção de abril, processos sofreram segfault dentro de `sock_eq` da glibc por ponteiro nulo porque um commit de 2015 esqueceu de zerar `_u._ext.nscount` ao desmontar o estado do resolver; quando a `dns-lib` chamava `res_init` sob exaustão de FDs e falhava no meio, o próximo lookup da `Async_unix` na mesma thread do SO dava crash.

### Teoria Completa e Raciocínio

Em abril, vários relays do Kafka e monitores de consumer groups geraram coredumps durante a manutenção com exatamente o mesmo stack trace: `caml_unix_gethostbyname` (`gethost.c:161`) → `gethostbyname_r@@GLIBC_2.2.5` → `_nss_dns_gethostbyname_r` → `gethostbyname3_context` → `__res_context_search` → `__res_context_querydomain` → `__res_context_query` → `__res_context_send` → `SIGSEGV` em `sock_eq (a1=0x7fffca3ffdcc, a2=0x0)` em `res_send.c:1453` ao ler `a2->sin6_family`. A glibc havia desreferenciado um ponteiro nulo de endereço de nameserver.

A causa raiz estava na estrutura de resolver da glibc preservada por compatibilidade de ABI. Como o array público `statp->nsaddr_list[]` é do tipo `sockaddr_in` (apenas IPv4) e não pode mudar de layout sem quebrar binários antigos, a glibc mantém paralelamente um array alocado à parte `statp->_u._ext.nsaddrs[]` de ponteiros `sockaddr_in6 *` com seu próprio contador `statp->_u._ext.nscount`. A cada envio, `__res_context_send` revalida essa cópia estendida assumindo que, se `_u._ext.nscount != 0`, todos os ponteiros até `nscount` são válidos. Porém o GDB mostrou `statp->nscount = 3` e `statp->_u._ext.nscount = 3` enquanto `statp->_u._ext.nsaddrs[0..2]` eram todos `0x0`. Uma pista tentadora — o bug 23005 da glibc (mesma função e mesmo ponto de crash em `res_send.c` por falha de alocação em `__res_context_send`) — revelou-se um falso positivo porque sua correção já havia entrado na glibc 2.28, versão que a Jane Street já rodava.

A investigação rastreou o defeito real até um commit de 2015 da glibc (afetando as versões 2.22 até 2.43) que trocou a flag de validade de cache `_u._ext.nsinit` por `_u._ext.nscount`. O commit removeu `if (free_addr) statp->_u._ext.nsinit = 0;` de `__res_iclose`, mas esqueceu de zerar `_u._ext.nscount`. Quando `res_init` roda em uma thread já inicializada, primeiro desmonta o estado anterior via `__res_iclose(&_res, true)` — liberando e zerando `nsaddrs[]` mas mantendo `nscount = 3` — e só então chama `__res_vinit(&_res, 1)` para reconstruí-lo. Se `__res_vinit` falhar (por exemplo, `fopen("/etc/resolv.conf")` retornando `EMFILE` sob exaustão de FDs ou falha de `malloc` sob pressão de memória), `res_init` retorna com o estado por thread corrompido pela metade, garantindo segfault no próximo `gethostbyname` naquela thread do SO.

Embora `{Core,Async}_unix` normalmente nunca chame `res_init`, a `dns-lib` chama `res_init` da glibc para fazer parse de `/etc/resolv.conf` mesmo executando a resolução DNS em OCaml. O crash exigiu, portanto, uma colaboração em três passos entre duas bibliotecas na mesma thread do SO: (1) `Async_unix` (`Unix.Host.getbyname`) inicializa `_res` em um lookup normal, (2) `dns-lib` chama `res_init` sob pressão de FD/memória fazendo `__res_vinit` falhar e corromper `_res`, e (3) `Async_unix` faz outro lookup glibc nessa mesma thread. Em produção, a Async distribui jobs `In_thread` em um pool de 50 threads, tornando o encontro na mesma thread questão de sorte. A Jane Street reproduziu o bug de forma determinística em C (`gethostbyname` → `setrlimit(RLIMIT_NOFILE, cur=3)` → `res_init()` → `gethostbyname`) e em OCaml reduzindo `RLIMIT_NOFILE` entre os lookups (`Core_unix.RLimit.set Core_unix.RLimit.num_file_descriptors { old_limit with cur = Limit 3L }`, fazendo `Dns_lib.resolve` retornar `Error "DNS: No nameservers found! Check /etc/resolv.conf"` enquanto corrompe `_res`) e fixando o pool da Async em uma única thread com `ASYNC_CONFIG='((max_num_threads 1))'`, gerando deterministicamente `Segmentation fault (core dumped)` (`EXIT STATUS 139`). Sem fixar o pool em uma thread (`./repro.exe`), o segundo `Unix.Host.getbyname` roda em outra thread do pool e apenas retorna `None` (`("async result 2" (async_result2 ()))`) sem dar crash. O patch upstream entrou na glibc 2.44 (fazendo `res_init` tratar a falha com segurança em vez de deixar o resolver meio inicializado), e a busca no histórico de coredumps da empresa mostrou que a mesma assinatura `sock_eq`/`libresolv` vinha derrubando apps de trading, jobs de pesquisa, infraestrutura e até o Chrome havia anos.

### Princípio e Regra

- **Preserve Invariantes nos Caminhos de Falha de Reinicialização:** Nunca destrua ou libere estado ativo antes de construir a substituição sem zerar atomicamente todas as invariantes dependentes (contadores e ponteiros juntos), e valide bugs suspeitos de bibliotecas no código-fonte da versão implantada em vez de confiar só na assinatura de busca. *(Lógica dividida de desmontagem/reconstrução transforma erros transitórios de recursos (`EMFILE`, `ENOMEM`) em corrupção permanente de memória (crashes por ponteiro nulo) nas chamadas saudáveis seguintes.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Coredumps deram `SIGSEGV` em `sock_eq (a1=0x7fffca3ffdcc, a2=0x0)` em `res_send.c:1453` sob `__res_context_send` / `gethostbyname_r` / `caml_unix_gethostbyname` (`gethost.c:161`).
- O GDB mostrou `statp->nscount = 3`, `statp->_u._ext.nscount = 3` e `statp->_u._ext.nsaddrs[0..2] = 0x0`.
- O bug 23005 da glibc tinha assinatura idêntica, mas já estava corrigido na glibc 2.28, que a Jane Street já rodava (não era o bug deles).
- Causa real: um commit de 2015 afetando glibc 2.22–2.43 removeu `statp->_u._ext.nsinit = 0` em `__res_iclose` sem zerar `_u._ext.nscount`; quando `res_init` chama `__res_iclose(&_res, true)` e `__res_vinit(&_res, 1)` falha (ex.: `EMFILE` ao abrir `/etc/resolv.conf` ou falha de `malloc`), sobra `nscount` obsoleto com `nsaddrs` nulos.
- Sequência entre bibliotecas na mesma thread do SO: lookup da `Async_unix` (`Unix.Host.getbyname`) -> `dns-lib` chama `res_init` para ler `/etc/resolv.conf` (falha sob pressão de FD/memória) -> lookup da `Async_unix` na mesma thread dá segfault. A Async usa pool de 50 threads; em OCaml, reduzir `RLIMIT_NOFILE` para `cur = Limit 3L` entre os lookups (`Core_unix.RLimit.set Core_unix.RLimit.num_file_descriptors`) e fixar com `ASYNC_CONFIG='((max_num_threads 1))'` reproduz `EXIT STATUS 139` de forma determinística, enquanto sem fixar o segundo lookup roda em outra thread e retorna `None` (`(async_result2 ())`) sem dar crash.
- Correção integrada upstream na glibc e lançada na versão 2.44 (fazendo `res_init` lidar com falhas de reinicialização sem deixar o resolver meio inicializado). A busca no histórico de coredumps encontrou a mesma falha em apps de trading, jobs de pesquisa, outra infraestrutura e até no Chrome.

**O que inferimos para engenharia:**
- Compartilhar estado thread-local entre bibliotecas (aqui o `_res` por thread da glibc mutado pela `dns-lib` e lido pela `Async_unix`) cria acoplamento invisível entre subsistemas independentes — forte argumento para fazer parse puro de `/etc/resolv.conf` em vez de chamar mutadores TLS da libc.
- Depois de resolver uma assinatura de crash de baixo nível, consultar o histórico de coredumps de toda a empresa gera alto retorno ao revelar anos de quedas antes inexplicadas em outros serviços.

*O padrão de recarga atômica contra falhas e o teste com injeção via `RLIMIT_NOFILE` abaixo são criações originais ilustrando como evitar e testar deterministicamente corrupção de estado em reinicializações parciais.*

### Exemplo Prático (Exemplo Criado para Ensino): Recarga Copy-and-Swap + Teste Determinístico de Falha via `setrlimit(RLIMIT_NOFILE)`

- **Cenário:** Um serviço nativo em C/Rust recarrega `/etc/resolv.conf` ou configuração TLS em tempo de execução e precisa continuar sem crashes mesmo se atingir `EMFILE` no meio da recarga.
- **Implementação:** Construa e valide o novo estado por completo em uma struct temporária antes de tocar no estado ativo; só faça a troca e libere o antigo após sucesso total. Teste o caminho de falha no CI reduzindo `RLIMIT_NOFILE` para 3 em um processo filho e validando que leituras seguintes continuam íntegras.

```text
// Failure-atomic reload: build new -> swap -> destroy old
int reload_nameservers(struct resolver_state *live, const char *path) {
  struct resolver_state next = {0};
  if (parse_config_into(&next, path) != 0) {
    destroy_state(&next);      // live state untouched on EMFILE / ENOMEM
    return -1;
  }
  struct resolver_state old = *live;
  *live = next;                // atomic invariant swap (count + ptrs together)
  destroy_state(&old);
  return 0;
}

// Deterministic CI test (no real network outage required):
// 1. init_and_query(&state)          -> OK
// 2. setrlimit(RLIMIT_NOFILE, {3,3}) -> forces fopen() -> EMFILE
// 3. assert(reload_nameservers(&state, "/etc/resolv.conf") == -1)
// 4. query_with_state(&state)        -> MUST NOT SIGSEGV; invariants hold
```

- **Resultado:** Garante que `EMFILE` ou `ENOMEM` durante recarga deixe o estado válido anterior intacto ou um estado vazio limpo — nunca contadores pendentes pareados com ponteiros nulos.

### Como Aplicar Passo a Passo

1. Inspecione toda função de reinicialização ou limpeza que libera arrays de ponteiros e verifique se os contadores são zerados no mesmo bloco (ou construa em uma struct nova e faça swap só após sucesso).
2. Ao investigar crashes em bibliotecas do sistema/libc, valide o código-fonte exato rodando em produção em vez de assumir que um bug antigo achado na web (como o glibc 23005) explica o caso.
3. Elimine mutações ocultas de estado TLS entre bibliotecas: se um cliente assíncrono só precisa ler `/etc/resolv.conf`, faça parse do arquivo diretamente em vez de chamar `res_init()` em threads compartilhadas.
4. Reproduza bugs probabilísticos de thread pool de forma determinística reduzindo o pool para 1 thread e injetando `setrlimit(RLIMIT_NOFILE)` ou falhas de alocação em teste isolado.
5. Depois de resolver, pesquise a mesma assinatura no histórico de coredumps/crashes para descobrir outros serviços afetados na frota.

- **Onde usar:** Sistemas em C, C++, Rust, OCaml ou qualquer runtime que chama libc/FFI onde thread pools compartilham threads do SO entre múltiplas bibliotecas nativas.
- **Quando evitar:** Ambientes totalmente gerenciados com memória segura e zero chamadas FFI/libc (embora a invariante de recarga copy-and-swap continue válida para estado em memória).
- **Verificação:** Execute o teste de 1 thread com `RLIMIT_NOFILE=3` sob ASan/UBSan e confirme zero crashes, zero vazamentos e invariantes intactas antes e depois de recargas falhas.

### Trade-Offs

- **Chamar `res_init` da libc para ler `/etc/resolv.conf` vs. escrever um parser puro simples?** Reutilizar `res_init` evita duplicar lógica de parse, mas altera silenciosamente o estado `_res` por thread da glibc usado por outros chamadores na mesma thread do SO — criando acoplamento de crash entre bibliotecas.
- **Corrigir/atualizar a glibc upstream vs. apenas contornar a exaustão de FDs localmente?** Corrigir apenas o vazamento de FDs do Kafka teria deixado apps de trading, jobs de pesquisa e o Chrome vulneráveis a qualquer futuro gatilho de `EMFILE`/`ENOMEM`; enviar a correção upstream na glibc 2.44 eliminou a classe de crash na empresa toda e no ecossistema.

### Erros Comuns e Anti-Padrões

- Interromper a análise de causa raiz ao encontrar um stack trace parecido na web (como glibc 23005) sem confirmar se a correção já existe na versão implantada.
- Tratar um bug em pool de 50 threads como 'instável' ou irreproduzível em vez de fixar a concorrência em 1 thread e injetar `setrlimit`.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma o Cap. 4 de PRAG: nunca assuma que bibliotecas fundamentais são livres de bugs e imponha invariantes com rigor em caminhos de erro.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Ilustra o Cap. 10 de APOSD: estados de desmontagem parcial criam exceções perigosas de borda que se propagam de forma imprevisível para chamadores não relacionados.

---

## 3. Ato II: Vazamento de FDs em Socket-e-Bind Sob Exaustão Global de Portas Efêmeras

- **Seção original:** Act II: The file-descriptor leak
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/jane-street-network-maintenance-6-bugs#socket-bind-leak-and-ephemeral-ports

> **Em linguagem simples:** Quando 79 processos co-locados consultaram 3 nameservers em paralelo durante uma partição, bateram no teto de 28.232 portas efêmeras UDP do host; cada `bind(0.0.0.0:0)` falho lançou `EADDRINUSE` sem fechar o socket UDP recém-criado, vazando ~345.000 sockets sem bind que nunca se recuperaram até o reinício.

### Teoria Completa e Raciocínio

O Ato I explicou como `res_init` quebrava sob pressão de FDs, mas não o que esgotava os descritores. Na manutenção de maio, o monitoramento do host trouxe a resposta: monitores de consumer groups ultrapassaram 90% do limite de 32.768 FDs e continuavam subindo. Inspecionar um processo (`pid 44126`) com `lsof` revelou 30.607 descritores abertos — 30.469 deles sockets UDP (`lsof -P -p 44126 | rg UDP | wc -l`). Crucialmente, o `lsof` os listava como entradas `sock` cruas com `protocol: UDP`: sockets criados via `socket()`, mas que nunca completaram `bind`.

Rastrear esses sockets UDP sem bind expôs o Bug #2 na biblioteca de sockets OCaml da Jane Street. A biblioteca fazia inicialização em duas etapas — alocando `let file_descr = socket ~kind:SOCK_DGRAM` e chamando `Core_unix.bind file_descr ~addr:bind_to` — sem fechar `file_descr` se `bind` lançasse exceção. Sempre que `bind` falhava com `EADDRINUSE`, a exceção escapava e deixava um descritor UDP aberto para sempre. A equipe reproduziu e validou a correção totalmente offline com um pequeno shim `LD_PRELOAD` que interceptava `bind(0.0.0.0:0)` em UDP e retornava `-1` com `errno = EADDRINUSE`. Sob o shim, o monitor vazava sequencialmente (`fd=20`, `fd=21`, `fd=22`, ..., `fd=100`); após fechar o socket na falha, reciclava `fd=20` indefinidamente. O `bpftrace` apontou a `dns-lib` como a chamadora exata — a mesma biblioteca que chamava `res_init` no Ato I.

A telemetria global do `sar` no host em 9 de maio de 2026 UTC mostrou como a máquina ficou sem portas. Durante a partição, os sockets UDP com bind (`sar udpsck`) bateram em um teto plano de 24.835 — contra a faixa efêmera de 28.232 portas (`32768..60999`) — mantendo-se presos ali segundo após segundo. Ao mesmo tempo, o total de objetos de socket (`totsck`) disparou além de 580.000 porque `sar udpsck` só conta sockets com bind na tabela UDP, enquanto sockets órfãos sem bind continuam aparecendo no resíduo de `totsck` (`total - TCP - UDP - raw`). Na recuperação, sockets TCP deram um pico rápido (a debandada do Ato III). Depois, TCP e UDP com bind drenaram de volta ao normal, mas o total de sockets estacionou em um platô de 354.195 — cerca de 345.000 acima da base inicial de 9.497 — e permaneceu lá dois dias depois até os processos serem reiniciados.

Uma conta simples explicou por que a exaustão era tão fácil: ~28.232 portas efêmeras divididas por ~79 processos de suporte ao Kafka resultam em apenas ~358 portas por processo. Como a `dns-lib` consulta 3 nameservers em paralelo por lookup, poucas consultas simultâneas por processo esgotam rapidamente o pool compartilhado; uma vez esgotado, cada `bind(0.0.0.0:0)` falha com `EADDRINUSE` — registrado diretamente no syslog (`"DNS query failed" (addr 127.0.0.1:53) (Unix.Unix_error "Address already in use" bind "((fd 20) (addr (ADDR_INET 0.0.0.0 0)))")`) — convertendo exaustão de portas em um vazamento descontrolado de FDs que por fim sufocou `res_init` e disparou o segfault da glibc no Ato I.

### Princípio e Regra

- **Alocar-e-Configurar Deve Fazer Rollback Atômico em Caso de Erro:** Envolva toda configuração de recurso do SO em múltiplas etapas (`socket` → `setsockopt` → `bind` → `connect`) em um guarda incondicional de limpeza/RAII que feche o descritor em qualquer exceção, e teste o caminho de falha diretamente com `LD_PRELOAD` ou injeção de falha de syscall. *(Sob pressão de recursos, falhas transitórias como `EADDRINUSE` se repetem milhares de vezes por minuto — transformando um único `close()` esquecido no caminho de erro em um vazamento permanente e autoalimentado de FDs.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Na manutenção de maio, monitores de consumer groups passaram de 90% do limite de 32.768 FDs; `lsof -P -p 44126` mostrou 30.607 FDs totais, sendo 30.469 descritores UDP `sock` sem bind.
- A biblioteca de sockets criava `socket ~kind:SOCK_DGRAM` e chamava `Core_unix.bind`; quando `bind` lançava `EADDRINUSE`, `file_descr` nunca era fechado.
- Reproduzido offline com shim `LD_PRELOAD` retornando `EADDRINUSE` em `bind(0.0.0.0:0)` UDP (vazando `fd=20..100` vs. reciclando `fd=20` após o fix); `bpftrace` identificou a `dns-lib` como chamadora.
- `sar` global do host em 09/05/2026 UTC: UDP com bind (`udpsck`) atingiu teto plano de 24.835 ante 28.232 portas efêmeras; `totsck` passou de 580.000; platô pós-recuperação ficou em 354.195 (~345.000 acima da base de 9.497) dois dias depois até reinício.
- ~28k portas / ~79 processos ≈ 358 portas/processo; `dns-lib` consulta 3 nameservers em paralelo. Syslog capturou `Unix.Unix_error "Address already in use" bind "((fd 20) (addr (ADDR_INET 0.0.0.0 0)))"` em `127.0.0.1:53`.

**O que inferimos para engenharia:**
- Monitorar apenas contadores específicos de protocolo como `sar udpsck` ou `ss -u` deixa escapar completamente sockets vazados sem bind; alertas precisam acompanhar também o resíduo de `totsck` (`totsck - tcpsck - udpsck - rawsck`) e a contagem por processo em `/proc/<pid>/fd`.
- Como `EADDRINUSE` por exaustão de portas efêmeras gera vazamentos que não se curam sozinhos quando a rede volta, um único caminho de erro sem `close()` pode deixar a frota silenciosamente degradada dias após o incidente parecer resolvido.

*O helper atômico de socket e o trecho de verificação com `LD_PRELOAD` abaixo são criações originais demonstrando a correção da Jane Street e o teste determinístico de reciclagem de FDs.*

### Exemplo Prático (Exemplo Criado para Ensino): Wrapper Atômico `socket`+`bind` Testado com Shim `LD_PRELOAD` de `EADDRINUSE`

- **Cenário:** Você mantém uma biblioteca de rede que cria sockets UDP efêmeros para DNS ou RPC e quer garantir zero vazamento de FDs quando o host ficar sem portas efêmeras.
- **Implementação:** Envolva `bind` (e toda chamada de configuração após `socket()`) em um tratador de exceção que fecha o fd antes de relançar o erro. Compile uma pequena biblioteca `LD_PRELOAD` interceptando `bind()` UDP wildcard para retornar `EADDRINUSE` e valide que o processo recicla exatamente o mesmo número de fd em 100 falhas.

```text
(* Failure-atomic OCaml socket creation + bind *)
let create_and_bind_udp ~bind_to =
  let fd = Core_unix.socket ~domain:PF_INET ~kind:SOCK_DGRAM ~protocol:0 () in
  try
    Core_unix.bind fd ~addr:bind_to;
    fd
  with exn ->
    (try Core_unix.close fd with _ -> ());
    raise exn

/* Deterministic offline fault-injection check (fail_udp_bind.c): */
/* gcc -shared -fPIC fail_udp_bind.c -o fail_udp_bind.so -ldl      */
/* LD_PRELOAD=./fail_udp_bind.so ./service_test                    */
/* Expect: fd=20, fd=20, fd=20 ... (recycled) — NEVER fd=20..100!  */
```

- **Resultado:** Elimina vazamentos de sockets UDP sem bind sob exaustão de portas e transforma uma falha rara de partição em um teste local de CI de menos de um segundo.

### Como Aplicar Passo a Passo

1. Audite toda chamada a `socket()`, `open()` ou `pipe()` em bibliotecas e wrappers para garantir que qualquer falha subsequente (`bind`, `connect`, `setsockopt`, `fcntl`) feche o descritor incondicionalmente antes de propagar o erro.
2. Crie um teste leve com `LD_PRELOAD` (ou mock de syscall) forçando `EADDRINUSE` em `bind(0.0.0.0:0)` e verifique que o total de FDs abertos permanece constante e o número do fd é reciclado.
3. Monitore tanto contadores de protocolo com bind (`sar udpsck`/`tcpsck`) quanto o resíduo `totsck - tcpsck - udpsck - rawsck` para que sockets sem bind gerem alerta imediatamente.
4. Quando surgir crescimento inexplicado de FDs em produção, combine `lsof -P -p <pid>` (para distinguir entradas com bind de `sock` cru) com `bpftrace` na criação de sockets para atribuir o chamador exato.

- **Onde usar:** Bibliotecas próprias de rede, clientes DNS, transportes RPC e serviços UDP/TCP com alta rotatividade rodando em Linux.
- **Quando evitar:** Runtimes gerenciados com construtores RAII estritos onde aquisição e bind já estão encapsulados em um construtor verificado à prova de exceções (ainda assim valide por injeção de falha se houver FFI nativo).
- **Verificação:** Sob um shim `LD_PRELOAD` falhando 1.000 chamadas consecutivas de `bind` UDP wildcard com `EADDRINUSE`, confirme que a contagem em `/proc/<pid>/fd` cresce em 0 e o mesmo número de fd é reutilizado em toda tentativa.

### Trade-Offs

- **Reutilizar um socket UDP compartilhado vs. abrir um socket UDP efêmero novo por consulta DNS?** Sockets efêmeros por consulta adicionam randomização de porta de origem (ajudando contra spoofing de DNS), mas multiplicam o consumo de portas efêmeras por `consultas_concorrentes × nameservers × processos`, arriscando `EADDRINUSE` global em quedas.
- **Expandir `ip_local_port_range` vs. corrigir o vazamento e limitar a concorrência?** Ampliar a faixa efêmera do kernel (ex.: para ~55 mil portas) só compra alguns minutos contra uma tempestade de retries sem throttle e zero proteção contra vazamento de sockets; corrigir a limpeza e limitar/coalescer a demanda DNS resolve a causa raiz.

### Erros Comuns e Anti-Padrões

- Deixar um `socket()` seguido de `bind()` fora de um `try ... with` / `defer` / RAII porque `bind(0.0.0.0:0)` 'raramente falha' em operação normal.
- Assumir que um processo se recuperou quando a rede volta sem conferir se `totsck` ou `/proc/<pid>/fd` retornaram à linha de base sem platôs persistentes.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma diretamente o Cap. 4 de PRAG ('Termine o que Começou'): a função que aloca um recurso do SO deve desalocá-lo em todo caminho de saída, inclusive exceções.
- **[extends] legacy-code** (the-seam-model): Usa interceptação do linker dinâmico (`LD_PRELOAD`) como um Link Seam no nível do SO para injetar `EADDRINUSE` de forma determinística sem alterar o código da aplicação nem simular uma queda real de rede.

---

## 4. Ato III: Retries Sem Cancelamento, Ponto Cego de 14 Anos no Timeout de DNS e Debandada de 474k TCP

- **Seção original:** Act III: The thundering herd
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/jane-street-network-maintenance-6-bugs#non-cancelling-timeouts-and-tcp-herd

> **Em linguagem simples:** Após corrigir a glibc e o vazamento de sockets, a manutenção de julho disparou uma onda de 474.033 conexões TCP em 31 segundos na recuperação: o loop de retry do Kafka dava timeout sem cancelar tentativas, o `Tcp.connect_sock` da Async deixara de cobrir DNS em 2012, e a mesma tempestade de retries provavelmente gerou o pico UDP via `dns-lib` em maio.

### Teoria Completa e Raciocínio

Com as correções da glibc e da biblioteca de sockets em produção, a manutenção programada de julho gerou um crash totalmente diferente: dois relays do Kafka morreram direto ao estourar o limite de 32.768 FDs (`Unix.Unix_error "Too many open files" getpwuid_r 16429`). A telemetria global do `sar` não mostrou resíduo persistente — provando que a correção do vazamento UDP funcionou — e as conexões TCP caíram quase a zero durante a partição de 24 minutos (enquanto a linha laranja de UDP com bind subia levemente pelos retries de DNS). Então, no instante em que o switch voltou às 07:46:14, as conexões TCP saltaram de 429 para um pico de 474.033 em apenas 31 segundos, drenando cerca de 10 minutos depois.

Três mecanismos interagindo transformaram uma reconexão normal em um thundering herd colossal. Primeiro, brokers Kafka têm um 'purgatório' onde certas requisições aguardam uma condição ou timeout, bloqueando respostas ordenadas naquela conexão; para evitar head-of-line blocking, o pool do cliente (`obtain_connection`) reutiliza uma conexão ociosa (`Doubly_linked.remove_first t.idle_connections`) ou abre uma nova por requisição bloqueante, documentando explicitamente que confia em chamadores bem-comportados. Segundo (Bug #4), o loop de retry envolvia as tentativas em `Timeout.with_timeout ~time_source timeout deferred`, que retornava `` `Timeout `` sem cancelar o `deferred` subjacente — mantendo viva em segundo plano cada tentativa 'abandonada'. Terceiro (Bug #3), `Async_unix.Tcp.connect_sock` resolvia DNS via `where_to_connect.remote_address ()` antes de iniciar seus timers de `timeout` e `interrupt` (`>>= fun address -> let timeout = Time_source.Event.after ...`). A arqueologia no monorepo rastreou isso até uma refatoração da Async de janeiro de 2012 que extraiu `connect_sock_gen` para sockets Unix — uma regressão acidental de 14 anos nunca notada porque o DNS normalmente responde rápido.

Juntos, os três comportamentos previram a telemetria exata do incidente. Durante a partição (07:22:19 a 07:46:14 = 1.435 segundos), cada ciclo falho durou ~80 segundos (~18 ciclos no apagão), e cada relay atendia ~1.500 consumer groups. Multiplicar 18 × 1.500 previu ~27.000 tentativas abandonadas enfileiradas no throttle de DNS da Async por relay. Os logs reais de dois relays sobreviventes registraram 27.898 e 27.786 tentativas, e o monitoramento do host marcou 27.927 e 28.099 FDs abertos logo após a recuperação. Cerca de 10 minutos depois, as conexões caíram abruptamente — batendo com o padrão `connections.max.idle.ms` de 600 segundos do Kafka. O mesmo mecanismo explicou o pico 'TCP herd at recovery' enterrado no gráfico de maio (pico de 249.288, ficando acima de 200.000 por ~25 segundos), antes ofuscado pelo vazamento UDP porque não empurrou nenhum processo além do limite de FDs.

Essa tempestade de retries também trouxe a melhor explicação retrospectiva para o mistério aberto no Ato II: o que gerou a demanda massiva de UDP em maio? Consultas de hostnames de brokers passam pelo caminho glibc de `{Core,Async}_unix` atrás do throttle de DNS da Async (limitado a metade do pool de 50 threads), portanto enfileiram em vez de crescer sem limite e não explicam a escala do pico UDP/portas efêmeras em maio. Em contrapartida, os clientes Kafka da Jane Street substituem listas estáticas de bootstrap por um 'servidor de metadados' interno (pequeno serviço OCaml que mapeia tópicos a brokers), localizado via camada de descoberta de serviços — que usa a `dns-lib` sem throttle (criando seus próprios sockets UDP e consultando 3 nameservers em paralelo diretamente). Como o bootstrapper não fazia cache de requisições em andamento (Bug #5), retries simultâneos para o mesmo endpoint disparavam cada um sua própria busca ao servidor de metadados e à `dns-lib` sem throttle. Com 28.232 portas efêmeras no host divididas entre ~79 processos de suporte ao Kafka (~358 portas/processo) e 3 consultas paralelas por lookup na `dns-lib`, buscas concorrentes sem throttle conseguem esgotar o pool compartilhado rapidamente. Um comentário `CR-someday` no bootstrapper já havia alertado: 'Fazer cache de requisições pendentes para que chamadas concorrentes não sejam enviadas várias vezes ao servidor de metadados buscando a mesma informação'. O autor faz a ressalva explícita de que, diferente do ramo TCP verificado diretamente, têm menos certeza sobre essa metade UDP porque não conseguiram verificar nem cravar diretamente a demanda UDP de maio depois do ocorrido (marcada em tracejado âmbar no diagrama causal).

### Princípio e Regra

- **Todo Timeout Deve Cobrir DNS, Cancelar Trabalho e Coalescer Retries:** Inicie o prazo de conexão antes da resolução de nomes, propague tokens de cancelamento/aborto às operações assíncronas subjacentes quando um retry expirar e deduplicar (singleflight) consultas concorrentes de descoberta para o mesmo endpoint. *(Retries não cancelados se acumulam silenciosamente atrás de throttles durante partições e detonam como thundering herds na recuperação, enquanto consultas de descoberta sem coalescência multiplicam o fan-out pelo número de consumer groups ativos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Manutenção de julho: dois relays caíram com `Unix.Unix_error "Too many open files" getpwuid_r 16429` ao atingir o limite de 32.768 FDs.
- Partição de 24 minutos (07:22:19 a 07:46:14 = 1.435s); na recuperação às 07:46:14, conexões TCP do host saltaram de 429 para 474.033 em 31 segundos e drenaram ~10 minutos depois (batendo com `connections.max.idle.ms` padrão de 600s do Kafka).
- O pool do cliente Kafka (`obtain_connection`) abre nova conexão por requisição bloqueante para evitar head-of-line blocking do 'purgatório' do broker; `Timeout.with_timeout` no loop de retry não cancela o `deferred` subjacente.
- `Async_unix.Tcp.connect_sock` resolve `where_to_connect.remote_address ()` antes de iniciar `timeout` e `interrupt`; rastreado até uma refatoração de janeiro de 2012 extraindo `connect_sock_gen` para sockets Unix (14 anos sem ser notado).
- Prova quantitativa: 1.435s / ~80s por ciclo ≈ 18 ciclos × ~1.500 consumer groups = 27.000 previstos vs. 27.898 e 27.786 tentativas nos logs e 27.927 e 28.099 FDs abertos em dois relays sobreviventes. Explica o pico TCP de maio (249.288, >200.000 por ~25s, não notado porque não estourou o limite de FDs de nenhum processo).
- Provável causa UDP em maio (explicitamente marcada como inferência retrospectiva com menos certeza, não verificada depois): lookups de brokers usam a glibc com throttle (metade do pool de 50 threads da Async) e enfileiram em vez de explodir UDP; já a descoberta do servidor de metadados usa `dns-lib` sem throttle (3 nameservers em paralelo, dividindo 28.232 portas efêmeras entre ~79 processos ≈ ~358 portas/processo) e sem cache em andamento, batendo com um comentário `CR-someday` sobre lookups concorrentes duplicados.

**O que inferimos para engenharia:**
- Como `gethostbyname_r` / `getaddrinfo` da glibc não podem ser interrompidos no meio em espaço de usuário, cobrir DNS com timeout exige duas camadas: competir o prazo contra a resolução para retornar na hora E checar o sinal de cancelamento quando o DNS enfim responder para que um resultado obsoleto nunca abra um socket TCP.
- Todo comentário `CR-someday` / `TODO` descrevendo amplificação de concorrência ('lotando o servidor') é uma hipótese de incidente pré-registrada — times devem auditar periodicamente esses comentários em caminhos de retry e bootstrap.

*O padrão de conexão com prazo cobrindo DNS + singleflight na descoberta abaixo é uma criação original ilustrando como eliminar os Bugs #3, #4 e #5 simultaneamente.*

### Exemplo Prático (Exemplo Criado para Ensino): Conexão Cancelável Ponta a Ponta (Cobrindo DNS) + Descoberta Singleflight de Endpoints

- **Cenário:** Um relay Kafka com 1.500 consumer groups precisa reconectar de forma limpa após um apagão de DNS de 25 minutos sem acumular tentativas TCP zumbis nem bombardear o service discovery.
- **Implementação:** Passe um único contexto de prazo/cancelamento tanto para a descoberta (deduplicada por um mapa em andamento indexado por endpoint) quanto para `connect_with_dns_timeout`, revalidando o cancelamento logo após o DNS retornar para que resoluções tardias da libc nunca abram um socket TCP.

```text
// 1. Singleflight discovery cache (eliminates Bug #5 fan-out)
async function resolveMetadata(endpoint, signal) {
  if (!inFlight.has(endpoint)) {
    const p = dnsLibLookupAndFetch(endpoint).finally(() => inFlight.delete(endpoint));
    inFlight.set(endpoint, p);
  }
  return raceWithAbort(inFlight.get(endpoint), signal);
}

// 2. Timeout starts BEFORE DNS and aborts late completions (fixes Bugs #3 & #4)
async function connectWithDeadline(host, port, timeoutMs) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error('connect deadline')), timeoutMs);
  try {
    const addr = await raceWithAbort(resolveHostGlibc(host), ac.signal);
    if (ac.signal.aborted) return null; // Critical: discard late non-cancellable glibc result
    return await dialTcp(addr, port, { signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}
```

- **Resultado:** Mesmo em uma partição de 24 minutos, 1.500 consumer groups compartilham 1 consulta de descoberta em andamento e deixam 0 tentativas zumbis enfileiradas para abrir sockets TCP na recuperação.

### Como Aplicar Passo a Passo

1. Rastreie linha a linha a implementação de `connect()` do cliente de rede para confirmar que o timer de prazo começa ANTES da resolução DNS (`getaddrinfo` / `gethostbyname`), e não só em torno de `connect(2)`.
2. Após qualquer chamada bloqueante não cancelável (como DNS da libc) retornar, verifique se o prazo/cancelamento já disparou antes de abrir um socket ou devolvê-lo ao pool.
3. Audite todo loop de retry (`with_timeout`, `Promise.race`, `select`) para garantir que timeouts enviem sinal de aborto/interrupção à tentativa subjacente em vez de apenas abandonar a promise/future.
4. Adicione singleflight / coalescência de requisições em andamento no bootstrap e no service discovery para que N retries simultâneos pelo mesmo endpoint façam apenas 1 consulta de rede/DNS.
5. Imponha um teto rígido no tamanho do pool de conexões por broker (em vez de confiar que chamadores serão 'bem-comportados') para que latência anormal nunca vire crescimento ilimitado de FDs.

- **Onde usar:** Toda biblioteca cliente de RPC, banco de dados, HTTP ou Kafka que realiza retries, pooling de conexões ou descoberta dinâmica de brokers/serviços.
- **Quando evitar:** Telemetria idempotente fire-and-forget em que descartar trabalho tardio não importa e a concorrência já é estritamente limitada por um pool de tamanho fixo.
- **Verificação:** Simule um servidor DNS em buraco negro por 5 minutos (descartando pacotes UDP/53), execute 50 ciclos de retry em 100 clientes lógicos, restaure o DNS e valide que conexões TCP ficam em <=100 (nunca 5.000) e buscas de descoberta permanecem coalescidas em 1 por endpoint.

### Trade-Offs

- **Limitar rigidamente o pool de conexões vs. abrir conexões ilimitadas para evitar head-of-line blocking?** Um pool ilimitado evita head-of-line blocking do purgatório do Kafka em picos normais, mas transforma qualquer bug de timeout/cancelamento em exaustão imediata de FDs (27.927 FDs por relay); um teto rígido generoso com backpressure protege a sobrevivência do processo.
- **Coalescer buscas de descoberta em andamento (singleflight) vs. buscas isoladas por chamador?** Singleflight reduz amplificação de retries de 1.500× para 1 consulta, mas exige cuidado para que o timeout curto de um chamador não cancele a busca compartilhada de outros chamadores com prazos maiores.

### Erros Comuns e Anti-Padrões

- Implementar `with_timeout` como uma corrida pura (`Promise.race` / `Deferred.any`) que devolve erro de timeout enquanto deixa a tentativa de conexão rodando indefinidamente em segundo plano.
- Assumir que um parâmetro `connect_timeout` de alto nível cobre resolução DNS sem verificar onde o timer realmente começa na biblioteca de rede.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (managing-distributed-workflows): Mostra um modo concreto de falha em produção em 2026 de retries distribuídos sem cancelamento: tentativas abandonadas transformam uma partição de 24 minutos em uma debandada de 474.033 sockets na recuperação.
- **[confirms] philosophy-design** (information-hiding-and-leakage): Confirma o Cap. 5 de APOSD: uma refatoração acidental que altera silenciosamente o contrato de timeout de uma função vaza complexidade catastrófica para todos os chamadores 14 anos depois.

---

## 5. A Queda de 8× no Limite de FDs pelo Systemd, o Grafo Causal dos 6 Bugs e as Correções em Camadas

- **Seção original:** Why did this start in April?, How it all fits together & The fixes
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/jane-street-network-maintenance-6-bugs#silent-limit-regression-and-causal-chain

> **Em linguagem simples:** Os bugs já vazavam sockets e memória havia anos (145 mil sockets UDP vazados já em agosto de 2025), mas ficavam escondidos sob um limite de 262.144 FDs — até uma migração do job runner para systemd cortar o limite em 8× para 32.768 no fim de março, convertendo vazamentos e debandadas latentes em crashes entre abril e julho.

### Teoria Completa e Raciocínio

Uma última pergunta amarrava toda a linha do tempo: se dois bugs tinham mais de uma década, por que os crashes explodiram de repente em abril de 2026? A rigor, os defeitos já vinham ocorrendo havia anos. Após uma manutenção em agosto de 2025, um relay ficou segurando 145.000 sockets UDP sem bind — exatamente o mesmo vazamento diagnosticado em maio de 2026 — mas o time o reiniciou e seguiu em frente. Relays apresentando crescimento inexplicado de memória durante partições também eram um incômodo recorrente havia anos. Só foram a fundo quando as falhas viraram segfaults em abril.

A mudança disparadora foi o Bug #6: um corte silencioso de oito vezes na folga de descritores de arquivo. Os processos de suporte ao Kafka rodavam historicamente com soft limit de 262.144 configurado via overrides em `/etc/security/limits.d`. Quando a Jane Street migrou um job runner interno para subir jobs como systemd user services, o novo caminho de inicialização parou silenciosamente de aplicar `/etc/security/limits.d`. Os processos passaram a herdar o limite padrão de systemd user services no host: 32.768. Como 32.768 já parece um número grande e normal durante uma triagem, ninguém desconfiou no início. O rollout começou em 10% dos servidores de produção no fim de março — incluindo justamente o host Kafka que deu segfault em abril — e se expandiu para 100% em maio. Descobrir essa regressão ainda evitou quedas pendentes de limite em outros serviços cujos hosts raramente reiniciam.

Olhando de cima, fica claro por que foram necessárias três investigações: o time sempre entrava no grafo causal por uma folha. Todo incidente partia do mesmo gatilho — manutenção programada travando o DNS enquanto ~1.500 consumer groups por relay repetiam tentativas durante o apagão. Dessa tempestade de retries saíam dois ramos: (1) o ramo TCP diretamente comprovado (Bug #4 retry sem cancelamento + Bug #3 timeout da Async sem cobrir DNS → lookups enfileirados no throttle da Async → ~27 mil sockets TCP tardios por relay na recuperação), e (2) o provável ramo UDP de maio (Bug #5 descoberta concorrente sem cache via `dns-lib` sem throttle → exaustão de portas efêmeras com `EADDRINUSE` → Bug #2 vazamento em socket-e-bind). Ambos convergiam com o corte de 8× do Bug #6 (`262k → 32k`) na exaustão de FDs por processo — causando queda direta por `Too many open files` (julho) ou falha de `res_init` disparando o Bug #1 com `SIGSEGV` na glibc (abril).

Como os bugs #2–#5 criavam ou retinham sockets enquanto o bug #6 baixava o teto e o bug #1 convertia falta de FDs em segfault, nenhuma mudança isolada era 'a' correção — a Jane Street fechou a cadeia em cada camada (duas correções upstream/open-source e quatro internas): (1) Bug #1 na glibc (`libresolv`): `res_init` foi corrigido para lidar com falhas de reinicialização com segurança em vez de deixar o resolver meio inicializado, integrado upstream e lançado na glibc 2.44; (2) Bug #2 na biblioteca interna de sockets OCaml: um `bind` falho agora fecha o socket UDP que criou; (3) Bug #3 na Async open-source: o timeout de `Tcp.connect_sock` passa a cobrir resolução DNS (previsto na próxima release pública no GitHub), garantindo retorno no prazo e impedindo que resultados DNS tardios abram conexões TCP indesejadas (mesmo que a Async continue sem conseguir cancelar a chamada bloqueante da glibc em si); (4) Bug #4 no loop de retry do cliente Kafka interno: agora cancela tentativas bloqueantes expiradas e limpa o trabalho de conexão; (5) Bug #5 no bootstrapper do cliente Kafka interno: agora faz cache de lookups de endpoint em andamento para que requisições concorrentes compartilhem um único lookup em vez de cada uma fazer o seu; e (6) Bug #6 no job runner interno: outros usuários afetados pela migração para systemd foram auditados e corrigidos para restaurar seus overrides de limite de FDs.

### Princípio e Regra

- **Verifique Limites em Tempo de Execução em Migrações de Runner e Corrija Cada Camada:** Trate limites efetivos de processo do SO (`/proc/<pid>/limits`) como um contrato explícito verificado antes e depois de qualquer migração para systemd/contêiner/job runner, e corrija cada defeito de uma cadeia de falhas em vez de depender de folga para esconder bugs acima. *(Serviços systemd ignoram arquivos PAM em `/etc/security/limits.d`, reduzindo silenciosamente margens de segurança — enquanto apenas restaurar a folga voltaria a enterrar vazamentos e tempestades de retry até o próximo teto ser cruzado.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Após uma manutenção em agosto de 2025, um relay ficou com 145 mil sockets UDP sem bind (reiniciado sem aprofundar); relays tinham crescimento inexplicado de memória em partições havia anos.
- Bug #6: processos de suporte ao Kafka rodavam antes com soft limit de 262.144 via `/etc/security/limits.d`; migrar um job runner interno para systemd user services deixou de aplicar os overrides, cortando o limite em 8× para 32.768 (visto como normal por parecer grande).
- O rollout atingiu 10% das máquinas de produção no fim de março (incluindo o servidor do segfault) e 100% em maio; a investigação pegou quedas pendentes de limite em hosts pouco reiniciados de outros sistemas.
- Correções em camadas (2 upstream/open-source, 4 internas): `res_init` na glibc 2.44 (upstream, trata falha de reinicialização com segurança); biblioteca interna de sockets fecha socket UDP no `bind` falho; timeout de `Tcp.connect_sock` na Async cobrindo DNS (próxima release pública no GitHub; resposta DNS tardia não abre conexão TCP indesejada mesmo sem cancelar a chamada glibc em si); cliente Kafka interno cancela tentativas expiradas + faz cache de lookups de bootstrap em andamento; auditoria do job runner interno restaura overrides de limite de FDs.

**O que inferimos para engenharia:**
- Sempre que o time operacional 'reinicia e segue em frente' diante de um estado anômalo (como 145 mil sockets vazados ou crescimento recorrente de memória em partições), capturar um snapshot mínimo (`lsof` resumido + `/proc/<pid>/limits` + `sar`) antes do restart preserva a evidência para evitar cascatas de meses.
- Rollouts canário (10% em março) só pegam regressões de limites de recursos se asserções automáticas no startup ou comparações de frota conferirem `/proc/<pid>/limits` entre canário e controle — não apenas se o processo subiu.

*A asserção de limites no startup e a verificação de paridade em migrações systemd abaixo são criações originais mostrando como capturar quedas silenciosas de `/etc/security/limits.d` automaticamente.*

### Exemplo Prático (Exemplo Criado para Ensino): Autochecagem de `RLIMIT_NOFILE` no Startup e Gate de Paridade em Migração Systemd

- **Cenário:** Seu time de plataforma está migrando daemons legados de wrappers PAM/init (configurados via `/etc/security/limits.d`) para systemd user services.
- **Implementação:** Exporte `/proc/self/limits` efetivo no startup do processo como métrica (`process_max_fds`), verifique um soft limit mínimo esperado em daemons críticos e rode um script de diff no canário comparando `Max open files` antes e depois do rollout do job runner.

```text
# 1. Explicit systemd unit drop-in (systemd ignores /etc/security/limits.d!)
# ~/.config/systemd/user/kafka-relay.service.d/limits.conf
[Service]
LimitNOFILE=262144

# 2. Fleet canary parity check (fail rollout if any limit drops)
for pid in $(pgrep -f kafka-relay); do
  soft=$(awk '/Max open files/{print $4}' "/proc/${pid}/limits")
  if [ "${soft}" -lt 262144 ]; then
    echo "FAIL: pid=${pid} RLIMIT_NOFILE soft=${soft} < expected 262144" >&2
    exit 1
  fi
done
```

- **Resultado:** Detecta quedas silenciosas de 8× no limite ainda no canário de 10% (e via auditoria de configuração em hosts pouco reiniciados) antes de qualquer janela de manutenção atingir o teto reduzido.

### Como Aplicar Passo a Passo

1. Nunca assuma que `/etc/security/limits.d` vale para serviços `systemd` de sistema ou de usuário; defina explicitamente `LimitNOFILE=` (e `DefaultLimitNOFILE=` em `user.conf` se necessário) nos units ou drop-ins.
2. Exporte os limites soft/hard de `RLIMIT_NOFILE` como métricas e gere alerta em qualquer degrau negativo entre deploys ou reinícios de host.
3. Durante triagem de incidentes, confira o histórico de limites da linha de base — nunca descarte um valor como `32.768` como 'normal' só porque parece alto.
4. Quando um incidente expuser uma cadeia multicamadas, corrija tanto o crash/vazamento na folha quanto a amplificação de retries na raiz e a regressão de limite na infraestrutura para nenhuma camada segurar a defesa sozinha.

- **Onde usar:** Migrações de job runners (init/supervisord/cron → systemd user services ou contêineres), upgrades de frota Linux e planejamento de remediação pós-incidente.
- **Quando evitar:** Workloads serverless ou PaaS totalmente gerenciados onde `ulimit` do SO e sistemas de init são abstraídos pelo provedor de nuvem.
- **Verificação:** Inspecione `/proc/<pid>/limits` em hosts canário migrados e hosts legados e confirme zero regressões não aprovadas em `Max open files`, `Max processes` ou `Max locked memory`.

### Trade-Offs

- **Restaurar imediatamente o limite de 262.144 FDs vs. manter 32.768 enquanto corrige os vazamentos?** Restaurar 262.144 estabiliza produção rapidamente, mas corre o risco de mascarar novamente o vazamento e o thundering herd (como ocorreu em agosto de 2025); corrigir as seis camadas enquanto restaura o limite pretendido entrega segurança e higiene de causa raiz.
- **Correções de defesa em profundidade nas 6 camadas vs. parar após corrigir o primeiro bug de crash?** Corrigir só a glibc parou os segfaults de abril, mas revelou logo o vazamento de 345k UDP em maio; corrigir só o vazamento expôs a debandada de 474k TCP em julho. Defesa em profundidade custa mais ciclos iniciais, mas elimina classes inteiras de incidentes futuros em outros sistemas.

### Erros Comuns e Anti-Padrões

- Migrar daemons para systemd user services assumindo que overrides PAM em `/etc/security/limits.d` continuam valendo.
- Reiniciar um processo segurando 145.000 sockets vazados ('reinicia e segue o jogo') sem abrir investigação de causa raiz nem capturar evidências diagnósticas.

### Conexões no Cérebro

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Atualiza o Cap. 6 de FSA2: fitness functions automatizadas precisam governar limites efetivos de execução no SO em migrações de deploy/runner, e não apenas dependências de código.
- **[confirms] pragmatic-programmer** (a-pragmatic-philosophy): Confirma o Cap. 1 de PRAG ('Não Viva com Janelas Quebradas'): tolerar anos de crescimento inexplicado de memória em partições e uma anomalia de 145 mil sockets em ago/2025 permitiu que seis bugs se acumulassem em silêncio.

---

## 6. Seis Lições Duradouras de Engenharia de Confiabilidade de um Postmortem Multicamadas

- **Seção original:** Lessons
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/jane-street-network-maintenance-6-bugs#six-systems-reliability-lessons

> **Em linguagem simples:** Adam Yi destila seis hábitos operacionais que transformam quedas misteriosas em correções decisivas de causa raiz: separar timeout de cancelamento, injetar falhas diretamente em inicializações em etapas, exigir que hipóteses prevejam números exatos, modelar recursos no escopo de compartilhamento, questionar bibliotecas antigas e usar redundância para comprar fôlego investigativo.

### Teoria Completa e Raciocínio

As duas primeiras lições miram invariantes de confiabilidade no código. Primeiro, timeout não implica cancelamento: o cliente Kafka parava de esperar mas deixava as tentativas rodando, e `Tcp.connect_sock` nem ligava o relógio antes do DNS. Ao adicionar um timeout, o engenheiro precisa checar se o prazo cobre a operação que pode travar e se uma conclusão tardia ainda pode consumir recursos ou causar efeitos colaterais. Segundo, inicializações em múltiplas etapas devem ser atômicas contra falhas e seus caminhos de erro testados diretamente: tanto `res_init` (desmontando antes de reconstruir) quanto a biblioteca de sockets (`socket` antes de `bind`) falharam no meio deixando estado corrompido ou FDs vazados. Nenhum desses caminhos exigiu recriar uma partição real de rede para testar — `setrlimit` forçou `res_init` a falhar, um shim `LD_PRELOAD` forçou `bind` a retornar `EADDRINUSE` e um pool Async de uma thread tornou a sequência entre bibliotecas determinística.

As duas lições seguintes tratam de depuração empírica e modelagem de capacidade. Terceiro, faça a hipótese prever um número: a teoria da debandada TCP previu 18 ciclos de retry × 1.500 consumer groups = 27.000 tentativas, batendo com os logs (27.898 e 27.786), com os FDs abertos (27.927 e 28.099) e com a queda abrupta aos 600 segundos do timeout de ociosidade do Kafka — e essa mesma disciplina descartou a primeira explicação para o pico UDP de maio. Quarto, modele recursos no escopo onde são compartilhados: limites de FD eram por processo, mas o pool de portas efêmeras UDP (28.232 portas) era compartilhado pelo host inteiro entre ~79 processos, tornando processos individualmente razoáveis destrutivos no agregado. Manter histórico por segundo de sockets via `sar` foi o que permitiu reconstruir tudo semanas depois.

As duas últimas lições falam de cultura de engenharia e arquitetura de sistemas. Quinto, código antigo e amplamente implantado não é sinônimo de código correto: o bug da glibc era de 2015 em versões usadas no mundo todo, e a regressão na Async era de 2012 em uma das funções mais chamadas da Jane Street — ambos sobreviveram mais de uma década porque condições normais nunca exercitaram seus caminhos de falha. Nunca deixe o pensamento 'com certeza o bug não está na glibc' impedir a leitura do código-fonte uma camada abaixo do seu (Adam Yi comenta com humor que este já era seu segundo bug na glibc desde que entrou no time de Core Services em 2021). Sexto, a redundância comprou tempo para ter curiosidade: como cada incidente era sobrevivível, o time pôde restaurar os processos afetados e investigar sem chutar sob pressão — seguindo um único crash no resolver através de alocação de sockets, throttle de DNS, retries do Kafka e limites do systemd até toda a cadeia fazer sentido.

### Princípio e Regra

- **Exija Prova Quantitativa, Injeção Local de Falhas e Curiosidade na Camada Abaixo:** Trate toda hipótese de postmortem como não comprovada até que ela preveja contagens/tempos observados, se reproduza deterministicamente por injeção local de falhas e inspecione uma camada abaixo das fronteiras da aplicação quando os sintomas apontarem para lá. *(Plausibilidade narrativa convida correções prematuras nas folhas; previsões numéricas, reproduções determinísticas e telemetria de alta resolução do host (`sar`) eliminam achismos e expõem causas raiz multicamadas.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Lição 1: Timeout não implica cancelamento — verifique se cobre a operação que pode travar e se conclusão tardia ainda consome recursos ou gera efeitos colaterais.
- Lição 2: Torne inicializações em etapas atômicas contra falhas e teste os caminhos de falha diretamente (`setrlimit`, shim `LD_PRELOAD`, pool Async de 1 thread — sem precisar de partição real).
- Lição 3: Faça a hipótese prever um número (18 × 1.500 = 27.000 bateu com logs, FDs e dreno de 600s; a mesma disciplina descartou a primeira explicação para o UDP).
- Lição 4: Modele recursos no escopo em que são compartilhados (FDs por processo vs. portas efêmeras no host; histórico de `sar` por segundo permitiu reconstruir tudo semanas depois).
- Lição 5: Antigo e muito usado não equivale a correto (bug da glibc de 2015 e regressão na Async de 2012 sobreviveram porque dias calmos nunca os exercitaram; leia o código-fonte uma camada abaixo).
- Lição 6: Redundância comprou tempo para curiosidade (incidentes sobrevivíveis deram folga para seguir um crash por cinco camadas sem chutar sob pressão). Nota do autor: Adam Yi entrou em Core Services em 2021 e este foi seu segundo bug na glibc.

**O que inferimos para engenharia:**
- Manter telemetria do SO por segundo (`sar` / eBPF / contadores de tabelas de socket) por pelo menos 30 dias é um superpoder de baixo custo: agregações de 1 ou 5 minutos apagam completamente picos de recuperação de 25 a 31 segundos como as debandadas de maio (249k) e julho (474k).
- Organizações de engenharia que premiam apenas 'reiniciar e fechar o chamado rápido' destroem justamente o fôlego de curiosidade pelo qual pagaram ao construir redundância.

*O scorecard de postmortem em 6 gates abaixo é uma criação original operacionalizando as seis lições de Adam Yi em um template repetível de revisão de investigações SRE.*

### Exemplo Prático (Exemplo Criado para Ensino): Scorecard Quantitativo de Causa Raiz e Injeção de Falhas para Postmortems

- **Cenário:** Um time de SRE termina de estabilizar um incidente de partição de rede e precisa validar o diagnóstico de causa raiz antes de fechar o ticket ou subir correções.
- **Implementação:** Exija que todo postmortem de produção responda seis gates concretos — separando explicitamente evidência verificada em caminho sólido de explicações inferidas retrospectivamente (como a Jane Street fez entre o ramo TCP e o ramo UDP de maio).

```text
POSTMORTEM VERIFICATION SCORECARD:
[1] Quantitative Prediction : Formula -> Predicted N vs. Observed Logs/FDs/Drain Time
    (If prediction misses by >2x, hypothesis is incomplete or falsified)
[2] Timeout & Cancel Audit  : Does timer cover DNS + handshake? Does timeout abort work?
[3] Failure-Atomic Setup    : Checked socket+bind / reload paths? Local repro via
    setrlimit / LD_PRELOAD / 1-thread scheduling committed to CI?
[4] Sharing-Scope Model     : Checked per-process limits AND host-wide pools
    (ip_local_port_range, conntrack) using per-second sar/eBPF history?
[5] Layer-Below Inspection  : Verified exact deployed libc/runtime/systemd source?
[6] Epistemic Honesty       : Clearly mark verified causal links vs. best-fit inferences.
```

- **Resultado:** Evita correções prematuras nas folhas e constrói uma suíte permanente de regressão com testes locais de injeção de falhas a partir de cada incidente relevante.

### Como Aplicar Passo a Passo

1. Antes de aceitar a explicação de um postmortem, escreva uma conta rápida prevendo pelo menos duas grandezas independentes observadas (ex.: contagem de tentativas, FDs abertos ou tempo de dreno).
2. Configure hosts Linux para reter histórico por segundo do `sar` para sockets/rede (ou telemetria equivalente de 1s) tempo suficiente para correlacionar janelas de manutenção separadas por semanas.
3. Transforme todo caminho de falha descoberto em um teste determinístico de unidade/integração usando `setrlimit`, `LD_PRELOAD` ou schedulers de 1 thread — nunca dependa só de chaos em staging.
4. Proteja o fôlego investigativo após incidentes sobrevivíveis: depois que a redundância absorver o impacto e os processos voltarem, agende investigação profunda em vez de encerrar após o restart.

- **Onde usar:** Revisões de postmortems de SRE, documentos de design de confiabilidade e playbooks de depuração para sistemas backend distribuídos.
- **Quando evitar:** Mitigação ativa de incidente Sev-1 em que restaurar o serviço imediatamente tem prioridade sobre arqueologia profunda de código-fonte (faça a arqueologia depois com as evidências capturadas).
- **Verificação:** Confirme que o postmortem contém pelo menos uma previsão numérica verificada, um teste de regressão determinístico por injeção local de falhas e distinção explícita entre elos causais comprovados e hipóteses retrospectivas.

### Trade-Offs

- **Armazenar telemetria `sar` de 1 segundo no host vs. métricas agregadas de 1 minuto mais baratas?** Logs locais de `sar` por segundo consomem pouco disco, mas capturam debandadas de 25 a 31 segundos na recuperação e tetos planos de portas que médias de 1 minuto apagam completamente.
- **Injeção determinística de falhas de syscall (`setrlimit`/`LD_PRELOAD`) vs. simulados completos de partição de rede?** Simulados completos de partição validam orquestração ponta a ponta e interações emergentes entre hosts, enquanto injeção local de falhas roda em milissegundos no CI e fixa deterministicamente corridas raras por thread que testes de caos podem perder.

### Erros Comuns e Anti-Padrões

- Declarar 'com certeza o bug não está na glibc / no kernel / no framework central' sem ler o código-fonte subjacente.
- Aceitar uma narrativa qualitativa de postmortem que nunca foi confrontada com contagens reais ou tempos de dreno observados.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (the-basic-tools): Confirma o Cap. 3 de PRAG ('Não Assuma — Prove' e a nuance de 'Select Não Está Quebrado'): nunca assuma sem prova e, quando a evidência apontar para a libc ou o SO, verifique o código-fonte diretamente.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Confirma o Cap. 22 de FSA2: redundância estrutural compra resiliência operacional e tempo para diagnosticar riscos sistêmicos profundos sem concessões feitas no pânico.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Causal Flow Diagram — how-it-fits-together.png) — Como Todos os Seis Bugs Se Conectaram da Partição ao Crash

- **O que mostra:** Um DAG causal de dois ramos iniciando na manutenção programada de rede (resolução DNS trava) e na tempestade de retries de ~1.500 consumer groups, dividindo-se em um ramo TCP sólido verificado (Bugs #4 e #3 → throttle DNS da Async → ~27 mil tentativas TCP tardias/relay) e um ramo UDP tracejado âmbar provável de maio (Bug #5 `dns-lib` sem throttle → exaustão de portas efêmeras → Bug #2 vazamento socket-e-bind), convergindo com o Bug #6 roxo (`262k → 32k`, 8× menos folga) na exaustão de FDs por processo, que termina em queda direta por `Too many open files` (julho) ou falha em `res_init` → Bug #1 `SIGSEGV` na glibc (abril).
- **Como ler:** Siga setas sólidas para elos diretamente provados por logs, código ou reprodução determinística, e setas tracejadas para a melhor explicação retrospectiva da demanda UDP de maio; note como os engenheiros entraram pelas folhas embaixo (crash de abril → vazamento de maio → debandada de julho) antes de chegar à tempestade de retries no topo.
- **Insight central:** Os Bugs #2–#5 geram ou retêm sockets, o Bug #6 corta o teto em 8× e o Bug #1 converte exaustão de FDs em segfault — ou seja, corrigir só o crash na folha apenas revela o próximo modo de falha da cadeia.

```text
             +----------------------------------------------+
             | Scheduled network maintenance (DNS hangs)    |
             +----------------------+-----------------------+
                                    |
                                    v
             +----------------------------------------------+
             | Retry storm: ~1,500 consumer groups / relay  |
             +------------+------------------+--------------+
      (solid: verified)   |                  : (dashed: likely May path)
                          v                  :
   +-------------------------------+         v
   | Bug #4 (Kafka): timeout does  |  +-------------------------------------+
   |   not cancel attempt          |  | Bug #5 (Kafka): concurrent metadata |
   | Bug #3 (Async): connect       |  |   discovery fans out via dns-lib    |
   |   timeout starts AFTER DNS    |  |   (unthrottled)                     |
   +---------------+---------------+  +------------------+------------------+
                   |                                     :
                   v                                     v
   +-------------------------------+  +-------------------------------------+
   | Broker lookups queue behind   |  | UDP ephemeral ports exhausted       |
   | Async DNS throttle            |  | bind(0.0.0.0:0) -> EADDRINUSE       |
   +---------------+---------------+  +------------------+------------------+
                   |                                     |
                   v                                     v
   +-------------------------------+  +-------------------------------------+
   | ~27k late attempts/relay open |  | Bug #2 (socket lib): socket-then-   |
   | TCP sockets at recovery       |  |   bind leaks each unbound UDP sock  |
   +---------------+---------------+  +------------------+------------------+
                   |                                     |
                   +------------------+------------------+
                                      |
  +-----------------------+  8x less  v
  | Bug #6 (job runner)   | headroom +-----------------------------------+
  | Soft FD: 262k -> 32k  |--------->| Per-process FD limit reached      |
  +-----------------------+          +----------+----------------+-------+
                                                |                |
                                 direct failure |                | res_init fails
                                                v                v
                         +----------------------------+  +------------------------+
                         | Relay crash:               |  | Bug #1 (glibc): failed |
                         | Too many open files (Jul)  |  | res_init stale state   |
                         +----------------------------+  +-----------+------------+
                                                                     |
                                                                     v
                                                         +------------------------+
                                                         | Relay crash:           |
                                                         | SIGSEGV (Apr)          |
                                                         +------------------------+
```

### Figure 2 (Inspected Telemetry Chart — may-socket-leak.png) — 9 de Maio de 2026 UTC: Pico Global de Sockets, Teto Efêmero e Platô de 345k Sem Cura

- **O que mostra:** Contagem empilhada de sockets no host via `sar` entre 07:08 e ~08:00 UTC em um servidor de suporte ao Kafka: UDP com bind (`udpsck`) bate em um teto plano de 24.835 contra a faixa de 28.232 portas efêmeras (detalhe); sockets UDP órfãos sem bind sobem além de 580k durante a partição (~07:14–07:29); sockets TCP dão pico de 249.288 na recuperação ('TCP herd at recovery') e caem bruscamente 10 minutos depois (~07:39, batendo com os 600s de idle do Kafka); e o total fica travado em 354.195 (~345k acima da base de 9.497) até reinício dos processos.
- **Como ler:** Leia da esquerda para a direita pelas três fases (linha de base → partição sombreada → pós-recuperação) e compare o gráfico embutido no topo direito (`Bound UDP sockets during partition`, plano em 24.835 abaixo de 28.232) com a faixa alta de resíduo (`total - TCP - UDP - raw`), que revela sockets vazados sem bind invisíveis ao `udpsck`.
- **Insight central:** Mesmo depois que a rede volta e as contagens de TCP e UDP com bind se normalizam, sockets não fechados de chamadas `bind` falhas deixam um degrau permanente (+345 mil sockets) que nunca se cura sem reiniciar os processos.

```text
sockets (box-wide)   [2026-05-09 UTC · one Kafka-support host]
800k |                         |<- 07:29 connectivity resumes
700k |                         |\
600k |       +-----------------+ \            [Inset: Bound UDP 07:14-07:29]
500k |      /|  RESIDUAL SURGE |  \_____      28k --- 28,232-port range ----
400k |     / | (leaked unbound |  |     |     20k  /===\ (peak 24,835 flat)
354k |    /  |   UDP sockets   |  |     +===================================
300k |   /   |    >580k tot)   |  | TCP |   ~345k leaked sockets remain
200k |  /    |                 |  |herd |   (354,195 vs 9,497 baseline)
100k | /     |                 | /|249k |   until processes restart (2+ days)
  0k +-+-----+-----------------++-+-----+-----------------------------------
     07:08  07:14  partition  07:29   07:39 (600s idle cliff)          07:58
            ^ bound UDP hits 24,835 ceiling (~358 ports/proc across 79 procs)
```

## Matriz Completa dos 6 Bugs Interagindo em Cinco Camadas da Pilha

| Bug e Camada | Idade / Exposição | Mecanismo de Falha | Verificação / Reprodução | Correção em Camada |
| --- | --- | --- | --- | --- |
| Bug #1 · glibc (`libresolv`) | 11 anos (commit de 2015, glibc 2.22–2.43) | `__res_iclose` zerou `_u._ext.nsaddrs[]` sem zerar `_u._ext.nscount`; `res_init` falho (`EMFILE`/`malloc`) deixou estado obsoleto -> `SIGSEGV` em `sock_eq` | Repro C em 3 passos (`setrlimit RLIMIT_NOFILE=3`) + repro OCaml (`RLIMIT_NOFILE cur=Limit 3L` + `ASYNC_CONFIG='((max_num_threads 1))'` -> código 139 vs `None` sem fixar) | Correção upstream lançada na glibc 2.44 tratando falha em `res_init` com segurança |
| Bug #2 · Biblioteca de sockets OCaml | Latente (visto em ago/2025 com 145k sockets; maio/2026 com ~345k) | `socket ~kind:SOCK_DGRAM` seguido de `Core_unix.bind` vazava `file_descr` sempre que `bind` lançava `EADDRINUSE` | Shim offline `LD_PRELOAD` falhando `bind(0.0.0.0:0)` UDP com `EADDRINUSE` (`fd=20..100` vs reciclar `fd=20`) + `bpftrace` | Fechar incondicionalmente o descritor recém-criado quando `bind` falhar |
| Bug #3 · Async (`Tcp.connect_sock`) | 14 anos (refatoração `connect_sock_gen` de jan/2012) | `where_to_connect.remote_address ()` rodava antes de iniciar `timeout`/`interrupt`; lookups DNS enfileiravam indefinidamente em partições | Histórico do monorepo + prova quantitativa em julho (~27k lookups enfileirados abrindo TCP em 31s na recuperação) | Iniciar o timeout de `Tcp.connect_sock` antes do DNS para retornar no prazo e impedir que DNS tardio abra sockets TCP (próxima release pública no GitHub) |
| Bug #4 · Cliente Kafka (loop de retry) | Latente sob retries em partição | `Timeout.with_timeout` retornava `` `Timeout `` sem cancelar o `deferred` subjacente; tentativas abandonadas seguiam vivas | 1.435s / ~80s = 18 ciclos × 1.500 grupos = 27.000 previstos vs. 27.898 e 27.786 nos logs e 27.927 e 28.099 FDs abertos | Cancelar tentativas bloqueantes expiradas no timeout e limpar o trabalho de conexão |
| Bug #5 · Cliente Kafka (bootstrap discovery) | Risco conhecido (comentário `CR-someday`); provável gatilho UDP em maio | Lookups concorrentes ao servidor de metadados se multiplicavam sem cache via `dns-lib` sem throttle, esgotando 28.232 portas efêmeras | Inferência retrospectiva mais provável (caminho tracejado no DAG) + teto UDP 24.835 no `sar` + comentário `CR-someday` | Fazer cache de lookups de endpoint em andamento (singleflight) para requisições concorrentes compartilharem um lookup |
| Bug #6 · Job runner interno (systemd) | Rollout fim de março/2026 (10%) → maio/2026 (100%) | Migração para systemd user services ignorou `/etc/security/limits.d`, cortando soft limit de FDs em 8× (`262.144 → 32.768`) | Correlação do rollout com o host do segfault de abril + auditoria pegando quedas pendentes em hosts pouco reiniciados | Auditoria de todos os usuários afetados do job runner e restauração dos overrides de limite de FDs |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-10-02): Confirma o Cap. 4 de PRAG ('Termine o que Começou' e invariantes defensivas): tanto um bug de 11 anos na desmontagem de `res_init` da glibc quanto um `socket`-e-`bind` sem fechamento no erro transformaram falhas transitórias de partição em segfaults e vazamentos de 345k sockets, provando que caminhos de erro precisam de testes diretos com injeção de falhas.
- **[CONFIRMS] philosophy-design#define-errors-out-of-existence** (2026-10-02): Confirma o Cap. 10 de APOSD: vazar semânticas não óbvias de borda através de fronteiras de abstração — como `Tcp.connect_sock` excluindo silenciosamente DNS do timeout por 14 anos e `Timeout.with_timeout` retornando sem cancelar trabalho — cria modos catastróficos de falha latente para todo chamador.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-10-02): Atualiza o Cap. 6 de FSA2 com evidência de SRE de 2026: fitness functions operacionais precisam verificar limites efetivos de processo no SO (`RLIMIT_NOFILE` em migrações systemd) e orçamentos compartilhados do host (`ip_local_port_range` entre daemons co-locados), pois uma queda silenciosa de 8× (`262k → 32k`) expôs seis bugs latentes em produção.
- **[UPDATES] arch-hard-parts#managing-distributed-workflows** (2026-10-02): Atualiza o Cap. 11 de SAHP com um modo quantificado de falha de recuperação de partição em 2026: retries distribuídos que dão timeout sem cancelar trabalho nem coalescer buscas de descoberta transformam uma partição de 24 minutos em uma debandada de 474.033 conexões TCP em 31 segundos e exaustão global de portas efêmeras.
