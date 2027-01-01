# FSA2 Capítulo 7: O Escopo das Características Arquiteturais

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 163–181 (PDF 163–181)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch07-scope-of-architecture-characteristics
- **Cobertura do Ledger:** 13 extracted, 2 merged, 0 skipped (15/15 accounted; pending Step 4 blind exam)

> **Resumo direto:** Frameworks antigos assumiam erroneamente um único conjunto de características arquiteturais para todo o sistema, enquanto arquiteturas distribuídas modernas exibem '-ilidades' distintas por fronteira independente. Richards e Ford introduzem o quantum arquitetural — artefato implantável de forma independente, com alta coesão funcional, baixo acoplamento estático externo e sensibilidade à comunicação síncrona — mostrando como o escopo das características orienta a escolha de estilo (monólito vs. distribuído), limites quânticos, persistência e comunicação (demonstrado ponta a ponta no kata Go Green de 3 quanta e nos trade-offs de nuvem).

## §7.1 · Quanta Arquiteturais, Granularidade, Contextos Delimitados de DDD e Quatro Tipos de Acoplamento (pp. 163–170)

> **Ideia simples:** Métricas de código ignoram dependências externas como bancos compartilhados que limitam o desempenho ou a elasticidade real do sistema. Um quantum arquitetural é a menor unidade implantável de forma independente (incluindo seu banco e dependências) que delimita um conjunto coerente de características arquiteturais — guiado por Contextos Delimitados de DDD e quatro tipos de acoplamento: semântico, de implementação, estático (fiação) e dinâmico (chamadas em execução).

Frameworks arquiteturais antigos cometiam uma falha fatal: assumir um único conjunto de características arquiteturais para todo o sistema (p. 163). Embora métricas estruturais de código (Capítulo 6) examinem pacotes, elas não enxergam dependências externas como bancos de dados que limitam diretamente características operacionais como desempenho ou elasticidade. Ao escrever *Building Evolutionary Architectures*, Richards e Ford cunharam o **quantum arquitetural** (plural **quanta**, de origem latina como *datum/data* — o quadro da p. 164 cita o *Chicago Manual of Style*, 18ª ed., 2024, p. 336). Literalmente derivada do latim com o sentido de *'quão grande'* ou *'quanto'*, no uso geral e na física a palavra designa uma **'coisa pequena e indivisível/inquebrável'** — ou, informalmente, *'a menor parte do sistema que funciona de forma independente.'*

Formalmente, um **quantum arquitetural** delimita o escopo de um conjunto de características arquiteturais e apresenta quatro propriedades (pp. 165–169): (1) **Implantação independente** — engloba *todos* os componentes necessários para rodar sozinho, incluindo seu banco de dados (logo, praticamente todo sistema legado com banco único forma um quantum de **1**, enquanto microsserviços com banco próprio criam múltiplos quanta); (2) **Alta coesão funcional** — mede o grau de unificação do código em torno de seu propósito: por exemplo, um **componente `Customer`** cujas propriedades e métodos pertencem todos à entidade Cliente apresenta alta coesão, enquanto um **componente `Utility`** com uma coleção aleatória de métodos diversos não apresenta (p. 166). Em arquiteturas distribuídas, cada serviço tende a corresponder a um fluxo com propósito ou **Contexto Delimitado de DDD** (quadro p. 167, citando Eric Evans, *Domain-Driven Design*, 2003): um contexto delimitado define uma área do domínio na qual **tudo o que se relaciona a essa parte do domínio é visível internamente, mas opaco para outros contextos delimitados**. Antes do DDD, tentar reutilizar artefatos compartilhados de forma holística em toda a empresa causava três problemas principais — **acoplamento forte**, **coordenação mais difícil** e **maior complexidade** —; por isso, em vez de uma classe `Customer` corporativa única, cada contexto mantém sua própria classe `Customer` localizada e concilia diferenças nos pontos de comunicação; (3) **Baixo acoplamento estático de implementação externa**; e (4) consciência sobre **comunicação síncrona** entre quanta.

Para dar precisão ao termo, a Seção 7.1 diferencia **quatro tipos de acoplamento** (pp. 167–170): **Acoplamento semântico** é a ligação natural do domínio do problema (pedidos ligam-se a estoque, catálogo, carrinho e clientes — nenhum padrão mágico elimina mudanças de domínio); **Acoplamento de implementação** vem das escolhas técnicas (banco único vs. particionado, monólito vs. distribuído); **Acoplamento estático** é a 'fiação' estrutural que define o escopo do quantum — *duas coisas estão acopladas se alterar uma pode quebrar a outra*. Por exemplo, se dois microsserviços — **`Catalog`** e **`Shipping`** — precisam compartilhar informações de endereço e ambos dependem de um componente de endereço compartilhado, eles fazem parte do **mesmo quantum arquitetural** (assim como vários serviços dividindo o mesmo banco relacional, p. 168); e **Acoplamento dinâmico** descreve as forças em execução quando quanta se comunicam. A seção fecha com uma regra de ouro (**Dica**, p. 170): *É permitido acoplamento mais alto em escopos mais estreitos; quanto mais amplo o escopo, mais frouxo deve ser o acoplamento* — senão renomear `State` para `StateCode` quebra chamadores distantes e torna a arquitetura frágil.

### Princípio: Meça o Escopo na Fronteira do Quantum, Não Apenas no Código-Fonte
- **Regra:** Inclua bancos de dados e infraestrutura compartilhada ao contar quanta arquiteturais, mantenha acoplamento forte apenas em escopos estreitos e coesos (contextos delimitados) e exija acoplamento estático frouxo entre escopos amplos.
- **Por que vale:** Repositórios separados que dividem o mesmo banco de dados ou biblioteca compartilhada continuam compartilhando modos de falha, limites de escala e quebras de esquema — formando um único quantum operacional apesar da aparência distribuída.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explica por que métricas estruturais em nível de código falham em refletir o escopo arquitetural (ignorando dependências externas como bancos) e introduz o quantum arquitetural a partir de Building Evolutionary Architectures (pp. 163–164).
- Inclui dois quadros: plurais latinos (quantum/quanta literalmente 'quão grande / quanto' e 'coisa pequena e inquebrável'; datum/data citando o Chicago Manual of Style 18ª ed., 2024, p. 336) e Contexto Delimitado de DDD (Eric Evans, 2003: tudo na área do domínio é visível internamente mas opaco para outros contextos, evitando os três problemas do reuso holístico pré-DDD: acoplamento forte, coordenação mais difícil e maior complexidade) (pp. 164, 167).
- Define os quatro atributos do quantum arquitetural (implantação independente incluindo banco, alta coesão funcional ilustrada pelo componente coeso `Customer` vs. um componente `Utility` de métodos diversos na p. 166, baixo acoplamento estático externo, comunicação síncrona) e distingue acoplamento semântico, de implementação, estático (citando os microsserviços `Catalog` e `Shipping` compartilhando um componente de endereço na p. 168) e dinâmico (pp. 165–169).
- Enuncia a Dica de escopo e acoplamento: acoplamento maior é aceitável em escopos estreitos; quanto maior o escopo, mais frouxo deve ser o acoplamento — ilustrando fragilidade ao renomear State para StateCode (pp. 169–170).

**Inferência:**
- Contar quanta reais em um sistema existente é um diagnóstico arquitetural rápido: se uma plataforma de 30 'microsserviços' lê e escreve em um único cluster PostgreSQL central, sua contagem real de quanta é 1 (monólito distribuído).
- Separar acoplamento semântico de acoplamento de implementação evita sobre-engenharia inútil — não se elimina uma regra de negócio real ligando total do pedido ao preço dos itens, apenas se escolhe como ela transita.

*A auditoria de contagem de quanta em e-commerce abaixo é um exemplo criado ilustrando acoplamento estático via banco compartilhado vs. quanta verdadeiros em contextos delimitados.*

### Exemplo Prático (Criado): Auditando a Contagem de Quanta: Por Que 6 'Microsserviços' com 1 Banco Igualam 1 Quantum
- **Cenário:** Uma startup implanta 6 contêineres Docker (`Catalog`, `Cart`, `Checkout`, `Shipping`, `Reviews`, `Billing`) todos conectados a uma única instância Postgres RDS e importando um JAR `common-models` compartilhado.
- **Implementação:** Mapeie pontos de acoplamento estático (banco compartilhado + biblioteca comum) para revelar os limites quânticos reais e decidir onde separar realmente compensa.

```text
Current State (Static Coupling Audit):
  - 6 services -> 1 shared RDS Postgres + 1 shared `common-models` library
  - Changing `Customer.state` -> `stateCode` or locking `orders` table impacts ALL 6 services
  - True Architecture Quantum Count = 1 (operational ceiling = single RDS)

Target After Bounded-Context Split (2 Real Quanta):
  - Quantum 1 (Storefront: Catalog + Reviews) -> Read-optimized DB (high scalability/availability)
  - Quantum 2 (Transactions: Cart + Checkout + Billing + Shipping) -> ACID Postgres (strong consistency)
  - Each quantum defines its own local Customer projection; zero shared domain JAR.
```

- **Resultado:** Picos de tráfego no catálogo deixam de esgotar conexões do banco de checkout, e a equipe de vitrine implanta de forma independente sem coordenar locks de esquema com faturamento.

### Como Aplicar
1. Desenhe cada unidade implantável junto com seus bancos, caches, bibliotecas compartilhadas e brokers.
2. Agrupe em um único quantum estático todos os serviços que compartilham o mesmo banco ou artefato de runtime fortemente acoplado.
3. Verifique a coesão funcional dentro de cada quantum contra Contextos Delimitados de DDD (evitando `Utility` genérico ou entidades globais).
4. Separe acoplamento semântico (relações inevitáveis do negócio) de acoplamento de implementação (fiação alterável).
5. Aplique contratos mais frouxos (APIs versionadas, fronteiras opacas) conforme o escopo se amplia entre quanta.
- **Onde usar:** No escopo inicial de projetos greenfield, planejamento de decomposição de monólitos e diagnóstico de sistemas 'distribuídos' que ainda exigem releases sincronizados.
- **Quando NÃO usar:** Não divida um sistema de quantum único em múltiplos quanta por modismo quando todo o domínio compartilha genuinamente o mesmo conjunto de características arquiteturais.
- **Verificação:** Você consegue implantar, escalar e evoluir o esquema de banco do Quantum A sem quebrar nem reimplantar o Quantum B?

### Trade-Offs e Erros Comuns
- **Entidade `Customer` corporativa compartilhada vs. modelos localizados por Contexto Delimitado de DDD** Uma entidade única reduz duplicação no curto prazo, mas gera acoplamento estático rígido e coordenação frágil entre equipes; contextos delimitados duplicam projeções enxutas para ganhar evolução independente, exigindo conciliação nas fronteiras.
- [Erro comum] 'Microsserviços' com banco compartilhado: pagar latência de rede distribuída continuando como um único quantum arquitetural.
- [Erro comum] Bibliotecas corporativas canônicas que transformam renomeações simples (`State` → `StateCode`) em quebras em toda a empresa.
- [Erro comum] Confundir modularidade de código com fronteiras operacionais de quantum ignorando o banco de dados.

### Links
- [extends] **arch-hard-parts/ch02**: Software Architecture: The Hard Parts constrói toda a sua análise de trade-offs distribuídos diretamente sobre o acoplamento quântico estático vs. dinâmico introduzido aqui.
- [builds-on] **modularity/sec-3-2-cohesion-coupling-connascence**: O Capítulo 3 define coesão e acoplamento no nível de código; o Capítulo 7 eleva esses conceitos a unidades operacionais de implantação incluindo bancos de dados.

- **Termos de busca:** architecture quantum quanta granularity bounded context domain driven design eric evans semantic coupling implementation coupling static coupling dynamic coupling shared database quantum of one brittle state statecode quantum arquitetural contexto delimitado acoplamento estático acoplamento dinâmico

---

## §7.2 · Comunicação Síncrona vs. Assíncrona e a Árvore de Decisão de Estilo em 4 Etapas (pp. 170–175)

> **Ideia simples:** Chamadas síncronas entre dois serviços fundem suas características operacionais — se um serviço rápido de Leilão chama sincronamente um serviço de Pagamento de 500 ms, rajadas derrubam o fluxo, enquanto uma fila assíncrona absorve picos. Combine isso com a árvore de decisão em 4 etapas: (1) 1 conjunto de características → Monólito, >1 → Distribuído; (2) Definir quanta; (3) Definir persistência; (4) Escolher comunicação síncrona vs. assíncrona.

A Seção 7.2 isola por que a **comunicação síncrona** faz parte explícita da definição de quantum arquitetural (pp. 170–171). Considere um sistema de microsserviços onde um serviço altamente escalável `Auction` chama sincronamente um serviço `Payment` quando leilões encerram — mas `Payment` processa apenas 1 pagamento a cada **500 ms**. A primeira chamada funciona, porém quando muitos leilões terminam juntos, as chamadas falham porque os dois serviços possuem características operacionais incompatíveis. Trocar a chamada síncrona por uma **fila de mensagens assíncrona** cria um buffer que absorve rajadas até o `Payment` drenar a carga (se a taxa contínua exceder permanentemente a capacidade, a fila ainda transbordará, mas rajadas ficam desacopladas). Em arquiteturas distribuídas, a comunicação síncrona é **implacável** entre partes com características distintas — e pode até **alterar ou fundir limites quânticos definidos pelo acoplamento estático** (p. 175).

As Seções 7.3 e 7.3.1 transformam o escopo das características em uma **árvore de decisão em 4 etapas** (**Figuras 7-1 a 7-4**, pp. 171–175): **Etapa 1 (Figura 7-2, p. 173):** Analise características arquiteturais e domínio — se **um único conjunto** atende o sistema inteiro, escolha uma **arquitetura monolítica** (reduzindo decisões subsequentes); se precisar de **mais de um conjunto** (ou restrições de domínio), escolha uma **arquitetura distribuída**. **Etapa 2 (Figura 7-3, p. 174, apenas distribuídas):** Defina os **limites quânticos** (granularidade aprofundada no Capítulo 18). **Etapa 3 (Figura 7-4, p. 175):** Determine a **persistência** — monólitos usam um único banco implantado em sincronia (concluindo o caminho monolítico), enquanto sistemas distribuídos usam banco único (comum em arquitetura orientada a eventos) ou dados particionados por serviço/quantum (microsserviços). **Etapa 4 (base da Figura 7-1, p. 172 e p. 175):** Defina **comunicação síncrona vs. assíncrona** entre quanta, lembrando que acoplamento estático e dinâmico interagem diretamente.

### Princípio: Deixe o Escopo das Características Guiar Monólito vs. Distribuído — e Absorva Assimetrias Operacionais de Forma Assíncrona
- **Regra:** Prefira monólito sempre que um conjunto unificado de '-ilidades' bastar; distribua apenas quando grupos conflitantes exigirem quanta separados e desacople quanta com taxas desiguais via mensageria assíncrona.
- **Por que vale:** Uma cadeia de chamadas síncronas herda o menor teto de escalabilidade, disponibilidade e latência de cada participante downstream, anulando o isolamento do quantum.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra acoplamento dinâmico síncrono com um serviço Auction chamando um serviço Payment de 500 ms em rajadas de encerramento de leilões, mostrando como uma fila assíncrona absorve rajadas (embora sobrecarga contínua ainda transborde) (pp. 170–171).
- Apresenta a árvore de decisão completa em 4 etapas (Figura 7-1, pp. 172–173) e detalha Etapa 1 Monólito vs. Distribuído (Figura 7-2, p. 173), Etapa 2 Escolher Quanta (Figura 7-3, p. 174), Etapa 3 Persistência (Figura 7-4, p. 175) e Etapa 4 Comunicação Síncrona vs. Assíncrona (p. 175).
- Alerta explicitamente que escolher comunicação síncrona entre quanta pode alterar os limites quânticos estabelecidos pelo acoplamento estático porque ambos os tipos de acoplamento interagem (p. 175).

**Inferência:**
- Se o Quantum A chama o Quantum B sincronamente em toda requisição de usuário, verifique se a queda de B derruba A — se sim, trate A+B como um único quantum efetivo de disponibilidade no planejamento de capacidade.
- Buffering assíncrono por fila exige combinação com dead-letter queues, alertas de backpressure e autoescala de consumidores para detectar sobrecarga contínua antes do transbordo.

*O cálculo de fila entre checkout de flash-sale e emissão de nota fiscal abaixo é um exemplo criado quantificando o descompasso de 500 ms do exemplo Auction/Payment do livro.*

### Exemplo Prático (Criado): Desacoplando um Checkout de Flash-Sale (200 req/s) de um Gateway Fiscal (2 req/s)
- **Cenário:** Durante uma flash-sale de 60 segundos, o Checkout aceita 200 pedidos/s (12.000 pedidos), enquanto o gateway fiscal do governo leva 500 ms/requisição (2 req/s por worker).
- **Implementação:** Aplique a Etapa 4 da árvore de decisão: troque a chamada HTTP síncrona para `Invoicing` por uma fila durável (`order.confirmed`) e entrega assíncrona da nota fiscal.

```text
Synchronous (Broken Quantum Isolation):
  Checkout (200 req/s) --HTTP sync--> Invoicing (2 req/s) => 99% timeouts/504s!
  Effective availability & scalability of Checkout collapses to Invoicing's ceiling.

Asynchronous (Preserved Quantum Boundaries):
  Checkout Quantum (200 req/s, DB1) --publish--> [Queue: order.confirmed, depth=12k]
  Invoicing Quantum (20 workers = 40 req/s, DB2) --consume--> drains 12k burst in ~5 min
  Guardrail: alert if queue age > 10 min (detects sustained overload vs. burst).
```

- **Resultado:** O Checkout conclui os 12.000 pedidos com latência p95 <120 ms enquanto o serviço fiscal drena a fila acumulada suavemente em 5 minutos sem perder nenhuma nota.

### Como Aplicar
1. Execute a Etapa 1: verifique se todo o domínio pode prosperar sob um único conjunto de características (se sim, escolha monólito).
2. Se houver conjuntos conflitantes, execute a Etapa 2: trace fronteiras quânticas agrupando serviços com perfis operacionais compatíveis.
3. Execute a Etapa 3: atribua persistência por quantum (ou banco compartilhado de forma deliberada em arquitetura orientada a eventos).
4. Execute a Etapa 4: audite toda chamada entre quanta — troque chamadas síncronas entre fronteiras de escalabilidade/disponibilidade desiguais por filas ou eventos assíncronos.
5. Dimensione buffers de fila e escala de consumidores tanto para rajadas quanto para taxa sustentada.
- **Onde usar:** Workshops iniciais de escolha de estilo arquitetural, revisões de decomposição de serviços e diagnóstico de falhas de timeout em cascata em sistemas distribuídos.
- **Quando NÃO usar:** Evite forçar mensageria assíncrona quando consistência imediata visível ao usuário for genuinamente obrigatória (ex.: confirmar reserva de assento antes da cobrança) — avalie se essas duas capacidades pertencem ao mesmo quantum.
- **Verificação:** Você percorreu explicitamente todas as quatro etapas da árvore de decisão (Estilo → Quanta → Persistência → Síncrono/Assíncrono) e confirmou que nenhuma chamada síncrona funde silenciosamente dois quanta conflitantes?

### Trade-Offs e Erros Comuns
- **RPC/HTTP síncrono entre quanta vs. buffering assíncrono via fila/eventos** Chamadas síncronas são mais simples de rastrear e retornam resposta imediata, mas acoplam disponibilidade, latência e escala entre quanta; filas assíncronas preservam a independência dos quanta em rajadas ao custo de consistência eventual, idempotência e monitoramento de transbordo.
- [Erro comum] Projetar microsserviços separados visando escalabilidade e depois encadear chamadas síncronas para um gargalo lento (recriando um único teto operacional).
- [Erro comum] Pular direto para microsserviços sem validar a Etapa 1 (se um único conjunto de características bastaria para um monólito mais simples).
- [Erro comum] Assumir que uma fila assíncrona resolve sobrecarga contínua indefinidamente sem monitorar profundidade da fila e taxa de consumo.

### Links
- [complements] **architecture-styles-foundations/sec-9-3-monolithic-vs-distributed-fallacies**: As Falácias da Computação Distribuída do Capítulo 9 quantificam as penalidades de rede e latência assumidas sempre que a Etapa 1 ramifica para quanta distribuídos.
- [related] **arch-hard-parts/ch08**: The Hard Parts expande o acoplamento dinâmico síncrono vs. assíncrono da Etapa 4 em coordenação de fluxos, sagas e padrões de reuso operacional.

- **Termos de busca:** synchronous communication asynchronous message queue auction payment 500ms burst buffer decision tree architecture style monolithic vs distributed choose quanta persistence coupling comunicação síncrona fila assíncrona árvore de decisão estilo arquitetural

---

## §7.3 · Kata: Go Green — Aplicando Escopo de Características para Projetar 3 Quanta (pp. 176–180)

> **Ideia simples:** A Go Green recicla e revende eletrônicos usados via quiosques públicos e website. Analisar suas '-ilidades' revela três grupos conflitantes — Voltado ao Cliente (escalabilidade, disponibilidade, agilidade), Avaliação de Eletrônicos (manutenibilidade, implantabilidade, testabilidade, agilidade para precificar modelos recém-lançados rápido) e Back-Office Reciclagem/Relatórios/Contabilidade (segurança, integridade de dados, auditabilidade) — mapeando diretamente para uma arquitetura limpa de 3 quanta.

Para demonstrar a delimitação por quanta na prática, a Seção 7.3.2 percorre o kata **Go Green (GG)** (**Figura 7-5**, pp. 176–177): a GG recicla e revende eletrônicos usados (como celulares) por quiosques públicos e website. O cliente informa modelo e estado para obter uma **cotação**; se aceitar, deposita no quiosque ou envia pelo correio em caixa fornecida pela GG. Ao receber o aparelho, a GG faz a **avaliação**, envia o **pagamento (`$$$`)** ao cliente, estima o valor e decide entre **revender** ou **reciclar**, além de gerar **relatórios e contabilidade**.

Agrupar as características arquiteturais direcionadoras da GG produz **três grupos bem distintos** (**Figura 7-6**, p. 178): (1) **Voltado ao cliente (cotação, status)** exige *escalabilidade, disponibilidade e agilidade*; (2) **Avaliação de itens eletrônicos** exige *manutenibilidade, implantabilidade, testabilidade e agilidade* — um exemplo claro de negócio guiando arquitetura: o lucro da GG vem de revender modelos recém-lançados de maior valor, então quanto mais rápido atualizar regras de avaliação, mais aparelhos valiosos ela captura; e (3) **Reciclagem, relatórios e contabilidade** (back-office) exige *segurança, integridade de dados e auditabilidade*.

Tentar impor todas essas oito características conflitantes em um único monólito cria forte atrito (pp. 178–179): implantações ultrarrápidas na avaliação conflitam com controles rígidos de auditabilidade no back-office, e a interface pública exige escala muito diferente da contabilidade. Usar os grupos como fronteiras produz a **arquitetura de 3 quanta** da **Figura 7-7** (p. 180): **Quantum 1** une `Quote service` + `Item Status service` com o Banco 1; **Quantum 2** isola `Assessment service` com seu próprio Banco 2 para máxima implantabilidade; e **Quantum 3** agrupa `Receiving`, `Recycling`, `Accounting` e `Reporting` sobre o Banco 3 sob governança rigorosa de segurança e auditoria.

### Princípio: Agrupe '-ilidades' de Negócio Conflitantes para Descobrir Fronteiras Naturais de Quanta
- **Regra:** Mapeie cada capacidade de negócio às suas '-ilidades' direcionadoras; sempre que duas capacidades tiverem exigências operacionais ou de cadência de mudança opostas (como deploys rápidos de avaliação vs. auditoria financeira rígida), separe-as em quanta e bancos distintos.
- **Por que vale:** Separar pelo escopo das características evita ambos os extremos — um monólito travado por forças opostas e microsserviços hiperfragmentados que não refletem diferenças operacionais reais.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta o kata Go Green (GG) de reciclagem/revenda de eletrônicos (quiosques + site, cotação, envio/depósito, avaliação, pagamento, revenda/reciclagem, relatórios/contabilidade) (pp. 176–177, Figura 7-5).
- Agrupa as características da GG em três conjuntos distintos (Figura 7-6, p. 178): Voltado ao cliente (Escalabilidade, Disponibilidade, Agilidade), Avaliação de eletrônicos (Manutenibilidade, Implantabilidade, Testabilidade, Agilidade — impulsionado pela captura rápida de aparelhos novos de maior valor) e Reciclagem/relatórios/contabilidade (Segurança, Integridade de dados, Auditabilidade).
- Desenha a arquitetura de 3 quanta na Figura 7-7 (p. 180): Quantum 1 (Quote + Item Status + DB1), Quantum 2 (Assessment + DB2) e Quantum 3 (Receiving + Recycling + Accounting + Reporting + DB3), observando que o escopo é um excelente primeiro passo para granularidade de serviços.

**Inferência:**
- Observe que o Quantum 3 mantém intencionalmente 4 serviços compartilhando o Banco 3 porque todos partilham as mesmas características de segurança/integridade/auditabilidade — provando que NÃO é obrigatório ter um banco por serviço quando as características coincidem!
- Entre Quantum 1 (cotação/status), Quantum 2 (avaliação) e Quantum 3 (contabilidade), eventos assíncronos (ex.: `DeviceAssessed`) mantêm os deploys rápidos da Avaliação desacoplados das auditorias rígidas do Back-Office.

*A decomposição de 3 quanta para telemedicina abaixo é um exemplo criado aplicando exatamente a técnica de agrupamento de características do kata Go Green ao setor de saúde.*

### Exemplo Prático (Criado): Aplicando o Agrupamento Quântico de Go Green a uma Plataforma de Telemedicina
- **Cenário:** Uma startup de telemedicina opera agendamento público + videochamadas, uma triagem de sintomas em evolução rápida e prontuário eletrônico (EHR) + faturamento regulado.
- **Implementação:** Agrupe capacidades por '-ilidades' conflitantes em três quanta em vez de um monólito travado ou 15 microsserviços prematuros.

```text
Quantum 1 — Patient Portal & Video (Scalability, Availability, Elasticity)
  Services: Booking, WaitingRoom, VideoSession -> Shared DB1 (read-scaled)

Quantum 2 — Clinical Triage Engine (Deployability, Testability, Maintainability)
  Services: SymptomTriage -> Dedicated DB2 (daily clinical rule updates)

Quantum 3 — EHR & Insurance Billing (Security, Data Integrity, Auditability)
  Services: MedicalRecords, Prescriptions, Claims, AuditLog -> Shared encrypted DB3

Integration: Async events (TriageCompleted, VisitClosed) preserve quantum isolation.
```

- **Resultado:** Regras de triagem clínica são implantadas duas vezes ao dia sem reauditar o quantum regulado de prontuário/faturamento, enquanto picos sazonais de acesso escalam isoladamente.

### Como Aplicar
1. Desenhe o fluxo de negócio ponta a ponta (como na Figura 7-5) identificando atores, pontos de contato e gargalos de receita.
2. Liste as 3–4 características direcionadoras ao lado de cada grande etapa (como na Figura 7-6).
3. Funda capacidades adjacentes cujas características coincidam; trace fronteiras quânticas pontilhadas onde houver conflito direto (ex.: deploy rápido vs. auditabilidade rígida).
4. Atribua um banco dedicado a cada fronteira quântica — permitindo que serviços dentro do mesmo quantum compartilhem esse banco (como o Quantum 3 da GG).
5. Use mensageria assíncrona entre quanta para evitar que assimetrias operacionais vazem pelas fronteiras.
- **Onde usar:** Katas de arquitetura, blueprints de sistemas novos e refatoração de monólitos onde regras de negócio voláteis ficam presas a trens de release lentos de conformidade.
- **Quando NÃO usar:** Evite inventar múltiplos grupos de características artificialmente quando todas as funcionalidades iniciais de um produto compartilham escala modesta e conformidade uniforme.
- **Verificação:** Você consegue declarar uma razão concreta de negócio (como a avaliação rápida de novos modelos na GG) explicando por que cada quantum não pode viver na fronteira vizinha?

### Trade-Offs e Erros Comuns
- **Quanta de granularidade média com vários serviços (como Quantum 3 da GG) vs. 1 serviço por quantum** Agrupar Receiving, Recycling, Accounting e Reporting em um único quantum com um banco elimina transações distribuídas e governança duplicada no back-office, abrindo mão de escala independente por serviço interno de que o negócio não precisa.
- [Erro comum] Dividir cegamente cada serviço da Figura 7-7 em seu próprio banco (7 bancos em vez de 3) quando 4 serviços de back-office compartilham exatamente as mesmas características.
- [Erro comum] Misturar diferenciais competitivos de mudança rápida (como regras de avaliação da GG) dentro de um monólito de back-office sob auditoria pesada.
- [Erro comum] Escolher fronteiras quânticas apenas por organograma ou lista de entidades/substantivos em vez de conflitos de características.

### Links
- [complements] **identifying-architecture-characteristics/sec-5-2-architecture-katas-silicon-sandwiches**: O Capítulo 5 usa o kata Silicon Sandwiches para extrair '-ilidades' direcionadoras; a Seção 7.3 usa o kata Go Green para agrupá-las em quanta arquiteturais concretos.
- [extends] **arch-hard-parts/ch07**: The Hard Parts formaliza exatamente os desintegradores e integradores de granularidade de serviços antecipados pela divisão em 3 quanta da Go Green.

- **Termos de busca:** go green kata recycling resale electronics kiosks assessment service quote item status receiving accounting reporting three quanta characteristic groups boundaries kata go green três quanta

---

## §7.4 · Escopo e a Nuvem: Contêineres vs. Blocos Nativos do Provedor (pp. 180–181)

> **Ideia simples:** Plataformas em nuvem encapsulam características operacionais em configurações, deslocando — nunca eliminando — os trade-offs arquiteturais. Arquitetos precisam diferenciar dois modelos de implantação: hospedar contêineres portáteis (regidos por restrições de contêineres + orquestrador como Kubernetes) versus montar sistemas com blocos do provedor como funções serverless e bancos gerenciados (regidos por SLAs, disponibilidade do fornecedor e segurança ampliada).

A Seção 7.4 (uma atualização importante da **2ª Edição** sobre nuvem, pp. 180–181) explica por que recursos em nuvem complicam o escopo das características arquiteturais: provedores encapsulam muitas capacidades operacionais (como elasticidade) diretamente em configurações. Arquitetos precisam analisar ao menos **dois cenários distintos de implantação**:

**1. Usar a Nuvem para hospedar contêineres** (p. 181): Equipes tratam a nuvem como um centro de operações alternativo executando e orquestrando contêineres. Nesse caso, as características operacionais do quantum dependem tanto dos contêineres quanto das **restrições introduzidas pela ferramenta de orquestração** (ex.: Kubernetes, latência de subida de pods, políticas de rede). **2. Usar recursos do provedor de Nuvem como componentes do sistema** (p. 181): Equipes constroem aplicações combinando blocos gerenciados do provedor — funções acionadas por eventos, filas e bancos gerenciados. Aqui, arquitetos devem inspecionar cuidadosamente as características que o provedor **anuncia (e espera-se que mantenha)** para cada bloco.

Richards e Ford encerram com perspectiva atemporal (p. 181): capacidades que hoje parecem simples configurações de nuvem (como elasticidade) foram conquistadas a duras penas pela geração anterior em servidores físicos. Essas dificuldades antigas ficaram mais fáceis, **substituídas por um novo conjunto moderno de trade-offs** — como **disponibilidade do provedor de nuvem** e **preocupações ampliadas de segurança**. Os detalhes mudam muito, mas o trabalho de analisar trade-offs permanece constante.

### Princípio: A Nuvem Encapsula Esforço Operacional — Mas Nunca Elimina a Análise de Trade-Offs
- **Regra:** Inclua explicitamente ou as restrições do orquestrador de contêineres (ex.: Kubernetes) ou os SLAs dos blocos gerenciados, vendor lock-in, disponibilidade regional e escopo de segurança IAM no perfil de características de cada quantum.
- **Por que vale:** Tratar elasticidade configurável ou serviços gerenciados na nuvem como 'gratuitos' cega as equipes para cold starts, quedas regionais do provedor, raio de impacto de IAM e complexidade do orquestrador.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Observa que recursos em nuvem encapsulam muitas características operacionais e distingue dois modelos de implantação: (1) hospedar/orquestrar contêineres (exigindo avaliar restrições de contêineres + Kubernetes) e (2) compor aplicações com blocos do provedor como funções acionadas e bancos gerenciados (dependendo das garantias anunciadas pelo provedor) (pp. 180–181).
- Destaca que capacidades conquistadas a duras penas em servidores físicos como elasticidade hoje são configurações na nuvem, trocando problemas antigos por trade-offs modernos como disponibilidade do fornecedor e preocupações acrescidas de segurança (p. 181).

**Inferência:**
- Em um sistema multi-quantum como a Go Green, o Quantum 1 (quiosques públicos em rajada) pode se beneficiar de blocos serverless gerenciados para elasticidade instantânea, enquanto o Quantum 3 (back-office regulado) pode rodar em namespaces Kubernetes com políticas rígidas de rede.
- Leia sempre o SLA real do provedor (ex.: 99,9% vs. 99,99% multi-AZ), pois a disponibilidade de um quantum nunca supera a do componente gerenciado mais fraco no seu caminho crítico síncrono.

*A matriz de decisão contêineres vs. blocos gerenciados abaixo é um exemplo criado traduzindo os dois modelos da Seção 7.4 em verificações arquiteturais concretas.*

### Exemplo Prático (Criado): Escolhendo o Modelo de Nuvem por Quantum (Kubernetes vs. Serverless Gerenciado)
- **Cenário:** Um arquiteto precisa implantar uma API pública de cotação com rajadas (picos de 10× no almoço) ao lado de um motor regulado de liquidação em lote na AWS.
- **Implementação:** Associe cada quantum ao modelo de nuvem cujas restrições embutidas alinham-se às suas características direcionadoras.

```text
Quantum A — Public Quote API (Elasticity, Availability):
  Model: Cloud-native primitives (API Gateway + Lambda + DynamoDB)
  Trade-off accepted: Provider lock-in + cold-start tuning + strict least-privilege IAM

Quantum B — Regulated Settlement Engine (Auditability, Predictable Long Runs, Portability):
  Model: Managed Containers (EKS / Kubernetes with private VPC & PodSecurity)
  Trade-off accepted: Cluster upgrade & node-scaling overhead (Kubernetes constraints)
```

- **Resultado:** Cada quantum herda exatamente a alavancagem operacional de que precisa sem impor custo de cluster Kubernetes a APIs de borda nem espremer lotes auditados longos em limites de timeout serverless.

### Como Aplicar
1. Classifique cada quantum como Hospedado em Contêineres (IaaS/CaaS/Kubernetes) ou Composto por Blocos Nativos (FaaS/PaaS).
2. Para quanta em contêineres, documente restrições do orquestrador (tempo de boot de pods, atraso do autoscaler, janelas de upgrade do cluster).
3. Para quanta em blocos gerenciados, verifique SLAs do provedor, comportamento de failover regional, cotas/throttles e raio de impacto de IAM.
4. Registre explicitamente os trade-offs de nuvem em um ADR (elasticidade ganha vs. disponibilidade do fornecedor, lock-in e superfície de segurança).
- **Onde usar:** Planejamento de migração para nuvem, escolhas de plataforma entre Kubernetes e serverless, e revisões de disponibilidade multirregião e segurança.
- **Quando NÃO usar:** Evite assumir que um único padrão uniforme de hospedagem em nuvem precisa servir a todos os quanta da empresa.
- **Verificação:** Sua especificação de quantum documenta explicitamente tanto o que o provedor garante (SLA/elasticidade) quanto o novo risco herdado (queda do provedor/IAM/limites do orquestrador)?

### Trade-Offs e Erros Comuns
- **Contêineres hospedados na nuvem (Kubernetes) vs. blocos gerenciados do provedor (serverless/PaaS)** Contêineres oferecem portabilidade e controle previsível entre nuvens ao custo de complexidade do orquestrador e elasticidade mais lenta em nós; blocos nativos entregam elasticidade instantânea e menos trabalho operacional ao custo de lock-in, dependência da disponibilidade do provedor e exposição de segurança IAM.
- [Erro comum] Assumir que 'está na nuvem' garante automaticamente alta disponibilidade sem projeto multi-AZ/multirregião contra quedas do provedor.
- [Erro comum] Ignorar restrições do orquestrador Kubernetes (atraso de inicialização, limites de recursos) ao prometer elasticidade instantânea.
- [Erro comum] Negligenciar a superfície ampliada de IAM e segurança de rede ao combinar dezenas de blocos gerenciados.

### Links
- [exemplifies] **architectural-thinking/sec-2-3-tradeoffs-and-two-laws**: A conclusão da Seção 7.4 exemplifica diretamente a Primeira Lei da Arquitetura dos Capítulos 1 e 2: a nuvem simplifica a elasticidade física antiga enquanto introduz novos trade-offs de disponibilidade do provedor e segurança.
- [applied-in] **layered-architecture/sec-10-3-data-cloud-and-risks**: Cada capítulo de estilo arquitetural da Parte II (começando pelas Considerações sobre a Cloud do Capítulo 10) aplica exatamente essa lente de escopo na nuvem.

- **Termos de busca:** cloud scoping containers kubernetes orchestration cloud provider building blocks serverless vendor availability cloud security elasticity trade-offs escopo na nuvem contêineres blocos gerenciados

---

## Todas as 7 Figuras Inspecionadas (Redesenhos Originais)

### Figure 7-1 (p. 173, PDF 173) — Árvore de Decisão Usando o Escopo das Características para Determinar o Estilo
- **O que mostra:** Uma árvore de decisão arquitetural completa em quatro etapas partindo da análise de características e domínio e ramificando em Monólito (1 conjunto → banco único) vs. Distribuído (>1 conjunto → Escolher quanta → Determinar persistência → Determinar comunicação síncrona/assíncrona entre quanta).
- **Como ler:** Siga da esquerda para a direita a partir da Análise de Entrada: o ramo superior permanece monolítico e termina após escolher um banco único; o ramo inferior avança por definição de quanta, persistência e estilo de comunicação entre quanta.
- **Insight:** O escopo das características oferece um critério objetivo e repetível entre famílias Monolíticas e Distribuídas em vez de escolhas movidas a modismo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-1.svg

```text
  [Analysis] --(1 set)--> [Monolith] ---------> [Monolith + DB] --> Done
      |
   (>1 set)
      v
  [Distributed] --> [2. Choose Quanta] --> [3. Persistence] --> [4. Async vs Sync]
```

### Figure 7-2 (p. 173, PDF 173) — Etapa 1: Escolhendo Monólito vs. Distribuído com Base nas Características Arquiteturais
- **O que mostra:** Um zoom na Etapa 1 da árvore de decisão: 'Análise de características arquiteturais e domínio' ramificando à esquerda para '1. Arquitetura monolítica' (1 conjunto) e à direita para '1. Arquitetura distribuída' (>1 conjunto e/ou restrições de domínio).
- **Como ler:** Faça a pergunta binária na bifurcação: um único conjunto uniforme de '-ilidades' atende todo o sistema? Sim vai à esquerda; não vai à direita.
- **Insight:** Escolher um monólito quando um único conjunto de características basta reduz drasticamente a complexidade das decisões seguintes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-2.svg

```text
           [ Architecture Characteristics & Domain Analysis ]
                     /                         \
         (1 set of '-ilities')          (>1 set / constraints)
                   v                             v
          [ 1. Monolithic ]             [ 1. Distributed (6 svcs) ]
```

### Figure 7-3 (p. 174, PDF 174) — Etapa 2: Escolhendo Limites Quânticos Adequados em Arquiteturas Distribuídas
- **O que mostra:** Seis blocos de serviço distribuídos agrupados em três fronteiras quânticas pontilhadas (1 bloco isolado, 3 blocos agrupados e 2 blocos agrupados) enquanto o caminho monolítico pula esta etapa.
- **Como ler:** Cada contorno pontilhado envolve serviços que compartilham características operacionais e acoplamento estático; serviços em caixas distintas podem escalar e implantar independentemente.
- **Insight:** Sistemas distribuídos raramente precisam de um quantum por serviço — agrupar serviços compatíveis em quanta coesos equilibra independência e custo distribuído.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-3.svg

```text
  Monolith |  +--- Quantum B ---+  +-- Quantum C --+
    (skip) |  | [S1]  [S2]      |  |     [S3]      |
      |    |  | +--QA-+         |  |               |
      v    |  | |[S4] |  [S5]   |  |     [S6]      |
           |  +-----------------+  +---------------+
```

### Figure 7-4 (p. 175, PDF 175) — Etapa 3: Determinando Persistência para Estilos Monolíticos e Distribuídos
- **O que mostra:** Comparação lado a lado da persistência: à esquerda, o Monólito conecta-se a um único Banco implantado em sincronia; à direita, quanta distribuídos conectam bancos por quantum (Quantum 1 com 1 DB, Quantum 2 stateless/orientado a eventos, Quantum 3 com 2 serviços compartilhando 1 DB).
- **Como ler:** Observe como o posicionamento do banco reforça ou colapsa limites quânticos: compartilhar um banco entre duas fronteiras pontilhadas funde ambas em um único quantum estático.
- **Insight:** A topologia de persistência é inseparável das fronteiras quânticas — um banco compartilhado entre serviços une seu escopo operacional.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-4.svg

```text
  [Monolith]     |  +--Q1--+   +---Q2---+   +---Q3---+
      |          |  | [S1] |   |[S2][S3]|   |[S5][S6]|
      v          |  |  |   |   |  [S4]  |   |  \  /  |
   ( DB )        |  | (DB) |   +--------+   |  (DB)  |
                 |  +------+                +--------+
```

### Figure 7-5 (p. 177, PDF 177) — Síntese dos Requisitos do Kata Go Green (GG)
- **O que mostra:** Um fluxo ponta a ponta de ator e capacidades: o Cliente pede cotação nas Interfaces públicas (quiosques/site), aceita boa oferta e envia o aparelho para Avaliação de dispositivo, que repassa a Reciclagem/contabilidade para pagar o cliente ($$$) e destinar o aparelho para Revenda ou Reciclagem.
- **Como ler:** Siga no sentido horário a partir do Cliente no topo esquerdo: ciclo de cotação em cima, envio do aparelho no meio, avaliação descendo ao back-office de reciclagem/contabilidade, pagamento retornando ao cliente e destinos finais revender/reciclar embaixo.
- **Insight:** Mapear o fluxo de negócio visualmente revela três zonas operacionais naturalmente distintas antes de escrever uma única linha de código.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-5.svg

```text
  [Customer] <==Get quote==> [Public user interfaces]
     |   ^-- $$$ Pay ----------------------+
     +---Good offer, send device---> [Device assessment]
                                           |
  [Resell]  <--------------------+         v
  [Recycle] <--------------------+-- [Recycling/accounting]
```

### Figure 7-6 (p. 178, PDF 178) — Análise de Características da Go Green: Três Grupos de Capacidades
- **O que mostra:** Três cápsulas de capacidades pareadas com suas '-ilidades' direcionadoras: Voltado ao cliente (cotação, status) → Escalabilidade, Disponibilidade, Agilidade; Avaliação de eletrônicos → Manutenibilidade, Implantabilidade, Testabilidade, Agilidade; Reciclagem, relatórios e contabilidade → Segurança, Integridade de dados, Auditabilidade.
- **Como ler:** Compare as listas à direita dos três grupos: observe que nenhuma característica se sobrepõe entre Avaliação de eletrônicos e Reciclagem/relatórios/contabilidade.
- **Insight:** Quando grupos de capacidades têm '-ilidades' disjuntas ou conflitantes, forçá-los em um único quantum penaliza todos os grupos simultaneamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-6.svg

```text
  (Customer facing): Scalability, Availability, Agility
  (Item assessment): Maintainability, Deployability, Testability, Agility
  (Recycling/acctg): Security, Data integrity, Auditability
```

### Figure 7-7 (p. 180, PDF 180) — Arquitetura Go Green de 3 Quanta Capturando Cada Fronteira de Características
- **O que mostra:** Três fronteiras quânticas pontilhadas: Quantum 1 (Quote + Item Status compartilhando DB 1), Quantum 2 (Assessment com DB 2 dedicado) e Quantum 3 (Receiving, Recycling, Accounting e Reporting compartilhando DB 3).
- **Como ler:** Observe que cada quantum pontilhado contém seus serviços e seu banco — permitindo que Cotação/Status escale elasticamente, Avaliação implante rápido e Back-Office aplique auditoria rígida.
- **Insight:** O escopo das características produz quanta no tamanho certo (aqui 3 quanta, nem 1 monólito travado nem 7 bancos desnecessários).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-7.svg

```text
  +--- Quantum 1 ---+  +-- Quantum 2 --+  +---------- Quantum 3 -----------+
  | [Quote] [Status]|  | [Assessment]  |  | [Recv] [Recyc] [Acct] [Report] |
  |     \    /      |  |       |       |  |    \     |       |     /       |
  |     (DB 1)      |  |     (DB 2)    |  |           (DB 3)               |
  +-----------------+  +---------------+  +--------------------------------+
```
