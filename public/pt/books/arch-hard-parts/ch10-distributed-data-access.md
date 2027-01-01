# SAHP Capítulo 10: Acesso Distribuído a Dados

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 283–298 (PDF 301–316)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch10-distributed-data-access
- **Cobertura do Ledger:** 16 extracted, 3 merged, 0 skipped (19/19 accounted; pending Step 4 blind exam)

> **Resumo direto:** Ler dados pertencentes ao contexto delimitado de outro serviço substitui joins SQL triviais do monólito por quatro padrões arquiteturais explícitos — Comunicação Entre Serviços (simples e sem limite de volume, mas até ~1s de latência de rede/segurança/dados e acoplamento de disponibilidade), Replicação de Coluna (SQL local rápido, mas enfraquece propriedade e exige sincronização assíncrona; melhor para relatórios/agregação), Cache Replicado (réplicas em memória em nanossegundos via Hazelcast/Ignite/Coherence com escrita só pelo dono, limitado por ordem de startup, <500 MB × instâncias, baixa volatilidade e descoberta em nuvem) e Domínio de Dados (schema compartilhado com joins SQL e integridade de FKs/triggers, trocando escopo de mudança mais amplo, governança de escrita e segurança de acesso).

## §10.1–10.2 · Padrões de Comunicação Entre Serviços e Replicação de Coluna no Schema (pp. 283–288)

> **Ideia simples:** Depois que bancos são divididos em schemas por serviço, joins SQL simples desaparecem. As duas formas mais óbvias de ler dados de outro serviço ficam em extremos opostos: Comunicação Entre Serviços simplesmente chama o serviço dono remotamente a cada requisição (simples e sem limite de volume, mas soma até ~1s de latência de rede/segurança/dados e acopla disponibilidade e escala); Replicação de Coluna no Schema copia as colunas necessárias na tabela do leitor (velocidade SQL local e zero dependência em runtime, mas exige sincronização assíncrona e enfraquece consistência e governança de propriedade).

Saga de Abertura Sysops Squad (Segunda, 3 de janeiro, 12:43, pp. 283–284): Após o ADR-09 entregar expert_profile ao User Management Service, Sydney, Addison e Taylen enfrentam um impasse de desempenho. Taylen recusa reescrever os algoritmos do Ticket Assignment e rejeita chamadas remotas — inclusive via mensageria — porque o serviço ainda teria de esperar sincronamente pela resposta. Addison procura Logan para conhecer os quatro padrões de leitura distribuída, ilustrados pelo Wishlist Service precisando de item_desc da tabela Product do Catalog Service (Figura 10-1).

Padrão 1 — Comunicação Entre Serviços / Interservice Communication (pp. 285–286, Figura 10-2, Tabela 10-1): O padrão mais comum — Wishlist faz chamada remota síncrona enviando [item_ids] e recebe [item_descs]. Embora simples e sem restrição de volume, empilha três latências em TODA requisição: Latência de rede (30–300 ms ida e volta), Latência de segurança (20–400 ms reautorização no endpoint) e Latência de dados (10–50 ms consulta extra no banco em vez de um join SQL) — somando até ~1 segundo inteiro só para buscar descrições! Pior, cria acoplamento semântico E estático: se Catalog cair, Wishlist cai junto (sem tolerância a falhas), e quando Wishlist escalar, Catalog precisa escalar junto. Também exige contratos entre serviços (Tabela 10-1).

Padrão 2 — Replicação de Coluna no Schema / Column Schema Replication (pp. 287–288, Figura 10-3, Tabela 10-2): Replica a coluna item_desc na tabela Wishlist, liberando consultas SQL locais rápidas sem dependência em runtime, com tolerância a falhas e escalabilidade independente. Trade-offs: sempre que Catalog cria, altera ou remove um produto, precisa sincronizar todos os serviços replicadores — preferencialmente via filas, tópicos ou event streams assíncronos. Além disso, enfraquece a governança de propriedade, pois serviços não-donos podem alterar a coluna copiada, piorando a consistência. Os autores geralmente DESACONSELHAM esse padrão para consultas transacionais como Wishlist/Catalog, reservando-o a agregação de dados, relatórios ou volumes imensos com alta exigência de responsividade e tolerância a falhas (Tabela 10-2).

### Princípio: Meça o Imposto de Três Camadas de Latência Remota Antes de Adotar Leituras via RPC
- **Regra:** Contabilize latência de Rede (30–300ms) + Segurança (20–400ms) + Dados (10–50ms) e acoplamento de disponibilidade antes de escolher Comunicação Entre Serviços; reserve Replicação de Coluna principalmente para relatórios, agregação ou grandes volumes.
- **Por que vale:** Trocar REST por mensageria não elimina a espera síncrona, enquanto duplicar colunas indiscriminadamente corrói propriedade e consistência dos dados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Quantifica a decomposição de latência na Comunicação Entre Serviços: Rede 30–300 ms, Segurança 20–400 ms, Dados 10–50 ms (até ~1 segundo no total, pp. 285–286) e apresenta a Tabela 10-1 completa.
- Desaconselha Replicação de Coluna para consultas típicas como Wishlist/Catalog, mas lista casos válidos (agregação, relatórios, grandes volumes com alta responsividade/tolerância a falhas, pp. 287–288, Tabela 10-2).

**Inferência:**
- Trocar REST por mensageria request-reply síncrona em leituras de caminho quente (como Sydney sugeriu na p. 283) frequentemente AUMENTA a latência por adicionar saltos no broker sem eliminar a espera bloqueante.

*O orçamento de latência abaixo aplica diretamente as faixas exatas em milissegundos de SAHP pp. 285–286 para comparar os dois padrões.*

### Exemplo Prático (Criado): Orçamento de Latência: Comunicação Entre Serviços vs. Replicação de Coluna
- **Cenário:** Wishlist Service precisa de item_desc do Catalog Service em todo carregamento da lista de desejos (Figuras 10-1 a 10-3).
- **Implementação:** Some as camadas de latência remota no pior caso e compare com o custo de sincronização assíncrona e governança de copiar item_desc para Wishlist.

```text
Interservice Communication Latency Budget (SAHP pp. 285–286, Fig. 10-2):
  Network latency (round-trip packet transit) :  30 ms – 300 ms
  Security latency (endpoint re-authorization):  20 ms – 400 ms
  Data latency (extra Catalog DB query)       :  10 ms –  50 ms
  -------------------------------------------------------------
  Worst-case added latency per request        :  60 ms – 750 ms (up to ~1 second!)
  Coupling impact                             :  Catalog outage = Wishlist outage (static + semantic)

Column Schema Replication Alternative (SAHP pp. 287–288, Fig. 10-3):
  Wishlist DB schema: (cust_id, item_id, item_desc [replicated], date_added)
  Sync trigger      : Catalog publishes async event on Product create / update / delete
  Risk              : Wishlist (non-owner) could accidentally mutate item_desc -> drift
```

- **Resultado:** Explica por que leituras frequentes em caminho quente (como Ticket Assignment) não suportam Comunicação Entre Serviços síncrona e exigem cache ou domínio de dados.

### Como Aplicar
1. Use Comunicação Entre Serviços primeiro quando o volume de leituras for baixo, o volume de dados for imenso e 100–500ms de latência + acoplamento de disponibilidade forem aceitáveis.
2. Nunca troque REST por mensageria achando que eliminará latência de leitura síncrona — se o chamador precisa esperar a resposta, o bloqueio continua.
3. Só adote Replicação de Coluna quando o volume exceder limites de cache em memória E alta tolerância a falhas/responsividade forem obrigatórias (relatórios, agregações), aplicando travas de somente-leitura nas colunas replicadas.
- **Onde usar:** Comunicação Entre Serviços: leituras pouco frequentes ou volumes enormes; Replicação de Coluna: relatórios, agregações e projeções otimizadas para leitura.
- **Quando NÃO usar:** Evite Comunicação Entre Serviços em caminhos quentes de alta frequência (como loops de atribuição de especialistas); evite Replicação de Coluna para consultas transacionais comuns entre serviços.
- **Verificação:** Ao usar Comunicação Entre Serviços, você testou em carga a latência somada de Rede + Segurança + Dados e verificou degradação graciosa se o serviço alvo cair?

### Trade-Offs e Erros Comuns
- **Comunicação Entre Serviços (Tabela 10-1) vs. Replicação de Coluna (Tabela 10-2)?** Comunicação Entre Serviços maximiza simplicidade e suporta qualquer volume de dados ao custo de latência, acoplamento de escala, contratos e falta de tolerância a falhas; Replicação de Coluna inverte todos os trade-offs — leituras locais rápidas e zero acoplamento em runtime ao custo de sincronização, consistência eventual e governança de propriedade.
- [Erro comum] Assumir que trocar REST por mensageria resolve um gargalo de leitura síncrona.
- [Erro comum] Replicar colunas nas tabelas de outros serviços sem sincronização assíncrona automatizada nem governança contra escritas indevidas.

### Links
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Resolve diretamente o problema de leitura somente-leitura deixado em aberto pelo ADR-09 (Propriedade Única de Tabela) do Capítulo 9.
- [applies] **fundamentos-arq/ch01-introduction**: Aplica a Primeira Lei da Arquitetura e as Falácias da Computação Distribuída de FSA2 (latência não é zero) a orçamentos concretos de leitura.

- **Termos de busca:** distributed data access interservice communication latency network 30-300ms security 20-400ms data 10-50ms column schema replication Table 10-1 Table 10-2 Wishlist Catalog item_desc

---

## §10.3 · Padrão de Cache Replicado: Comparando Modelos de Cache e Quatro Trade-Offs Rígidos (pp. 288–293)

> **Ideia simples:** Cache não serve só para velocidade (trocando dezenas de milissegundos por nanossegundos) — um Cache Replicado em memória (Hazelcast, Apache Ignite, Oracle Coherence) é um padrão de excelência para compartilhar leituras entre contextos delimitados. Diferente do cache único em memória (sem compartilhamento) ou do cache distribuído externo (continua sendo SPOF remoto e quebra propriedade), o cache replicado mantém uma réplica somente-leitura sincronizada na memória do leitor — sujeito a quatro limites críticos: dependência inicial de startup, volume de memória (<500 MB x instâncias), baixa taxa de atualização e descoberta TCP/IP em nuvem/contêineres.

Comparando Três Modelos de Cache (pp. 288–291, Figuras 10-4 a 10-6):
1. Cache Único em Memória (Figura 10-4): Modelo mais simples — cada serviço tem seu cache interno sem sincronização. Melhora desempenho local, mas não compartilha dados entre serviços.
2. Cache Distribuído (Figura 10-5): Servidor de cache externo centralizado acessado via protocolo proprietário remoto. Inadequado para acesso distribuído por TRÊS motivos: (a) nenhum ganho de tolerância a falhas — apenas transfere a dependência do serviço dono para o servidor de cache; (b) quebra propriedade de contexto delimitado porque outros serviços podem gravar no cache centralizado, gerando inconsistência com o banco; (c) adiciona latência de rede em cada leitura.
3. Cache Replicado (Figura 10-6): Cada serviço mantém exatamente os mesmos dados em memória sem servidor externo; atualizações propagam-se assincronamente peer-to-peer nos bastidores. Nem todo produto suporta esse modelo — os autores citam Hazelcast, Apache Ignite e Oracle Coherence.

Aplicando Cache Replicado a Wishlist e Catalog (Figura 10-7, p. 291): Catalog Service é dono e único escritor do cache de descrições; Wishlist mantém réplica somente-leitura em memória. Vantagens: leituras em nanossegundos, escala independente, consistência, propriedade preservada e alta tolerância a falhas — depois de populado, Catalog pode cair e voltar sem afetar Wishlist!

Quatro Trade-Offs (Primeira Lei da Arquitetura de Software, pp. 291–293, Tabela 10-3):
1. Dependência de Startup Inicial: Como Catalog popula o cache, ele PRECISA estar ativo quando a PRIMEIRA instância de Wishlist subir (senão Wishlist entra em espera). Depois de populado, novas instâncias de Wishlist podem copiar o cache de instâncias irmãs mesmo com Catalog fora do ar.
2. Volume de Dados x Número de Instâncias: A viabilidade despenca acima de ~500 MB — um cache de 500 MB em 5 instâncias consome 2,5 GB totais de RAM. Sempre multiplique o tamanho do cache pelo pico de instâncias de todos os serviços participantes!
3. Taxa de Atualização (Volatilidade): Caches replicados não acompanham taxas altíssimas de escrita (inadequado para contagens voláteis de estoque; excelente para dados relativamente estáticos como descrições de produto ou habilidades de especialistas).
4. Configuração em Nuvem e Contêineres: Nós descobrem pares via broadcasts e lookups TCP/IP. Faixas amplas de IP atrasam handshakes e IPs dinâmicos efêmeros em nuvem/contêineres tornam a configuração bem mais difícil.

### Princípio: Verifique Volume, Volatilidade, Ordem de Startup e Descoberta Antes de Adotar Cache Replicado
- **Regra:** Use um Cache Replicado em memória (dono grava / consumidor só lê, nunca cache distribuído externo) para leituras pequenas (<500 MB) e relativamente estáticas entre contextos — calculando sempre RAM de pico como tamanho_cache × total_instâncias.
- **Por que vale:** A replicação em memória elimina saltos de rede e SPOFs em runtime mantendo propriedade rígida de escrita, desde que memória, frequência de atualização e startup/rede permaneçam dentro dos limites seguros.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Contrasta Cache Único em Memória (Fig. 10-4), Distribuído (Fig. 10-5, com 3 desqualificadores específicos) e Cache Replicado (Figs. 10-6 e 10-7, citando Hazelcast, Apache Ignite e Oracle Coherence, pp. 288–291).
- Cita explicitamente a Primeira Lei da Arquitetura de Software e enumera todos os 4 trade-offs (dependência de startup apenas para a primeira instância, limiar de >500 MB com exemplo 500 MB × 5 = 2,5 GB, altas taxas de atualização como estoque, e desafios de broadcast/lookup TCP/IP em nuvem/contêineres, pp. 291–293, Tabela 10-3).

**Inferência:**
- Em deploys Kubernetes/cloud, substituir broadcasts multicast TCP/IP brutos por plugins nativos de descoberta (Kubernetes DNS/API no Hazelcast/Ignite) mitiga diretamente o quarto trade-off.

*O checklist de dimensionamento abaixo usa exatamente a referência de 500 MB × 5 = 2,5 GB e os produtos citados em SAHP pp. 290–293.*

### Exemplo Prático (Criado): Auditoria de Viabilidade de Cache Replicado (Memória, Volatilidade e Startup)
- **Cenário:** Avaliando se um cache replicado serve para descrições de produto vs. contagens voláteis de estoque em múltiplas réplicas.
- **Implementação:** Verifique suporte do produto, calcule RAM no pior caso pelo máximo de instâncias, cheque volatilidade de escrita e confirme ordem de startup e descoberta em contêineres.

```text
Replicated Cache Feasibility Checklist (SAHP pp. 290–293, Table 10-3):
  1. Supported Products : Hazelcast | Apache Ignite | Oracle Coherence (NOT plain Redis/Memcached)
  2. Memory Formula     : Total RAM = Cache Size × (Max Owner Instances + Max Reader Instances)
                          Book warning threshold: 500 MB × 5 instances = 2.5 GB (feasibility drops!)
  3. Update Rate        : Static / low-churn (product descriptions, skills) -> GOOD FIT
                          Highly volatile (live inventory counts)           -> BAD FIT
  4. Startup Rule       : Owner MUST be up before the FIRST reader instance boots
                          (Subsequent reader instances can hydrate from sibling readers!)
  5. Cloud / Container  : Verify firewalls, AZ crossovers & dynamic IP discovery (avoid broad TCP scans)
```

- **Resultado:** Evita escolher cache distribuído externo por engano ou estourar limites de RAM em contêineres de produção.

### Como Aplicar
1. Confirme se o fornecedor suporta nativamente cache replicado em memória peer-to-peer (ex.: Hazelcast, Apache Ignite, Oracle Coherence).
2. Projete apenas as colunas de que o serviço leitor realmente precisa (minimize o tamanho do cache) e multiplique pelo pico de instâncias entre dono + leitores.
3. Verifique se os campos têm baixa volatilidade de atualização e restrinja escrita ao serviço dono (réplica somente-leitura nos demais).
4. Configure checagens de startup no orquestrador (dono saudável antes da primeira instância leitora) e descoberta de pares em nuvem/Kubernetes.
- **Onde usar:** Leituras entre contextos de alta frequência e baixa latência sobre conjuntos relativamente estáticos abaixo de ~500 MB onde tolerância a falhas e propriedade rígida importam.
- **Quando NÃO usar:** Conjuntos acima de ~500 MB em muitas instâncias, dados com alta mutação (estoques, saldos financeiros) ou ambientes onde firewalls/IPs dinâmicos bloqueiam replicação peer-to-peer.
- **Verificação:** Você calculou RAM Total = tamanho_payload × (máx_instâncias_dono + máx_instâncias_leitor) e validou o comportamento quando o dono sobe depois dos leitores?

### Trade-Offs e Erros Comuns
- **Cache Distribuído Externo (Fig. 10-5) vs. Cache Replicado em Memória (Fig. 10-6/10-7)?** Caches distribuídos externos comportam volumes maiores sem duplicar RAM por pod, mas mantêm latência de rede, criam SPOF centralizado e enfraquecem propriedade de escrita; caches replicados em memória entregam leituras em nanossegundos, tolerância a falhas e escrita controlada pelo dono ao custo de RAM por instância, ordem de startup, limite de volatilidade e configuração de descoberta.
- [Erro comum] Confundir um cache distribuído externo (cluster Redis/Memcached) com um cache replicado em memória e achar que eliminou latência de rede ou SPOF.
- [Erro comum] Colocar tabelas inteiras de gigabytes ou contadores de estoque altamente voláteis em cache replicado.
- [Erro comum] Esquecer de multiplicar o tamanho do cache pelo número máximo de instâncias em autoescala.

### Links
- [connects] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Combina diretamente com a Técnica de Delegação (Prioridade de Domínio Primário) do Cap. 9, onde os autores recomendam cache replicado para absorver latência de leitura.
- [connects] **fundamentos-arq/ch15-space-based-architecture**: Usa exatamente a mesma tecnologia de data grid replicado em memória (Hazelcast, Ignite, Coherence) que fundamenta a Arquitetura Baseada em Espaço de FSA2.

- **Termos de busca:** replicated caching pattern single in-memory cache distributed cache Hazelcast Apache Ignite Oracle Coherence 500 MB startup dependency update rate TCP/IP cloud containerized Table 10-3

---

## §10.4–10.5 · Padrão Domínio de Dados e Saga Sysops Squad: Escolhendo Cache Replicado (ADR-11) (pp. 293–298)

> **Ideia simples:** Quando Comunicação Entre Serviços é lenta/frágil demais, Replicação de Coluna é inconsistente demais e Cache Replicado falha no volume de dados, a quarta opção é o Padrão Domínio de Dados: colocar ambas as tabelas em um schema compartilhado para joins SQL diretos com chaves estrangeiras, views, triggers e zero acoplamento em runtime — trocando isolamento fino de mudanças de schema, governança de escrita e segurança granular de acesso. No encerramento da saga Sysops Squad, Addison, Sydney e Taylen rodam análise por hipótese para o Ticket Assignment, calculam a RAM exata (900 especialistas × 1,3 KB ≈ 1,2 MB em 6 instâncias máximas) e ratificam o ADR-11 escolhendo Cache Replicado.

Padrão 4 — Padrão Domínio de Dados / Data Domain (pp. 293–295, Figura 10-8, Tabela 10-4): Reaproveita o conceito de schema compartilhado do Cap. 9 para LEITURA distribuída quando os outros três padrões falham (latência/confiabilidade bloqueiam Interservice, consistência bloqueia Replicação de Coluna e alto volume bloqueia Cache Replicado). Colocar Wishlist e Product no mesmo schema permite joins SQL diretos sem agregação em código, zero dependência entre serviços, alta escala/vazão, tolerância a falhas, consistência forte e preservação de artefatos do banco (chaves estrangeiras, views, stored procedures, triggers). O próprio schema da tabela vira o contrato — eliminando DTOs entre serviços, mas removendo a camada de abstração que isolava mudanças estruturais. Três desvantagens da Tabela 10-4: (1) contexto delimitado mais amplo para gerenciar mudanças de dados, (2) governança de propriedade de dados e (3) segurança de acesso — todo serviço conectado ao schema enxerga TODAS as tabelas/colunas lá dentro.

Saga Sysops Squad: Acesso a Dados para Ticket Assignment (Quinta, 3 de março, 14:59, pp. 295–298, ADR-11): Após Logan explicar os quatro padrões, Addison, Sydney e Taylen descartam Consolidação (User Management e Ticket Assignment são domínios distintos) e Domínio de Dados (Ticket Assignment já conecta ao schema de tickets e não pode conectar a dois schemas). Restam Comunicação Entre Serviços vs. Cache Replicado.

Dimensionamento Quantitativo e Revisão por Hipótese (pp. 296–297): Taylen esclarece que Ticket Assignment só precisa de dados estáticos (habilidades do especialista, zonas de atendimento e agenda padrão — localização ao vivo vem de outro feed). Sydney mede 1,3 KB/especialista × 900 especialistas ≈ 1.200 KB (~1,2 MB), relativamente estático. Pico de instâncias: máx. 2 User Management + máx. 4 Ticket Assignment = 6 instâncias totais (~7,2 MB de RAM agregada — irrisório!). Usando a abordagem baseada em hipótese ('suponha que vamos de cache replicado; ache todos os pontos negativos'), o time identifica três trade-offs reais: (1) dependência de startup (User Management deve subir antes da primeira instância do Ticket Assignment, embora ainda seja MAIS tolerante a falhas após o startup do que RPC remoto!), (2) falta de experiência do time com o produto (mitigada por POC conduzida por Taylen) e (3) custos de licenciamento + restrições de nuvem (cruzamento de zonas de disponibilidade, firewalls — investigados por Addison). Após POC bem-sucedida e aprovação de Logan, Addison redige o ADR-11 (pp. 297–298).

### Princípio: Elimine Padrões Sistematicamente por Números, Fronteiras de Domínio e Evidência de POC
- **Regra:** Escolha entre os quatro padrões de acesso distribuído medindo volume exato de dados, pico de instâncias, taxa de atualização, restrições de conexão a schemas e exposição de segurança — validando a hipótese vencedora com POC antes de gravar o ADR.
- **Por que vale:** Números concretos (como 900 × 1,3 KB = 1,2 MB × 6 instâncias) dissolvem debates abstratos, enquanto POCs reduzem o risco de infraestrutura desconhecida antes da produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Detalha benefícios do Padrão Domínio de Dados (joins SQL, integridade de FKs, views, stored procedures, triggers; schema vira contrato) e três desvantagens (contexto delimitado amplo, governança de propriedade, segurança de acesso, pp. 293–295, Fig. 10-8, Tabela 10-4).
- Apresenta os números exatos da Sysops Squad (900 especialistas × 1,3 KB ≈ 1.200 KB; máx. 2 User Management + máx. 4 Ticket Assignment), diálogo de trade-off por hipótese, checagem de POC/licenciamento/firewalls/AZ e ADR-11 completo (pp. 295–298, PDF pp. 313–316).

**Inferência:**
- Muitos times descartam Domínio de Dados automaticamente como 'antipadrão', mas o Capítulo 10 o legitima explicitamente quando grandes volumes, consistência forte e integridade de FKs/procedures derrotam os outros três padrões — desde que os trade-offs de segurança e mudança sejam aceitos.

*O bloco ADR-11 reproduz fielmente Contexto, Decisão e Consequências de SAHP pp. 297–298 junto ao seletor dos quatro padrões do Capítulo 10.*

### Exemplo Prático (Criado): ADR-11 Completo Não Comprimido (Sysops Squad) e Seletor dos 4 Padrões
- **Cenário:** Dar ao Ticket Assignment leitura rápida e tolerante a falhas na tabela expert_profile do User Management sem violar fronteiras de schema.
- **Implementação:** Dimensione a projeção estática (900 especialistas × 1,3 KB ≈ 1.200 KB em máx. 2 + 4 = 6 instâncias), rode uma POC de tecnologia/firewalls/AZ e ratifique o ADR-11.

```text
=== ADR-11: Use of In-Memory Replicated Caching for Expert Profile Data (pp. 297–298) ===
Context:      Ticket Assignment Service needs continuous access to expert_profile, owned
              by User Management Service in a separate bounded context. Options:
              interservice communication, in-memory replicated caching, or data domain.
Decision:     Use replicated caching between User Management (sole owner for writes) and
              Ticket Assignment (read-only replica of skills, location zones, schedule;
              900 experts × 1.3 KB ≈ 1,200 KB; max 2 + 4 = 6 instances).
              Common data domain is rejected because Ticket Assignment already connects
              to the shared ticket data domain schema and both are separate domains.
              Replicated caching resolves interservice performance & fault-tolerance issues.
Consequences: (1) At least one instance of User Management Service must be running when
                  starting the first instance of Ticket Assignment Service;
              (2) Licensing costs for the caching product are required.

=== Chapter 10 Quick Distributed Data Access Selector ===
  Low read freq / huge data / latency OK      -> Interservice Communication (Table 10-1)
  Reporting / aggregation / huge data + HA    -> Column Schema Replication (Table 10-2)
  High read freq / static / <500 MB / HA      -> Replicated Caching (Table 10-3)
  High data volume + strict consistency + FKs -> Data Domain / Shared Schema (Table 10-4)
```

- **Resultado:** Resolve o gargalo de leitura do Ticket Assignment sem regredir a schemas compartilhados entre domínios nem chamadas RPC remotas frágeis.

### Como Aplicar
1. Liste as colunas exatas necessárias ao serviço leitor (exclua feeds voláteis de outras fontes) e calcule tamanho do payload × pico de instâncias.
2. Elimine opções desqualificadas por restrições duras (ex.: regra de um schema por serviço descarta Data Domain entre domínios separados; >500 MB ou alta volatilidade descarta Cache Replicado).
3. Conduza uma sessão de trade-offs baseada em hipótese com o time para expor riscos operacionais (ordem de startup, lacunas de conhecimento, licenças, firewalls de AZ).
4. Execute uma POC com prazo fechado para validar tecnologias novas e registre os trade-offs finais em um ADR.
- **Onde usar:** Escolha de padrões de leitura entre serviços após concluir a atribuição de propriedade de escrita (Capítulo 9).
- **Quando NÃO usar:** Evite Domínio de Dados quando colunas sensíveis (PII, tokens de pagamento) precisam ficar ocultas de serviços vizinhos por contratos de API, ou quando o serviço já se conecta a outro schema.
- **Verificação:** Seu ADR documenta o cálculo exato de volume de dados, avaliação de taxa de atualização e consequências operacionais (ordem de startup, licenciamento ou escopo de segurança do schema)?

### Trade-Offs e Erros Comuns
- **Cache Replicado (Tabela 10-3) vs. Domínio de Dados (Tabela 10-4)?** Cache Replicado preserva contextos delimitados rígidos, segurança granular (replica só os campos projetados) e isolamento de schema — limitado por ~500 MB de RAM, baixa volatilidade, ordem de startup e licenciamento; Domínio de Dados suporta volumes ilimitados, joins SQL e integridade de FKs/triggers sem licença — abrindo mão de isolamento de mudanças, governança de escrita e segurança granular.
- [Erro comum] Permitir que um serviço conecte a dois schemas separados simultaneamente só para evitar projetar um padrão distribuído de leitura.
- [Erro comum] Colocar tabelas com dados sensíveis/PII em um Domínio de Dados compartilhado aberto a todos os serviços do domínio.
- [Erro comum] Comprometer-se com uma nova tecnologia de cache em produção sem checar licenças, regras de firewall entre AZs e rodar uma POC.

### Links
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Completa a história da tabela expert_profile da Sysops Squad iniciada na saga de abertura e ADR-09 do Capítulo 9.
- [connects] **arch-hard-parts/ch11-managing-distributed-workflows**: Com propriedade de dados (Cap. 9) e acesso de leitura (Cap. 10) resolvidos, o Capítulo 11 avança para orquestração vs. coreografia de fluxos distribuídos.

- **Termos de busca:** data domain pattern shared schema SQL joins foreign key views triggers security Table 10-4 Sysops Squad Ticket Assignment expert_profile 900 experts 1.3 KB 1200 KB ADR-11 replicated caching POC Logan Addison Sydney Taylen

---

## Todas as 8 Figuras Inspecionadas (Redesenhos Originais)

### Figure 10-1 (p. 285, PDF 303) — Problema de Acesso Distribuído: Wishlist Precisa de item_desc
- **O que mostra:** Wishlist Service precisa retornar {item_id, item_desc}, mas sua tabela Wishlist tem só cust_id, item_id e date_added, enquanto item_desc pertence à tabela Product do Catalog Service.
- **Como ler:** Siga a seta vermelha com interrogação saindo do Wishlist Service até a coluna item_desc circulada sob a tabela Product.
- **Insight:** Depois que os dados são separados em contextos delimitados por serviço (Cap. 6 e Cap. 9), joins SQL simples somem — toda LEITURA entre contextos exige escolher um de quatro padrões explícitos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-1.svg

```text
[Wishlist: cust_id, item_id, date_added] --?--> [Catalog/Product: item_id, (item_desc), dimensions]
```

### Figure 10-2 (p. 286, PDF 304) — Padrão de Acesso por Comunicação Entre Serviços
- **O que mostra:** Wishlist faz chamada remota síncrona enviando [item_ids] ao Catalog Service e aguarda [item_descs], sofrendo latência de rede (30–300ms), segurança (20–400ms) e dados (10–50ms).
- **Como ler:** Siga a requisição âmbar [item_ids], a resposta verde-água [item_descs] e as três camadas de latência listadas abaixo.
- **Insight:** Padrão mais simples e sem limite de volume de dados, mas pode somar até ~1s de latência por chamada e cria acoplamento semântico + estático (se Catalog cair, Wishlist cai junto).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-2.svg

```text
[Wishlist] --[item_ids]--> [Catalog] --[item_descs]--> [Wishlist]  (30-300ms net + 20-400ms sec + 10-50ms DB)
```

### Figure 10-3 (p. 287, PDF 305) — Padrão de Replicação de Coluna no Schema
- **O que mostra:** Adiciona a coluna item_desc diretamente na tabela Wishlist para leituras SQL locais, enquanto Catalog publica atualizações assíncronas de criação/edição/exclusão.
- **Como ler:** Note item_desc circulado em vermelho na lista de colunas da tabela Wishlist e a seta tracejada de sincronização assíncrona vindo do Catalog.
- **Insight:** Entrega velocidade SQL local, escala e tolerância a falhas, mas enfraquece governança de propriedade e exige sincronização assíncrona — autores recomendam cautela salvo para relatórios, agregação ou volumes imensos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-3.svg

```text
[Wishlist: cust_id, item_id, (item_desc), date_added] <--async sync-- [Catalog/Product: item_desc]
```

### Figure 10-4 (p. 289, PDF 307) — Cache Único em Memória: Dados Exclusivos por Serviço
- **O que mostra:** Serviços A, B e C mantêm cada um seu cache em memória isolado sem sincronização entre si.
- **Como ler:** Observe três grades de cache independentes fechadas dentro dos Serviços A, B e C sem setas conectando-as.
- **Insight:** Ótimo para responsividade e escalabilidade dentro de um único serviço, mas inútil para compartilhar dados entre serviços.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-4.svg

```text
[Svc A: local cache]   [Svc B: local cache]   [Svc C: local cache]  (no sharing)
```

### Figure 10-5 (p. 290, PDF 308) — Cache Distribuído: Servidor de Cache Centralizado Externo
- **O que mostra:** Serviços A, B e C fazem chamadas remotas por protocolo proprietário a um servidor externo centralizado de cache.
- **Como ler:** Siga as três setas âmbar de chamada remota convergindo para o servidor externo de cache.
- **Insight:** Escolha ruim para este padrão: apenas transfere o SPOF do serviço dono para o servidor de cache, permite que não-donos alterem dados (quebrando contextos) e adiciona latência de rede.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-5.svg

```text
{Svc A, Svc B, Svc C} --remote proprietary protocol--> [External Cache Server]
```

### Figure 10-6 (p. 290, PDF 308) — Cache Replicado: Dados em Memória Sincronizados Entre Serviços
- **O que mostra:** Cada serviço mantém uma réplica idêntica em memória; replicação assíncrona peer-to-peer nos bastidores (Hazelcast, Apache Ignite, Oracle Coherence) sincroniza todas as cópias sem servidor externo.
- **Como ler:** Siga as setas bidirecionais tracejadas por baixo conectando os Serviços A, B e C diretamente entre si.
- **Insight:** Entrega leituras locais em nanossegundos sem SPOF externo — exigindo um produto de cache que suporte explicitamente o modelo replicado peer-to-peer.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-6.svg

```text
[Svc A: cache] <==async peer sync==> [Svc B: cache] <==async peer sync==> [Svc C: cache]
```

### Figure 10-7 (p. 291, PDF 309) — Padrão de Acesso por Cache Replicado (Wishlist e Catalog)
- **O que mostra:** Catalog Service é dono e único escritor do cache em memória de descrições; Wishlist Service mantém réplica em memória somente-leitura atualizada assincronamente.
- **Como ler:** Siga a seta tracejada verde de replicação assíncrona indo do cache do Catalog para o cache somente-leitura do Wishlist.
- **Insight:** Preserva propriedade de escrita, leituras em nanossegundos, tolerância a falhas (Wishlist sobrevive a quedas do Catalog após subir) e escala independente — sujeito a 4 trade-offs rígidos (dependência de startup inicial, volume <500 MB x instâncias, baixa taxa de atualização e descoberta TCP/IP em nuvem/contêineres).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-7.svg

```text
[Wishlist: DB + read-only cache] <--async replication-- [Catalog (owner): DB + cache]
```

### Figure 10-8 (p. 294, PDF 312) — Padrão de Acesso por Domínio de Dados (Schema Compartilhado)
- **O que mostra:** Tabelas Wishlist e Product residem juntas em um único schema compartilhado acessado diretamente via SQL joins por Wishlist Service e Catalog Service.
- **Como ler:** Note as tabelas Wishlist e Product lado a lado dentro de uma única caixa âmbar de Domínio de Dados abaixo dos dois serviços.
- **Insight:** Alternativa quando latência/SPOF entre serviços, consistência de replicação de coluna e volume de memória em cache replicado falham — preservando SQL joins, FKs, views/triggers e zero dependência entre serviços ao custo de contexto delimitado mais amplo, governança de escrita e menor segurança de acesso.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-8.svg

```text
[Wishlist Svc] & [Catalog Svc] --SQL join--> [Shared Data Domain: Wishlist + Product]
```
