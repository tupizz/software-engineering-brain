# ART-32 · Você Tem Correio (Demais): Nos Bastidores da Indisponibilidade de Voz de 25/03/26

> Como uma mudança rotineira de escala vertical no Kubernetes derrubou 17% das sessões do Discord, esgotou a memória de uma zona do gateway e expôs um gargalo O(N) de mailbox em supervisores Erlang acoplados ao service discovery no etcd.

- **Autor / Organização:** Bo Ingram & Stephen Birarda (Discord Engineering) · Discord
- **Publicado em:** 2026-04-29
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/discord-voice-outage-too-much-mail
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/17 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Explica como uma mudança aparentemente rotineira de recursos e réplicas no Kubernetes em um serviço stateful em Elixir disparou uma queda em cascata de vários saltos por mais de três horas — e mostra como diagnosticar, recuperar e eliminar arquiteturalmente gargalos de mailbox em atores, acoplamento com plano de controle e manadas de reconexão em partida a frio.
- **Público-alvo:** Engenheiros de sistemas distribuídos, SREs, desenvolvedores backend em Elixir/BEAM, times de plataforma Kubernetes operando cargas stateful e engenheiros staff projetando contrapressão, service discovery e playbooks de recuperação de incidentes.
- **Argumento central:** Em sistemas distribuídos, picos súbitos de carga atravessam gargalos já endurecidos e revelam novos modos de falha vários saltos adiante. Proteger sistemas stateful exige impor invariantes de drenagem antes do encerramento, recalibrar limites de taxa por host quando a topologia da frota muda, isolar heartbeats do plano de controle dos pools de conexão do plano de dados, eliminar gargalos O(N) de mailbox em processo único e tratar sobrecarga em produção estritamente como um problema econômico de Oferta vs. Demanda.
- **Progressão:** O postmortem percorre a cascata salto a salto: (1) redução de réplicas no Kubernetes derrotando handoffs stateful em Elixir na zona us-east1-b (queda de 17% das sessões globais); (2) fan-out de Process.monitor causando OOM no gateway sob um rate limit por host descalibrado; (3) tempestade de voice states disparando colapso O(N) de selective receive nos supervisores Holster e gun e expiração de TTL de 60s no etcd nos 15 voice syncers; (4) recuperação iterativa saindo de reinícios falhos para limitação de taxa mais duplicação de capacidade em VMs; e (5) correções permanentes e princípios de confiabilidade guiados por restrições.

### Como Explicar para Humanos

Imagine um único carteiro tentando achar um recibo específico revirando um saco com um milhão de cartas desde o início toda vez que despacha um pacote. Quando o Discord derrubou sem querer metade dos pods de sessão de uma zona, milhões de avisos de reconexão inundaram os roteadores de voz — e como o próprio ponto eletrônico deles no etcd passava pela mesma sala de correio entupida, todos os 15 roteadores foram marcados como ausentes no diretório ao mesmo tempo.

### Como Operacionalizar em LLMs

Aplique este incidente ao auditar migrações stateful para Kubernetes, sistemas Elixir/modelo de atores, pools de conexão HTTP ou playbooks de queda em cascata: imponha invariantes de drenagem antes de scale-down via Validating Admission Webhooks no Kubernetes; recalcule rate limits por host sempre que o número de pods mudar e limite o fan-out de entidades filhas; nunca passe heartbeats de service discovery (TTL do etcd) pelos mesmos pools HTTP do plano de dados; substitua DynamicSupervisors únicos em hot paths por PartitionSupervisor e posse direta de ciclo de vida para evitar colapso O(N) de selective receive; e resolva crises de capacidade reduzindo demanda antes de reiniciar e expandindo oferta.

## Princípios Centrais

- **Imponha Invariantes de Drenagem Stateful Antes do Encerramento:** Nunca confie apenas em backstops de sinal de término para drenar cargas stateful em memória; rejeite atualizações de scale-down na admissão do Kubernetes até que a contagem de entidades zere.
- **Recalibre Rate Limits por Host Quando a Topologia da Frota Mudar:** Limites de taxa por host afrouxam silenciosamente ao migrar de poucas VMs grandes para muitos pods no Kubernetes, e limites só no coordenador falham quando entidades filhas proliferam sem teto.
- **Isole Heartbeats do Plano de Controle dos Pools do Plano de Dados:** Roteamento de renovações de service discovery baseadas em TTL (etcd) pelos mesmos supervisores de pool de conexões do tráfego RPC externo transforma um pico de dados em expulsão geral do anel de hash.
- **Particione Supervisores de Processo Único e Proteja Hot Loops de Atores:** Em runtimes de atores como BEAM/Elixir, um único GenServer fazendo selective receive O(N) ao criar filhos entra em saturação irreversível sob rajadas; particione com PartitionSupervisor, descarte ou limite mensagens e mantenha hot loops livres de chamadas bloqueantes.
- **Enquadre Toda Crise de Capacidade como Economia de Oferta vs. Demanda:** Reiniciar serviços sobrecarregados sem estrangular a demanda de entrada ou expandir capacidade apenas dispara uma manada em partida a frio; a recuperação efetiva reduz demanda, aumenta oferta ou faz ambos.

---

## 1. Scale-Down no Kubernetes, Handoffs Stateful Falhos e Fan-Out de Monitores de Processo

- **Seção original:** The Buildup & Dropping Sessions
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/discord-voice-outage-too-much-mail#k8s-drain-failure-and-monitor-cascade

> **Em linguagem simples:** Um PR rotineiro no Kubernetes para escalar verticalmente pods de sessão em Elixir reduziu as réplicas em 50% em uma zona. Como uma checagem de segurança pré-handoff atrasou a drenagem além do termination grace period do Kubernetes, 17% de todas as sessões do Discord morreram abruptamente de uma vez — disparando uma tempestade massiva de notificações :DOWN do Erlang para todos os serviços que as monitoravam.

### Teoria Completa e Raciocínio

O time de Infraestrutura Realtime do Discord estava migrando serviços stateful em Elixir — nos quais cada host mantém milhares de processos em memória para guilds (servidores), presença, chamadas e sessões por dispositivo — para o Kubernetes, o caminho padrão de deploy da empresa. Como cada dispositivo conectado (web, desktop ou até uma geladeira inteligente hipotética) mantém um processo de sessão pelo qual passam todas as mensagens de chat e atualizações de presença via WebSocket, tirar um host do ar sem interrupção exige transferir antes todas as entidades em memória para outro nó. Os deploys padrão do Discord verificam uma métrica de contagem de entidades por servidor e só encerram o pod ou host quando ela chega a zero.

Antes de 25 de março de 2026, os engenheiros notaram que o uso de CPU nos fins de semana estava mais alto do que o desejado no cluster de sessões recém-migrado. Para testar se a maior utilização do escalonador BEAM era um overhead fixo por pod ou escalava com o número de sessões, abriram um PR para escalar verticalmente o cluster — aumentando CPU e memória por pod enquanto reduziam proporcionalmente a contagem total de réplicas. Às 12h13 PDT, a mudança foi aplicada na primeira zona de disponibilidade (us-east1-b).

Ao aplicar a redução de réplicas, o Kubernetes imediatamente encerrou 50% dos pods de sessão daquela zona. Como linha de defesa secundária, o serviço de sessões tenta fazer handoff dos processos em memória ao receber o sinal de término do Kubernetes. Contudo, uma checagem de segurança interna feita para aguardar outros eventos em andamento travou o início dos handoffs até que o termination grace period do Kubernetes expirasse, matando os pods antes mesmo da drenagem começar. Como o serviço roda em três zonas igualmente balanceadas, perder metade de uma zona derrubou de forma abrupta 17% de todas as sessões globais do Discord.

No modelo de atores do Elixir, milhões de processos GenServer single-threaded consomem uma mensagem por vez de suas mailboxes e acompanham a saúde de outros processos via `Process.monitor` (ou a versão mais escalável do Discord, o `ZenMonitor`). Quando um processo monitorado encerra por qualquer motivo, cada entidade monitoradora recebe automaticamente uma mensagem `{:DOWN, ...}` em sua mailbox — o que normalmente faz guilds pararem de enviar atualizações quando alguém fecha o app. Derrubar 17% das sessões de uma vez multiplicou o evento em um fan-out massivo: uma mensagem `{:DOWN, ...}` por sessão caída para cada gateway, guild e chamada que a monitorava.

### Princípio e Regra

- **Barre Scale-Downs Destrutivos Antes que Sinais de Término Disparem:** Imponha a drenagem de cargas stateful como pré-condição no orquestrador (ex.: Validating Admission Webhook no Kubernetes) em vez de presumir que handlers de SIGTERM terminarão dentro do terminationGracePeriodSeconds. *(Hooks de encerramento correm contra um relógio rígido e podem travar silenciosamente atrás de checagens em andamento, transformando um ajuste rotineiro de configuração na perda de 17% da frota e em tempestade de monitores.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O incidente ocorreu em 25 de março de 2026, das 12h13 às 15h30 PDT; usuários em geral não conseguiam iniciar ou entrar em chamadas e viam 'Awaiting Endpoint'. Escrito por Bo Ingram (Senior Staff Engineer, Realtime Infrastructure) e Stephen Birarda (Senior Staff Engineer, Audio/Video infrastructure), publicado em 29 de abril de 2026.
- Hosts Elixir stateful rodam milhares de processos em memória (guilds, presença, chamadas, sessões); deploys normais monitoram a contagem de entidades e só param o servidor/pod quando chega a zero.
- Para testar se o uso elevado de CPU/escalonador nos fins de semana era overhead fixo por pod ou escalava com sessões, o time escalou pods verticalmente (mais CPU/memória, proporcionalmente menos pods).
- Às 12h13 PDT na primeira zona, o Kubernetes encerrou 50% dos pods; uma checagem de segurança aguardando outros eventos em andamento impediu que os handoffs de backstop começassem antes do fim do termination grace period, derrubando 17% das sessões nas três zonas igualmente balanceadas.
- GenServers em Elixir processam uma mensagem por vez da mailbox; Process.monitor (ou ZenMonitor) entrega mensagens {:DOWN, ...} — disparando uma mensagem por sessão caída para cada entidade monitoradora.

**O que inferimos para engenharia:**
- Rolling deploys e reduções diretas de réplicas seguem caminhos diferentes no Kubernetes: mesmo que um controlador de rollout respeite gates de drenagem, diminuir spec.replicas seleciona pods para exclusão imediata a menos que seja interceptado por um admission webhook ou operador consciente de drenagem.
- Sempre que um único ator é monitorado por N atores downstream (ex.: 1 sessão monitorada por gateway + dezenas de guilds + chamadas ativas), o encerramento abrupto atua como um amplificador de N× mensagens pelo cluster distribuído.

*O trecho de Validating Admission Webhook no Kubernetes abaixo é um blueprint original ilustrando a salvaguarda de postmortem do Discord que bloqueia scale-downs stateful até que a contagem de entidades por pod chegue a zero.*

### Exemplo Prático (Exemplo Criado para Ensino): Validating Admission Webhook no Kubernetes para Verificação de Drenagem Stateful

- **Cenário:** Um engenheiro abre um PR reduzindo um Deployment Elixir stateful de 60 pods para 30 pods maiores em uma zona. Sem barreira de admissão, o Kubernetes envia SIGTERM imediatamente para 30 pods com sessões ativas.
- **Implementação:** Intercepte requisições UPDATE em workloads stateful rotulados quando `new.spec.replicas < old.spec.replicas`, consulte a contagem viva de entidades nos pods candidatos ao encerramento e rejeite o scale-down com mensagem clara se qualquer pod alvo ainda reportar `entity_count > 0`.

```text
// ValidatingAdmissionWebhook handler (pseudocode)
func validateScaleDown(oldDeploy, newDeploy Deployment) AdmissionResponse {
  if newDeploy.Spec.Replicas >= oldDeploy.Spec.Replicas {
    return Allow()
  }
  targetPods := selectScaleDownCandidates(oldDeploy, oldDeploy.Spec.Replicas - newDeploy.Spec.Replicas)
  for _, pod := range targetPods {
    count, err := queryElixirEntityCount(pod.IP) // e.g., /internal/drain_status
    if err != nil || count > 0 {
      return Deny(fmt.Sprintf(
        "scale-down blocked: pod %s still hosts %d active entities; drain to 0 first", pod.Name, count,
      ))
    }
  }
  return Allow()
}
```

- **Resultado:** Reduções inseguras de réplicas falham rápido no momento da admissão antes que um único pod receba SIGTERM, transformando uma corrida silenciosa de termination grace period em um fluxo operacional explícito e seguro.

### Como Aplicar Passo a Passo

1. Inventarie toda carga stateful migrada para Kubernetes cujo estado em memória exija handoff gracioso antes do encerramento do pod.
2. Exponha um endpoint autoritativo de `entity_count` por pod e implante um Validating Admission Webhook que rejeite qualquer scale-down enquanto pods alvo tiverem `entity_count > 0`.
3. Audite hooks de backstop SIGTERM/PreStop procurando loops de espera ou checagens de segurança internas que possam exceder `terminationGracePeriodSeconds` e impedir o início da drenagem.
4. Teste PRs de scale-down em uma zona canário com sessões simuladas e confirme zero picos abruptos de `:DOWN` antes de aplicar experimentos de escala vertical.

- **Onde usar:** Qualquer serviço stateful em Kubernetes mantendo sessões em memória, atores, shards ou estado WebSocket que precise fazer handoff limpo antes da remoção do nó.
- **Quando evitar:** APIs estritamente stateless de requisição-resposta onde remover um pod só exige retirada do readiness probe e drenagem comum de conexões.
- **Verificação:** Execute uma redução sintética via `kubectl scale --replicas` em um pod de staging com 1 sessão ativa e confirme que o admission webhook rejeita a operação até o pod drenar para 0 entidades.

### Trade-Offs

- **Rejeição de scale-down na admissão vs. confiar em hooks PreStop/SIGTERM?** Admission webhooks adicionam um passo explícito de drenagem antes de encolher clusters, deixando scale-downs raros um pouco mais lentos, mas garantem que nenhuma corrida com `terminationGracePeriodSeconds` derrube estado vivo silenciosamente.
- **Escala vertical via substituição simultânea de pods vs. troca blue-green/canário?** Alterar recursos e reduzir réplicas em um único PR de Deployment é mais simples de escrever, enquanto subir um pool separado de pods maiores e drenar o antigo evita cortes bruscos de réplicas por completo.

### Erros Comuns e Anti-Padrões

- Presumir que uma salvaguarda de drenagem em rolling deploy também protege reduções diretas de réplicas no Kubernetes.
- Aninhar checagens de segurança bloqueantes antes do handoff dentro de um handler SIGTERM sem limitar o tempo de espera muito abaixo de `terminationGracePeriodSeconds`.

### Conexões no Cérebro

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Mostra como um invariante crítico de disponibilidade (drenagem até zero entidades antes da remoção do pod) vira uma função de aptidão automatizada aplicada por um Validating Admission Webhook no Kubernetes.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Exigir estado drenado na admissão elimina o erro de scale-down abrupto por construção em vez de depender de limpeza frágil em tempo de execução sob um timeout apertado.

---

## 2. OOM Zonal no Gateway e Deriva de Rate Limit por Host Após Migração

- **Seção original:** Reconnecting Users
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/discord-voice-outage-too-much-mail#zonal-gateway-oom-and-rate-limit-drift

> **Em linguagem simples:** Quando 17% das sessões caíram em us-east1-b, os gateways colocalizados mandaram esses clientes reconectarem na hora. Como o rate limit de início de sessão ainda estava calibrado por host da arquitetura antiga com menos VMs, o número maior de pods no Kubernetes deixou passar sessões concorrentes demais — esgotando a memória de todos os gateways de us-east1-b e derrubando também os usuários saudáveis restantes naquela zona.

### Teoria Completa e Raciocínio

O serviço de gateway do Discord é a camada de entrada e saída WebSocket para todo cliente conectado. Ao abrir o app, o cliente se conecta ao gateway, que aciona o serviço de sessões para criar uma sessão e carrega servidores, canais, DMs e avatares necessários, mantendo o socket aberto para despachar eventos em tempo real. Como quedas inesperadas de sessão são rotineiras (hardware degradado na nuvem, falhas de rede, trens em túneis, bugs), cada gateway monitora a sessão do usuário e instrui o cliente a reconectar imediatamente ao receber `:DOWN` — tentando otimisticamente retomar em um gateway da mesma zona ou iniciando uma nova sessão se a anterior sumiu.

Às 12h13 PDT, todos os 17% de sessões derrubadas estavam em `us-east1-b`, e como o Discord colocaliza conexões de gateway na mesma zona das sessões, a enxurrada de `:DOWN` atingiu em cheio os gateways de `us-east1-b`. Normalmente, o rate limit de início de sessão do Discord aplica contrapressão contra avalanches de reconexão. Porém, esse limite não havia sido recalibrado após a migração de VMs para Kubernetes.

Como o deployment em Kubernetes rodava um número bem maior de pods do que a frota antiga de VMs, manter o mesmo limite por host elevou silenciosamente o teto agregado de admissão do cluster. Mais inícios de sessão concorrentes passaram ao mesmo tempo, aumentando a serialização e disparando o uso de memória em todos os nós de gateway de `us-east1-b`. Os gráficos de telemetria (`System Memory Capacity`) mostram a memória batendo quase 100% logo antes das 12h15 PDT, causando OOM e reinícios na zona, enquanto `Gateway identifies over time` exibe um pico agudo às 12h15 caindo para ~40% do pico e recuando lentamente ao normal logo após 12h30.

O OOM zonal dos gateways amplificou o raio de impacto uma segunda vez: derrubou as conexões WebSocket dos demais usuários em `us-east1-b` cujas sessões ainda estavam intactas. Os dois grupos — usuários com sessão viva e usuários com sessão perdida — fizeram failover para os gateways de `us-east1-c` e `us-east1-d`. Quem manteve a sessão reconectou imediatamente, enquanto quem perdeu a sessão começou a criar sessões novas, empurrando uma onda massiva de eventos de desconexão e reconexão diretamente para a infraestrutura de Áudio/Vídeo.

### Princípio e Regra

- **Expresse Contrapressão como Orçamentos de Cluster, Não Constantes Fixas por Host:** Derive rate limits por instância dinamicamente de um orçamento global ou zonal dividido pela contagem ativa de réplicas, e revalide todo limite ao migrar entre topologias de VM e pods Kubernetes. *(Um rate limit fixo por host multiplica silenciosamente a vazão total permitida sempre que a contagem de réplicas cresce, transformando um mecanismo de proteção em gatilho de exaustão de memória durante tempestades de reconexão.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O gateway é o ponto de entrada/saída WebSocket; ele monitora a sessão de cada usuário e manda o cliente reconectar ao receber :DOWN, tentando retomar na mesma zona ou iniciar nova sessão.
- Todas as sessões afetadas estavam em us-east1-b com conexões de gateway colocalizadas em us-east1-b.
- O rate limit de início de sessão não havia sido recalibrado após a migração; rodar mais pods do que na arquitetura anterior em VMs fez com que o limite por host deixasse passar mais capacidade agregada, aumentando a serialização por mais inícios concorrentes.
- A memória nos nós de gateway de us-east1-b disparou perto de 100% logo antes das 12h15 (reinícios por OOM); os identifies do gateway tiveram pico às 12h15, caíram para ~40% do pico e normalizaram logo após 12h30.
- O OOM derrubou as conexões de gateway do restante dos usuários em us-east1-b (cujas sessões permaneceram vivas); ambos os grupos fizeram failover para us-east1-c e us-east1-d.

**O que inferimos para engenharia:**
- Colocalizar gateways e sessões na mesma zona de disponibilidade otimiza latência e custo de rede entre AZs no regime normal, mas cria raio de impacto zonal correlacionado a menos que limites zonais e failover rápido entre AZs sejam testados juntos sob carga.
- Todo checklist de migração VM-para-Kubernetes precisa auditar explicitamente parâmetros estáticos por host — não só rate limits, mas também tamanhos de pool de conexões, orçamentos de retry e tetos de memória — porque mudar a densidade de pods altera a matemática agregada do cluster.

*O cálculo de configuração de rate limit consciente de topologia abaixo é uma criação original mostrando como evitar deriva silenciosa de limites em migrações de VM para Kubernetes.*

### Exemplo Prático (Exemplo Criado para Ensino): Orçamento de Rate Limit Consciente de Topologia em Migrações VM-para-K8s

- **Cenário:** Um serviço rodava antes em 20 VMs grandes com limite seguro por host de 500 inícios/s (orçamento zonal de 10.000/s). Migrar para 80 pods Kubernetes menores mantendo `per_host_limit = 500` transforma silenciosamente o teto zonal em 40.000/s — 4× acima do que a serialização e a memória dos pods aguentam.
- **Implementação:** Armazene o invariante como `zonal_budget_rps` + `per_pod_memory_safe_rps` e calcule o limite efetivo de cada pod na inicialização/reconciliação como `min(zonal_budget_rps / active_pods_in_zone, per_pod_memory_safe_rps)`.

```text
# Declarative backpressure config (safe across VM <-> K8s migrations)
rate_limits:
  session_start:
    zonal_budget_rps: 10000          # Global/zonal serialization & downstream ceiling
    per_pod_memory_safe_rps: 150     # Verified under pod RAM limit (e.g., 8 GiB)
    effective_pod_rps: "min(zonal_budget_rps / max(zone_replicas, 1), per_pod_memory_safe_rps)"
# 20 VMs  -> min(10000/20=500, 500) = 500/s per VM  (10k/s zone)
# 80 Pods -> min(10000/80=125, 150) = 125/s per Pod (10k/s zone, zero OOM)
```

- **Resultado:** Alterar o número de réplicas ou o tamanho vertical dos pods preserva automaticamente tanto a segurança de memória por pod quanto a proteção agregada downstream, evitando inflação silenciosa de 4× nos limites durante migrações.

### Como Aplicar Passo a Passo

1. Audite cada rate limit por host, semáforo e multiplicador de pool de conexões antes de migrar um serviço de VMs para Kubernetes.
2. Substitua constantes estáticas por host por um teto duplo: um orçamento agregado zonal/cluster dividido pelas réplicas ativas, limitado por um teto de memória/CPU por pod testado sob carga.
3. Simule uma perda de 20% das sessões em uma única zona em teste de carga para verificar que a memória do gateway permanece controlada e usuários saudáveis da mesma zona não caem por OOM.
4. Valide que caminhos de failover entre zonas (`us-east1-b` -> `c`/`d`) preservam sessões vivas enquanto aplicam contrapressão na criação de novas sessões.

- **Onde usar:** Gateways stateful de borda, brokers WebSocket, serviços de autenticação/sessão e qualquer camada passando por migração VM-para-contêiner ou mudança de número de réplicas.
- **Quando evitar:** Ferramentas internas pequenas de nó único onde a vazão agregada nunca se aproxima dos limites de memória ou serialização downstream.
- **Verificação:** Dobre a contagem de pods em staging e valide que o RPS agregado admitido de início de sessão na zona permanece <= `zonal_budget_rps` e o pico de memória por pod fica abaixo de 75% sob tempestade de reconexão.

### Trade-Offs

- **Contrapressão mais rígida no início de sessão vs. reconexão mais rápida dos usuários?** Limites mais rígidos alongam um pouco a cauda de reconexão para usuários já desconectados, mas impedem OOMs no gateway que derrubariam os demais usuários saudáveis na mesma zona e massacrariam serviços downstream.
- **Afinidade na mesma zona entre gateway e sessão vs. roteamento agnóstico de zona?** Afinidade na mesma zona reduz latência e custo de tráfego entre AZs no regime normal, mas concentra tempestades de reconexão em uma zona a menos que o failover para zonas pares (`c`/`d`) atue antes da exaustão de memória.

### Erros Comuns e Anti-Padrões

- Copiar literalmente rate limits por host da era de VMs para manifestos Kubernetes com 2×–5× mais pods sem recalcular a vazão agregada do cluster.
- Permitir que tempestades de reconexão de usuários derrubados causem OOM nos nós de gateway e desconectem usuários vizinhos cujas sessões no backend ainda estão saudáveis.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (managing-distributed-workflows): Ilustra como contrapressão descalibrada em um ponto de entrada converte uma falha localizada upstream em uma falha secundária amplificada e em onda de carga downstream.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Demonstra um risco clássico de migração: levar um parâmetro operacional inalterado (rate limit por host) para uma topologia mais densa introduz um modo de falha latente de elasticidade.

---

## 3. O Gargalo O(N) de Selective Receive nos Supervisores e o Acoplamento Fatal com o etcd

- **Seção original:** Overloading Voice Syncers
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/discord-voice-outage-too-much-mail#supervisor-selective-receive-and-etcd-coupling

> **Em linguagem simples:** Quando milhões de desconexões e reconexões de voz inundaram os 15 voice syncers do Discord, toda chamada HTTPS de saída para a frota de mais de 25.000 SFUs afunilou por dois supervisores Erlang de processo único (Holster.Pool e gun) que varriam a mailbox inteira a cada spawn de filho. Pior: os heartbeats de service discovery do etcd usavam exatamente os mesmos pools entupidos — fazendo todos os voice syncers estourarem o TTL de 60 segundos e caírem fora do anel de hash do cluster.

### Teoria Completa e Raciocínio

Cada sessão em uma chamada no Discord mantém um 'voice state' gerenciado por serviços donos de chamada (`discord_guilds` para canais de guild e `discord_calls` para chamadas de DM/Grupo). Esses serviços encaminham atualizações de voice state para o serviço **voice syncers** (15 instâncias na época), que decide onde hospedar e gerenciar chamadas ativas enviando RPCs HTTPS contínuos para a frota global de **mais de 25.000 Selective Forwarding Units (SFUs)** externas que fazem proxy de mídia criptografada ponta a ponta perto dos participantes. Quando os monitores de processo avisaram os donos de chamada sobre as sessões caídas, eles enviaram atualizações de desconexão de voice state aos voice syncers, e o syncer enviou um **RPC de desconexão** ao SFU relevante avisando que a sessão estava saindo; quando a última sessão desconectava de uma chamada ativa, o syncer enviava um **stop RPC bloqueante** ao SFU antes de limpar seu próprio estado. Com a reconexão em massa, os syncers dispararam RPCs para recriar chamadas e reconectar sessões — gerando um pico abrupto de várias vezes em Voice State Updates logo antes de 12h14 e uma enxurrada de conexões HTTPS de saída.

As chamadas HTTPS de saída nos voice syncers passavam pela biblioteca interna **Holster**, que faz pool de conexões do cliente HTTP Erlang **gun**. Criticamente, criar uma nova conexão atravessava **dois supervisores Erlang de processo único**: um `Holster.Pool DynamicSupervisor` para qualquer uso de pool e um supervisor global do `gun` para todas as conexões gun. Como cada supervisor é um único GenServer, criar um filho executa um **selective receive** — varrendo linearmente a fila da mailbox para achar o ACK do filho. Testes no postmortem provaram que uma **mailbox de ~100 mil mensagens adiciona ~1ms** ao tempo de spawn; quando a fila cresce rumo a **1 milhão de mensagens com 100 spawns/s** (incluindo o atraso de 1ms+), a vazão colapsa e recuperar o atraso torna-se matematicamente impossível.

Os dois supervisores falhavam com gravidades distintas. Quando o supervisor global de conexões `gun` acumulava fila, **novas** conexões estouravam timeout, mas conexões já presentes no pool ainda podiam ser emprestadas. Quando o `Holster.Pool DynamicSupervisor` entupia, **tanto conexões novas quanto existentes** ficavam bloqueadas porque o checkout do pool não completava dentro do timeout da requisição. A partir de 12h13, o tamanho agregado de mailbox nos 15 voice syncers subiu continuamente de 0M passando de 1M, e `Endpoint Select/Create Success` despencou para perto de zero às 12h14.

O multiplicador catastrófico foi o acoplamento oculto com o plano de controle: os voice syncers distribuem processos em um consistent hash ring mantido no **etcd**, renovando registros de saúde periodicamente antes de um **TTL de 60 segundos** — e a **conexão HTTP com o etcd passava exatamente pelos mesmos supervisores Holster e gun**. Assim que o `Holster.Pool` entupiu, as instâncias não conseguiram renovar o etcd e caíram fora do anel de hash. Usar o **Recon** (do clássico *Erlang in Anger*) para ordenar processos BEAM vivos pelo tamanho da mailbox apontou imediatamente o `DynamicSupervisor` do `Holster.Pool` em #1. Apenas uma única instância sortuda, a **`2-8`**, conseguiu esvaziar a mailbox e se reanunciar no etcd; como cada entidade tem instâncias primária, secundária e terciária no anel, a `2-8` sozinha absorveu **3/15** do tráfego global de syncers, produzindo o pequeno pico de recuperação de endpoints logo antes de 12h17.

### Princípio e Regra

- **Elimine Gargalos Compartilhados de Ator Único e Separe o Transporte de Discovery:** Nunca afunile criação de conexões em alta rotatividade por um único supervisor sem particionamento que faz selective receive, e nunca compartilhe esse pool com heartbeats de service discovery baseados em TTL. *(Selective receive transforma acúmulo na mailbox em latência O(N) por spawn (realimentação positiva irreversível), e compartilhar o pool com heartbeats do etcd converte sobrecarga transitória em perda total de pertencimento ao cluster.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Serviços donos de chamada (discord_guilds, discord_calls) enviam atualizações de voice state para 15 voice syncers, que enviam RPCs HTTPS para >25.000 SFUs externas E2EE; quando uma sessão encerra, o dono da chamada envia uma atualização de desconexão e o syncer manda um RPC de desconexão ao SFU, e quando a última sessão sai de uma chamada ativa, o syncer envia um stop RPC bloqueante ao SFU antes de limpar seu próprio estado.
- Chamadas HTTPS de saída passam pela Holster (biblioteca interna) fazendo pool de conexões Erlang gun, atravessando dois supervisores GenServer únicos: Holster.Pool DynamicSupervisor e o supervisor global de conexões gun.
- Criar um filho faz selective receive varrendo a mailbox pelo ACK do filho; testes de postmortem confirmaram que ~100k mensagens na mailbox adicionam ~1ms ao spawn, e com fila de 1M e 100 spawns/s (com atraso de 1ms) alcançar a fila fica impossível.
- O acúmulo no supervisor do gun bloqueia conexões novas; o acúmulo no Holster.Pool DynamicSupervisor bloqueia tanto conexões novas quanto checkouts de conexões existentes.
- O service discovery via etcd (consistent hash ring com TTL de 60s) compartilhava os mesmos supervisores, derrubando todos os 15 voice syncers do etcd a partir de 12h13 (mailbox subindo de 0M para 1M+, Endpoint Select/Create Success caindo perto de zero às 12h14).
- O Recon (citado junto de Erlang in Anger) ordenou processos vivos por tamanho de mailbox e confirmou o Holster.Pool DynamicSupervisor em #1; a única sobrevivente 2-8 recuperou e atendeu 3/15 do tráfego global (primária/secundária/terciária no anel), causando o pico breve antes das 12h17.

**O que inferimos para engenharia:**
- O modo de falha de selective receive é um colapso metaestável superlinear clássico: conforme o tamanho Q da fila cresce, o tempo de serviço por spawn escala linearmente com Q (~1ms a cada 100k), de modo que quando taxa de chegada × tempo de serviço >= 1, nem reduzir o tráfego externo a níveis moderados esvazia a fila sem reinício ou descarte.
- Mesmo após particionar um pool de conexões do plano de dados com PartitionSupervisor, manter uma árvore de supervisão e cliente dedicada exclusivamente para heartbeats do plano de controle (etcd, Consul, ZooKeeper, health checks) garante isolamento bulkhead em profundidade.

*A refatoração da árvore de supervisão em Elixir abaixo é um blueprint original ilustrando a substituição feita no postmortem do Discord de um único DynamicSupervisor + supervisor global do gun por PartitionSupervisor mais isolamento dedicado para o pool do etcd.*

### Exemplo Prático (Exemplo Criado para Ensino): Particionando Pools de Conexão em Elixir com PartitionSupervisor e Bulkhead do Plano de Controle

- **Cenário:** Um serviço Elixir faz milhares de RPCs HTTPS concorrentes para endpoints externos enquanto também envia keepalives periódicos com TTL de 60s ao etcd via HTTP. Sob picos de carga, a mailbox de um único DynamicSupervisor trava tanto os RPCs quanto o etcd.
- **Implementação:** Particione os pools de conexão do plano de dados com `PartitionSupervisor` (um `DynamicSupervisor` por partição/escalonador), faça cada pool supervisionar/vincular diretamente seu próprio processo `gun` (eliminando o `gun_sup` global) e dedique um pool totalmente separado para o discovery no etcd.

```text
# application.ex — Sharded data-plane pools + isolated etcd control-plane pool
children = [
  # 1. Isolated control-plane HTTP pool: SFU spikes can NEVER block etcd 60s TTL
  {Holster.Pool, name: :etcd_control_pool, pool_size: 8},

  # 2. Sharded data-plane supervisors: eliminates single-GenServer selective-receive bottleneck
  {PartitionSupervisor,
   child_spec: DynamicSupervisor,
   name: VoiceSyncer.HolsterPoolSupervisors}
]

# Checkout / spawn routes by hash of target SFU endpoint:
DynamicSupervisor.start_child(
  {:via, PartitionSupervisor, {VoiceSyncer.HolsterPoolSupervisors, sfu_host}},
  {Holster.Pool, [host: sfu_host, manage_gun_lifecycle: :inline]}
)
```

- **Resultado:** Checkouts de pool e criação de conexões paralelizam entre supervisores independentes, eliminando a contenção do supervisor global do `gun` e garantindo que os heartbeats do etcd permaneçam saudáveis durante tempestades de RPCs para SFUs.

### Como Aplicar Passo a Passo

1. Faça profiling de serviços BEAM/Elixir em testes de carga com `:recon.proc_count(:message_queue_len, 20)` para detectar qualquer GenServer singleton ou DynamicSupervisor acumulando fila sob rajadas de spawn.
2. Substitua `DynamicSupervisor` único em hot paths por `PartitionSupervisor` e remova supervisores globais aninhados de bibliotecas (como o supervisor do `gun`) gerenciando o ciclo de vida da conexão dentro de cada pool.
3. Audite toda dependência do plano de controle (etcd, Consul, DNS, telemetria, health probes) e mova seu cliente HTTP/RPC para um pool bulkhead isolado e desacoplado do tráfego de dados.
4. Adicione alertas explícitos para o tamanho da mailbox por pool e por processo crítico em vez de depender apenas de métricas agregadas do nó.

- **Onde usar:** Serviços Elixir/Erlang de alto fan-out (e sistemas análogos de atores em Akka, Orleans, canais Go) gerenciando milhares de conexões de saída junto de service discovery baseado em TTL.
- **Quando evitar:** Workers em lote de baixa vazão fazendo poucas requisições de saída por segundo onde um supervisor único nunca acumula fila relevante.
- **Verificação:** Injete um pico sintético de 10× em chamadas HTTP de saída para endpoints lentos em staging e verifique que (1) renovações de TTL do etcd completam sem falhas e (2) nenhum processo supervisor ultrapassa 1.000 mensagens na fila.

### Trade-Offs

- **Biblioteca HTTP compartilhada para todo tráfego vs. pools bulkhead dedicados ao plano de controle?** Um único pool compartilhado maximiza reuso de conexões e reduz configuração, mas acopla o destino entre tempestades de RPC externo e saúde interna do cluster; um pequeno pool dedicado ao plano de controle custa memória desprezível e impede colapso do anel de hash.
- **Supervisor global de biblioteca (`gun_sup`) vs. ciclo de vida inline dentro do `Holster.Pool`?** Usar o supervisor global padrão da biblioteca simplifica a integração inicial, enquanto gerenciar o ciclo de vida dos processos `gun` diretamente dentro de cada pool exige domínio mais fundo da semântica de falhas/limpeza em troca de eliminar o gargalo global de serialização.

### Erros Comuns e Anti-Padrões

- Passar heartbeats do etcd/Consul ou health probes do Kubernetes pelo mesmo pool de conexões ou árvore de supervisão de RPCs externos em alta rotatividade.
- Tratar supervisores Erlang/Elixir como wrappers gratuitos de escala infinita sem considerar a serialização da mailbox de um GenServer único e o selective receive O(N) ao iniciar filhos.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (discerning-coupling): Expõe acoplamento operacional oculto: responsabilidades aparentemente independentes (roteamento de mídia SFU vs. registro no etcd) passaram a compartilhar destino por meio de uma biblioteca interna de pooling HTTP.
- **[updates] pragmatic-programmer** (concurrency): Adiciona uma ressalva real de BEAM/atores às diretrizes de concorrência: troca de mensagens elimina locks de memória compartilhada, mas um único ator/supervisor compartilhado fazendo selective receive recria um gargalo serial letal.

---

## 4. Coreografia de Recuperação: Por que Reinícios Falharam Até a Demanda Cair e a Oferta Dobrar

- **Seção original:** Hook, Line, & Syncer: Bringing Voice Back Online
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/discord-voice-outage-too-much-mail#supply-demand-incident-recovery

> **Em linguagem simples:** Reiniciar um voice syncer doente por vez falhou porque os nós saudáveis eram esmagados pelo tráfego de failover; reiniciar o cluster inteiro de uma vez também falhou sob uma manada de partida a frio. A recuperação completa só funcionou quando o Discord atacou os dois lados da equação econômica — apertando rate limits upstream de criação (incluindo uma brecha de syncers filhos sem limite em guilds) e dobrando o cluster de 15 para 30 instâncias.

### Teoria Completa e Raciocínio

Consultando o etcd, os engenheiros viram que a maioria dos voice syncers estava fora do anel de hash (sem aceitar novos syncers), mas ainda mantendo chamadas anteriores ao impacto. Para não derrubar chamadas em andamento, tentaram primeiro **recuperação pontual**: às **12h43** reiniciaram a aplicação de voice syncers na instância `2-13`, e às **12h47**, após o `recon` confirmar o acúmulo na mailbox, mataram e reiniciaram apenas o `Holster.Pool DynamicSupervisor` na instância `2-1`. Ambas recuperaram brevemente, se reanunciaram no etcd e enviaram alguns RPCs aos SFUs — mas voltaram imediatamente a entupir. Como quase todos os pares estavam fora do anel, nós recém-saudáveis absorviam tráfego desproporcional de failover secundário e terciário (e a `2-1` ainda recebia retries pendentes de RPCs dos seus syncers já existentes).

Em seguida, às **13h05**, tentaram um **reinício total do cluster** para maximizar o número de instâncias saudáveis simultâneas dividindo a carga — efetivamente 'reiniciando o Discord' para Áudio/Vídeo e recriando milhões de chamadas ativas. Os primeiros RPCs funcionaram e tiraram algumas chamadas de 'Awaiting Endpoint', mas a **manada em partida a frio (cold-start thundering herd)** esmagou todos os nós de novo; às **13h09**, todas as instâncias tinham mailboxes em crescimento contínuo com modos de falha divididos (ora `Holster.Pool`, ora `gun`), ficando incapazes de abrir novas conexões.

Com reinícios puros presos em falha metaestável, o time atacou duas frentes paralelas: **reduzir demanda de entrada** e **aumentar oferta do cluster**. A auditoria nos serviços donos de chamada (`calls`, `streams` e `guilds`) revelou que os rate limits de criação de syncers estavam desatualizados ou ausentes — e o limite em `guilds` tinha uma brecha estrutural sutil: limitava apenas o spawn do syncer **coordenador** de cada guild, permitindo **spawn ilimitado de syncers filhos** para cada canal de voz da guild (cada um precisando de ao menos uma conexão com SFU). Enquanto isso, ampliar a oferta foi lento porque a infraestrutura de A/V ainda não estava no Kubernetes: subir 15 novas instâncias exigiu provisionar VMs no GCP via **Terraform**, configurar com **Salt** e registrar manualmente como candidatas no anel do **etcd**.

Os limites de demanda ficaram prontos primeiro. Às **13h43**, `calls`, `streams` e `guilds` já aplicavam limites baixos de spawn e o time executou novo reinício total do cluster. As mailboxes ainda cresceram, **mas com uma mudança decisiva**: o supervisor entupido agora era consistentemente o do `gun`, e não o `Holster.Pool`. Com o `Holster.Pool` responsivo, as instâncias conseguiram emprestar conexões já abertas no pool, **permaneceram anunciadas no etcd**, equilibraram seus syncers (restaurando valores quase iguais em 13h44–13h45) e atenderam parte dos RPCs. Essa estabilidade parcial destravou reinícios pontuais: às **14h03**, reiniciar a `2-3` trouxe recuperação completa (ajudada pelos limites menores, menos syncers globais fora do pico/por atrito do incidente e menos failovers secundários/terciários). Às **14h15**, 4 de 5 instâncias reiniciadas estavam saudáveis bem na hora em que as **15 novas VMs provisionadas via Salt** entraram no ar — dobrando a capacidade para 30 e cortando pela metade a carga por instância sem nenhum acúmulo de mailbox. Às **14h26**, a última instância atrasada foi reiniciada e o cluster dobrado ficou totalmente saudável (encerrando a janela geral às 15h30 PDT).

### Princípio e Regra

- **Estrangule a Demanda Antes de Reiniciar um Cluster Metaestável:** Quando reiniciar um cluster degradado causa resaturação imediata, pare de repetir reinícios puros; aplique limites estritos de admissão upstream (cobrindo fan-out de filhos) e expanda a capacidade antes de reciclar nós. *(Em um consistent hash ring sob failover, reiniciar nós isolados os expõe a surtos de failover de 3× e reiniciar todos dispara uma manada em partida a frio; apenas reduzir a taxa de chegada abaixo da vazão de recuperação quebra o loop metaestável.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- 12h43: reinício completo da aplicação na 2-13; 12h47: reinício apenas do Holster.Pool DynamicSupervisor na 2-1 após o recon confirmar fila; ambas recuperaram brevemente e colapsaram de novo por sobrecarga de failover secundário/terciário e (na 2-1) retries pendentes de RPC.
- 13h05: reinício total do cluster de voice syncers ('reinicia o Discord' para A/V, recriando milhões de chamadas); vencido pela manada em partida a frio às 13h09 com modos de falha divididos entre instâncias.
- Rate limits upstream nos donos de chamada (calls, streams, guilds) estavam desatualizados ou ausentes; guilds limitava apenas o syncer coordenador por guild permitindo syncers filhos ilimitados por canal de voz.
- Escalar voice syncers era manual e lento (VMs GCP em Terraform, configuradas por Salt, adicionadas manualmente ao anel do etcd) porque A/V ainda não havia migrado para Kubernetes.
- 13h43: limites baixos de spawn ativos em calls, streams e guilds + reinício total -> supervisor entupido passou a ser consistentemente o do gun (não Holster.Pool), mantendo conexões em pool utilizáveis e todas as instâncias anunciadas no etcd.
- 14h03: reinício pontual da 2-3 recuperou totalmente (limites menores, menos syncers globais, anel mais saudável); 14h15: 4 de 5 instâncias reiniciadas recuperadas E 15 novas instâncias provisionadas via Salt dobraram a capacidade (cortando pela metade os syncers por instância); 14h26: última instância atrasada reiniciada e cluster dobrado totalmente saudável.

**O que inferimos para engenharia:**
- A virada das 13h43 da falha em `Holster.Pool` para falha apenas no `gun` ilustra um princípio valioso de resposta a incidentes: mesmo uma mitigação parcial que preserva a presença no plano de controle (permanecer no etcd) elimina a amplificação de failover e faz os reinícios pontuais seguintes funcionarem.
- Provisionamento manual lento de capacidade (Terraform + Salt + registro manual no etcd) transforma uma operação elástica de 5 minutos em uma taxa de mais de 45 minutos no MTTR durante um incidente crítico — tornando a migração para Kubernetes um multiplicador direto de velocidade de recuperação, não apenas ganho de DX.

*O rate limiter hierárquico em dois níveis e o runbook de recuperação abaixo são criações originais capturando a correção da brecha coordenador-vs-filhos em guilds e a sequência faseada de oferta/demanda.*

### Exemplo Prático (Exemplo Criado para Ensino): Rate Limiter Hierárquico contra Fan-Out + Runbook de Recuperação Metaestável

- **Cenário:** Um serviço dono de chamadas cria um coordenador por guild e K workers filhos por canal de voz ativo, onde uma única guild grande pode disparar mais de 50 seleções de endpoint SFU apesar de existir um rate limit no coordenador.
- **Implementação:** Aplique token buckets TANTO na ação folha (syncer filho / seleção de endpoint) quanto no chamador upstream, e conduza a recuperação em ordem estrita: (1) estrangular demanda nas folhas, (2) provisionar oferta extra, (3) estabilizar o anel, (4) reciclar nós restantes.

```text
# 1. Bound leaf fan-out, NOT just parent coordinator creation
def spawn_channel_syncer(guild_id, channel_id) do
  with :ok <- RateLimiter.allow?(:upstream_channel_syncer_spawn),
       :ok <- RateLimiter.allow?(:voice_syncer_endpoint_select) do
    VoiceSyncers.start_channel(guild_id, channel_id)
  else
    :rate_limited -> {:error, :shed_retry_with_jitter}
  end
end

# 2. Metastable Ring Recovery Order:
# Step A: Lower leaf spawn + endpoint-selection limits (break Holster/etcd collapse)
# Step B: Trigger parallel capacity expansion (+100% nodes)
# Step C: Restart cluster gently so all nodes stay registered in etcd
# Step D: Roll targeted restarts on any lagging nodes once ring is balanced
```

- **Resultado:** Guilds grandes não conseguem furar a contrapressão via fan-out de filhos, e quem responde ao incidente quebra a sobrecarga metaestável sistematicamente em vez de repetir reinícios condenados em partida a frio.

### Como Aplicar Passo a Passo

1. Audite todos os rate limits em entidades hierárquicas (ex.: guild -> canais, tenant -> workers) para garantir que os limites incidam sobre a unidade folha real que consome RPCs ou conexões downstream.
2. Verifique se as chaves de rate limit e load shedding de cada serviço estão configuradas, testadas e acionáveis em segundos durante um incidente (não obsoletas ou vazias).
3. Mantenha um caminho rápido e automatizado de expansão horizontal (como escala no Kubernetes) para planos de controle stateful críticos para que dobrar a oferta leve minutos em vez de uma hora de trabalho manual com VMs/etcd.
4. Durante uma queda em anel de hash, trate o recolapso pós-reinício como sinal metaestável: reduza a demanda e estabilize o pertencimento ao service discovery antes de tentar reinícios pontuais.

- **Onde usar:** Resposta a incidentes em clusters de consistent hash, planos de controle stateful de roteamento e qualquer sistema sujeito a manadas em partida a frio ou amplificação de failover.
- **Quando evitar:** Falhas isoladas de hardware em nó único onde os pares têm folga abundante e um reinício simples resolve o problema de imediato.
- **Verificação:** Execute um exercício de caos derrubando 50% dos nós do anel sob carga sintética de chamadas; confirme que os rate limits de folha upstream atuam, o registro no etcd se mantém e a escala horizontal restaura a latência sem passos manuais de VM.

### Trade-Offs

- **Reinícios pontuais de nós (preservando chamadas vivas) vs. reinício total do cluster?** Reinícios pontuais protegem sessões ativas quando o anel está quase todo saudável, mas falham catastroficamente quando a maioria dos pares saiu do etcd porque cada nó reiniciado absorve carga de failover 3×; o reinício total só funciona depois que a demanda upstream é estrangulada.
- **Load shedding agressivo na recuperação vs. tentar restaurar 100% das chamadas de imediato?** Descartar/limitar desacelera a reconexão inicial de parte dos usuários, mas impede a manada em partida a frio que de outra forma deixa quase 100% das novas chamadas presas indefinidamente em 'Awaiting Endpoint'.

### Erros Comuns e Anti-Padrões

- Aplicar rate limit apenas ao objeto coordenador pai deixando o fan-out de entidades filhas completamente sem limite.
- Repetir reinícios totais em um sistema metaestável sem antes reduzir a demanda de entrada ou adicionar oferta, recriando repetidamente a mesma manada em partida a frio.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (managing-distributed-workflows): Mostra como coreografia de failover distribuído (consistent hashing primário/secundário/terciário) gera forte amplificação de sobrecarga em quedas parciais sem controle de admissão nas folhas.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma que mecanismos de segurança adormecidos (rate limits desatualizados ou ausentes) falham exatamente na hora em que são necessários se não forem verificados e exercitados.

---

## 5. Endurecimento Pós-Incidente, Migração de Gargalos e Disciplina de Hot Loop em Atores

- **Seção original:** Making Improvements & Guided by Constraints
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/discord-voice-outage-too-much-mail#postmortem-hardening-and-constraint-principles

> **Em linguagem simples:** Consertar o gargalo de ontem (como os bancos ScyllaDB do Discord via circuit breaking na API) apenas permite que o próximo pico de tráfego exponha um gargalo mais fundo downstream. O Discord transformou a queda de 25/03/26 em seis melhorias arquiteturais concretas — de admission webhooks no Kubernetes e PartitionSupervisor até re-arquitetura multi-região de A/V — e destilou quatro regras duráveis de confiabilidade para sistemas distribuídos baseados em atores.

### Teoria Completa e Raciocínio

O Discord traduziu o postmortem em seis melhorias em camadas cobrindo prevenção, redução de raio de impacto, observabilidade e arquitetura de longo prazo: (1) um **Validating Admission Webhook no Kubernetes** para workloads Elixir que rejeita atualizações de scale-down até que cada pod alvo drene suas entidades; (2) **endurecimento de concorrência em Holster/gun** validado por testes de carga — substituindo o supervisor único do `Holster.Pool` por um **`PartitionSupervisor`** para distribuir operações entre supervisores independentes, e movendo a **gestão do ciclo de vida das conexões `gun` diretamente para o `Holster.Pool`** para eliminar de vez o supervisor global do `gun`; (3) **rate limiting em profundidade**, calibrando limites upstream para voice syncers (com ferramenta opcional de load shedding para forçar a recriação controlada) e adicionando novos **rate limits de seleção de endpoint** dentro dos voice syncers para limitar conexões de saída.

Para encurtar o tempo médio de resolução (MTTR) mesmo em falhas futuras não relacionadas, o Discord também reformou telemetria e velocidade de plataforma: (4) **observabilidade focada em pooling e RPC**, adicionando monitoramento dedicado às mailboxes de pools HTTP e revisando exaustivamente a instrumentação/logs dos anúncios no etcd e do tráfego RPC de voice syncers para SFUs; (5) **monitoramento genérico de processos críticos em Elixir e convergência para Kubernetes**, saindo de métricas proxy agregadas grosseiras (como saúde geral de mailbox do nó) para monitoramento genérico dos processos mais críticos em todos os serviços Elixir, enquanto migra mais cargas VM para Kubernetes para escalar com um único comando; e (6) **re-arquitetura de longo prazo do plano de controle de A/V**, escalando horizontalmente o plano de controle em **múltiplas regiões** para tolerância a falhas regionais e distribuição mais suave de picos globais de conexões de saída.

Dando um passo atrás em *Guided by Constraints*, os autores destacam uma verdade fundamental da engenharia de confiabilidade: **gargalos migram**. Em incidentes anteriores de alta carga no Discord, a recuperação era historicamente limitada pelos bancos **ScyllaDB**. Um projeto do ano anterior adicionou **circuit breaking** automático para reduzir cirurgicamente a demanda da API sob sobrecarga — assim, em 25/03/26, o ScyllaDB se comportou muito bem, e a onda de carga avançou até descobrir o gargalo inédito de supervisores nos voice syncers.

Por fim, o Discord sintetiza três disciplinas operacionais válidas muito além desse incidente: (a) enquadrar toda restrição de capacidade explicitamente como um **problema econômico — aumentar oferta ou reduzir demanda** — orientando tanto a mitigação ao vivo quanto os itens do postmortem; (b) **dominar a caixa de ferramentas do runtime** — Elixir e a BEAM VM permitem inspecionar o estado/mailbox de qualquer processo com `recon`, reiniciar um supervisor isolado ou até fazer **hotpatch** em produção para adicionar observabilidade; e (c) **projetar em torno de modos de falha de 'hot loop' single-threaded** em sistemas de troca de mensagens usando rate limiting, descarte de mensagens de entrada, timeouts agressivos, proibição de chamadas síncronas nos processos mais ocupados e semáforos upstream que ajudam na recuperação mesmo sem tocar diretamente na causa raiz.

### Princípio e Regra

- **Endureça o Hot Loop, Observe Processos Críticos e Espere a Migração de Gargalos:** Trate cada gargalo corrigido como convite para a carga atingir o próximo hot loop downstream; proteja atores single-threaded ocupados com filas limitadas, chamadas não bloqueantes, métricas de mailbox por processo e escala horizontal multi-região. *(Métricas agregadas por host escondem acúmulos letais em processos específicos até o colapso, e endurecer camadas upstream (como circuit breaking no ScyllaDB) inevitavelmente aumenta o pico de carga que chega aos planos de controle downstream.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Seis melhorias de postmortem: (1) validating admission webhook no Kubernetes exigindo pods drenados antes de scale-down; (2) PartitionSupervisor substituindo o supervisor único do Holster.Pool + mover ciclo de vida do gun para o Holster.Pool (removendo supervisor global do gun); (3) rate limits upstream calibrados com load shedding opcional + novos rate limits de seleção de endpoint nos voice syncers; (4) monitores de mailbox nos pools HTTP + expansão de logs/instrumentação de anúncios no etcd e RPCs para SFUs; (5) monitoramento genérico de processos críticos em Elixir (substituindo métricas agregadas grosseiras de mailbox) + migração de mais cargas para Kubernetes para escalar com um comando; (6) re-arquitetura horizontal multi-região do plano de controle de A/V.
- Migração de gargalos: historicamente os bancos ScyllaDB limitavam a recuperação em incidentes de alta carga; após adicionar circuit breaking cirúrgico automático na API no ano anterior, o ScyllaDB foi muito bem e o gargalo migrou para os serviços de voz.
- Enquadramento Oferta vs. Demanda: toda restrição de capacidade é um problema econômico — aumentar oferta (adicionar serviços) ou reduzir demanda (limitar tráfego de entrada).
- Caixa de ferramentas BEAM/Elixir: engenheiros podem inspecionar o estado/mailbox de qualquer processo, fazer reinícios pontuais de supervisor ou hotpatch em processos vivos para ganhar observabilidade.
- Mitigações para hot loop single-threaded: rate limiting, descarte de mensagens de entrada, timeouts agressivos, proibir chamadas síncronas nos processos mais ocupados e semáforos upstream.

**O que inferimos para engenharia:**
- Métricas agregadas de fila por nó sofrem diluição: um único supervisor singleton com 1 milhão de mensagens pode parecer inofensivo na média de 50.000 processos ociosos, enquanto telemetria de máximo/p99 por processo detecta filas em disparada em segundos.
- Correções de postmortem devem combinar deliberadamente prevenção (admission webhook), contenção de raio de impacto (PartitionSupervisor, limites de seleção de endpoint, multi-região) e diagnóstico mais rápido (telemetria genérica de processos críticos), pois gatilhos diferentes inevitavelmente recriarão picos súbitos.

*O monitor genérico de mailbox para processos críticos em Elixir e o checklist de auditoria de hot loop abaixo são criações originais operacionalizando as regras de observabilidade e loop de atores do postmortem do Discord.*

### Exemplo Prático (Exemplo Criado para Ensino): Telemetria Genérica de Mailbox de Processos Críticos e Guarda de Hot Loop (Elixir/BEAM)

- **Cenário:** Uma frota Elixir acompanha apenas o tamanho total de mailbox por host, perdendo o início do acúmulo em um único supervisor de pool crítico ou worker de discovery até o nó cair fora do etcd.
- **Implementação:** Execute um poller leve de telemetria amostrando `message_queue_len` em processos críticos explicitamente registrados (supervisores, pools, anunciadores do etcd) mais os top-N ofensores via `Process.info/2`, e imponha políticas de hot loop limitado (descarte/timeouts, zero chamadas síncronas bloqueantes).

```text
defmodule CriticalMailboxPoller do
  @critical_names [Holster.Pool, :etcd_announcer, VoiceSyncer.Coordinator]

  def emit_metrics do
    for name <- @critical_names, pid when is_pid(pid) <- [Process.whereis(name)] do
      case Process.info(pid, [:message_queue_len, :reductions]) do
        [message_queue_len: qlen, reductions: reds] ->
          :telemetry.execute([:beam, :critical_process], %{queue_len: qlen, reductions: reds}, %{name: name})
        nil -> :ok
      end
    end
  end
end
# Hot-loop rules for busy GenServers:
# 1. Disallow blocking GenServer.call/3 inside hot loops -> use cast/async + aggressive timeouts
# 2. Drop or shed excess inbound messages when queue_len > threshold
# 3. Alert on critical_process.queue_len > 1_000 (not node-wide average!)
```

- **Resultado:** Engenheiros detectam acúmulo descontrolado de mailbox em qualquer supervisor crítico de todos os serviços Elixir em segundos — muito antes de a fila chegar a 100k ou o TTL de 60s do service discovery expirar.

### Como Aplicar Passo a Passo

1. Após corrigir qualquer grande gargalo (como circuit breaking em banco de dados), faça teste de carga imediato nos serviços downstream para descobrir onde está o próximo gargalo antes que o tráfego de produção o encontre.
2. Instrumente singletons críticos, supervisores e coordenadores de pool individualmente para profundidade de fila e latência em todos os serviços usando um módulo genérico compartilhado de telemetria.
3. Audite seus processos single-threaded/event loops mais ocupados contra as cinco defesas de hot loop: rate limits, load shedding/descarte de mensagens, timeouts agressivos, zero chamadas síncronas bloqueantes e semáforos upstream.
4. Mantenha uma folha de cola curta de introspecção de runtime para engenheiros de plantão (ex.: comandos `recon` na BEAM, `pprof`/`jstack`/async-profiler em outros runtimes) e pratique seu uso em game days.

- **Onde usar:** Design de ações de postmortem, priorização de roadmap de confiabilidade e revisões arquiteturais de backends distribuídos baseados em atores ou event loops.
- **Quando evitar:** Nunca faça hotpatch casual em processos vivos de produção fora de depuração de incidentes graves sem limpeza pós-incidente rigorosa e commits reproduzíveis.
- **Verificação:** Verifique se todo serviço crítico exporta métricas de profundidade de fila por processo para seus principais supervisores/pools, possui alavancas explícitas de Oferta e Demanda no playbook e passa em teste sintético de rajada sem travar hot loops.

### Trade-Offs

- **Telemetria genérica por processo crítico vs. métricas agregadas grosseiras por nó?** Telemetria por processo crítico aumenta ligeiramente a cardinalidade de métricas, mas elimina pontos cegos de diagnóstico e reduz drasticamente o MTTR quando um único supervisor acumula silenciosamente 1 milhão de mensagens.
- **Plano de controle multi-região vs. plano de controle em região única com borda SFU global?** Planos de controle multi-região adicionam coordenação inter-regional e complexidade arquitetural, mas entregam tolerância a falhas regionais e suavizam picos mundiais de conexões RPC de saída para SFUs.

### Erros Comuns e Anti-Padrões

- Parar testes de confiabilidade após corrigir o gargalo de ontem (ex.: ScyllaDB), presumindo que camadas downstream aguentam a onda maior de tráfego que agora sobrevive upstream.
- Depender exclusivamente de médias agregadas de CPU ou mailbox por host que mascaram um único ator saturado em hot loop.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (event-driven-architecture): Confirma que arquiteturas assíncronas orientadas a mensagens ainda colapsam sob filas ilimitadas sem contrapressão, descarte e observabilidade por fila.
- **[confirms] philosophy-design** (designing-for-performance): Ecoa o foco de Ousterhout no caminho crítico: mantenha o hot loop enxuto e não bloqueante em vez de otimizar código frio deixando um gargalo serial O(N) no caminho crítico.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Incident Architecture Flowchart) — Topologia da Cascata em Múltiplos Saltos da Queda de Voz do Discord (25/03/26)

- **O que mostra:** Mapeia o grafo exato de serviços Elixir do diagrama inspecionado do Discord — Client -> Gateway -> Sessions Cluster -> Process.monitor -> discord_guilds & discord_calls -> Voice Syncers -> SFU Fleet & etcd — anotado com a propagação em cascata da redução de 50% dos pods às 12h13 PDT em cada salto.
- **Como ler:** Leia da esquerda para a direita a partir do gatilho no Sessions Cluster em `us-east1-b` (queda global de 17%) em dois caminhos paralelos: de volta à esquerda para o Gateway (rate limit por host descalibrado -> OOM -> failover para `c`/`d`), e à direita via fan-out de `:DOWN` do `Process.monitor` para os donos de chamada e Voice Syncers, onde as filas compartilhadas dos supervisores Holster/gun cortaram tanto os RPCs HTTPS aos SFUs quanto o registro de 60s no etcd.
- **Insight central:** Um único scale-down abrupto quatro saltos upstream derrubou o roteamento global de voz porque cada salto carecia de isolamento calibrado — drenagem K8s sem barreira, rate limit descalibrado no gateway, fan-out ilimitado de syncers filhos em guilds e supervisores HTTP compartilhados entre etcd e SFUs.

```text
  [Trigger 12:13 PDT: K8s vertical-scale PR cuts 50% pods in us-east1-b -> grace period expires -> 17% sessions dropped]
                                                      |
  +---------------------------------------------------+------------------------------------------+
  |                                     ELIXIR REALTIME CLUSTER                                  |
  |                                                                                              |
  |  +-----------+   WebSocket   +-----------+  Create/Resume  +------------------+              |
  |  |  Discord  | ------------> |  Gateway  | --------------> | Sessions Cluster |              |
  |  |  Client   | <------------ | (us-e1-b) | <-- :DOWN ----- |  (-17% global)   |              |
  |  +-----------+  Reconnect    +-----------+                 +--------+---------+              |
  |                 flood -> OOM ~12:15                                 |                        |
  |                 Failover -> us-east1-c/d       Process.monitor :DOWN|                        |
  |                                                +--------------------+--------------------+   |
  |                                                v                                         v   |
  |                                       +----------------+                        +---------------+   |
  |                                       | discord_guilds |                        | discord_calls |   |
  |                                       +-------+--------+                        +-------+-------+   |
  |                                               |   Voice State Updates (spike ~12:14)    |           |
  |                                               +--------------------+--------------------+           |
  |                                                                    v                                |
  |                                                          +--------------------+                     |
  |                                                          |   Voice Syncers    | (15 instances)      |
  |                                                          | [Holster + gun     |                     |
  |                                                          |  mailboxes -> 1M+] |                     |
  |                                                          +----+----------+----+                     |
  +---------------------------------------------------------------|----------+--------------------------+
                                                   HTTPS RPC      |          | Service Registration (60s TTL)
                                                   (blocked!)     v          v (blocked -> all 15 dropped!)
                                                        +------------+    +------+
                                                        | SFU Fleet  |    | etcd |
                                                        | (>25,000)  |    | Ring |
                                                        +------------+    +------+
```

### Figure 2 (Original Postmortem Architecture Comparison) — Arquitetura do Pool de Saída dos Voice Syncers: Antes vs. Depois das Correções do Postmortem

- **O que mostra:** Contrasta o funil pré-incidente de dois supervisores GenServer únicos (compartilhados por RPCs de SFU e heartbeats do etcd) com o design pós-postmortem do Discord usando PartitionSupervisor, ciclo de vida inline do gun, rate limits de seleção de endpoint e fluxo protegido de service discovery.
- **Como ler:** Compare o topo (Antes) com a base (Depois): no Antes, tanto tempestades de RPC para SFUs quanto heartbeats de 60s do etcd enfileiram atrás de dois supervisores seriais com selective receive O(N); no Depois, o trabalho de saída tem rate limit na seleção de endpoint, é particionado em N buckets independentes via PartitionSupervisor e gerencia conexões gun inline sem supervisor global do gun.
- **Insight central:** Substituir um DynamicSupervisor singleton por PartitionSupervisor e remover o supervisor global do gun transforma um ponto de colapso serial O(N) em pools paralelos com rate limit que não sufocam o registro no etcd.

```text
BEFORE (3/25/26 Incident — Serial O(N) Selective-Receive Funnel + Fate-Shared etcd)
===================================================================================
  SFU RPC Storm (Disconnect/Stop/Reconnect) ---+
                                               v
  etcd 60s TTL Heartbeats -------------------> [ SINGLE Holster.Pool DynamicSupervisor ]
                                                  (1 GenServer | O(N) selective receive:
                                                   ~1ms @ 100k queue -> blocks NEW + EXISTING!)
                                                               |
                                                               v
                                               [ SINGLE Global gun Connection Supervisor ]
                                                  (1 GenServer | blocks NEW connections)
                                                               |
                                               Timeout -> SFU RPCs plummet + etcd 60s TTL expires

AFTER (Postmortem Hardening — Sharded Pools + Inline gun Lifecycle + Defense-in-Depth)
======================================================================================
  Upstream Limits (+ Load Shedding) -> Endpoint Selection Rate Limit -> Voice Syncers
                                                                             |
                  +----------------------------------------------------------+
                  v (PartitionSupervisor — N parallel supervisors)
   +-------------------------------+   +-------------------------------+     +------------------+
   | Holster.Pool Partition [0]    |   | Holster.Pool Partition [1..N] |     | Per-Pool Mailbox |
   | (owns gun lifecycle inline;   |   | (owns gun lifecycle inline;   |     | & Critical-Proc  |
   |  NO global gun supervisor!)   |   |  NO global gun supervisor!)   |     | Telemetry/Alerts |
   +---------------+---------------+   +---------------+---------------+     +------------------+
                   +-----------------+-----------------+
                                     v
                     SFU Fleet (>25k) & etcd Heartbeats Stay Responsive
```

## Intervenções de Recuperação em 25/03/26: Oferta, Demanda e Efeito no Gargalo

| Intervenção (PDT) | Ação em Oferta / Demanda | Gargalo Dominante e Estado no etcd | Resultado e Explicação Raiz |
| --- | --- | --- | --- |
| 12h43 e 12h47 Reinícios Pontuais (app na 2-13, Holster.Pool na 2-1) | Nem demanda reduzida nem oferta adicionada (15 nós) | Holster.Pool DynamicSupervisor voltou a entupir na hora; nós caíram novamente do etcd | Falhou: nós reiniciados saudáveis absorveram carga desproporcional de failover secundário/terciário mais retries pendentes de RPC. |
| 13h05 Reinício Total Sem Rate Limit | Maximizou nós saudáveis simultâneos (15), mas demanda seguia sem limite | Modos de falha divididos (Holster.Pool e gun) às 13h09; sem novas conexões | Falhou: manada em partida a frio recriando milhões de chamadas resaturou todos os nós em 4 minutos. |
| 13h43 Reinício Total Com Rate Limit | Reduziu demanda: limites baixos de spawn ativos em calls, streams e guilds | Gargalo deslocou-se só para o supervisor do gun; Holster.Pool seguiu responsivo -> todos os 15 ficaram no etcd | Recuperação parcial: conexões em pool funcionaram, syncers se equilibraram e a amplificação de failover cessou. |
| 14h03–14h26 Reinícios Pontuais + Duplicação de Capacidade (+15 VMs às 14h15) | Demanda menor + 2× oferta (15 -> 30 instâncias via Terraform/Salt/etcd) | Instância 2-3 recuperou às 14h03; 4/5 saudáveis + 15 novas VMs cortaram carga pela metade -> todas as mailboxes zeraram às 14h26 | Recuperação total do cluster: limites de demanda, anel saudável e metade da carga por nó quebraram de vez o enfileiramento. |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] arch-hard-parts#discerning-coupling** (2026-04-29): Confirma o alerta de SAHP sobre acoplamento operacional oculto: passar renovações de service discovery do etcd (TTL de 60s) exatamente pelos mesmos supervisores de pool HTTP Holster/gun do tráfego RPC externo para SFUs fez um pico de reconexão no plano de dados expulsar todos os 15 voice syncers do anel de hash do cluster.
- **[CONFIRMS] arch-hard-parts#managing-distributed-workflows** (2026-04-29): Demonstra como coreografia de eventos em vários saltos (fan-out `:DOWN` de `Process.monitor` de Sessions -> Gateway, `discord_guilds`, `discord_calls` -> Voice Syncers -> SFUs) amplifica uma queda localizada de 17% das sessões em OOM zonal de gateways e colapso global do plano de controle de voz quando a contrapressão intermediária e os limites nas folhas estão descalibrados.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-04-29): Atualiza governança arquitetural com fitness functions concretas de 2026 para Kubernetes e BEAM: impor drenagem até zero de pods stateful via Validating Admission Webhook no Kubernetes e substituir métricas proxy grosseiras por nó por monitoramento genérico por processo dos atores críticos em todos os serviços.
- **[UPDATES] pragmatic-programmer#concurrency** (2026-04-29): Atualiza conselhos de concorrência em modelo de atores com uma ressalva real de produção em BEAM/Elixir: GenServers single-threaded eliminam corridas de memória compartilhada, mas afunilar spawns de filhos por um único supervisor com selective receive O(N) (~1ms com fila de 100k) cria um gargalo serial irrecuperável exigindo particionamento com PartitionSupervisor e gestão inline de ciclo de vida.
