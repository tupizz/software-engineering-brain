# FSA2 Capítulo 16: Estilo de Arquitetura Baseada em Espaço

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 463–520 (PDF 463–520)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch16-space-based-architecture
- **Verificação:** 10/10 (2027-01-01) · Ledger 49/49 extracted

> **Resumo direto:** Batizada em referência ao conceito de espaço de tuplas (memória compartilhada entre processadores paralelos), a Arquitetura Baseada em Espaço elimina o gargalo do banco de dados central que limita topologias web tradicionais mantendo o estado transacional em grades de dados replicadas em memória dentro de Unidades de Processamento elásticas e persistindo mudanças assincronamente via Bombas e Escritores de Dados. É o único estilo arquitetural com triplo 5★ em Responsividade, Escalabilidade e Elasticidade — ideal para picos extremos e imprevisíveis (>10.000 usuários simultâneos, como venda de ingressos de shows e leilões online) — ao custo de $$$$, Simplicidade 1★, Testabilidade 1★, consistência eventual, limites de memória e gestão probabilística de colisões de dados.

## §16.1 · Topologia de Espaço de Tuplas, Unidades de Processamento, Middleware Virtualizado e Modelos de Cache (pp. 463–488)

> **Ideia simples:** Escalar servidores web e de aplicação em uma pilha web tradicional apenas empurra o gargalo para um funil triangular limitado pelo banco de dados (Figura 16-1). A Arquitetura Baseada em Espaço remove o acesso síncrono ao banco do caminho transacional: Unidades de Processamento elásticas executam o código junto a grades de dados em memória coordenadas por Middleware Virtualizado (Grade de Mensagens, Grade de Dados, Grade de Processamento opcional e Gerenciador de Implantação), escolhendo entre cache replicado (<100 MB, rápido, sem ponto único de falha) e cache distribuído (>500 MB ou alta taxa de atualização, consistente, com ponto único de falha remoto) — evitando o modelo near-cache pela inconsistência de latência entre caches frontais.

Arquiteturas web tradicionais conduzem requisições de navegadores por servidores web, servidores de aplicação e finalmente um banco central. Sob alta carga concorrente, escalar a camada web barata transfere o gargalo para servidores de aplicação mais caros e depois para o banco de dados — gerando uma **topologia em funil triangular** (**Figura 16-1**, pp. 463–466: 7 servidores web -> 5 de aplicação -> 3 bancos). A **Arquitetura Baseada em Espaço** — batizada pelo conceito de **espaço de tuplas** (múltiplos processadores paralelos comunicando-se via memória compartilhada) — resolve concorrência extrema e imprevisível arquiteturalmente ao **remover o banco central como restrição síncrona** (p. 466). Os dados transacionais residem em memória em **Unidades de Processamento** elásticas e são persistidos assincronamente por **Bombas de Dados**.

A topologia completa (**Figura 16-2**, pp. 466–469) articula nove artefatos principais: (1) **Unidades de Processamento** (**Figura 16-3**, p. 470) contêm componentes web/back-end e uma grade de dados em memória com motor de replicação (como **Hazelcast**, **Apache Ignite** ou **Oracle Coherence**). Sistemas menores cabem em uma única classe de unidade; maiores particionam por área funcional ou em unidades finas estilo microsserviços. (2) **Middleware Virtualizado** (pp. 470–471) — montado com produtos de terceiros, pois nenhum produto único executa tudo — contém no mínimo **Grade de Mensagens**, **Grade de Dados** e **Gerenciador de Implantação**, além da **Grade de Processamento** opcional (e segurança/observabilidade).

Dentro do Middleware Virtualizado: a **Grade de Mensagens** (**Figura 16-4**, pp. 471–473; normalmente **HAProxy** ou **Nginx**) roteia requisições e gerencia estado de sessão por algoritmos de **round-robin** até **next-available**. A **Grade de Dados** (**Figura 16-5**, pp. 473–478) é o componente mais crítico: hoje roda majoritariamente dentro das unidades de processamento com mapas replicados nomeados (exemplo Java com Hazelcast: `hz.getReplicatedMap("CustomerProfile")`), replicando atualizações assincronamente entre pares em **menos de 100 ms**. Cada instância mantém uma **lista de membros** (IP, porta e UUID, marcando a si mesma com `this`): de 1 para 2 e 3 instâncias (`size:1..3, ver:1..3`), o primeiro par conectado envia o cache direto em rede para a nova instância (sem ler do banco!) e, se a instância 2 cair, as instâncias 1 e 3 a removem imediatamente (`size:2, ver:4`, pp. 476–478). A **Grade de Processamento** opcional (**Figura 16-9**, pp. 486–488) — hoje frequentemente implementada como **unidades de processamento de orquestração** dedicadas por fluxo (ex.: `Order Placement Orchestrator` coordenando Pedido, Pagamento e Estoque) — coordena requisições que cruzam múltiplas unidades. O **Gerenciador de Implantação** (p. 488; nuvem ou **Kubernetes**) sobe e desliga instâncias conforme carga e tempo de resposta.

Os autores comparam três modelos de cache (pp. 478–486, **Tabela 16-1**, **Figuras 16-6 a 16-8**): (1) **Cache Replicado** (**Figura 16-6**, p. 479) mantém cópia integral em cada unidade sincronizada ponto a ponto via **protocolo proprietário assíncrono** — altíssimo desempenho e **alta tolerância a falhas sem ponto único de falha** (a nota de rodapé 1 ressalva raros produtos com controlador externo). Limita-se quando o cache passa de **~100 MB** (estourando RAM de VMs/contêineres e travando a elasticidade) ou sob taxa de atualização altíssima. (2) **Cache Distribuído** (**Figura 16-7**, p. 481) centraliza os dados em um **Servidor de Cache** externo via **protocolo proprietário síncrono** — forte **consistência** e suporte a volumes grandes (**>500 MB**) altamente dinâmicos (como contagem de estoque), ao preço de latência de rede e **ponto único de falha** (espelhamento reduz o risco, mas pode perder dados em queda súbita do primário). **Ambos os modelos convivem** na mesma arquitetura em unidades distintas (distribuído para estoque; replicado para perfil do cliente, p. 483). (3) **Near-Cache** (**Figura 16-8**, pp. 483–486) combina um **cache de apoio completo** central com **caches frontais parciais** por unidade usando três políticas de despejo: **Mais Recentemente Usado (MRU)**, **Mais Frequentemente Usado (MFU)** ou **Substituição Aleatória** (quando não há padrão claro). Como caches frontais não sincronizam entre unidades de processamento, geram desempenho e responsividade inconsistentes — por isso os autores **desaconselham explicitamente o near-cache** na arquitetura baseada em espaço.

### Princípio: Remova o Banco do Caminho Síncrono e Alinhe o Modelo de Cache à Volatilidade dos Dados
- **Regra:** Use cache replicado em memória (<100 MB) para dados de referência ou atualização moderada exigindo máxima velocidade e tolerância a falhas, cache distribuído (>500 MB ou alta escrita) onde consistência estrita vence velocidade, e evite near-cache em arquiteturas baseadas em espaço.
- **Por que vale:** Remover I/O síncrono de banco rompe o funil triangular de escala, enquanto escolher replicado vs. distribuído por unidade de processamento evita estouro de RAM (>100 MB) e colisões sem abrir mão de leituras locais ultrarrápidas onde é seguro.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra limites de escala web tradicionais como triângulo (7 web -> 5 app -> 3 DB, Figura 16-1, pp. 463–466) e define Arquitetura Baseada em Espaço a partir de espaço de tuplas, listando os 9 artefatos principais (Figura 16-2, pp. 466–469).
- Detalha Unidades de Processamento (Figura 16-3, p. 470; Hazelcast, Apache Ignite, Oracle Coherence), Grade de Mensagens (Figura 16-4, pp. 471–473; round-robin/next-available, HAProxy/Nginx), Grade de Dados (Figura 16-5, pp. 473–478; sync assíncrono <100 ms, código Java Hazelcast `getReplicatedMap("CustomerProfile")` e logs de lista de membros `size:1..3->2`), Grade de Processamento (Figura 16-9, pp. 486–488; unidades orquestradoras finas como `Order Placement Orchestrator`) e Gerenciador de Implantação (p. 488; nuvem/Kubernetes).
- Compara Cache Replicado (Figura 16-6, p. 479, nota de rodapé 1), Cache Distribuído (Figura 16-7, p. 481), Tabela 16-1 (p. 483, todos os 5 critérios) e Near-Cache (Figura 16-8, pp. 483–486; políticas MRU, MFU e Substituição Aleatória, explicitamente desaconselhado pela inconsistência de responsividade).

**Inferência:**
- Como cada dado em cache replicado consome RAM multiplicada por `N` instâncias ativas, o orçamento de memória deve calcular `tamanho_cache × pico_instâncias`, não a RAM de um único nó.
- Usar unidades orquestradoras dedicadas por fluxo em vez de uma Grade de Processamento monolítica preserva elasticidade e impede um novo gargalo central.

*O plano de cache misto para plataforma de venda de ingressos abaixo é um exemplo criado aplicando os critérios da Tabela 16-1 por unidade de processamento.*

### Exemplo Prático (Criado): Design Misto de Cache Replicado + Distribuído para Lançamento de 50.000 Ingressos
- **Cenário:** Uma plataforma de shows precisa atender 50.000 fãs simultâneos disputando 18.000 lugares exibindo mapas de setor, faixas de preço e disponibilidade em tempo real.
- **Implementação:** Aplique a Tabela 16-1 por Unidade de Processamento em vez de forçar um único modelo de cache no sistema inteiro.

```text
Processing Unit 1: VenueCatalogPU (Event metadata, venue map, pricing tiers)
  - Size: 18 MB (<100 MB) | Volatility: Static during drop | Priority: Ultra-low latency
  -> REPLICATED CACHE (Hazelcast ReplicatedMap, 0 network hops on reads, no SPOF)

Processing Unit 2: SeatInventoryPU (18,000 seat lock/sold states, 2,500 updates/s)
  - Size: 620 MB w/ hold leases (>500 MB) | Volatility: Extreme | Priority: Zero double-sell
  -> DISTRIBUTED CACHE (Dedicated clustered cache server, single source of seat state)

Processing Unit 3: TicketCheckoutOrchestratorPU (replaces central Processing Grid)
  - Coordinates SeatInventoryPU -> PaymentPU -> OrderConfirmationPU -> Async Data Pump
```

- **Resultado:** Páginas de catálogo respondem em <2 ms direto da RAM local sem ponto único de falha, enquanto reservas de assento mantêm consistência forte sem venda dupla, evitando a variância do near-cache.

### Como Aplicar
1. Confirme que o acesso síncrono ao banco realmente limita a concorrência alvo (>10.000 usuários simultâneos ou picos extremos) antes de adotar Arquitetura Baseada em Espaço.
2. Particione a lógica em Unidades de Processamento coesas e escolha a grade em memória (Hazelcast, Ignite, Coherence).
3. Aplique a Tabela 16-1 por unidade: Replicado (<100 MB, baixa escrita, máxima velocidade/tolerância) vs. Distribuído (>500 MB ou alta escrita com consistência); evite Near-Cache.
4. Use HAProxy/Nginx na Grade de Mensagens, Kubernetes/autoescala na nuvem como Gerenciador de Implantação e unidades orquestradoras dedicadas apenas para fluxos multi-unidade.
- **Onde usar:** Cargas transacionais de altíssima concorrência (>10.000 usuários simultâneos) com picos extremos e imprevisíveis onde transações relacionais síncronas falham.
- **Quando NÃO usar:** Aplicações corporativas/CRUD com carga moderada previsível, conjuntos transacionais massivos (>500 MB ativos por unidade) ou exigência de consistência ACID imediata para sistemas SQL a jusante.
- **Verificação:** Uma nova instância de Unidade de Processamento consegue entrar no cluster, hidratar seu cache a partir de um par existente sem tocar no banco de dados e atender requisições em segundos?

### Trade-Offs e Erros Comuns
- **Cache Replicado vs. Cache Distribuído (Tabela 16-1)** Cache replicado otimiza desempenho e tolerância a falhas (sem ponto único de falha) para dados pequenos (<100 MB), relativamente estáticos e baixa atualização; cache distribuído otimiza consistência para dados grandes (>500 MB), dinâmicos e alta atualização ao custo de latência remota e ponto único de falha.
- **Modelo híbrido Near-Cache vs. escolha explícita de Replicado ou Distribuído por unidade** Near-Cache promete o melhor dos dois mundos com caches frontais MRU/MFU/Aleatórios sobre um cache de apoio, mas caches frontais dessincronizados tornam a latência imprevisível entre instâncias — tornando a escolha explícita por unidade muito mais limpa.
- [Erro comum] Colocar >100 MB de dados voláteis em cache replicado em dezenas de contêineres — esgotando RAM e destruindo a elasticidade.
- [Erro comum] Usar Near-Cache na Arquitetura Baseada em Espaço, gerando tempos de resposta inconsistentes entre unidades pares.
- [Erro comum] Construir um único motor monolítico de Grade de Processamento em vez de unidades orquestradoras finas por fluxo.

### Links
- [builds-on] **event-driven-architecture/sec-15-5-preventing-data-loss-and-async-patterns**: A Arquitetura Baseada em Espaço apoia-se nas filas persistentes e no modo client-acknowledge do Capítulo 15 dentro de suas Bombas de Dados assíncronas.
- [related] **architecture-patterns/sec-20-2-orchestration-vs-choreography**: Unidades de processamento coordenam-se por coreografia entre pares ou via Grade de Processamento / unidades orquestradoras, refletindo diretamente os trade-offs de orquestração vs. coreografia do Capítulo 20.

- **Termos de busca:** space-based architecture tuple space triangle bottleneck processing unit virtualized middleware messaging grid data grid processing grid deployment manager hazelcast apache ignite oracle coherence replicated cache distributed cache near-cache MRU MFU random replacement HAProxy Nginx arquitetura baseada em espaço espaço de tuplas unidade de processamento middleware virtualizado grade de dados cache replicado distribuído

---

## §16.2 · Bombas de Dados, Escritores de Dados, Leitores de Dados, Topologias de Dados e Nuvem Híbrida (pp. 488–502)

> **Ideia simples:** Como Unidades de Processamento nunca leem nem escrevem diretamente no banco, Bombas de Dados assíncronas (filas FIFO persistentes carregando deltas com ação add/update/delete) desacoplam a velocidade em memória da persistência em disco. Escritores de Dados (por domínio ou dedicados 1-para-1) gravam atualizações no banco, Leitores de Dados recarregam dados via bomba de dados reversa em apenas três cenários raros (queda total, reimplantação total ou dados arquivados), e essa camada de abstração desbloqueia um poder exclusivo: Unidades de Processamento elásticas na Nuvem sincronizadas assincronamente com um banco On-Premises seguro.

**Bombas de Dados (Data Pumps)** (**Figura 16-10**, pp. 488–491) conectam caches em memória aos bancos de dados assincronamente, entregando consistência eventual. A unidade de processamento que recebe a requisição e atualiza o cache torna-se a **proprietária da atualização** e a publica na Bomba de Dados — normalmente implementada com **mensageria assíncrona em filas FIFO persistentes** (garantindo entrega, persistência, ordenação e desacoplamento para que uma falha no Escritor de Dados nunca paralise as unidades). A maioria dos sistemas possui várias bombas por domínio, subdomínio ou tipo de cache (`CustomerProfile`, `CustomerWishlist`). Cada bomba usa um **contrato** (JSON, XML, objeto ou mapa chave-valor) com a **ação** (`add`, `delete` ou `update`) e **apenas os novos valores alterados (delta)** (ex.: ID do cliente + novo telefone + `update`).

**Escritores de Dados (Data Writers)** (pp. 491–496) consomem as bombas e atualizam o banco — implementados como serviços, aplicações ou hubs de dados (como **Ab Initio**). Há dois modelos de granularidade: (1) **Escritor de Dados Baseado em Domínio** (**Figura 16-11**, pp. 493–494), onde quatro unidades e bombas do domínio Cliente (`Profile`, `Wish list`, `Wallet`, `Preferences`) alimentam um único `Customer data writer` com todo o SQL do cliente; e (2) **Escritores de Dados Dedicados** (**Figura 16-12**, pp. 495–496), dando a cada unidade + bomba um escritor próprio — mais componentes, porém maior **escalabilidade e agilidade** pelo alinhamento 1-para-1.

**Leitores de Dados (Data Readers)** (**Figura 16-13**, pp. 496–498) consultam o banco e devolvem dados via **bomba de dados reversa**, acionados em **apenas três situações**: (1) **todas** as instâncias de um cache nomeado caem, (2) **todas** as instâncias são reimplantadas simultaneamente, ou (3) é necessário recuperar **dados arquivados** ausentes do cache replicado. No arranque a frio, as instâncias disputam um **bloqueio (lock) no cache**: a primeira vencedora torna-se a **proprietária temporária do cache** enquanto as demais aguardam; ela publica um pedido na fila `Request`, o Leitor consulta o banco e envia os dados pela **bomba reversa** (`Response`); após carregar o cache, ela libera o lock e as demais sincronizam. Juntos, Escritores e Leitores formam uma **camada de acesso a dados** (unidades conhecem o esquema das tabelas) ou — modelo preferido aqui — uma **camada de abstração de dados** com contratos separados e lógica de transformação para absorver mudanças incrementais de esquema no banco sem quebrar as unidades (pp. 497–498).

**Topologias de Dados e Nuvem Híbrida** (pp. 498–502): Como o processamento transacional independe do banco, o arquiteto escolhe livremente entre **banco monolítico** (bom para relatórios tradicionais e sistemas a jusante, embora possa gargalar a sincronização) e **bancos baseados em domínio** (melhor vazão/consistência de sincronização e encaixe natural com **data mesh**). De forma exclusiva entre os estilos arquiteturais, a Arquitetura Baseada em Espaço viabiliza uma **topologia híbrida Nuvem + On-Premises** (**Figura 16-14**, pp. 499–502): Unidades de Processamento, Middleware Virtualizado e Bombas de Dados rodam em **Nuvem** elástica para absorver picos transacionais, enquanto Leitores, Escritores e o **Banco de Dados** permanecem em ambiente **On-Premises** seguro para governança física, relatórios e analytics — unidos assincronamente pelas bombas de dados.

### Princípio: Trate Escritores e Leitores como Camada de Abstração de Dados, Não Acoplamento Direto a Tabelas
- **Regra:** Mantenha contratos das Bombas de Dados desacoplados do esquema físico do banco (enviando ação + delta por filas FIFO persistentes) e isole transformações de esquema nos Escritores e Leitores de Dados.
- **Por que vale:** A independência de esquema permite evolução incremental do banco, escala dedicada de escritores e topologias híbridas Nuvem + On-Premises sem quebrar os caches em memória.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define Bombas de Dados como filas FIFO persistentes sempre assíncronas carregando ação (add/delete/update) + delta a partir da unidade proprietária da atualização (Figura 16-10, pp. 488–491).
- Contrasta Escritor Baseado em Domínio (Figura 16-11, pp. 493–494: Profile/Wish list/Wallet/Preferences -> 1 Customer data writer) vs. Escritores Dedicados (Figura 16-12, pp. 495–496: 1-para-1 com maior escalabilidade/agilidade; cita hubs de dados como Ab Initio).
- Lista os exatos 3 gatilhos para Leitores de Dados (queda total, reimplantação total ou leitura de dados arquivados), detalha o lock de proprietário temporário e bomba reversa (Figura 16-13, pp. 496–497) e diferencia Camada de Acesso vs. Camada de Abstração de Dados (pp. 497–498).
- Compara bancos monolíticos vs. baseados em domínio (citando data mesh, pp. 498–499) e apresenta a topologia exclusiva Híbrida Nuvem + On-Premises (Figura 16-14, pp. 499–502).

**Inferência:**
- Executar reinicializações graduais (rolling deploys, uma unidade por vez) em vez de reimplantar todas simultaneamente evita disparar tempestades caras de Leitor de Dados.
- A topologia híbrida Nuvem + On-Premises brilha em bancos ou varejistas regulados obrigados a manter o sistema de registro on-premises mas que precisam de elasticidade na nuvem em picos de venda.

*O contrato JSON delta e o exemplo de rolling deploy abaixo são exemplos criados ilustrando a mecânica das Seções 16.2.7–16.2.9.*

### Exemplo Prático (Criado): Contrato Delta na Bomba de Dados e Buffer de Transformação Durante Renomeação de Coluna
- **Cenário:** A equipe on-premises renomeia `customers.phone` para `customers.primary_mobile_e164` enquanto instâncias `ProfilePU` na nuvem processam 8.000 atualizações/minuto.
- **Implementação:** Mantenha `ProfilePU` publicando seu contrato delta estável na fila FIFO persistente e atualize apenas `ProfileDataWriter` (camada de abstração) para mapear `phone` -> `primary_mobile_e164`.

```text
// Data Pump FIFO Message (Delta-only contract, zero SQL knowledge in PU)
{
  "requestId": "req-9f31a2",
  "emittedAt": "2027-01-01T14:02:11.120Z",
  "entity": "CustomerProfile",
  "action": "UPDATE",
  "customerId": "cust-8821",
  "delta": { "phone": "+5511999990001" }
}

// ProfileDataWriter (On-Premises Abstraction Layer)
// Maps contract field `phone` -> DB column `primary_mobile_e164`
// Sends client-acknowledge ONLY after SQL COMMIT succeeds!
```

- **Resultado:** Nenhuma Unidade de Processamento na nuvem precisa ser reimplantada na mudança de esquema on-premises, deploys graduais evitam arranque a frio no Leitor de Dados e nenhuma atualização se perde.

### Como Aplicar
1. Implemente toda Bomba de Dados sobre filas FIFO persistentes com modo client-acknowledge nos Escritores de Dados.
2. Projete contratos mínimos de ação + delta (`add`/`update`/`delete` + campos alterados) em vez de despejar objetos inteiros.
3. Escolha Escritores Dedicados quando agilidade independente e vazão de escrita importam, ou Escritores por Domínio para consolidar SQL multi-tabela.
4. Use deploys graduais mantendo ao menos uma unidade aquecida, reservando Leitores de Dados para quedas totais ou consultas de histórico arquivado.
5. Avalie Nuvem Híbrida (PUs + Middleware + Bombas) + On-Premises (Leitores + Escritores + Banco) quando residência de dados convive com picos de carga.
- **Onde usar:** Qualquer implementação Baseada em Espaço que persista mudanças em memória assincronamente, especialmente arquiteturas híbridas nuvem/on-premises.
- **Quando NÃO usar:** Se relatórios ou sistemas externos precisarem enxergar cada gravação sincronamente milissegundos após o clique do usuário, bombas assíncronas não atenderão esse SLA.
- **Verificação:** Se o banco de dados ficar fora do ar por 5 minutos durante pico de carga, as Unidades de Processamento continuam atendendo normalmente enquanto as Bombas persistentes retêm todas as gravações até o retorno?

### Trade-Offs e Erros Comuns
- **Escritor de Dados Baseado em Domínio vs. Escritores Dedicados (Figs. 16-11 vs. 16-12)** Escritores por domínio reduzem proliferação de componentes e centralizam SQL multi-tabela, enquanto escritores dedicados adicionam mais unidades implantáveis para ganhar maior escalabilidade de escrita, propriedade clara e agilidade.
- **Filas persistentes + modo client-acknowledge vs. bombas não persistentes** Filas persistentes e client-acknowledge evitam perda de dados nas bombas durante quedas, mas reduzem a vazão de gravação e podem ampliar o atraso de consistência eventual (p. 503).
- [Erro comum] Acoplar Unidades de Processamento diretamente ao esquema físico de tabelas (Camada de Acesso) em vez de usar contratos de Camada de Abstração.
- [Erro comum] Reimplantar todas as instâncias simultaneamente, disparando cargas pesadas de arranque a frio nos Leitores de Dados.
- [Erro comum] Confirmar automaticamente mensagens da Bomba de Dados antes do commit SQL, causando perda silenciosa em quedas do Escritor.

### Links
- [applies] **event-driven-architecture/sec-15-5-preventing-data-loss-and-async-patterns**: A confiabilidade das Bombas de Dados aplica diretamente as proteções de fila persistente e client-acknowledge do Capítulo 15.

- **Termos de busca:** data pump persistent FIFO queue delta payload data writer domain-based dedicated Ab Initio data reader reverse data pump temporary cache owner lock data abstraction layer data access layer monolithic vs domain database data mesh hybrid cloud on-premises bomba de dados escritor de dados leitor de dados bomba reversa camada de abstração nuvem híbrida

---

## §16.3 · Riscos Comuns, Matemática Probabilística de Colisões de Dados e Governança Contínua (pp. 502–514)

> **Ideia simples:** A maioria dos riscos da Arquitetura Baseada em Espaço gira em torno de dados: leituras frequentes no banco (arquivos ou arranques a frio), atraso/perda nas bombas de dados (mitigados com filas persistentes + client-acknowledge), estouro de memória com altos volumes e colisões de dados em cache replicado ativo/ativo quando atualizações superam a latência de replicação (RL). Quantifique a viabilidade com `CollisionRate = N * (UR^2 / S) * RL` para taxas mínima/normal/pico, e governe continuamente com funções de aptidão monitorando memória do cache, tempo de sincronização por ID de requisição, profundidade de fila das bombas e frequência de leituras no banco.

A Seção 16.5 cataloga **quatro grandes riscos centrados em dados** (pp. 502–509): (1) **Leituras Frequentes no Banco** (p. 502) destroem a proposta do estilo; leituras devem ocorrer *apenas* para dados arquivados (histórico de pedidos/extratos) ou arranque a frio — se arquivos grandes ou quedas frequentes causam leituras constantes, escolha outro estilo. (2) **Sincronização e Consistência de Dados** (pp. 502–503): bombas garantem consistência eventual, mas picos criam **gargalos na bomba de dados** atrasando sistemas a jusante e gerando **risco de perda de dados** — mitigado por **filas persistentes** (disco + memória) e **modo de reconhecimento do cliente (client-acknowledge)** (mantendo a mensagem travada na fila até o Escritor confirmar o commit), ao custo de leve perda de vazão/consistência. (3) **Volumes de Dados Elevados** (p. 503): caches inchados esgotam a RAM das unidades de processamento e provocam quedas por OOM.

(4) **Colisões de Dados** (pp. 503–509): Em cache replicado **ativo/ativo**, duas unidades podem alterar a mesma chave dentro da janela de **latência de replicação (`RL`)**. O livro demonstra o problema com um **cenário de 6 passos com widgets azuis** (p. 504): (1) Instâncias A e B começam com **500 widgets azuis**; (2) A vende **10** -> atualiza cache para **490**; (3) Antes da replicação de A chegar a B, B vende **5** -> atualiza cache para **495**; (4) Replicação de A sobrescreve B para **490**; (5) Replicação de B sobrescreve A para **495**; (6) **Ambos os caches ficam errados e dessincronizados** — o estoque real deveria ser **485** nos dois!

Para estimar a viabilidade probabilisticamente, os autores apresentam a **fórmula da Taxa de Colisão** (p. 505): `CollisionRate = N * (UR^2 / S) * RL`, onde **`N`** = número de instâncias com o mesmo cache nomeado, **`UR`** = taxa de atualização (ao quadrado; 20 atualizações/s = 72.000/h no exemplo), **`S`** = tamanho do cache em **número de linhas** (o **único fator inversamente proporcional** — cache menor gera mais colisões!) e **`RL`** = latência de replicação em **milissegundos** (medir em produção; **100 ms** é um bom padrão de planejamento). Quatro tabelas de sensibilidade demonstram o impacto em 72.000 atualizações/h (**Tabelas 16-2 a 16-5**, pp. 506–509): **Base (Tabela 16-2)**: `UR=20/s, N=5, S=50.000, RL=100 ms` -> **`14,4 colisões/h (0,02%)`** (viável). **RL menor (Tabela 16-3)**: `RL=1 ms` -> **`0,1/h (0,0002%)`**. **Menos instâncias (Tabela 16-4)**: `N=2` -> **`5,8/h (0,008%)`**. **Cache menor (Tabela 16-5)**: `S=10.000` -> **`72,0/h (0,1%)`**. Como sistemas reais têm picos e não taxas uniformes ao longo de 8 horas, calcule sempre as taxas **mínima, normal e de pico**.

A Seção 16.6 define **funções de aptidão contínuas e automatizadas** para governar a arquitetura (pp. 509–514): (1) **Consumo de Memória** (**Figura 16-15**, p. 510): reporta periodicamente o consumo em MB por unidade (junto a outra função contando instâncias para o total do cluster), sinalizando caches grandes como `Catalog` e `Order placement`. (2) **Tempo de Sincronização Cache -> Banco** (**Figura 16-16**, pp. 510–512): cada unidade emite `(requestId, timestampAtualização)` e cada Escritor emite `(requestId, timestampCommitDB)`; a função correlaciona os IDs e subtrai os timestamps em nível atômico (por unidade) ou holístico (média global). (3) **Detecção de Gargalos na Bomba de Dados** (**Figura 16-17**, pp. 512–513): acompanha a profundidade da fila FIFO atomicamente ou agregada (`Order processing data-pump bottleneck analysis`), flagrando contrapressão antes de causar perda ou colisões. Funções adicionais monitoram **frequência de leituras no banco (Leitores de Dados)** e as próprias características centrais: **escalabilidade, elasticidade e responsividade** (pp. 513–514).

### Princípio: Modele a Probabilidade de Colisão no Pico Antes de Escolher Cache Replicado e Governe Memória/Sincronização Continuamente
- **Regra:** Avalie `CollisionRate = N * (UR^2 / S) * RL` na concorrência de pico (lembrando que `S` é inversamente proporcional!), migre chaves quentes sensíveis a colisão para cache distribuído e rode funções de aptidão contínuas sobre memória, latência de sincronização, profundidade das filas e leituras no banco.
- **Por que vale:** Como a taxa de colisão cresce quadraticamente com a taxa de atualização (`UR^2`) e inversamente com o número de linhas (`S`), caches pequenos e quentes degradam rápido em picos — e contrapressão invisível nas bombas corrói a consistência sem observabilidade contínua.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Detalha quatro riscos comuns: leituras frequentes no banco (arquivos/arranque a frio), gargalos e perda na sincronização (mitigados por filas persistentes + client-acknowledge), volumes elevados (OOM) e colisões em cache replicado ativo/ativo (pp. 502–504).
- Percorre o exemplo de 6 passos dos widgets azuis (500 -> A:490, B:495 -> sobrescritos para A:495, B:490 em vez de 485, p. 504), fornece `CollisionRate = N * (UR^2 / S) * RL` (p. 505), destaca que `S` é o único fator inversamente proporcional e 100 ms um padrão de planejamento para RL, apresenta as Tabelas 16-2 a 16-5 (pp. 506–509) e orienta calcular taxas mínima/normal/pico.
- Apresenta funções de aptidão contínuas para consumo de memória (Figura 16-15, p. 510), tempo de sincronização por correlação de request ID/timestamps (Figura 16-16, pp. 510–512), gargalos de fila na bomba de dados (Figura 16-17, pp. 512–513), além de leituras no banco e escalabilidade/elasticidade/responsividade (pp. 513–514).

**Inferência:**
- Como `UR` está ao quadrado, um pico de 5× na taxa de escrita eleva as colisões em **25×** — mesmo antes de o Gerenciador de Implantação subir `N` (o que multiplica ainda mais o risco)!
- Marcar cada mutação no cache com um `requestId` de correlação serve tanto à função de aptidão de sincronização (Figura 16-16) quanto à depuração distribuída.

*O script calculador de colisões normal vs. pico abaixo é um exemplo criado implementando a fórmula e as regras de sensibilidade da Seção 16.5.4.*

### Exemplo Prático (Criado): Auditoria de Colisões no Pico: Por Que um Pico 10× Exige Cache Distribuído
- **Cenário:** Um cache de estoque guarda `S = 50.000` SKUs com `RL = 100 ms`. O tráfego normal é `UR = 20/s` em `N = 5` instâncias, mas a Black Friday chega a `UR = 200/s` em `N = 20` instâncias.
- **Implementação:** Avalie a fórmula de CollisionRate nos regimes normal e de pico antes de escolher cache replicado.

```text
// CollisionRate per hour (with UR in updates/sec, RL in sec = RL_ms/1000, 3600 s/hr):
// Baseline (Table 16-2): N=5, UR=20/s, S=50,000, RL=0.1s
//   Collisions/hr = 5 * (20^2 / 50000) * 0.1 * 3600 = 14.4 / hr (0.02% of 72,000/hr) -> VIABLE
//
// Peak Flash Sale: N=20 (4x), UR=200/s (10x -> 100x squared!), S=50,000, RL=0.1s
//   Updates/hr    = 200 * 3600 = 720,000 / hr
//   Collisions/hr = 20 * (200^2 / 50000) * 0.1 * 3600 = 5,760 / hr (0.80% corrupted SKUs!)
//
// Decision: Replicated cache fails at peak -> move InventoryPU to Distributed Cache (Fig. 16-7).
```

- **Resultado:** Calcular a taxa de pico revela um salto de 400× nas colisões (14,4 -> 5.760/h), evitando corrupção silenciosa de estoque antes da Black Friday.

### Como Aplicar
1. Meça a `RL` real em produção (ou use 100 ms no planejamento) e calcule `CollisionRate` para `UR` e `N` mínimo, normal e de pico.
2. Mova qualquer cache cuja taxa de colisão no pico exceda a tolerância do negócio (ou >100 MB) para Cache Distribuído.
3. Ative filas FIFO persistentes e modo client-acknowledge em todas as Bombas de Dados.
4. Implante três funções de aptidão contínuas desde o dia um: memória por unidade + contagem de instâncias, latência de sincronização por request ID e profundidade da fila das bombas.
5. Adicione uma quarta função rastreando invocações de Leitores de Dados para flagrar erosão por arranques a frio ou leituras de arquivo.
- **Onde usar:** Planejamento de capacidade, revisão de escolha de modelo de cache e governança em produção de qualquer Arquitetura Baseada em Espaço.
- **Quando NÃO usar:** Nunca confie na taxa média de 8 horas ao validar caches replicados — estresse sempre com taxas de pico.
- **Verificação:** Seus painéis monitoram continuamente (a) MB de cache por unidade, (b) latência de sincronização por request ID (ms) e (c) profundidade da fila das Bombas de Dados com alertas automáticos?

### Trade-Offs e Erros Comuns
- **Escalar `N` unidades de processamento por elasticidade vs. aumentar a taxa de colisão no cache replicado** Adicionar instâncias escala requisições linearmente, mas `CollisionRate` cresce proporcionalmente a `N` — exigindo equilíbrio ou migração de caches quentes de escrita para Cache Distribuído ou roteamento dedicado por entidade (ex.: unidade por leilão).
- [Erro comum] Assumir que a taxa média diária representa o risco de colisão em vez de calcular taxas de pico.
- [Erro comum] Ignorar a relação inversa do tamanho do cache (`S`): encolher o cache para poupar RAM faz colisões dispararem (`S=50.000 -> 10.000` aumenta colisões 5×, de 14,4/h para 72,0/h).
- [Erro comum] Operar Bombas de Dados sem funções de aptidão de profundidade de fila ou latência de sincronização até clientes reportarem dados defasados ou perdidos.

### Links
- [applies] **measuring-and-governing-architecture-characteristics/sec-6-3-governance-and-fitness-functions**: As Figuras 16-15 a 16-17 operacionalizam as funções de aptidão contínuas do Capítulo 6 especificamente para saúde de cache em memória e pipelines assíncronos.

- **Termos de busca:** data collisions blue widgets 500 490 495 485 CollisionRate N UR S RL replication latency 100ms 1ms Table 16-2 16-3 16-4 16-5 persistent queues client-acknowledge fitness function memory consumption synchronization analysis data-pump bottleneck queue depth colisões de dados latência de replicação taxa de colisão função de aptidão profundidade de fila

---

## §16.4 · Topologias de Equipe, Avaliações do Estilo (2ª ed.) e Casos de Uso Reais (pp. 514–520)

> **Ideia simples:** A Arquitetura Baseada em Espaço é tecnicamente particionada (um domínio cruza unidades, bombas, leitores, escritores e banco) com 1 a muitos quanta definidos pelas conexões UI-unidade e chamadas síncronas entre unidades — não pelo banco, que é desacoplado assincronamente. É o ÚNICO estilo a atingir 5★ em Responsividade, Escalabilidade E Elasticidade ao mesmo tempo, pagando o preço de custo $$$$, Simplicidade 1★ e Testabilidade 1★ (cargas extremas costumam ser testadas em produção!). Reserve esse estilo especializado para >10.000 usuários simultâneos e picos imprevisíveis como venda de ingressos de shows e leilões online.

**Considerações sobre Topologia de Equipe** (pp. 514–515): Como cada domínio se distribui por múltiplos artefatos técnicos (unidades de processamento, bombas, leitores, escritores, contratos de cache, orquestradores e banco), a Arquitetura Baseada em Espaço é **tecnicamente particionada** e funciona melhor com equipes alinhadas por especialidade técnica (embora equipes multifuncionais ainda funcionem). Nas quatro Topologias de Equipe: (1) **Equipes alinhadas a fluxos (stream-aligned)** enfrentam dificuldade crescente conforme o sistema cresce, pois uma mudança de domínio pode atravessar unidades, bombas, leitores, escritores, contratos, orquestradores e banco compartilhados; (2) **Equipes capacitadoras (enabling)** encaixam-se muito bem otimizando artefatos transversais (como um par Escritor + Bomba ou Middleware Virtualizado) de forma independente; (3) **Equipes de subsistemas complicados** prosperam assumindo partes altamente complexas como Grade de Dados, Bombas de Dados ou tratamento de colisões e erros assíncronos de sincronização nos Escritores; (4) **Equipes de plataforma** geram grande alavancagem oferecendo bombas de dados, middleware virtualizado, APIs e ferramentas padronizadas como plataforma.

**Avaliações da 2ª Edição e Análise Quântica** (**Figura 16-18**, pp. 515–518): **Custo geral = `$$$$`**, **Tipo de particionamento = `Técnico`**, **Número de quanta = `1 a muitos`**, **Simplicidade = `1★`**, **Modularidade = `3★`**, **Manutenibilidade = `3★`**, **Testabilidade = `1★`**, **Implantabilidade = `3★`**, **Evolubilidade = `3★`**, **Responsividade = `5★`**, **Escalabilidade = `5★`**, **Elasticidade = `5★`** e **Tolerância a falhas = `2★`**. Por que **Testabilidade** recebe **1★**? Simular centenas de milhares de usuários simultâneos em picos extremos é complexo e caríssimo, levando a maioria dos testes de alto volume a ocorrer **em produção sob carga real extrema**, com risco operacional relevante (p. 517). Por que custo **`$$$$`**? Complexidade geral, licenciamento de produtos de cache e recursos substanciais em nuvem/on-premises. Ponto fundamental sobre **quanta** (pp. 517–518): como as unidades de processamento **não** se comunicam sincronamente com o banco, **o banco de dados NÃO entra na equação quântica**! Os quanta são delimitados pelas associações entre UIs e unidades de processamento, mais quaisquer unidades que se comuniquem **sincronamente** (entre si ou via Grade de Processamento).

**Exemplos e Casos de Uso** (pp. 518–520): Adequada para picos extremos e **mais de 10.000 usuários simultâneos**. Dois casos canônicos mostram o encaixe perfeito do triplo 5★: (1) **Venda de Ingressos para Shows Online** (pp. 518–519): carga baixa de centenas explode para dezenas de milhares no minuto da abertura e esgota em minutos; a disponibilidade de assentos exige atualização contínua sem travar um banco central, e o Gerenciador de Implantação pode até **pré-aquecer/iniciar** unidades *logo antes* do início das vendas. (2) **Sistema de Leilões Online** (ex.: eBay, pp. 519–520): surtos imprevisíveis de lances ao abrir e encerrar leilões; o Gerenciador cria e destrói unidades dinamicamente, **unidades individuais podem ser dedicadas a cada leilão** garantindo consistência dos lances, e Bombas de Dados assíncronas enviam dados para histórico, analytics e auditoria sem adicionar latência ao lance. É um **estilo arquitetural especializado** — o *único* que maximiza simultaneamente Responsividade, Escalabilidade e Elasticidade.

### Princípio: Reserve a Arquitetura Baseada em Espaço Estritamente para Cargas Especializadas de Elasticidade Extrema (>10.000 Usuários Simultâneos)
- **Regra:** Adote Arquitetura Baseada em Espaço apenas quando Responsividade, Escalabilidade e Elasticidade forem requisitos críticos simultâneos e a organização puder absorver custo $$$$, Simplicidade 1★, Testabilidade 1★ e equipes de subsistemas complicados.
- **Por que vale:** Seu triplo 5★ operacional é imbatível, mas sua complexidade, custo de licenciamento, risco de testar picos em produção e sobrecarga de particionamento técnico destroem o ROI em sistemas comuns.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Mapeia todas as 4 Topologias de Equipe (alinhadas a fluxos sofrem em escala; capacitadoras otimizam bombas/escritores compartilhados; subsistemas complicados assumem grade/bombas/colisões; plataforma provê middleware/bombas) (pp. 514–515).
- Apresenta a Figura 16-18 (p. 516) com avaliações exatas da 2ª ed. ($$$$, Técnico, 1 a muitos quanta; 5★ Responsividade/Escalabilidade/Elasticidade; 3★ Modularidade/Manutenibilidade/Implantabilidade/Evolubilidade; 2★ Tolerância a falhas; 1★ Simplicidade/Testabilidade) e explica por que o banco fica fora da equação quântica (pp. 517–518).
- Especifica o patamar >10.000 usuários simultâneos e detalha Venda de Ingressos de Shows (pré-aquecendo unidades antes da abertura) e Leilões Online (eBay; dedicando unidades por leilão + bombas assíncronas para histórico/analytics/auditoria) (pp. 518–520).

**Inferência:**
- Dedicar uma Unidade de Processamento por leilão ativo (p. 519) reduz efetivamente `N = 1` para as escritas daquele leilão, eliminando colisões de lances entre instâncias enquanto preserva escala elástica entre leilões.
- Em arquiteturas híbridas modernas, equipes frequentemente aplicam Arquitetura Baseada em Espaço apenas a um único subdomínio de pico extremo (ex.: fila de ingressos) mantendo o restante em Monólito Modular ou Baseada em Serviços.

*A auditoria de limites quânticos de plataforma de leilões abaixo é um exemplo criado ilustrando por que o banco sai da contagem de quanta na Arquitetura Baseada em Espaço.*

### Exemplo Prático (Criado): Contando Quanta Arquiteturais e Propriedade de Equipes em uma Plataforma de Leilões
- **Cenário:** Uma plataforma de leilões roda uma SPA de Lances (`BiddingPU` + `CatalogPU` chamando-se sincronamente) e um Portal de Vendedores separado (`SellerSettlementPU`), todos gravando via Bombas de Dados no mesmo PostgreSQL.
- **Implementação:** Mapeie ligações síncronas de UI/unidade (ignorando o banco desacoplado assincronamente) para identificar os quanta reais e alocar as Topologias de Equipe.

```text
Quantum Count = 2 (shared PostgreSQL is EXCLUDED because Data Pumps are async!):
  - Quantum 1: Bidder SPA <-> BiddingPU <--sync--> CatalogPU (extreme 5★ elasticity)
  - Quantum 2: Seller Portal <-> SellerSettlementPU (moderate load, strict audit)

Team Topologies Assignment:
  - Platform Team: Kubernetes Deployment Manager + Nginx Messaging Grid + FIFO Pump infra
  - Complicated-Subsystem Team: Hazelcast Data Grid + Collision/Sync Data Writers
  - Stream-Aligned Teams: Bidding features & Seller features (shielded from grid internals)
```

- **Resultado:** Picos de lances escalam o Quantum 1 independentemente do Portal de Vendedores, e equipes de fluxo entregam UX enquanto especialistas de subsistemas complicados protegem memória e sincronização.

### Como Aplicar
1. Confirme que a concorrência de pico (>10.000 usuários) e a imprevisibilidade justificam custo $$$$ e Simplicidade/Testabilidade 1★.
2. Mapeie quanta arquiteturais estritamente por ligações UI-unidade e chamadas síncronas entre unidades (excluindo bancos assíncronos).
3. Estruture equipes de Plataforma e Subsistemas Complicados para Grade de Dados, Bombas e Escritores antes de escalar equipes alinhadas a fluxos.
4. Para picos agendados (abertura de shows), pré-aqueça unidades no Gerenciador de Implantação; para picos particionáveis (leilões), roteie cada entidade quente para uma unidade dedicada.
- **Onde usar:** Venda de ingressos de shows, leilões online, reservas em flash-sales, picos de jogos/apostas em tempo real (>10.000 usuários simultâneos).
- **Quando NÃO usar:** Orçamentos enxutos, equipes sem experiência profunda em cache distribuído ou sistemas onde testabilidade e simplicidade pesam mais que elasticidade extrema.
- **Verificação:** Você comprovou por que estilos mais simples (Baseada em Serviços, Orientada a Eventos ou Microsserviços + Redis) não atendem o SLA de pico antes de pagar a taxa $$$$ de complexidade da Arquitetura Baseada em Espaço?

### Trade-Offs e Erros Comuns
- **Triplo 5★ em Responsividade/Escalabilidade/Elasticidade vs. Custo $$$$, Simplicidade 1★ e Testabilidade 1★** Nenhum outro estilo iguala a combinação de velocidade, escala e elasticidade de pico da Arquitetura Baseada em Espaço, mas simular picos extremos fora de produção é quase inviável — exigindo forte observabilidade e funções de aptidão em produção.
- [Erro comum] Escolher Arquitetura Baseada em Espaço para um sistema interno CRUD de 500 usuários por sobre-engenharia.
- [Erro comum] Forçar equipes alinhadas a fluxos a manter resolução de colisões Hazelcast, bombas FIFO e escritores de sincronização sem apoio de plataforma/subsistemas complicados.
- [Erro comum] Assumir que um banco compartilhado limita o sistema baseado em espaço a 1 quantum (ignorando que bombas assíncronas tiram o banco da equação quântica).

### Links
- [extends] **scope-of-architecture-characteristics/sec-7-1-architecture-quantum-and-coupling**: A Arquitetura Baseada em Espaço exemplifica de forma única a regra de quanta do Capítulo 7: como as Bombas tornam o acesso ao banco assíncrono, o banco sai das fronteiras estáticas do quantum.
- [leads-to] **choosing-the-appropriate-architecture-style/sec-19-2-decision-criteria**: O Capítulo 19 contrasta o perfil especializado triplo-5★ da Arquitetura Baseada em Espaço diretamente com Microsserviços e Orientada a Eventos na escolha de estilo.

- **Termos de busca:** team topologies stream-aligned enabling complicated-subsystem platform space-based ratings Figure 16-18 5 stars responsiveness scalability elasticity 1 star simplicity testability $$$$ quanta database excluded 10000 concurrent users concert ticketing pre-warm online auction eBay topologias de equipe avaliações estrelas venda de ingressos leilão online

---

## Todas as 18 Figuras Inspecionadas (Redesenhos Originais)

### Figure 16-1 (p. 466, PDF 466) — Limites de Escalabilidade em uma Topologia Tradicional Baseada na Web
- **O que mostra:** Um funil triangular da esquerda para a direita indo de um cliente HTTP para 7 servidores Web (mais fáceis/baratos de escalar), estreitando para 5 servidores de Aplicação e terminando em 3 Bancos de Dados (gargalo final mais difícil/caro).
- **Como ler:** Acompanhe o afunilamento de 7 servidores web -> 5 de aplicação -> 3 bancos; cada camada encolhe porque escalar horizontalmente fica mais difícil ao se aproximar do armazenamento transacional.
- **Insight:** Escalar camadas web e de aplicação apenas empurra a pressão concorrente para o banco; concorrência extrema exige remover o I/O síncrono de banco arquiteturalmente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-1.svg

```text
  [HTTP Client] -> 7x [Web Server] -> 5x [App Server] -> 3x (Database)  [Triangle Bottleneck]
```

### Figure 16-2 (p. 469, PDF 469) — Topologia Básica da Arquitetura Baseada em Espaço
- **O que mostra:** Três Unidades de Processamento (cada uma com Componentes, Grade de dados em memória e Motor de replicação ligados entre si) acima do Middleware Virtualizado (Grade de mensagens, Grade de dados, Grade de processamento, Gerenciador de implantação), com filas assíncronas ligando Leitor de Dados e Escritor de Dados ao Banco.
- **Como ler:** Separe a camada transacional quente (topo: Unidades + Middleware, zero chamadas ao banco) da camada assíncrona de persistência (base: Bombas/Escritor/Leitor com o Banco).
- **Insight:** Todos os nove artefatos colaboram para eliminar a contenção síncrona do banco preservando a durabilidade eventual.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-2.svg

```text
  [PU 1: Comp->Cache->Repl] <-> [PU 2: Comp->Cache->Repl] <-> [PU 3: Comp->Cache->Repl]
             ^                             ^                             ^
  [Virtualized Middleware: Messaging Grid | Data Grid | Processing Grid | Deploy Mgr]
  Async: PU --(Data Pump)--> [Data Writer] --> (Database) --> [Data Reader] --(Rev Pump)--> PU
```

### Figure 16-3 (p. 470, PDF 470) — Unidade de Processamento Contendo Funcionalidade da Aplicação e Cache em Memória
- **O que mostra:** Detalhe de uma Unidade de Processamento mostrando Componentes web/back-end alimentando uma Grade de dados em memória (Cache) ligada a um Motor de replicação de dados (Hazelcast, Apache Ignite, Oracle Coherence).
- **Como ler:** Leia de cima para baixo: a lógica roda nos Componentes, lê/grava na RAM local da Grade em memória e delega a sincronização entre pares ao Motor de replicação.
- **Insight:** Colocar lógica de aplicação e dados no mesmo processo elimina latência de rede e banco em cada transação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-3.svg

```text
  +-------------------------------------+
  |           Processing Unit           |
  |  [Component]         [Component]    |
  |       |                   |         |
  |  [   In-Memory Data Grid (Cache)  ] |
  |                   |                 |
  |  [    Data Replication Engine     ] |
  +-------------------------------------+
```

### Figure 16-4 (p. 473, PDF 473) — Grade de Mensagens Gerenciando Requisições de Entrada e Estado de Sessão
- **O que mostra:** Um cliente HTTP enviando uma requisição ao Middleware Virtualizado onde a Grade de mensagens ativa (HAProxy/Nginx) a roteia para uma Unidade de Processamento disponível.
- **Como ler:** Siga o caminho de baixo para cima: cliente HTTP -> Grade de mensagens destacada -> Unidade de Processamento escolhida por round-robin ou next-available.
- **Insight:** Como a Grade de Mensagens pode enviar qualquer requisição para qualquer unidade ativa, todas devem manter exatamente os mesmos dados replicados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-4.svg

```text
  [PU 1]     [PU 2] <--+    [PU 3]
                       |
  [VM: *Messaging Grid* | Data | Processing | Deploy]
              ^
        [HTTP Client]
```

### Figure 16-5 (p. 475, PDF 475) — Grade de Dados Sincronizando Caches em Memória Entre Unidades de Processamento
- **O que mostra:** Grade de dados destacada coordenando uma atualização gravada na entrada de cache nomeado da PU 1 (quadrado vermelho), com curvas pontilhadas assíncronas propagando a atualização para PU 2 e PU 3 em menos de 100 ms.
- **Como ler:** Siga o bloco vermelho iniciando na PU 1 e replicando pelas setas pontilhadas até o mesmo espaço na PU 2 e na PU 3.
- **Insight:** A replicação assíncrona entre pares (<100 ms) mantém todas as unidades sincronizadas sem gargalo de banco central.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-5.svg

```text
  [PU 1: *RED* tile] - - (<100ms async) - -> [PU 2: *RED* tile] & [PU 3: *RED* tile]
           ^
  [VM: Messaging | *Data Grid* | Processing | Deploy] <-- [HTTP Client]
```

### Figure 16-6 (p. 479, PDF 479) — Cache Replicado Sincronizando Caches em Memória Entre Unidades de Processamento
- **O que mostra:** Três Unidades de Processamento contendo cada uma sua própria Grade em memória e Biblioteca cliente trocando atualizações ponto a ponto por um Protocolo proprietário assíncrono sem servidor central.
- **Como ler:** Note a malha pontilhada todos-para-todos sob as três unidades e a ausência completa de um servidor central.
- **Insight:** Cache replicado maximiza velocidade de leitura e tolerância a falhas (sem ponto único de falha), desde que o cache fique abaixo de ~100 MB e com taxa de escrita gerenciável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-6.svg

```text
  [PU 1: Cache + ClientLib] <..async..> [PU 2: Cache + ClientLib] <..async..> [PU 3: Cache + ClientLib]
  (Peer-to-peer asynchronous proprietary protocol — no SPOF)
```

### Figure 16-7 (p. 481, PDF 481) — Cache Distribuído Criando Alta Consistência via Servidor de Cache Externo
- **O que mostra:** Três Unidades de Processamento contendo apenas Classes e Biblioteca cliente (sem cache em memória local) fazendo chamadas síncronas por Protocolo proprietário síncrono a um único Servidor de cache central.
- **Como ler:** Contraste direto com a Figura 16-6: o cache sai das unidades para um Servidor central e as setas ficam contínuas (I/O remoto síncrono).
- **Insight:** Cache distribuído elimina atraso de replicação entre pares e suporta conjuntos dinâmicos >500 MB, trocando por latência remota e ponto único de falha.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-7.svg

```text
  [PU 1: Classes+Lib]    [PU 2: Classes+Lib]    [PU 3: Classes+Lib]
           \                      |                      /
            +---(Synchronous proprietary protocol)------+
                                  v
                     [Caching Server: In-Memory Grid]
```

### Figure 16-8 (p. 485, PDF 485) — Modelo Híbrido Near-Cache (Cache Frontal + Cache de Apoio Completo)
- **O que mostra:** Três Unidades de Processamento com caches frontais parciais desiguais (MRU/MFU/Aleatório: 2 blocos na PU 1 vs. 4 na PU 2 e PU 3) sincronizados apenas com o Cache de apoio completo central — sem sincronização entre caches frontais.
- **Como ler:** Note a ausência de setas horizontais entre as unidades e a contagem desigual de blocos entre PU 1 e PU 2/3.
- **Insight:** Como caches frontais dessincronizados guardam subconjuntos diferentes por unidade, o desempenho fica errático — por isso o near-cache não é recomendado na Arquitetura Baseada em Espaço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-8.svg

```text
  [PU 1: 2-item front cache]  [PU 2: 4-item front cache]  [PU 3: 4-item front cache]
             \                           |                           /
              +----(synced to backing, NOT peer-to-peer)------------+
                                         v
                         [Caching Server: Full Backing Cache]
```

### Figure 16-9 (p. 488, PDF 488) — Grade de Processamento Gerenciando Orquestração Entre Unidades de Processamento
- **O que mostra:** Uma requisição HTTP entrando no Middleware Virtualizado onde a Grade de processamento destacada orquestra chamadas entre duas Unidades de Processamento distintas (PU 2 e PU 3).
- **Como ler:** Compare com a Figura 16-4: em vez de rotear para uma unidade, a Grade de processamento coordena múltiplas unidades especializadas para um único fluxo de negócio.
- **Insight:** Designs modernos preferem unidades orquestradoras finas dedicadas por fluxo (ex.: Order Placement Orchestrator) em vez de uma Grade de Processamento monolítica.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-9.svg

```text
  [PU 1]     [PU 2] <--+   +--> [PU 3]
                       |   |
  [VM: Messaging | Data | *Processing Grid* | Deploy] <-- [HTTP Client]
```

### Figure 16-10 (p. 490, PDF 490) — Bombas de Dados Enviando Atualizações Assíncronas para o Banco de Dados
- **O que mostra:** Um Componente da Unidade de Processamento gravando uma atualização delta (triângulo vermelho) na Grade em memória E enviando o delta assincronamente por uma fila FIFO persistente (Bomba de Dados) até um Escritor de Dados que grava no Banco.
- **Como ler:** Acompanhe o triângulo vermelho nos dois caminhos: escrita imediata em memória na unidade e jornada assíncrona desacoplada por fila -> Escritor -> Banco.
- **Insight:** Filas FIFO persistentes desacoplam durabilidade da latência transacional para que nem uma queda do Escritor pare as Unidades de Processamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-10.svg

```text
  [PU Component] --> [In-Memory Cache (Δ)]
         |
    (Async FIFO Data Pump: Δ)
         v
   [Data Writer (Δ)] ---> (Database: Δ)
```

### Figure 16-11 (p. 494, PDF 494) — Escritor de Dados Baseado em Domínio
- **O que mostra:** Quatro Unidades de Processamento do domínio Cliente (Profile, Wish list, Wallet, Preferences) enviando deltas cada uma à sua Bomba de Dados, todas convergindo para um único Customer data writer ligado ao Banco.
- **Como ler:** Observe o afunilamento 4-para-1 de quatro bombas separadas em um único Escritor de Dados do domínio.
- **Insight:** Escritores baseados em domínio reduzem o número de componentes e centralizam o SQL relacionado, ao custo de maior acoplamento de escrita entre subdomínios.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-11.svg

```text
  [Profile PU]     --(Pump)--+
  [Wish list PU]   --(Pump)--+--> [Customer Data Writer] --> (Database)
  [Wallet PU]      --(Pump)--+
  [Preferences PU] --(Pump)--+
```

### Figure 16-12 (p. 496, PDF 496) — Escritores de Dados Dedicados para Cada Bomba de Dados
- **O que mostra:** Quatro Unidades de Processamento (Profile, Wish list, Wallet, Preferences) alinhadas 1-para-1 com quatro Bombas e quatro Escritores dedicados escrevendo independentemente no Banco.
- **Como ler:** Compare com a Figura 16-11: cada raia horizontal agora possui seu próprio pipeline dedicado Unidade -> Bomba -> Escritor.
- **Insight:** Apesar de criar mais componentes de escrita, o alinhamento 1-para-1 maximiza escalabilidade de escrita e agilidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-12.svg

```text
  [Profile PU]     --(Pump)--> [Profile Writer]     --+
  [Wish list PU]   --(Pump)--> [Wish list Writer]   --+--> (Database)
  [Wallet PU]      --(Pump)--> [Wallet Writer]      --+
  [Preferences PU] --(Pump)--> [Preferences Writer] --+
```

### Figure 16-13 (p. 497, PDF 497) — Leitores de Dados Enviando Dados às Unidades de Processamento via Bomba Reversa
- **O que mostra:** A unidade proprietária temporária (PU 1) envia uma mensagem Request ao Leitor de Dados, que consulta o Banco (triângulo vermelho) e devolve pela fila Response (bomba reversa) ao cache da PU 1, liberando o lock para a PU 2 sincronizar.
- **Como ler:** Siga o fluxo: PU 1 -> fila Request -> Leitor -> Banco -> bomba reversa Response -> cache da PU 1 -> seta curva de replicação para a PU 2.
- **Insight:** Leitores rodam apenas em quedas totais, reimplantações totais simultâneas ou buscas de dados arquivados — e o lock impede que todos os nós martelarem o banco ao mesmo tempo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-13.svg

```text
  [PU 1 (Temp Owner)] --(Request)--> [Data Reader] <-- (Database: Δ)
         ^  \--(sync after lock)--> [PU 2 (Waiting Peer)]
         +--------(Reverse Pump Response)---+
```

### Figure 16-14 (p. 502, PDF 502) — Topologia Híbrida Baseada em Nuvem e On-Premises
- **O que mostra:** Fronteira tracejada de Ambiente em Nuvem hospedando Unidades de Processamento, Middleware Virtualizado e Bombas de Dados conectadas assincronamente a um Ambiente On-Premises contendo Leitor, Escritor e o Banco físico.
- **Como ler:** Veja onde a fronteira Nuvem/On-Premises corta exatamente nas filas assíncronas das Bombas de Dados — zero chamadas síncronas de banco pela WAN!
- **Insight:** Bombas assíncronas tornam a Arquitetura Baseada em Espaço singularmente capaz de rodar transações elásticas na nuvem mantendo bancos físicos, governança e analytics seguros on-premises.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-14.svg

```text
  [ CLOUD: 3x PUs + Virtualized Middleware + Pumps ] ==(Async Sync)==> [ ON-PREM: Reader/Writer + DB ]
```

### Figure 16-15 (p. 510, PDF 510) — Função de Aptidão Contínua Monitorando o Consumo de Memória do Cache Replicado
- **O que mostra:** Gráfico de barras de Consumo de memória (MB) entre 8 Unidades de Processamento (Order placement, Payment, Inventory adjustments, Warehouse management, Notification, Order fulfillment, Order shipping, Catalog), destacando Catalog como o maior consumidor seguido de Order placement.
- **Como ler:** Compare cada barra ao limite de atenção de ~100 MB do cache replicado (combinado a outra função contando instâncias para a RAM total do cluster).
- **Insight:** Observabilidade contínua de memória flagra caches replicados crescendo (como Catalog) antes de causarem quedas por OOM e travarem a elasticidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-15.svg

```text
  MB | [OrdPlc ##] [Pay #] [Inv ##] [Whse ##] [Notif #] [Fulfill ##] [Ship #] [Catalog ####!]
```

### Figure 16-16 (p. 512, PDF 512) — Função de Aptidão Contínua Acompanhando Tempos Médios Agregados de Sincronização
- **O que mostra:** Gráfico de série temporal de Sincronização média (ms) ao longo do Tempo, calculado pareando IDs de requisição emitidos na atualização do cache e no commit do Escritor de Dados.
- **Como ler:** Observe a inclinação da tendência ao longo do tempo — médias crescentes em ms indicam degradação da consistência eventual após deploys ou mudanças de carga.
- **Insight:** Correlacionar IDs de requisição e timestamps entre atualizações da unidade e commits do escritor transforma consistência eventual de suposição em SLA mensurável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-16.svg

```text
  Avg Sync (ms) |  . . .   . . . .  o o o O o  . . o o  (Δt = DB_commit_ts - PU_update_ts)
                +-------------------------------------> Time
```

### Figure 16-17 (p. 513, PDF 513) — Função de Aptidão Contínua Detectando Gargalos na Bomba de Dados
- **O que mostra:** Gráfico temporal de Profundidade da fila ao longo do Tempo para análise de gargalo na bomba de processamento de pedidos, mostrando a fila subindo e permanecendo alta sob concorrência sustentada.
- **Como ler:** Identifique o patamar elevado sustentado na profundidade da fila — sinal de que os Escritores não acompanham o ritmo de enfileiramento das Unidades.
- **Insight:** Monitorar a profundidade da fila das bombas avisa cedo antes que contrapressão cause alto atraso de sincronização, colisões ou esgotamento da fila.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-17.svg

```text
  Queue Depth |           . o O O O O O O O O (Bottleneck backpressure!)
              | . . . o o
              +--------------------------------> Time
```

### Figure 16-18 (p. 516, PDF 516) — Classificações das Características da Arquitetura Baseada em Espaço (2ª Edição)
- **O que mostra:** Cartão de avaliações da 2ª edição: Custo $$$$, particionamento Técnico, 1 a muitos quanta; 5★ Responsividade, Escalabilidade e Elasticidade; 3★ Modularidade, Manutenibilidade, Implantabilidade e Evolubilidade; 2★ Tolerância a falhas; 1★ Simplicidade e Testabilidade.
- **Como ler:** Compare o triplo 5★ operacional ao custo $$$$ e ao piso de 1★ em Simplicidade/Testabilidade — assinatura inequívoca de um estilo especializado.
- **Insight:** A Arquitetura Baseada em Espaço é o único estilo com 5★ simultâneos em Responsividade, Escalabilidade e Elasticidade — pagando caro em simplicidade, testabilidade e custo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-18.svg

```text
  Cost: $$$$ | Part: Technical | Quanta: 1 to many
  5★: Responsiveness, Scalability, Elasticity | 3★: Mod, Maint, Deploy, Evolv | 2★: FaultTol | 1★: Simplicity, Testability
```
