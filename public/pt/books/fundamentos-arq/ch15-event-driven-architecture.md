# FSA2 Capítulo 15: Estilo de Arquitetura Orientada a Eventos

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 362–462 (PDF 362–462)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch15-event-driven-architecture
- **Cobertura do Ledger:** 70 extracted, 0 merged, 0 skipped (70/70 accounted; pending Step 4 blind exam)

> **Resumo direto:** A Arquitetura Orientada a Eventos (EDA) é um estilo arquitetural distribuído e assíncrono completo (não apenas um padrão) composto por processadores de eventos desacoplados que disparam e reagem assincronamente a eventos — seja via Brokers coreografados pub/sub (máxima responsividade, escalabilidade e 5★ em evoluibilidade/tolerância a falhas) ou Mediadores orquestrados (Camel/Mule/Spring Integration, BPEL, BPM para controle de fluxo e recuperação). Dominar EDA exige equilibrar granularidade de payload (dados vs. chaves, acoplamento de carimbo, eventos anêmicos), granularidade de eventos (evitando Swarm of Gnats e eventos envenenados), reparo reativo de erros (Workflow Event), encaminhamento sem perda, pedido-resposta e topologias de dados sem reintroduzir acoplamento síncrono.

## §15.1 · Modelos por Pedido vs. Eventos, Topologia de Broker, Eventos Envenenados, Eventos vs. Mensagens e Eventos Derivados/Extensíveis (pp. 362–377)

> **Ideia simples:** Richards & Ford afirmam que EDA é um estilo arquitetural completo (não mero padrão) que contrasta com o modelo síncrono determinístico baseado em pedidos. Na topologia coreografada de Broker, processadores desacoplados passam o bastão de revezamento via eventos iniciadores e derivados em tópicos pub/sub — distinguindo rigorosamente Eventos (fatos transmitidos sobre algo que já ocorreu) de Mensagens (comandos/consultas ponto a ponto), evitando loops infinitos de Eventos Envenenados e disparando Eventos Derivados Extensíveis mesmo sem ouvintes atuais.

**EDA como Estilo e Modelos por Pedido vs. Eventos (Figura 15-1, pp. 362–364):** Embora muitos tratem EDA como mero padrão, os autores já construíram sistemas inteiros puramente em EDA e afirmam que é um estilo arquitetural primário (também combinável em híbridos como microsserviços orientados a eventos ou arquitetura baseada em espaço). A maioria dos sistemas segue o **Modelo Baseado em Pedidos (Figura 15-1)**: um **orquestrador de pedidos** (UI, camada de API ou hub) encaminha de forma determinística e síncrona uma requisição orientada a dados (ex.: *histórico de pedidos dos últimos 6 meses*) para **processadores de pedidos** ligados ao banco. Já o **Modelo Orientado a Eventos** reage a ocorrências (ex.: enviar um lance em leilão online após o anúncio do preço atual, disparando comparação concorrente).

**Topologia Coreografada de Broker e Entrada de Pedidos (Figuras 15-2 e 15-3, pp. 365–371):** Composta por **quatro elementos centrais** — **Evento iniciador**, **Corretor de eventos (Broker)** (geralmente federado por domínio, usando **tópicos** pub/sub, **topic exchanges AMQP** ou **streams**), **Processador de eventos** (serviço) e **Evento derivado** — a EDA coreografada funciona como uma **corrida de revezamento** (cada corredor passa o bastão e termina sua parte). Na **Figura 15-3** (*"Fazer pedido de um livro"*): `Order Placement` grava o pedido, devolve o ID e dispara `order_placed` → três processadores atuam em paralelo: (1) `Notification` envia e-mail e dispara `email_sent` (gancho extensível sem ouvinte); (2) `Inventory` ajusta estoque e dispara `inventory_updated` → `Warehouse` repõe estoque e dispara `stock_replenished` → `Inventory` atualiza o saldo **sem** disparar `inventory_adjusted` para evitar um **Evento Envenenado** (*AVISO, p. 369*: evento que entra em loop infinito entre serviços!); (3) `Payment` cobra o cartão e emite `payment_applied` ou `payment_denied` (ouvido por `Notification`) → `Order Fulfillment` separa/embala e emite `order_fulfilled` → `Notification` e `Shipping` → `Shipping` emite `order_shipped` → `Notification`.

**Eventos vs. Mensagens (§15.2.1, pp. 371–373):** Quatro diferenças nítidas separam **Eventos** de **Mensagens**: (1) *Intenção:* evento comunica **algo que já aconteceu** (`order_placed`), enquanto mensagem é um **comando ou consulta** sobre algo a fazer (`apply_payment`); (2) *Resposta:* eventos normalmente **não exigem resposta**, mensagens normalmente exigem; (3) *Distribuição:* eventos fazem **difusão um-para-muitos** (pub/sub), mensagens são **ponto a ponto** (um-para-um); (4) *Canal físico:* eventos usam **tópicos, streams ou serviços de notificação**, mensagens usam **filas ou serviços de mensageria**. O **teste de 4 frases dos autores (pp. 372–373)** cristaliza o conceito: (a) *"Voo 6557 da Adventurous Air, vire à esquerda proa 230"* = **Mensagem** (comando para 1 piloto mesmo que outros ouçam); (b) *"Em outras notícias, uma frente fria chegou à região"* = **Evento** (já ocorreu, difusão, sem resposta); (c) *"Turma, abram na página 145"* = **Mensagem** (pegadinha: transmitir comando por canal pub/sub NÃO o torna evento!); (d) *"Olá a todos! Desculpem meu atraso na reunião"* = **Evento** (já ocorreu, difusão, sem resposta).

**Eventos Derivados (§15.2.2, Figura 15-4) e Eventos Derivados Extensíveis (§15.2.3, Figura 15-5, pp. 373–377):** Um processador pode emitir múltiplos eventos derivados conforme o resultado — ex.: `payment_applied` (`creditcard_charged`) aciona em paralelo `Fraud Detection` (`fraud_detected`, `no_fraud_detected`) e `Credit Limit` (`limit_okay` podendo levar saldo restante, `limit_warning` → `Notification` e o fatal `limit_exceeded` → `Notification`, `Decline Purchase` ou marketing `Extend Credit Limit`). Como boa prática, todo processador anuncia o que fez mesmo com **zero ouvintes atuais** (**Evento Derivado Extensível**, Figura 15-5: `Notification` emite `email_sent` ignorado hoje, garantindo que um futuro `Email Analyzer` se conecte sem alterar nenhum processador existente).

### Princípio: Publique Fatos no Passado como Eventos Extensíveis, Nunca Comandos — e Proteja Todo Ciclo contra Loops Envenenados
- **Regra:** Nomeie eventos no passado descrevendo fatos concluídos (`order_placed`, `email_sent`), emita sempre eventos derivados extensíveis em tópicos pub/sub, reserve filas para comandos imperativos e audite pares bidirecionais contra eventos envenenados.
- **Por que vale:** Eventos pub/sub no passado maximizam desacoplamento semântico e evoluibilidade 5★, enquanto o corte explícito de ciclos evita tempestades infinitas de mensagens.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Afirma que EDA é estilo arquitetural (não apenas padrão) e contrasta Modelo Baseado em Pedidos (Figura 15-1, histórico de 6 meses) vs. Orientado a Eventos (lance de leilão) (pp. 362–364).
- Define os 4 elementos da topologia broker (evento iniciador, broker federado com tópicos/AMQP/streams, processador, evento derivado), analogia do revezamento, fluxo de pedidos (Figuras 15-2 e 15-3) e AVISO de Evento Envenenado (pp. 365–371).
- Lista as 4 distinções entre Eventos e Mensagens mais o teste das 4 frases (Voo 6557 = Mensagem, frente fria = Evento, página 145 = Mensagem, atraso na reunião = Evento) (pp. 371–373).
- Ilustra Eventos Derivados múltiplos (Fraud Detection + Credit Limit, Figura 15-4) e Eventos Derivados Extensíveis (`email_sent` + futuro `Email Analyzer`, Figura 15-5) (pp. 373–377).

**Inferência:**
- Incluir um `causationId` ou contador de saltos no cabeçalho dos eventos permite detectar automaticamente ciclos acidentais de Evento Envenenado antes de saturar o broker.

*O fluxo de pedidos de varejo, o aviso de Evento Envenenado e o teste das 4 frases Evento vs. Mensagem vêm diretamente das pp. 367–377.*

### Exemplo Prático (Criado): Classificação Evento vs. Mensagem e Prevenção de Evento Envenenado no Fluxo de Pedidos (pp. 368–377)
- **Cenário:** Classificando gatilhos reais em Eventos vs. Mensagens e prevenindo loop infinito entre `Inventory` e `Warehouse` mantendo ganchos extensíveis como `email_sent`.
- **Implementação:** Envie fatos no passado por tópicos pub/sub, comandos imperativos por filas, suprima reemissão recíproca ao tratar `stock_replenished` e mantenha `email_sent` publicado para futuros assinantes.

```text
Book Quiz (pp. 372-373):
  "Flight 6557, turn left heading 230"  -> MESSAGE (imperative command to 1 pilot)
  "A cold front moved into the area"    -> EVENT   (past fact, broadcast, no reply)
  "Class, turn to page 145"             -> MESSAGE (broadcasting a command != event!)
  "Hi everyone! Sorry I'm late"         -> EVENT   (past fact, broadcast, no reply)

Poison-Event Loop Guard (Fig 15-3, p. 369):
  Order Placed -> Inventory -> [inventory_updated] -> Warehouse -> [stock_replenished] -> Inventory
  STOP: Inventory updates stock locally and MUST NOT re-emit [inventory_updated]!

Extensible Hook (Fig 15-5, p. 377):
  Notification sends email -> emits [email_sent] (0 listeners today; future Email Analyzer plugs in!)
```

- **Resultado:** Zero loops descontrolados, separação limpa entre comandos e fatos e extensibilidade sem edição de código para futuros processadores analíticos.

### Como Aplicar
1. Audite cada gatilho: use tópicos pub/sub para eventos no passado e filas ponto a ponto para comandos imperativos.
2. Desenhe o grafo de eventos derivados e verifique todo ciclo (como Inventory ↔ Warehouse) para garantir término explícito contra Eventos Envenenados.
3. Emita eventos derivados extensíveis para ações concluídas (`email_sent`) mesmo quando ainda não houver ouvintes.
- **Onde usar:** Domínios reativos, paralelos e extensíveis nos quais múltiplos subsistemas reagem a transições de estado (pedidos de e-commerce, fraude/crédito, leilões).
- **Quando NÃO usar:** Leituras CRUD determinísticas que exigem certeza síncrona (ex.: consultar histórico de 6 meses — use o modelo baseado em pedidos).
- **Verificação:** Todos os tópicos nomeiam fatos no passado (zero comandos imperativos em tópicos) e todo par cíclico de processadores está protegido contra Eventos Envenenados?

### Trade-Offs e Erros Comuns
- **Emitir Eventos Derivados Extensíveis com zero ouvintes atuais vs. emitir só eventos com assinantes** Publicar eventos ainda sem ouvintes gera sobrecarga desprezível no broker e destrava evoluibilidade 5★ (novos consumidores como `Email Analyzer` plugam-se sem editar código existente); omiti-los economiza tráfego mínimo mas obriga alterar produtores no futuro.
- [Erro comum] Loop de Evento Envenenado: dois processadores disparando mutuamente eventos derivados sem fim (ex.: `Inventory` reemitindo `inventory_updated` após `stock_replenished` do `Warehouse`).
- [Erro comum] Disfarçar comandos imperativos ("abram na página 145") de eventos apenas porque são publicados em um tópico pub/sub.

### Links
- [extends] **pipeline-architecture/sec-12-3-teams-ratings-use-cases**: O Capítulo 12 direciona explicitamente fluxos não determinísticos e dinâmicos para longe do Pipeline e para a Arquitetura Orientada a Eventos do Capítulo 15.
- [builds-on] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: A EDA coreografada apoia-se no modelo distribuído assíncrono do Capítulo 9 trazendo os trade-offs de fluxos não determinísticos.

- **Termos de busca:** event-driven architecture EDA request-based model broker topology initiating event derived event extensible event poison event relay race events vs messages Flight 6557 cold front page 145 late meeting AMQP topic exchange stream pub/sub Email Analyzer

---

## §15.2 · Responsividade Assíncrona e Quanta, Difusão, Payloads Dados vs. Chaves, Eventos Anêmicos e Swarm of Gnats (pp. 377–403)

> **Ideia simples:** A mensageria assíncrona derruba a espera do usuário de 3.100 ms para 25 ms (Responsividade vs. Desempenho) e desata o Emaranhamento Quântico Dinâmico entre sistemas, enquanto a Difusão pub/sub gera desacoplamento semântico (cotações/CEP). Arquitetos equilibram dois espectros: Granularidade de Payload (Dados 500 KB rápido/acoplamento de carimbo vs. Chaves consistente/consultas ao BD, evitando Eventos Anêmicos ao enviar valores alterados + anteriores) e Granularidade de Eventos (dividindo `fraud_checked` em `fraud_detected`/`no_fraud_detected` sem cair no Swarm of Gnats).

**Responsividade Assíncrona vs. Desempenho e Emaranhamento Quântico Dinâmico (Figuras 15-6..15-8, pp. 377–383):** Em um serviço de comentários que leva **3.000 ms** (checagem de palavrões, texto abusivo como *"pensador lento"* e contexto do produto vs. discurso político), REST síncrono faz o usuário esperar **3.100 ms** (`50 + 3.000 + 50 ms`), enquanto mensageria assíncrona confirma em **25 ms** (backend continua levando `3.025 ms`). Isso distingue **Responsividade** (tempo até avisar que a ação foi aceita) de **Desempenho** (acelerar o processamento ponta a ponta via paralelismo/cache). Ressalva: notificar erros assíncronos é bem mais complexo. Além disso, chamadas síncronas entre sistemas causam **Emaranhamento Quântico Dinâmico (Figura 15-7)**: `Portfolio Management` bloqueando sobre `Trade Order` funde ambos em **1 quantum** (mesma disponibilidade, latência e escala). Trocar por fila assíncrona + canal assíncrono de confirmação (**Figura 15-8**) separa os dois em **2 quanta independentes**.

**Difusão e Desacoplamento Semântico (Figura 15-9, pp. 383–385):** Transmitir eventos (como cotações da bolsa de valores) sustenta consistência eventual e **Processamento de Eventos Complexos (CEP)**. Como o publicador emite o preço sem saber quem ouve nem o que fará, alcança **desacoplamento semântico**.

**Payloads Baseados em Dados vs. Chaves e Acoplamento de Carimbo (Figuras 15-10..15-12, Tabela 15-1, pp. 385–396):** **Payloads por Dados (Figura 15-10)** levam todos os atributos do pedido (**45 atributos, 500 KB**), evitando consultas ao BD por `Payment` e `Inventory` — excelente para desempenho, escala e acesso restrito ao BD. **Custos:** (1) múltiplos sistemas de registro arriscam sobrescritas com dados obsoletos/fora de ordem (cliente corrige 100 itens → 1 item ou endereço errado enquanto o evento antigo ainda tramita); (2) contratos rígidos (JSON Schema/GraphQL/classe) vs. flexíveis, versionamento via **tipo MIME de fornecedor** em cabeçalhos e depreciação difícil; (3) **Acoplamento de Carimbo (Figura 15-11):** `Inventory` só usa `item_id` e `quantity` (**30 bytes**), mas quebra se um campo de endereço ou `status` mudar — e a **500 pedidos/s**, enviar 500 KB consome **250.000 KB/s** vs. **15 KB/s** para 30 bytes (Falácia #3: banda NÃO é infinita e custa caro na nuvem!). **Payloads por Chaves (Figura 15-12, `{"order_id": "123"}`)** invertem o trade-off: sistema único de registro, contratos simples sem esquema, zero acoplamento de carimbo e banda mínima — mas cada consumidor consulta o BD, pressionando escala e falhando com BD restrito. A **Tabela 15-1 (p. 395)** resume os 6 critérios, decididos por evento.

**Eventos Anêmicos (Figura 15-13, pp. 396–398) e Granularidade / Swarm of Gnats (Figuras 15-14..15-17, pp. 398–403):** Enviar só `customer_id` em `profile_updated` gera um **Evento Anêmico**: Serviço 1 não sabe *o que mudou*, Serviço 2 não sabe *se precisa agir* e Serviço 3 não sabe *quais eram os valores anteriores* (ausentes na maioria dos BDs). Solução: incluir campos alterados **e valores anteriores** (meio do espectro!). Na **granularidade dos eventos**, há dois extremos: **Grosso demais (Figura 15-14)** — emitir um único `fraud_checked` obriga `Credit Card Locking`, `Customer Notify` e `Purchase Profile` a ler o payload para decidir se agem; separar em **`fraud_detected` e `no_fraud_detected` (Figura 15-15)** dá contexto fora do payload. **Fino demais = antipadrão Swarm of Gnats (Figura 15-16)** — emitir separadamente `bill-to updated`, `ship-to updated` e `phone updated` para uma edição de perfil inunda o broker e obscurece o fluxo. **Solução (Figura 15-17):** combinar alterações relacionadas em um único evento coeso (`profile_updated`) com valores antes/depois. Regra: foque no **resultado do processamento ou mudança coesa de estado**.

### Princípio: Calibre Tanto o Contexto do Payload Quanto a Granularidade dos Eventos ao Longo dos Seus Espectros
- **Regra:** Escolha payload por dados vs. chaves por evento (nunca tudo-ou-nada), inclua valores alterados + anteriores em updates contra Eventos Anêmicos, separe eventos grossos de resultado (`fraud_detected` vs. `no_fraud_detected`) e agrupe edições de campos contra Swarm of Gnats.
- **Por que vale:** Evita tanto desperdício de banda/acoplamento de carimbo em eventos inchados quanto consumidores paralisados ou tempestades no broker por eventos sub ou superfragmentados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasta REST síncrono de 3.100 ms vs. assíncrono de 25 ms no serviço de comentários (3.000 ms de validação) definindo Responsividade vs. Desempenho (Figura 15-6, pp. 377–380).
- Define Emaranhamento Quântico Dinâmico com Portfolio Management e Trade Order (Figuras 15-7 e 15-8) e Difusão / CEP / Desacoplamento Semântico com cotações de ações (Figura 15-9) (pp. 381–385).
- Contrasta Payloads por Dados (45 atributos, 500 KB, versionamento MIME, Acoplamento de Carimbo 30 B vs. 500 KB -> 250.000 KB/s vs. 15 KB/s a 500 pedidos/s) vs. Chaves (`{"order_id": "123"}`) na Tabela 15-1 e Figuras 15-10..15-12 (pp. 385–396).
- Define Eventos Anêmicos (Figura 15-13, perguntas dos Serviços 1/2/3; correção = valores novos + anteriores), `fraud_checked` grosso vs. `fraud_detected`/`no_fraud_detected` (Figuras 15-14 e 15-15) e Swarm of Gnats (`bill-to`/`ship-to`/`phone updated` vs. `profile_updated` único com antes/depois, Figuras 15-16 e 15-17) (pp. 396–403).

**Inferência:**
- Em eventos de atualização, enviar um envelope `{ customerId, changes: { campo: { before, after } } }` acerta o ponto exato entre minimalismo de chave, contenção de acoplamento de carimbo e zero ambiguidade anêmica.

*A matemática de largura de banda a 500 pedidos/s e o cenário `profile_updated` vêm das pp. 391–403; o envelope JSON abaixo é um exemplo criado aplicando a solução do livro.*

### Exemplo Prático (Criado): Envelope `profile_updated` no Meio do Espectro e Matemática de Banda (pp. 391, 397, 403)
- **Cenário:** Um cliente atualiza endereço de cobrança, entrega e telefone em um envio. Evite Evento Anêmico (só ID), Acoplamento de Carimbo (registro inteiro de 500 KB) e Swarm of Gnats (3 microeventos).
- **Implementação:** Emita um único evento coeso `profile_updated` com a chave do cliente e apenas os campos alterados com valores explícitos `before` e `after`.

```text
// Bandwidth Math from Stamp Coupling (p. 391, 500 orders/sec):
//   Data-based (500 KB full order)  -> 250,000 KB/sec (~250 MB/s!)
//   Minimal needed (30 bytes)       ->      15 KB/sec (16,666x less bandwidth!)

// Mid-Spectrum Cohesive Event avoiding Anemic Event AND Swarm of Gnats (pp. 397, 403):
{
  "eventType": "profile_updated",
  "customerId": "cust-9821",
  "changedFields": {
    "billToAddress": { "before": "10 Oak St", "after": "42 Pine Ave" },
    "shipToAddress": { "before": "10 Oak St", "after": "42 Pine Ave" },
    "phone":         { "before": "555-0100",  "after": "555-0199" }
  }
}
```

- **Resultado:** Serviço 1 vê exatamente o que mudou, Serviço 2 decide imediatamente se age, Serviço 3 obtém os valores anteriores e o broker trafega 1 evento compacto em vez de 3 mosquitos.

### Como Aplicar
1. Use canais assíncronos quando o usuário só precisar de aceite rápido (responsividade) ou para separar dois sistemas em quanta distintos.
2. Escolha payload por dados vs. chaves por evento usando a Tabela 15-1 (escala/BD restrito -> dados; mudança frequente/banda/SoR único -> chaves).
3. Audite eventos de atualização contra anemia (inclua deltas antes/depois) e revise tipos de eventos contra flags grossas ou Swarm of Gnats.
- **Onde usar:** Streams de eventos de alta vazão, cotações/CEP, processamento de pedidos e desacoplamento quântico entre sistemas.
- **Quando NÃO usar:** Evite payloads por chaves quando consumidores não têm acesso ao BD em contextos delimitados; evite payloads de 500 KB quando custo de banda ou churn de esquema dominar.
- **Verificação:** Você mediu campos não usados nos payloads (acoplamento de carimbo), garantiu contexto antes/depois em updates e eliminou Swarm of Gnats por campo?

### Trade-Offs e Erros Comuns
- **Payloads Baseados em Dados vs. Payloads Baseados em Chaves (Tabela 15-1, p. 395)** Payloads por dados vencem em desempenho, escalabilidade e acesso restrito ao BD, mas perdem em gestão de contratos, acoplamento de carimbo, largura de banda e fragilidade; payloads por chaves invertem os seis critérios — exigindo escolha por evento.
- [Erro comum] Evento Anêmico: disparar `profile_updated` só com `customer_id`, impedindo ouvintes de saber o que mudou, se devem agir ou quais eram os valores anteriores.
- [Erro comum] Swarm of Gnats: explodir uma atualização coesa de perfil em microeventos separados (`bill-to`, `ship-to`, `phone`) inundando o broker.
- [Erro comum] Acoplamento de Carimbo: enviar pedidos de 500 KB / 45 atributos para um serviço Inventory que só lê 30 bytes (`item_id`, `quantity`).

### Links
- [implements] **scope-of-architecture-characteristics/sec-7-2-architectural-quanta**: As Figuras 15-7 e 15-8 operacionalizam a definição do Capítulo 7 de acoplamento dinâmico síncrono mostrando como filas assíncronas desatam o Emaranhamento Quântico Dinâmico.
- [extends] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: O cálculo de 250.000 KB/s vs. 15 KB/s no acoplamento de carimbo ilustra diretamente a Falácia #3 do Capítulo 9 ('A largura de banda é infinita').

- **Termos de busca:** asynchronous responsiveness vs performance 3100ms 25ms Dynamic Quantum Entanglement Portfolio Management Trade Order broadcast CEP semantic decoupling data-based key-based Table 15-1 stamp coupling 500KB 30 bytes vendor MIME anemic event Swarm of Gnats fraud_checked

---

## §15.3 · Tratamento Reativo de Erros (Workflow Event), Prevenção de Perda de Dados (Event Forwarding) e Pedido-Resposta (pp. 403–419)

> **Ideia simples:** Três mecanismos operacionais tornam a EDA segura em produção: (1) o padrão reativo Workflow Event delega mensagens assíncronas defeituosas (como `8756 SHARES`) imediatamente a um Workflow Processor para reparo automático/IA ou humano sem travar a fila principal; (2) o padrão Event Forwarding fecha os 3 pontos de perda de dados usando envio síncrono + filas persistentes, modo client acknowledge e commits ACID + Last Participant Support (LPS); e (3) Pedido-Resposta pseudossíncrono usa fila de pedido + resposta, preferindo ID de Correlação (CID) com seletor em vez de filas temporárias por requisição.

**Padrão Reativo Workflow Event para Erros (§15.2.8, Figuras 15-18 e 15-19, pp. 403–409):** Tratar erros assíncronos sem travar as mensagens seguintes na fila usa **delegação, contenção e reparo** via um **delegado de fluxo (`Workflow Processor`)**. Ao encontrar erro, o consumidor delega imediatamente o payload + exceção a um canal de erro e segue para a próxima mensagem, preservando a responsividade. O `Workflow Processor` tenta reparo determinístico ou por **ML/IA** e reenvia à fila original; casos não reparáveis seguem a um **dashboard de operador humano** (que corrige e reenvia via cabeçalho `reply-to`). **Caso AAPL do livro (pp. 405–409, Figura 15-19):** Contrato `ACCOUNT,SIDE,SYMBOL,SHARES` recebe uma cesta cuja 4ª ordem é `2WE35HF6DHF,BUY,AAPL,8756 SHARES` → `TradePlacement` lança `java.lang.NumberFormatException`, delega a `Trade Placement Error` e segue processando as ordens #5 e #6; `Trade Placement Error` remove `"SHARES"` → `8756` e reenvia, e `TradePlacement` conclui com sucesso! **Ressalva de ordenação (p. 409):** mensagens reparadas executam **fora de sequência** (crítico se `SELL IBM` precisar ocorrer antes de `BUY AAPL` na mesma conta). **Solução:** reter ordens subsequentes da mesma conta de corretagem em uma fila temporária **FIFO** até a ordem corrigida concluir.

**Prevenção de Perda de Dados — Padrão Event Forwarding (§15.2.9, Figuras 15-20 e 15-21, pp. 409–413):** Canais costumam usar brokers **AMQP** (**Amazon SNS, RabbitMQ, Solace, Azure Event Hubs** — exchange + regras de vínculo encaminhando para filas por consumidor), tópicos **Jakarta Messaging (JMS)** com **assinantes duráveis** (retêm eventos enquanto o assinante está offline) ou streaming **Apache Kafka** (técnicas próprias). A **Figura 15-20** mostra **três pontos de perda de dados** entre Processador A → Broker → Processador B → BD, fechados pelo **Event Forwarding (Figura 15-21)**: (1) *Queda de A ou do broker antes da persistência* → **Envio síncrono** (espera bloqueante pelo ack em disco) + **Filas persistentes** (entrega garantida gravada em disco/BD além da memória); (2) *Queda de B após desenfileirar* (auto-ack apaga logo ao ler!) → **Modo client acknowledge** (mantém a mensagem na fila marcada com o ID do cliente, sobrevivendo à queda de B); (3) *Falha de B ao gravar no BD* → **Commit ACID no banco** + **Last Participant Support (LPS)** removendo o evento da fila persistente SOMENTE após o commit no BD confirmar.

**Processamento Pedido-Resposta / Pseudossíncrono (§15.2.10, Figuras 15-22..15-24, pp. 413–419):** Quando um processador precisa de resposta imediata (ex.: ID de confirmação), usa **Fila de Pedido** + **Fila de Resposta** (**Figura 15-22**): o produtor envia assincronamente, pode executar trabalho local e depois faz espera bloqueante na fila de resposta. Há duas técnicas: **(1) ID de Correlação (CID) + Seletor de Mensagem (Figura 15-23 — RECOMENDADA):** (1) Produtor envia `ID: 124 | CID: NULL`; (2) Produtor bloqueia na fila compartilhada com filtro `WHERE CID = 124` (ignorando `855/120` e `856/122`); (3–5) Consumidor processa `124` e devolve `ID: 857 | CID: 124`; (6) Seletor casa e libera o produtor. **(2) Fila Temporária de Resposta (Figura 15-24):** (1) Produtor cria fila temporária `Q998` e envia `ID: 124 | REPLY-TO: Q998`; (2) Bloqueia em `Q998` sem seletor; (3) Consumidor responde `ID: 857` em `Q998`; (4) Produtor lê e exclui `Q998`. Apesar de mais simples, criar e excluir uma fila por requisição derruba o desempenho do broker sob alto volume — por isso os autores recomendam **CID**.

### Princípio: Delegue Erros Fora do Caminho Quente, Feche os 3 Pontos de Perda de Dados e Prefira CID a Filas Temporárias
- **Regra:** Use Workflow Event para reparo não bloqueante de erros (com fila FIFO por conta quando ordem importar), aplique Envio Síncrono + Filas Persistentes + Client Ack + ACID/LPS contra perda de dados e prefira seletores de CID em pedido-resposta.
- **Por que vale:** Elimina bloqueio de fila por mensagens defeituosas, perdas silenciosas em trânsito e sobrecarga do broker sob alta concorrência.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Detalha o padrão Workflow Event da Arquitetura Reativa (delegação, contenção, reparo programático/ML/IA ou dashboard humano) e o caso de 6 passos AAPL `2WE35HF6DHF,BUY,AAPL,8756 SHARES` com `NumberFormatException` + fila FIFO por conta (Figuras 15-18 e 15-19, pp. 403–409).
- Cita brokers AMQP (Amazon SNS, RabbitMQ, Solace, Azure Event Hubs), assinantes duráveis JMS e Kafka, mapeando os 3 pontos de perda (Figura 15-20) para Event Forwarding: envio síncrono, filas persistentes, client acknowledge, commit ACID e Last Participant Support (Figura 15-21, pp. 409–413).
- Contrasta Pedido-Resposta pseudossíncrono via ID de Correlação + seletor (`ID 124 / CID 124`, Figura 15-23, recomendado) vs. Fila Temporária (`Q998` via `reply-to`, Figura 15-24, lentidão sob alta concorrência) (pp. 413–419).

**Inferência:**
- Lembre-se de que usar Pedido-Resposta — mesmo rodando sobre filas assíncronas — reintroduz espera bloqueante e funde Produtor e Consumidor em UM único quantum arquitetural (confirmado nas pp. 455–456).

*Os dados da cesta AAPL, `NumberFormatException`, checklist de Event Forwarding e sequências CID=124 / Q998 vêm diretamente das pp. 406–419.*

### Exemplo Prático (Criado): Reparo Workflow Event na Cesta AAPL e Sequência Event Forwarding sem Perda (pp. 406–417)
- **Cenário:** Processando uma cesta assíncrona de ordens AAPL com `8756 SHARES` malformado garantindo zero perda de ordens diante de falhas de rede, broker, consumidor ou BD.
- **Implementação:** Delegue a `NumberFormatException` imediatamente para `Trade Placement Error`, proteja cada salto com Event Forwarding (Sync Send + Fila Persistente + Client Ack + ACID/LPS) e use seletores CID=124 se precisar de confirmação síncrona.

```text
// 1) Workflow Event Repair (pp. 406-408):
Basket: 12654A87FR4,BUY,AAPL,1254 | ... | 2WE35HF6DHF,BUY,AAPL,8756 SHARES | 764980974R2,BUY,AAPL,1211
  -> TradePlacement hits NumberFormatException on "8756 SHARES" -> delegates to Trade Placement Error -> moves on!
  -> Trade Placement Error strips "SHARES" -> "2WE35HF6DHF,BUY,AAPL,8756" -> resubmits to Trade queue
  -> (If per-account ordering matters: hold same-account trades in temp FIFO queue until repaired trade finishes)

// 2) Event Forwarding Zero-Loss Checklist (Fig 15-21, p. 413):
  Hop 1 (A -> Broker): Synchronous send + Persistent queue (disk guaranteed delivery)
  Hop 2 (Broker -> B): Client acknowledge mode (retains msg with client ID until done)
  Hop 3 (B -> DB):     ACID DB commit + Last Participant Support (LPS removes msg only post-commit)
```

- **Resultado:** Mensagens ruins nunca travam ordens saudáveis, zero mensagens somem em quedas e filas compartilhadas com CID sustentam alta concorrência sem degradar o broker.

### Como Aplicar
1. Conecte um canal de erro + Workflow Processor (e fallback em dashboard humano) a todo consumidor assíncrono que ingere dados externos.
2. Ative Envio Síncrono, Filas Persistentes (ou assinantes duráveis JMS), Client Acknowledge Mode e ACID + LPS em todo salto crítico.
3. Quando Pedido-Resposta for inevitável, use fila de resposta compartilhada com seletor de Correlation ID (`WHERE CID = <idOrig>`) em vez de filas temporárias.
- **Onde usar:** Negociação financeira, atendimento de pedidos, pagamentos e qualquer fluxo EDA crítico onde perda de mensagens ou travamentos de fila são inaceitáveis.
- **Quando NÃO usar:** Evite Pedido-Resposta quando fire-and-forget bastar (Pedido-Resposta reemaranha quanta); dispense persistência em disco apenas para telemetria efêmera tolerante a perdas.
- **Verificação:** Você trocou o auto-ack padrão por client acknowledge + LPS, testou queda do consumidor antes do commit no BD e validou que o Workflow Processor não quebra a ordem FIFO por entidade?

### Trade-Offs e Erros Comuns
- **Correlation ID + Seletor de Mensagem vs. Fila Temporária de Resposta (Pedido-Resposta, pp. 415–419)** Filas temporárias são mais simples de codificar (dispensam seletor), mas forçar o broker a criar e destruir uma fila por pedido derruba vazão e responsividade em alto volume; seletores de CID reutilizam uma fila compartilhada com eficiência.
- [Erro comum] Deixar brokers no modo auto-acknowledge padrão em filas críticas, perdendo eventos silenciosamente quando um consumidor cai no meio do processamento.
- [Erro comum] Depurar ou reprocessar mensagens corrompidas na thread principal do consumidor, travando todas as mensagens saudáveis atrás na fila.
- [Erro comum] Criar e excluir filas temporárias de resposta por requisição sob tráfego de alta concorrência.

### Links
- [related] **event-driven-architecture/sec-15-6-ratings-request-vs-event-and-auction-case-study**: A Seção 15.6 explica explicitamente como Pedido-Resposta funde produtor e consumidor em um único quantum arquitetural mesmo sobre filas assíncronas.

- **Termos de busca:** Workflow Event pattern reactive error handling delegation containment repair AAPL 8756 SHARES NumberFormatException FIFO ordering Event Forwarding data loss AMQP SNS RabbitMQ Solace Azure Event Hubs JMS durable subscriber synchronous send persistent queues client acknowledge auto-ack ACID Last Participant Support LPS request-reply pseudo-synchronous Correlation ID CID selector temporary queue Q998

---

## §15.4 · Topologia Orientada a Eventos Mediada (Orquestrada), Delegação Camel/BPEL/BPM e Fluxo em 5 Passos (pp. 420–438)

> **Ideia simples:** Quando a EDA coreografada via Broker peca em controle de fluxo, estado ou recuperação de erros, a Topologia Mediada introduz Mediadores de Eventos por domínio que orquestram etapas enviando comandos ponto a ponto em filas dedicadas e aguardando confirmações. Arquitetos roteiam tudo por um Mediador Simples (Apache Camel, Mule ESB, Spring Integration) delegando fluxos Difíceis dinâmicos para BPEL (Apache ODE, Oracle BPEL) e fluxos Complexos longos com aprovação humana para BPM (jBPM) — trocando parte do desempenho/desacoplamento máximo por controle e capacidade de reinício.

**Arquitetura da Topologia Mediada (Figura 15-25, pp. 420–422):** Para suprir as lacunas de controle e tratamento de erros da EDA coreografada, a **Topologia Mediada** reúne cinco componentes: **evento iniciador**, **fila de eventos**, **mediador de eventos**, **canais de eventos** (em geral filas ponto a ponto dedicadas) e **processadores de eventos**. Ponto-chave: a EDA mediada usa principalmente **mensagens (comandos como `ship_order`)** em vez de eventos em difusão; processadores executam e respondem ao mediador **sem** anunciar eventos derivados ao restante do sistema. Implantações reais usam **vários mediadores por domínio** (ex.: Mediador de Clientes e Mediador de Pedidos) evitando ponto único de falha e elevando a vazão.

**Três Níveis de Mediador e Padrão de Delegação (Figura 15-26, pp. 421–425):** Escolha o motor conforme a complexidade: (1) **Mediador Simples** (rotas em código Java/C# com **Apache Camel, Mule ESB ou Spring Integration**) para orquestração e erros diretos; (2) **Mediador Difícil** (**BPEL** — *Business Process Execution Language* em XML, como **Apache ODE** ou **Oracle BPEL Process Manager**, modelado via GUI) para condicionais complexas, múltiplos caminhos dinâmicos e multicasting; e (3) **Mediador Complexo** (**BPM** — *Business Process Management*, como **jBPM**) para **transações de longa duração com intervenção humana** (ex.: pausar `place_trade` acima do limite até um operador sênior aprovar manualmente). Como sistemas reais misturam os três tipos, a **Figura 15-26** recomenda enviar **todos** os eventos por um **Mediador Simples**, que executa casos simples e delega os Difíceis/Complexos a BPEL/BPM!

**Fluxo Mediado de Pedidos em 5 Passos (Figuras 15-27..15-32, pp. 425–437):** Os passos avançam **em série** (1 → 2 → 3 → 4 → 5), enquanto comandos **dentro dos Passos 2, 3 e 4 rodam em paralelo**: **Passo 1 (Fig 15-28):** envia `create-order` para `Order Placement` e recebe o ID; **Passo 2 (Fig 15-29):** dispara 3 comandos paralelos (`email-customer`, `apply-payment`, `adjust-inventory`) aguardando as 3 confirmações; **Passo 3 (Fig 15-30):** dispara 2 paralelos (`fulfill-order` e `order-stock`) aguardando acks; **Passo 4 (Fig 15-31):** dispara `email-customer` (pronto) e `ship-order`; **Passo 5 (Fig 15-32):** envia o `email-customer` final (enviado) e limpa o estado do fluxo.

**Recuperação de Erros, Modelo Híbrido e Trade-Offs (pp. 437–438):** Como o mediador guarda o estado persistente do fluxo, se `apply-payment` falhar (cartão vencido), ele **pausa antes do Passo 3**, persiste o estado e **retoma exatamente do Passo 3** após o pagamento! **Trade-offs:** (1) difícil modelar declarativamente fluxos muito dinâmicos — muitos sistemas usam **Híbrido Mediador + Broker** (mediador no fluxo principal, eventos coreografados em rupturas de estoque/exceções); (2) o mediador precisa escalar junto e pode virar gargalo; (3) maior acoplamento e desempenho/escalabilidade levemente menores que o Broker puro. Resumo: **controle de fluxo e tratamento de erros vs. máximo desempenho e escalabilidade**.

### Princípio: Case o Peso do Mediador com a Complexidade do Fluxo e Combine Controle do Mediador com Dinamismo do Broker
- **Regra:** Roteie eventos iniciadores por Mediadores Simples por domínio (Camel/Mule/Spring Integration), delegue só fluxos condicionais ou com aprovação humana a BPEL/BPM e combine Mediador + Broker para exceções dinâmicas.
- **Por que vale:** Evita gastar meses em BPM para fluxos simples enquanto garante recuperação de erros com pausa/retomada onde a coreografia pura falha.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define a Topologia Mediada de 5 componentes usando comandos ponto a ponto, mediadores por domínio (Cliente, Pedido) contra SPOF e ausência de difusão derivada entre processadores (Figura 15-25, pp. 420–422).
- Classifica mediadores em Simples (Apache Camel, Mule ESB, Spring Integration), Difícil/BPEL (Apache ODE, Oracle BPEL Process Manager) e Complexo/BPM (jBPM para aprovações humanas longas como `place_trade`) com delegação via Mediador Simples (Figura 15-26, pp. 421–425).
- Percorre os 5 passos em série/paralelo (Figuras 15-27..15-32), pausa/retomada no Passo 3 por cartão vencido, modelo Híbrido Mediador+Broker e o trade-off controle vs. desempenho máximo (pp. 425–438).

**Inferência:**
- Orquestradores modernos como Temporal, Camunda ou AWS Step Functions ocupam o mesmo papel arquitetural dos mediadores BPEL/BPM da Figura 15-26, fornecendo máquinas de estado duráveis com pausa e retomada.

*A sequência de 5 passos do mediador, pausa/retomada no Passo 3 por cartão vencido e níveis Camel/BPEL/jBPM vêm diretamente das Figuras 15-25..15-32 e pp. 420–438.*

### Exemplo Prático (Criado): Fluxo Mediado de Pedidos em 5 Passos com Pausa e Retomada em Cartão Vencido (Figs 15-27..15-32)
- **Cenário:** Um Mediador de Pedidos orquestra o checkout de livros entre 7 processadores. No Passo 2, `Payment` retorna erro de cartão vencido enquanto `Inventory` e `Notification` concluem.
- **Implementação:** Como o mediador aguarda as três confirmações do Passo 2 antes de disparar o Passo 3, ele pausa o avanço, persiste o estado em seu próprio banco e retoma exatamente do Passo 3 assim que o pagamento for aprovado.

```text
Order Mediator State Machine (pp. 426-437):
  Step 1 (serial):     [create-order] -> Order Placement (returns orderId)
  Step 2 (concurrent): [email-customer(placed)] + [apply-payment] + [adjust-inventory]
      └── ERROR on [apply-payment] (expired card):
          Mediator HALTS before Step 3 & persists state -> waits for new payment -> RESUMES at Step 3!
  Step 3 (concurrent): [fulfill-order] + [order-stock]
  Step 4 (concurrent): [email-customer(fulfilled)] + [ship-order]
  Step 5 (serial):     [email-customer(shipped)] -> clear workflow state
```

- **Resultado:** Order Fulfillment nunca embala nem envia um pedido não pago — resolvendo a maior fraqueza de recuperação de erros da EDA coreografada sem perder paralelismo dentro de cada passo.

### Como Aplicar
1. Separe mediadores por domínio de negócio (Clientes, Pedidos) para evitar SPOF e gargalo global.
2. Classifique fluxos em Simples (Camel/Mule/Spring Integration), Difíceis (BPEL) e Complexos com intervenção humana (BPM/jBPM) seguindo o modelo de delegação da Figura 15-26.
3. Adote modelo Híbrido Mediador + Broker quando o fluxo geral for estruturado mas exceções (falta de estoque) precisarem de reação dinâmica.
- **Onde usar:** Processos corporativos multipasso que exigem ordem rígida, estado persistente, pausa/retomada em falhas ou aprovações humanas.
- **Quando NÃO usar:** Streams fire-and-forget de latência ultrabaixa (como lances de leilão ou cotações) nos quais um mediador central só adicionaria gargalo.
- **Verificação:** Os mediadores estão particionados por domínio (nunca um mediador monolítico global) e os fluxos simples foram mantidos fora de motores BPM pesados?

### Trade-Offs e Erros Comuns
- **Topologia Coreografada de Broker vs. Topologia Orquestrada de Mediador (pp. 437–438)** O Broker entrega máximo desacoplamento, vazão, escalabilidade e extensibilidade dinâmica, mas carece de estado de fluxo, coordenação de erros e reinício; o Mediador entrega controle explícito, estado persistente e recuperação com pausa/retomada ao custo de possível gargalo no mediador, maior acoplamento e desempenho máximo ligeiramente menor.
- [Erro comum] Implantar um único Mediador de Eventos gigante para toda a empresa em vez de mediadores por domínio, criando SPOF e gargalo de escala.
- [Erro comum] Usar um motor BPM pesado (jBPM) para fluxos simples que Apache Camel resolve em dias — ou forçar Camel a gerir transações longas com aprovação humana.

### Links
- [related] **pipeline-architecture/sec-12-3-teams-ratings-use-cases**: Apache Camel aparece tanto como mediador Pipeline no Capítulo 12 quanto como Mediador de Eventos Simples canônico no Capítulo 15.

- **Termos de busca:** mediated event-driven architecture mediator topology event mediator point-to-point commands Apache Camel Mule ESB Spring Integration BPEL Apache ODE Oracle BPEL BPM jBPM place_trade human approval delegation 5 steps pause resume hybrid broker

---

## §15.5 · Topologias de Dados em EDA (Monolítica, Domínio, Dedicada), Nuvem, Riscos Comuns, Governança e Topologias de Equipe (pp. 438–454)

> **Ideia simples:** A EDA suporta três topologias de dados — Banco Monolítico (zero chamadas síncronas, 1 quantum, gargalo de BD), Banco por Domínio (melhor isolamento/contrapressão, risco de chamadas síncronas entre domínios) e Banco Dedicado por Processador (máximo isolamento de falhas/escala/mudanças, maior custo e risco de chamadas síncronas generalizadas). A nuvem casa naturalmente com EDA; a governança é majoritariamente não estrutural (logs de observabilidade e malha de governança medindo churn de contratos, campos não usados e chamadas síncronas), enquanto equipes de Subsistema Complicado e Plataforma rendem muito mais que Habilitadoras ou grandes equipes Alinhadas a Fluxo.

**Três Topologias de Dados em EDA e a Armadilha das Chamadas Síncronas (Figuras 15-33..15-38, pp. 438–450):** Usando um fluxo de 5 processadores (`Order Placement`, `Payment`, `Inventory`, `Order Fulfillment`, `Shipping`, **Figura 15-33**) no qual `Order Placement` precisa consultar **estoque atual** e **opções de envio**: (1) **Banco Monolítico (Figura 15-34, pp. 440–442):** Mais comum; qualquer processador consulta dados direto com **zero chamadas síncronas entre processadores**, e os canais atuam como contrapressão. **Trade-offs:** tolerância a falhas baixa (queda do BD derruba todos), gargalo de escala sob alta concorrência, impacto amplo de mudanças de esquema e força **1 quantum arquitetural**. (2) **Banco por Domínio (Figuras 15-35 e 15-36, pp. 442–446):** Agrupa processadores por domínio (`Order DB` vs. `Fulfill DB`). Se `Fulfill DB` cai, `Order Placement` continua aceitando pedidos enquanto `payment_applied` fica em fila (contrapressão); escala e mudanças ficam locais. **Armadilha (Figura 15-36):** `Order Placement` lê estoque do `Order DB`, mas precisa fazer uma **chamada síncrona a `Shipping`** para opções de frete — minando tolerância a falhas e escala! Se houver chamadas síncronas demais, reavalie ou combine domínios. (3) **Banco Dedicado por Processador (Figuras 15-37 e 15-38, pp. 446–450):** Máxima tolerância a falhas, escalabilidade e controle de mudanças — mas caro E força `Order Placement` a fazer **chamadas síncronas TANTO a `Inventory` quanto a `Shipping` (Figura 15-38)**! Ideal apenas quando os processadores são autônomos.

**Nuvem (§15.4, p. 450) e Quatro Riscos Comuns (§15.5, pp. 450–451):** A nuvem casa perfeitamente com a EDA por meio de serviços assíncronos gerenciados e elasticidade nativa. Quatro **riscos comuns**: (1) **Efeitos colaterais não determinísticos** (eventos derivados inesperados ou falhas de reação); (2) **Acoplamento estático e fragilidade** via contratos de carga útil (sem saber todos os ouvintes); (3) **Comunicação síncrona excessiva** (anulando os superpoderes da EDA — sinal de estilo inadequado); e (4) **Gestão de estado global** (muito difícil saber o estado atual ou se um evento iniciador concluiu completamente em fluxos paralelos assíncronos).

**Governança via Observabilidade (§15.6, pp. 451–452):** A governança em EDA é em grande parte **não estrutural**, baseada em **logs de observabilidade dentro de uma malha de governança** (com algumas métricas manuais). Duas deteriorações estruturais exigem vigilância: (1) **Acoplamento estático:** medir taxa de alteração de contratos (especialmente perigosa em contratos sem esquema, pois testar fluxos não determinísticos ponta a ponta é muito difícil) e logar continuamente **campos não utilizados** nos consumidores para enxugar contratos, economizar banda e reduzir **acoplamento de carimbo**; (2) **Acoplamento dinâmico:** funções de aptidão automatizadas rastreando **chamadas síncronas** via logs, anotações no código ou bibliotecas padronizadas — exigindo justificativa para cada chamada síncrona.

**Considerações sobre Topologia de Equipe (§15.7, pp. 452–454):** A EDA é majoritariamente **tecnicamente particionada** entre processadores, canais, brokers e bancos. **Equipes alinhadas a fluxo:** enfrentam dificuldade crescente conforme a EDA escala, pois uma mudança de domínio altera vários processadores e eventos derivados. **Equipes habilitadoras:** funcionam **mal** — experimentos dentro de um fluxo atrapalham o entendimento global das equipes de fluxo e exigem coordenação excessiva. **Equipes de subsistema complicado:** funcionam **bem** — lógica complexa isola-se em processadores dedicados coordenados só pelos contratos estáticos. **Equipes de plataforma:** funcionam **bem** — tratam brokers, hubs, barramentos e canais como infraestrutura de plataforma.

### Princípio: Escolha a Topologia de Dados Mais Isolada Que Evite Consultas Síncronas — e Governe Acoplamento Síncrono e de Carimbo
- **Regra:** Audite todas as dependências de leitura de cada processador antes de dividir bancos (combinando domínios se chamadas síncronas proliferarem) e monitore continuamente campos ociosos e chamadas síncronas via malha de observabilidade.
- **Por que vale:** Preserva o desacoplamento assíncrono e a contrapressão da EDA enquanto freia a deterioração estrutural estática e dinâmica.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Compara Banco Monolítico (Figura 15-34), Banco por Domínio (Figuras 15-35 e 15-36, chamada síncrona a Shipping) e Banco Dedicado (Figuras 15-37 e 15-38, chamadas síncronas a Inventory e Shipping) sobre o fluxo de 5 processadores (Figura 15-33) (pp. 438–450).
- Destaca alinhamento natural com a nuvem (§15.4) e os 4 riscos comuns: efeitos colaterais não determinísticos, fragilidade estática de contratos, chamadas síncronas excessivas e gestão de estado global (§15.5) (pp. 450–451).
- Define governança não estrutural via observabilidade/malha para churn de contratos, campos ociosos (acoplamento de carimbo) e funções de aptidão de chamadas síncronas via logs/anotações/bibliotecas (§15.6) (pp. 451–452).
- Avalia as 4 Topologias de Equipe: Alinhada a fluxo (mais difícil em escala), Habilitadora (encaixe ruim), Subsistema complicado (bom encaixe) e Plataforma (bom encaixe para brokers/hubs/barramentos) (§15.7) (pp. 452–454).

**Inferência:**
- Quando Bancos Dedicados ou por Domínio forçam `Order Placement` a consultar `Shipping` ou `Inventory` sincronamente, manter projeções locais somente leitura (via CQRS assinando eventos de atualização) elimina as chamadas síncronas mantendo bancos separados.

*O comparativo de Bancos Monolítico / Domínio / Dedicado e os controles de governança via observabilidade vêm diretamente das Figuras 15-33..15-38 e pp. 438–452.*

### Exemplo Prático (Criado): Malha de Governança por Observabilidade: Rastreando Acoplamento de Carimbo e Chamadas Síncronas (p. 452)
- **Cenário:** Após separar `Order DB` de `Fulfill DB`, as equipes suspeitam que `Order Placement` faz chamadas HTTP síncronas a `Shipping` e que consumidores ignoram 80% dos campos de `order_placed`.
- **Implementação:** Instrumente desserializadores dos consumidores para emitir telemetria de campos acessados (podando campos ociosos) e envolva clientes síncronos com `@SyncCrossDomainCall` auditado por uma função de aptidão contínua.

```text
// 1) Stamp-Coupling Field-Usage Telemetry (p. 452):
//   order_placed payload: 45 fields published
//   Payment reads:   [order_id, cust_id, total_amt]  (3/45)
//   Inventory reads: [item_id, quantity]             (2/45)
//   Governance alert: 40/45 fields unused across ALL subscribers -> prune contract!

// 2) Dynamic-Coupling Sync-Call Governance Fitness Rule (p. 452):
//   Alert if count(@SyncCrossDomainCall) > 0 between OrderPlacement -> Shipping
//   Action: either project shipping_options asynchronously or reconsider Domain DB split
```

- **Resultado:** Flagra inchaço silencioso de contratos e reacoplamento síncrono antes que destruam a tolerância a falhas 5★ e a escalabilidade 4★ da EDA.

### Como Aplicar
1. Mapeie todas as consultas de leitura de cada processador ANTES de escolher Banco Monolítico, de Domínio ou Dedicado.
2. Implante malha de observabilidade rastreando churn de contratos, campos ociosos e chamadas síncronas entre processadores.
3. Atribua infraestrutura de brokers/hubs/canais a equipes de Plataforma e isole algoritmos complexos em processadores de Subsistema Complicado.
- **Onde usar:** Sistemas EDA nativos em nuvem escalando entre vários times onde topologia de dados e observabilidade em runtime governam a saúde arquitetural.
- **Quando NÃO usar:** Evite Banco Dedicado por Processador quando processadores precisarem ler tabelas alheias sincronamente (prefira Banco por Domínio, Monolítico ou projeções locais assíncronas).
- **Verificação:** Sua malha de observabilidade reporta toda chamada síncrona entre processadores e todo campo não utilizado nos payloads em produção?

### Trade-Offs e Erros Comuns
- **Banco Monolítico vs. Banco por Domínio vs. Banco Dedicado em EDA (Figs 15-34..15-38)** Avançar de Monolítico -> Domínio -> Dedicado eleva progressivamente tolerância a falhas, escalabilidade de BD e isolamento de mudanças, enquanto eleva o custo e o risco de chamadas síncronas entre processadores que destroem o desacoplamento da EDA.
- [Erro comum] Adotar Banco-por-Processador às cegas sem auditar dependências de leitura, gerando uma teia de chamadas REST síncronas em um sistema 'orientado a eventos' (Figura 15-38).
- [Erro comum] Usar equipes Habilitadoras para injetar experimentos em um grande grafo coreografado de eventos sem alinhamento estreito com as equipes de fluxo.

### Links
- [contrasts-with] **service-based-architecture/sec-14-2-data-cloud-risks-governance-teams**: Ambos os estilos oferecem bancos monolítico, por domínio e por serviço, mas Baseada em Serviços privilegia banco compartilhado por ACID enquanto EDA foca evitar acoplamento síncrono entre processadores.

- **Termos de busca:** EDA data topologies monolithic database domain database dedicated database per processor synchronous calls backpressure cloud risks global state governance observability mesh stamp coupling unused fields team topologies enabling complicated-subsystem platform

---

## §15.6 · Avaliações da 2ª Edição, Escolha Pedidos vs. Eventos (Tabela 15-2) e Caso Leilão Online (Go, Going, Gone) (pp. 454–462)

> **Ideia simples:** Avaliada na 2ª Edição com Custo `$$$`, particionamento Técnico e `1 a muitos` quanta, a EDA alcança três superpoderes 5★ — Evoluibilidade, Responsividade e Tolerância a falhas — além de 4★ em Modularidade, Manutenibilidade e Escalabilidade (limitada a 4★ em vez de 5★ pelo banco de dados), sacrificando Simplicidade (2★) e Testabilidade (2★, árvores de eventos não determinísticas). Escolha EDA sobre pedidos (Tabela 15-2) para sistemas flexíveis orientados a ações em tempo real como o leilão online *Go, Going, Gone* (`Bid Capture` → `bid_placed` → `Auctioneer`, `Bid Streamer`, `Bidder Tracker`).

**Avaliações Exatas da 2ª Edição e Nuances de Quanta (§15.8, Figura 15-39, pp. 454–458):** A EDA é primariamente **tecnicamente particionada** (um domínio espalha-se por vários processadores, brokers, contratos e tópicos), com **Custo `$$$`** e **`1 a muitos` quanta arquiteturais**. Ponto crucial: **dois fatores colapsam a EDA em 1 único quantum** mesmo sobre filas assíncronas: (1) múltiplos processadores compartilhando **uma única instância de banco de dados**, ou (2) **processamento Pedido-Resposta** no qual o Processador A bloqueia aguardando resposta imediata de B (ex.: ID de pedido). **Superpoderes (Figura 15-39, p. 455):** **Evoluibilidade `5★`** (ganchos de eventos derivados permitem somar recursos sem alterar processadores/infra existentes), **Responsividade `5★`** (comunicação assíncrona + paralelismo alto), **Tolerância a falhas `5★`** (processadores desacoplados enfileiram eventos quando serviços a jusante caem), além de **Modularidade `4★`**, **Manutenibilidade `4★`** e **Escalabilidade `4★`** (balanceamento programático via **consumidores concorrentes e grupos de consumidores** — limitada a 4★ e não 5★ devido ao banco de dados; veja Cap. 16 Baseada em Espaço para 5★!). **Implantabilidade e Elasticidade ficam em `3★`**. **Pontos fracos:** **Simplicidade `2★`** e **Testabilidade `2★`** — **diagramas de árvore de eventos** não determinísticos geram centenas ou milhares de cenários! Trade-offs extras: baixo controle do fluxo global, erros sem mediador (ex.: `Payment` falha enquanto `Inventory` reduz estoque!) e alta dificuldade de **recuperabilidade / reinício** (não se pode simplesmente reenviar o evento inicial após outras ações assíncronas já terem ocorrido).

**Escolhendo Modelo por Pedidos vs. Orientado a Eventos (§15.8.1, Tabela 15-2, pp. 458–459):** Escolha **Baseado em Pedidos** para requisições estruturadas orientadas a dados (ex.: buscar perfil de cliente) priorizando certeza e controle; escolha **Orientado a Eventos** para ações flexíveis exigindo alta responsividade, escala e processamento dinâmico complexo. A **Tabela 15-2 (p. 459)** contrapõe todas as **7 vantagens** (melhor resposta a conteúdo dinâmico, melhor escalabilidade e elasticidade, melhora agilidade e gestão de mudança, melhor adaptabilidade e extensibilidade, melhor responsividade e desempenho, melhor tomada de decisão em tempo real, reage melhor à consciência situacional) aos **4 trade-offs** (suporta apenas consistência eventual, menos controle sobre o fluxo, menos certeza sobre o resultado do fluxo de eventos, difícil de testar e depurar).

**Estudo de Caso — Leilão Online *Go, Going, Gone* (§15.9, Figura 15-40, pp. 459–462):** Leilões online têm número desconhecido de licitantes e picos intensos no encerramento — e dar um lance (*"Dou $100 por esse item"*) é conceitualmente um **evento**, não um pedido! Na **Figura 15-40**, **`Bid Capture`** recebe o lance inicial, valida se supera o anterior e dispara **`bid_placed`** → três processadores reagem simultaneamente: (1) **`Auctioneer`** atualiza o preço atual no site do leilão; (2) **`Bid Streamer`** transmite o lance ao histórico ao vivo ou diretamente aos licitantes; e (3) **`Bidder Tracker`** persiste licitante e lance no banco para rastreamento e auditoria. Orientação final (pp. 461–462): avalie se a complexidade da EDA compensa seus superpoderes — se a maioria do processamento for baseado em pedidos, considere **Microsserviços (Cap. 18)**.

### Princípio: Pague o Custo 2★ de Simplicidade/Testabilidade da EDA Só Quando Precisar dos Superpoderes 5★
- **Regra:** Use a Tabela 15-2 para casar sistemas orientados a ações em tempo real e picos (como leilões online) com EDA — e direcione cargas estruturadas determinísticas para Baseada em Serviços ou Microsserviços.
- **Por que vale:** Evita pagar custo operacional `$$$` e dor de depuração não determinística em cargas que nunca precisaram de difusão assíncrona.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Publica as notas exatas da 2ª Edição na Figura 15-39 (p. 455): Custo `$$$`, Técnico, `1 a muitos` quanta, Simplicidade 2★, Modularidade 4★, Manutenibilidade 4★, Testabilidade 2★, Implantabilidade 3★, Evoluibilidade 5★, Responsividade 5★, Escalabilidade 4★, Elasticidade 3★, Tolerância a falhas 5★.
- Explica por que banco compartilhado e Pedido-Resposta colapsam quanta para 1, por que Escalabilidade é 4★ (consumidores concorrentes/grupos, limitada pelo BD vs. Cap. 16 Baseada em Espaço 5★), por que Testabilidade é 2★ (árvores de eventos) e por que falha de Payment/reinício são difíceis (pp. 455–458).
- Fornece a Tabela 15-2 completa (7 vantagens vs. 4 trade-offs de Orientado a Eventos vs. Baseado em Pedidos) (pp. 458–459).
- Detalha o caso de leilão online *Go, Going, Gone* (`Bid Capture` -> `bid_placed` -> `Auctioneer`, `Bid Streamer`, `Bidder Tracker`, Figura 15-40) e recomenda Microsserviços (Cap. 18) para cargas predominantemente baseadas em pedidos (pp. 459–462).

**Inferência:**
- Como EDA alcança 5★ em Evoluibilidade/Responsividade/Tolerância a falhas mas sofre em CRUD determinístico, muitas plataformas combinam APIs por pedido para leituras de catálogo/perfil com EDA coreografada para pedidos, lances e telemetria.

*A arquitetura em leque do leilão online *Go, Going, Gone* e a escala por consumidores concorrentes vêm diretamente da Figura 15-40 e pp. 456–461.*

### Exemplo Prático (Criado): Leilão Online *Go, Going, Gone* em Leque com Consumidores Concorrentes (Figura 15-40, pp. 459–461)
- **Cenário:** Nos 60 segundos finais de um leilão cronometrado, milhares de licitantes enviam lances simultâneos (`"Dou $100 por esse item"`). O site precisa atualizar o preço atual, transmitir o histórico ao vivo e gravar auditoria simultaneamente.
- **Implementação:** Trate cada lance como evento iniciador processado por `Bid Capture`, difunda `bid_placed` em tópico pub/sub e conecte grupos de consumidores concorrentes para `Auctioneer`, `Bid Streamer` e `Bidder Tracker`.

```text
Bidder ("I bid $100") -> [Bid Capture] --(if > prior bid)--> Topic: [bid_placed]
  ├── Consumer Group 1: [Auctioneer xN]     -> updates live Auction website asking price
  ├── Consumer Group 2: [Bid Streamer xN]   -> pushes live bid history to website / bidders
  └── Consumer Group 3: [Bidder Tracker xN] -> persists bidder + bid to Audit DB (async backend)
  (Note: If Bidder Tracker DB slows down during closing burst, Bid Capture & Auctioneer stay 5★ responsive!)
```

- **Resultado:** Entrega responsividade e tolerância a falhas 5★ mais escalabilidade 4★ durante picos finais, permitindo que futuros processadores antifraude assinem `bid_placed` sem alterar código existente.

### Como Aplicar
1. Avalie a carga contra a Tabela 15-2: confirme que vantagens de EDA (reação em tempo real, consciência situacional, responsividade/evoluibilidade 5★) superam consistência eventual e testabilidade 2★.
2. Escale processadores críticos independentemente usando consumidores concorrentes / grupos de consumidores observando o limite de BD (teto 4★).
3. Invista cedo em testes de contrato, rastreamento distribuído e matrizes de cenários de árvores de eventos para compensar a testabilidade 2★.
- **Onde usar:** Leilões online, negociação/cotações em tempo real, atendimento de e-commerce, analytics IoT/CEP e sistemas reativos altamente extensíveis.
- **Quando NÃO usar:** Apps CRUD/consulta predominantemente baseados em pedidos que precisam de consistência forte, depuração simples e fluxo determinístico (escolha Monólito Modular, Baseada em Serviços ou Microsserviços).
- **Verificação:** Você verificou que nenhum banco compartilhado nem canal Pedido-Resposta oculto colapsa sua EDA em 1 quantum, e confirmou aceitar consistência eventual?

### Trade-Offs e Erros Comuns
- **Modelo Orientado a Eventos vs. Modelo Baseado em Pedidos (Tabela 15-2, p. 459)** EDA vence com folga em resposta dinâmica, escalabilidade/elasticidade, agilidade, extensibilidade (5★), responsividade (5★), decisão em tempo real e consciência situacional — ao preço direto de consistência eventual, menor controle do fluxo, menor certeza do resultado e testes/depuração difíceis (2★).
- [Erro comum] Escolher EDA para um app CRUD predominantemente síncrono baseado em pedidos, pagando `$$$` e simplicidade/testabilidade 2★ sem aproveitar seus benefícios reativos.
- [Erro comum] Assumir que uma EDA é multiquantum enquanto todos os processadores acessam um único banco compartilhado ou encadeiam filas Pedido-Resposta síncronas.

### Links
- [contrasts-with] **service-based-architecture/sec-14-3-ratings-quanta-and-go-green**: Baseada em Serviços (`$$`, Simplicidade 3★, Testabilidade 4★, ACID) é o contraste pragmático frente à EDA (`$$$`, Simplicidade 2★, Testabilidade 2★, 5★ em Responsividade/Tolerância a falhas/Evoluibilidade).

- **Termos de busca:** EDA 2e star ratings Figure 15-39 cost $$$ technical 1 to many quanta simplicity 2 stars testability 2 stars event tree diagrams evolvability 5 stars responsiveness 5 stars fault tolerance 5 stars scalability 4 stars competing consumers consumer groups Table 15-2 request-based vs event-driven Go Going Gone online auction Bid Capture Auctioneer Bid Streamer Bidder Tracker

---

## Todas as 40 Figuras Inspecionadas (Redesenhos Originais)

### undefined (p. 364, PDF 364) — Modelo Baseado em Pedidos
- **O que mostra:** Um Orquestrador de Pedidos com Estado direcionando sincronamente requisições para três Processadores de Pedidos ligados a um Banco de Dados.
- **Como ler:** Siga as setas síncronas bidirecionais de Pedido -> Orquestrador -> Processadores -> Banco de Dados.
- **Insight:** Ideal para consultas determinísticas orientadas a dados (como histórico de 6 meses) onde controle e certeza imediata dominam.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-1.svg

```text
[Request] <-> [Request Orchestrator (state)] <-> [Proc 1] [Proc 2] [Proc 3] <-> [Database]
```

### undefined (p. 367, PDF 367) — Topologia Básica da Arquitetura Orientada a Eventos
- **O que mostra:** Evento iniciador entrando no Corretor de Eventos (canais pub/sub), consumido por Processadores de Eventos que emitem Eventos Derivados de volta ao broker.
- **Como ler:** Acompanhe as setas pontilhadas assíncronas pelos canais do broker e observe um evento derivado distribuindo-se para três processadores.
- **Insight:** Canais assíncronos fire-and-forget desacoplam os processadores completamente até que todos os eventos derivados sejam processados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-2.svg

```text
[Initiating event] -> (Channel 1) -> [Proc A] -> [Derived event] -> (Channel 2) -> [Proc B, C, D] -> (Channel 3) -> [Proc E]
```

### undefined (p. 369, PDF 369) — Exemplo de Topologia EDA: Entrada de Pedidos de Varejo
- **O que mostra:** Fluxo coreografado completo de pedido de livro: Order Placement -> order_placed -> Payment, Inventory (ciclo com Warehouse protegido contra Evento Envenenado), Notification (emitindo email_sent), Order Fulfillment e Shipping.
- **Como ler:** Comece no topo à esquerda ('Fazer pedido de um livro') e siga os ramos paralelos; observe Notification ouvindo 4 eventos do ciclo de vida.
- **Insight:** Cada processador passa o bastão assincronamente e encerra — e Inventory não deve reemitir após stock_replenished para evitar Evento Envenenado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-3.svg

```text
[Order Placement] -> (order_placed) -> [Payment] -> (applied/denied) -> [Fulfillment] -> (fulfilled) -> [Shipping] -> (shipped)
                         |                                  \__________________________________/
                         +-> [Inventory] <-> [Warehouse]              -> [Notification] -> (email_sent)
```

### undefined (p. 374, PDF 374) — Eventos Derivados Gerados em Resposta ao Evento Inicial
- **O que mostra:** Order Placement -> order_placed -> Payment -> payment_applied abrindo em paralelo para Fraud Detection (2 saídas: fraud_detected, no_fraud_detected) e Credit Limit (3 saídas: limit_OK, limit_warning, limit_exceeded).
- **Como ler:** Siga payment_applied bifurcando à esquerda para Fraud Detection e à direita para Credit Limit, emitindo eventos específicos por resultado.
- **Insight:** Uma única ação dispara avaliações paralelas emitindo múltiplos eventos derivados específicos por resultado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-4.svg

```text
[Order Placement] -> (order_placed) -> [Payment] -> (payment_applied)
   (fraud_detected / no_fraud_detected) <- [Fraud Detection] <-+-> [Credit Limit] -> (Limit OK / warning / exceeded)
```

### undefined (p. 377, PDF 377) — Eventos Derivados Extensíveis (Ganchos de Extensão)
- **O que mostra:** Order placement -> order_placed -> Payment/Inventory (eventos com ouvintes ativos) e Notification -> email_sent sem nenhum assinante atual.
- **Como ler:** Contraste o lado esquerdo com assinantes ativos frente a email_sent à direita anotado como gancho extensível sem ouvinte hoje.
- **Insight:** Emitir sempre eventos derivados — mesmo sem ouvintes atuais — permite plugar futuros processadores como Email Analyzer sem alterar código existente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-5.svg

```text
[Customer] -> [Order Placement] -> (order_placed) -> [Notification] -> (email_sent) [0 listeners today -> future Email Analyzer!]
```

### undefined (p. 379, PDF 379) — Comunicação Síncrona vs. Assíncrona
- **O que mostra:** Acima: postagem síncrona via REST com espera de 3.100 ms (50 + 3.000 + 50 ms). Abaixo: mensageria assíncrona confirmando em 25 ms enquanto o backend ainda leva 3.000 ms.
- **Como ler:** Compare a latência WAIT-até-GO no Produtor à esquerda (3.100 ms vs. 25 ms) mantendo 3.000 ms no Consumidor em ambos.
- **Insight:** Comunicação assíncrona eleva a Responsividade (velocidade de confirmação ao usuário) sem alterar o Desempenho bruto do backend.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-6.svg

```text
Sync REST:   [Producer 3100ms] --50ms--> [Consumer 3000ms] --50ms--> [GO]
Async Queue: [Producer   25ms] --25ms--> (Queue) --25ms--> [Consumer 3000ms]
```

### undefined (p. 381, PDF 381) — Emaranhamento Quântico Dinâmico por Acoplamento Síncrono
- **O que mostra:** Sistema Portfolio Management fazendo chamada síncrona bloqueante ao Trade Order, fundindo ambos em um único quantum arquitetural.
- **Como ler:** Note o único contorno tracejado vermelho envolvendo ambos os sistemas por causa da seta síncrona sólida.
- **Insight:** Chamadas síncronas emaranham disponibilidade, responsividade e escalabilidade entre sistemas em um só quantum.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-7.svg

```text
+----------- SINGLE ARCHITECTURAL QUANTUM -----------+
| [Portfolio Management] ==SYNC CALL==> [Trade Order] |
+----------------------------------------------------+
```

### undefined (p. 382, PDF 382) — Quanta Arquiteturais Separados por Acoplamento Assíncrono
- **O que mostra:** Portfolio Management e Trade Order isolados em dois quanta tracejados separados ligados por uma fila assíncrona.
- **Como ler:** Contraste os dois contornos separados (Quantum 1 e Quantum 2) obtidos ao trocar a seta síncrona pela assíncrona.
- **Insight:** O desacoplamento assíncrono permite que Portfolio Management continue enviando ordens mesmo se Trade Order estiver fora do ar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-8.svg

```text
+--- QUANTUM 1 ---+                    +--- QUANTUM 2 ---+
| [Portfolio Mgmt]| - - ASYNC QUEUE -> | [Trade Order]   |
+-----------------+                    +-----------------+
```

### undefined (p. 385, PDF 385) — Difusão de Eventos e Desacoplamento Semântico
- **O que mostra:** Um Processador de Eventos publicando um Evento em tópico pub/sub que se difunde simultaneamente a três Processadores independentes.
- **Como ler:** Siga o Evento entrando no tópico e dividindo-se em três cópias entregues a assinantes independentes.
- **Insight:** O desacoplamento semântico permite difundir fatos (como preços de ações) sem saber quem ouve nem o que calcula.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-9.svg

```text
[Publisher] -> (Pub/Sub Topic: Event) -+-> [Subscriber 1]
                                       +-> [Subscriber 2]
                                       +-> [Subscriber 3]
```

### undefined (p. 386, PDF 386) — Cargas Úteis de Eventos Baseadas em Dados
- **O que mostra:** Order Placement insere no BD e difunde payload completo de 45 atributos (500 KB) em order_placed para Payment e Inventory processarem sem consultar o BD.
- **Como ler:** Observe que apenas Order Placement acessa o Order DB; Payment e Inventory não têm setas para o banco.
- **Insight:** Eliminar leituras no banco pelos consumidores maximiza desempenho, responsividade, escalabilidade e isolamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-10.svg

```text
[Order Placement] --(Insert)--> [Order DB]
        +-- (500KB full data) -> [Payment] & [Inventory]  (0 DB reads)
```

### undefined (p. 390, PDF 390) — Acoplamento de Carimbo em Payloads Baseados em Dados
- **O que mostra:** Order Placement envia payload de 45 atributos (500 KB) para Inventory, que só usa item_id e quantity (30 bytes), mas quebra quando um campo não usado muda.
- **Como ler:** Compare os dois campos verdes usados por Inventory contra todos os campos ociosos e a seta vermelha de quebra no campo status.
- **Insight:** O acoplamento de carimbo desperdiça banda na nuvem (250.000 KB/s vs. 15 KB/s a 500 pedidos/s) e força redeploys desnecessários.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-11.svg

```text
[Order Placement: 45 fields / 500 KB + NEW status] -> [Inventory: uses ONLY item_id & quantity (30 B), still breaks!]
```

### undefined (p. 393, PDF 393) — Cargas Úteis de Eventos Baseadas em Chaves
- **O que mostra:** Order Placement insere no Order DB e emite só {"order_id":"123"}; Payment e Inventory consultam o Order DB para obter os dados.
- **Como ler:** Compare as setas âmbar de consulta ao BD para Payment e Inventory aqui contra zero consultas na Figura 15-10.
- **Insight:** Payloads por chaves garantem fonte única da verdade, banda mínima e zero acoplamento de carimbo ao custo de consultas extras ao BD.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-12.svg

```text
[Order Placement] --(Insert)--> [Order DB] --(Query)--> [Payment] & [Inventory]
        +-- ({"order_id":"123"}) -> [Payment] & [Inventory]
```

### undefined (p. 397, PDF 397) — Evento Anêmico (Contexto Insuficiente para Processamento)
- **O que mostra:** Customer Profile emite profile_updated só com customer_id, deixando Serviço 1 (O que mudou?), Serviço 2 (Preciso responder?) e Serviço 3 (Quais eram os valores anteriores?) travados.
- **Como ler:** Leia cada pergunta vermelha dos serviços a jusante mostrando por que consultar o banco não responde valores anteriores nem o diff.
- **Insight:** Eventos de atualização precisam dos campos alterados mais os valores anteriores — no meio do espectro entre chave e dados completos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-13.svg

```text
[Customer Profile] -> (profile_updated: ONLY customer_id) -> S1(What changed?) | S2(Act?) | S3(Prior values?)
```

### undefined (p. 399, PDF 399) — Evento de Granularidade Grossa Demais (fraud_checked)
- **O que mostra:** Fraud Detection emite um único evento genérico fraud_checked obrigando Credit card locking, Customer notify e Purchase profile a acordar e inspecionar o payload.
- **Como ler:** Observe os sinais '?' nas três caixas vermelhas indicando despertares e leituras de payload desnecessárias.
- **Insight:** Eventos grossos demais desperdiçam CPU e banda obrigando consumidores a ler flags no payload apenas para descartar resultados irrelevantes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-14.svg

```text
[Fraud Detection] -> (fraud_checked) -> [Card locking ?] [Customer notify ?] [Purchase profile ?]
```

### undefined (p. 401, PDF 401) — Eventos Derivados Específicos por Resultado
- **O que mostra:** Fraud Detection divide resultados em fraud_detected (ouvido só por Credit card locking e Customer notify) e no_fraud_detected (ouvido só por Purchase profile).
- **Como ler:** Observe os vistos verdes mostrando que cada assinante recebe somente eventos que realmente deve processar.
- **Insight:** Codificar resultados em tipos distintos de evento move o contexto de roteamento para fora do payload e elimina desperdício.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-15.svg

```text
[Fraud Detection] -+-> (fraud_detected)    -> [Card locking ✓] & [Customer notify ✓]
                   +-> (no_fraud_detected) -> [Purchase profile ✓]
```

### undefined (p. 402, PDF 402) — O Antipadrão Swarm of Gnats (Enxame de Mosquitos)
- **O que mostra:** Uma única edição de perfil faz Customer Profile disparar três eventos finos separados: bill-to updated, ship-to updated e phone updated.
- **Como ler:** Veja um único envio do cliente multiplicando-se em três microeventos vermelhos ligados à mesma ação.
- **Insight:** Emitir microeventos por campo satura brokers e prolifera eventos minúsculos que obscurecem o fluxo do sistema.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-16.svg

```text
[Customer edit] -> [Customer Profile] -+-> (Bill-to updated)
                                       +-> (Ship-to updated)  <-- SWARM OF GNATS!
                                       +-> (Phone updated)
```

### undefined (p. 403, PDF 403) — Evitando Swarm of Gnats com Evento Coeso de Mudança de Estado
- **O que mostra:** Customer Profile emite um único evento coeso profile_updated contendo valores antes e depois de todos os campos alterados.
- **Como ler:** Contraste o único evento verde profile_updated aqui com os três microeventos vermelhos da Figura 15-16.
- **Insight:** Delimitando eventos derivados a mudanças coesas de estado ou resultados evita-se Swarm of Gnats e Eventos Anêmicos ao mesmo tempo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-17.svg

```text
[Customer edit] -> [Customer Profile] -> (profile_updated: all updated fields before/after)
```

### undefined (p. 405, PDF 405) — Padrão Workflow Event da Arquitetura Reativa
- **O que mostra:** Consumidor delega mensagens com erro assincronamente a um Workflow Processor (reparo programático/IA -> reenvio ao canal original) com fallback para Dashboard Humano.
- **Como ler:** Siga a seta vermelha até o Workflow Processor e os laços verde (reparo automático) e roxo (reenvio manual) de volta ao canal original.
- **Insight:** Descarregar o reparo de erros preserva resiliência e alta responsividade mantendo a fila principal sempre fluindo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-18.svg

```text
[Producer] -> (Channel) -> [Consumer] --(err)--> (Err Ch) -> [Workflow Processor] -> [Human Dashboard]
                  ^                                                 |                        |
                  +------------------ auto-repaired ----------------+---- manual resubmit ---+
```

### undefined (p. 408, PDF 408) — Tratamento de Erros com Workflow Event (Ordem AAPL)
- **O que mostra:** Fluxo em 6 passos: Consultor envia cesta AAPL (1), Trade Placement falha em '8756 SHARES' (2), delega à fila de erro (3), Trade Placement Error remove 'SHARES' -> 8756 (4), reenvia (5) e Trade Placement conclui (6).
- **Como ler:** Acompanhe os marcadores numerados 1 a 6 junto à legenda de 6 passos à esquerda.
- **Insight:** Delegados programáticos curam falhas de dados externos automaticamente — exigindo filas FIFO por conta quando a ordem importar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-19.svg

```text
[Advisor] -1-> (Trade Q) -6-> [Trade Placement] -2,3-> (Err Q) -4-> [Trade Error Fixer] -5-> (Trade Q)
```

### undefined (p. 411, PDF 411) — Três Locais de Perda de Dados na Arquitetura Orientada a Eventos
- **O que mostra:** Marcadores X vermelhos nos três pontos de perda: (1) Processador A -> Canal, (2) Canal -> Processador B e (3) Processador B -> Banco de Dados.
- **Como ler:** Associe cada X vermelho numerado ao longo do caminho à respectiva caixa de falha abaixo.
- **Insight:** Fluxos assíncronos perdem dados em três fronteiras distintas se cada salto não for explicitamente blindado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-20.svg

```text
[Proc A] --X(1)--> (Channel) --X(2)--> [Proc B] --X(3)--> [Database]
```

### undefined (p. 413, PDF 413) — Evitando Perda de Dados com o Padrão Event Forwarding
- **O que mostra:** As cinco proteções de Event Forwarding mapeadas aos 3 saltos: Envio síncrono + Filas persistentes (Salto 1), Client acknowledge (Salto 2) e Last Participant Support + transação ACID (Salto 3).
- **Como ler:** Leia da esquerda para a direita associando cada caixa verde ao elo ou armazenamento que ela protege.
- **Insight:** Combinar ack síncrono no broker, persistência em disco, client-ack e ACID + LPS garante zero perda de eventos ponta a ponta.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-21.svg

```text
[Proc A] -(Sync send)-> (Persistent Q) -(Client ack)-> [Proc B] -(LPS)-> [ACID DB]
```

### undefined (p. 415, PDF 415) — Processamento de Mensagem Pedido-Resposta (Pseudossíncrono)
- **O que mostra:** Padrão de duas filas (Pedido + Resposta) no qual o Produtor envia assincronamente, retoma controle (GO) e depois faz WAIT bloqueante na fila de Resposta.
- **Como ler:** Siga a fila de Pedido acima da esquerda para a direita e a fila de Resposta abaixo até o WAIT bloqueante do produtor.
- **Insight:** Viabiliza respostas imediatas na EDA assíncrona, mas funde produtor e consumidor em um único quantum.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-22.svg

```text
[Producer] --(WAIT/GO)--> (Request queue) --> [Consumer]
[Producer] <---(WAIT)---- (Reply queue)   <-- [Consumer]
```

### undefined (p. 417, PDF 417) — Pedido-Resposta Usando ID de Correlação (CID) e Seletor
- **O que mostra:** Fluxo de 6 passos: Produtor envia ID:124|CID:NULL (1), bloqueia na fila compartilhada com WHERE CID=124 pulando 855/120 e 856/122 (2), Consumidor lê 124 (3), cria ID:857|CID:124 (4), enfileira (5) e Produtor casa a resposta (6).
- **Como ler:** Siga os números 1..6 e observe as mensagens não correspondentes aguardando intactas na fila compartilhada.
- **Insight:** Padrão recomendado de pedido-resposta: reutilizar uma fila compartilhada evita sobrecarga de criar filas por pedido.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-23.svg

```text
[Prod] -1-> (Req Q: ID 124) -3-> [Cons] -4,5-> (Shared Reply Q: 855/120, 856/122, 857/CID 124) -6[WHERE CID=124]-> [Prod]
```

### undefined (p. 419, PDF 419) — Pedido-Resposta Usando Fila Temporária
- **O que mostra:** Fluxo de 4 passos: Produtor cria fila temporária Q998 e envia ID:124|REPLY-TO:Q998 (1), bloqueia em Q998 (2), Consumidor responde ID:857 em Q998 (3) e Produtor lê e exclui Q998 (4).
- **Como ler:** Acompanhe os passos 1..4 destacando a fila temporária Q998 criada no passo 1 e excluída no passo 4.
- **Insight:** Mais simples que CID, mas criar/excluir filas por pedido degrada o broker sob alta concorrência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-24.svg

```text
[Prod] -1(create Q998)-> (Req Q: REPLY-TO Q998) -> [Cons] -3-> (Temp Q998: ID 857) -4(delete Q998)-> [Prod]
```

### undefined (p. 422, PDF 422) — Topologia do Mediador na Arquitetura Orientada a Eventos
- **O que mostra:** Evento iniciador -> Fila -> Mediador de Eventos despachando comandos ponto a ponto por quatro canais dedicados a quatro Processadores de Eventos.
- **Como ler:** Observe o mediador âmbar central orquestrando filas ponto a ponto (diferente do broker pub/sub da Figura 15-2).
- **Insight:** Centralizar a orquestração em mediadores por domínio entrega estado e recuperação de erros com leve custo de desempenho/acoplamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-25.svg

```text
[Initiating event] -> (Event Q) -> [Event Mediator] -+-> (Q1) -> [Proc 1]
                                                     +-> (Q2) -> [Proc 2]
                                                     +-> (Q3) -> [Proc 3]
                                                     +-> (Q4) -> [Proc 4]
```

### undefined (p. 425, PDF 425) — Delegação de Eventos ao Tipo Apropriado de Mediador
- **O que mostra:** Todos os eventos entram no Mediador Simples (Camel/Mule/Spring Integration), que executa casos simples e delega Difíceis para BPEL (Apache ODE/Oracle BPEL) e Complexos com humanos para BPM (jBPM).
- **Como ler:** Acompanhe os três caminhos a partir do Mediador Simples: verde (direto), âmbar (BPEL) e roxo (BPM).
- **Insight:** A delegação casa cada evento ao motor mais leve capaz de atendê-lo sem impor BPM pesado a fluxos simples.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-26.svg

```text
[Init Event] -> [Simple Mediator (Camel/Mule)] -+-> [Direct Processor]
                                                +-> [Hard Mediator (BPEL)] -> [Procs]
                                                +-> [Complex Mediator (BPM)] -> [Procs]
```

### undefined (p. 427, PDF 427) — Passos do Mediador para Efetuar um Pedido
- **O que mostra:** 5 passos em série (1 Pedido -> 2 Processar -> 3 Atender -> 4 Enviar -> 5 Notificar) destacando execução concorrente dentro dos Passos 2, 3 e 4.
- **Como ler:** Siga as setas curvas à esquerda para progressão serial e as verdes à direita indicando paralelismo nos Passos 2, 3 e 4.
- **Insight:** Mediadores combinam portões seriais entre fases (segurança) com despacho paralelo dentro das fases (responsividade).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-27.svg

```text
Step 1 (serial): Create order
  -> Step 2 (parallel): Email placed + Apply payment + Decrement inventory
  -> Step 3 (parallel): Pick/pack + Order stock
  -> Step 4 (parallel): Email ready + Ship order
  -> Step 5 (serial):   Email shipped
```

### undefined (p. 429, PDF 429) — Exemplo do Mediador — Passo 1
- **O que mostra:** Compra do livro entra no Mediador; Passo 1 ativo (âmbar) despacha [create-order] para Order placement enquanto Passos 2–5 aguardam.
- **Como ler:** Acompanhe âmbar = ativo, verde = concluído e cinza = pendente nas Figuras 15-28 a 15-32.
- **Insight:** O Passo 1 obtém a confirmação do ID do pedido antes de liberar o processamento paralelo seguinte.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-28.svg

```text
[placeOrder] -> [Mediator STEP 1: Create order] --[create-order]--> [Order placement]
```

### undefined (p. 431, PDF 431) — Exemplo do Mediador — Passo 2
- **O que mostra:** Passo 1 concluído (verde); Passo 2 dispara três comandos paralelos ([email-customer], [apply-payment], [adjust-inventory]) para Notification, Payment e Inventory.
- **Como ler:** Observe as três setas âmbar disparando em paralelo; o mediador segura o Passo 3 até as três confirmações.
- **Insight:** Fan-out paralelo com barreira no mediador captura falhas de pagamento antes de iniciar a separação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-29.svg

```text
[Mediator STEP 2] -+-> [email-customer]   -> [Notification]
                   +-> [apply-payment]    -> [Payment]
                   +-> [adjust-inventory] -> [Inventory]
```

### undefined (p. 433, PDF 433) — Exemplo do Mediador — Passo 3
- **O que mostra:** Passos 1–2 concluídos (verde); Passo 3 dispara [fulfill-order] e [order-stock] em paralelo para Order fulfillment e Warehouse.
- **Como ler:** Siga as duas setas âmbar ativas roteando para Order fulfillment e Warehouse.
- **Insight:** Se o pagamento falhou no Passo 2, o mediador retoma exatamente aqui no Passo 3 após a correção.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-30.svg

```text
[Mediator STEP 3] -+-> [fulfill-order] -> [Order fulfillment]
                   +-> [order-stock]   -> [Warehouse]
```

### undefined (p. 435, PDF 435) — Exemplo do Mediador — Passo 4
- **O que mostra:** Passos 1–3 concluídos (verde); Passo 4 dispara [email-customer] (pronto para envio) para Notification e [ship-order] para Shipping em paralelo.
- **Como ler:** Veja o mediador reusando Notification com contexto específico enquanto aciona Shipping simultaneamente.
- **Insight:** Comandos contextuais permitem que processadores genéricos como Notification atendam várias fases com clareza.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-31.svg

```text
[Mediator STEP 4] -+-> [email-customer (ready)] -> [Notification]
                   +-> [ship-order]             -> [Shipping]
```

### undefined (p. 437, PDF 437) — Exemplo do Mediador — Passo 5
- **O que mostra:** Passos 1–4 concluídos (verde); Passo 5 envia o [email-customer] final (pedido enviado) para Notification e limpa o estado do fluxo.
- **Como ler:** Passos 1–4 todos verdes; o comando âmbar único encerra o ciclo de vida e fecha o fluxo.
- **Insight:** Ao contrário da EDA coreografada, o mediador sabe com certeza quando toda a transação de negócio terminou.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-32.svg

```text
[Mediator STEP 5] --[email-customer (shipped)]--> [Notification]  ==> Workflow complete & state cleared
```

### undefined (p. 440, PDF 440) — Sistema Simplificado de Entrada de Pedidos em EDA (Base)
- **O que mostra:** Fluxo base de cinco processadores (Order Placement, Payment, Inventory, Order Fulfillment, Shipping) usado para comparar topologias de dados.
- **Como ler:** Observe o fluxo assíncrono limpo antes de adicionar bancos de dados nas Figuras 15-34..15-38.
- **Insight:** Analisar como Order Placement obtém estoque e opções de frete expõe os trade-offs centrais de dados na EDA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-33.svg

```text
[Order Placement] -> (order_placed) -> [Payment] -> (payment_applied) -> [Fulfillment] -> (fulfilled) -> [Shipping] -> (shipped)
                         +-> [Inventory] -> (inventory_updated)
```

### undefined (p. 442, PDF 442) — Topologia de Banco de Dados Monolítico em EDA
- **O que mostra:** Todos os cinco processadores conectam-se a um único Banco Monolítico; Order Placement lê estoque e frete direto do banco.
- **Como ler:** Note zero chamadas síncronas entre processadores, mas todos os cinco convergem para um único cilindro de BD.
- **Insight:** Elimina acoplamento síncrono entre processadores, ao custo de 1 quantum, raio de falha compartilhado, limite de escala e coordenação de esquema.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-34.svg

```text
[Order Placement] [Inventory] [Payment] [Fulfillment] [Shipping] ===(all read/write)===> [Single Monolith DB]
```

### undefined (p. 444, PDF 444) — Topologia de Banco de Dados por Domínio em EDA
- **O que mostra:** Processadores agrupados em dois bancos de domínio: Order DB (Order Placement, Inventory, Payment) e Fulfill DB (Order Fulfillment, Shipping).
- **Como ler:** Observe os dois cilindros separados isolando pedidos de falhas, escala e mudanças de esquema do atendimento.
- **Insight:** Se Fulfill DB cair, Order Placement segue aceitando pedidos enquanto payment_applied fica enfileirado como contrapressão.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-35.svg

```text
[Order Placement, Inventory, Payment] -> [Order DB]   |   [Fulfillment, Shipping] -> [Fulfill DB]
```

### undefined (p. 446, PDF 446) — Risco de Banco por Domínio: Chamada Síncrona entre Domínios
- **O que mostra:** Order Placement lê estoque localmente no Order DB, mas faz uma chamada síncrona vermelha cruzando domínios até Shipping para opções de envio.
- **Como ler:** Veja a seta diagonal vermelha acoplando sincronamente Order Placement a Shipping entre os dois bancos de domínio.
- **Insight:** Consultas síncronas entre domínios minam tolerância a falhas e escalabilidade — reavalie fronteiras se proliferarem.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-36.svg

```text
[Order Placement] --(local read)--> [Order DB]
        \=== SYNC CALL FOR SHIPPING OPTIONS ===> [Shipping] -> [Fulfill DB]
```

### undefined (p. 448, PDF 448) — Topologia de Banco de Dados Dedicado por Processador
- **O que mostra:** Cada um dos cinco processadores possui seu próprio banco dedicado de contexto delimitado (Order DB, Inv DB, Pay DB, Fulfill DB, Ship DB).
- **Como ler:** Observe a seta estrita 1 para 1 ligando cada processador ao seu próprio cilindro de BD.
- **Insight:** Entrega isolamento máximo de falhas, escala de BD e autonomia de esquema quando os processadores são realmente autônomos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-37.svg

```text
[Order]->[Order DB] | [Inv]->[Inv DB] | [Pay]->[Pay DB] | [Fulfill]->[Fulfill DB] | [Ship]->[Ship DB]
```

### undefined (p. 450, PDF 450) — Risco de Banco Dedicado: Múltiplas Chamadas Síncronas
- **O que mostra:** Com bancos dedicados por processador, Order Placement precisa disparar DUAS chamadas síncronas vermelhas — para Inventory e para Shipping — reacoplando a EDA.
- **Como ler:** Acompanhe as duas setas vermelhas síncronas saindo de Order Placement para Inventory e Shipping.
- **Insight:** Audite dependências de leitura antes de adotar banco-por-processador — excesso de consultas síncronas derrota os ganhos da EDA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-38.svg

```text
[Order Placement] ===SYNC===> [Inventory] (stock)
        \===========SYNC===> [Shipping]  (shipping options)
```

### undefined (p. 455, PDF 455) — Arquitetura Orientada a Eventos: Avaliações na 2ª Edição
- **O que mostra:** Quadro exato da 2ª Edição: Custo $$$, particionamento Técnico, 1 a muitos quanta, Simplicidade 2★, Modularidade 4★, Manutenibilidade 4★, Testabilidade 2★, Implantabilidade 3★, Evoluibilidade 5★, Responsividade 5★, Escalabilidade 4★, Elasticidade 3★, Tolerância a falhas 5★.
- **Como ler:** Contraste os três superpoderes 5★ (Evoluibilidade, Responsividade, Tolerância a falhas) com o custo `$$$` e as notas 2★ (Simplicidade, Testabilidade).
- **Insight:** EDA é um estilo de altíssima capacidade: imbatível em evoluibilidade, responsividade e tolerância a falhas quando a equipe domina testes não determinísticos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-39.svg

```text
Cost: $$$ | Partition: Technical | Quanta: 1 to many
Simplicity: 2/5 | Modularity: 4/5 | Maintainability: 4/5
Testability: 2/5 | Deployability: 3/5 | Evolvability: 5/5
Responsiveness: 5/5 | Scalability: 4/5 | Elasticity: 3/5 | Fault tolerance: 5/5
```

### undefined (p. 461, PDF 461) — Estudo de Caso: Sistema de Leilões Online (Go, Going, Gone)
- **O que mostra:** Licitante ('Dou $100 por esse item') -> Bid Capture -> bid_placed -> fan-out paralelo para Auctioneer (preço ao vivo), Bid Streamer (feed ao vivo) e Bidder Tracker (BD de auditoria).
- **Como ler:** Acompanhe o único evento de lance abrindo-se assincronamente para dois atualizadores do site e um rastreador de auditoria em segundo plano.
- **Insight:** Modelar lances como eventos em vez de pedidos síncronos destrava alta responsividade, tolerância a falhas e escalabilidade nos picos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-40.svg

```text
[Bidder: $100] -> [Bid Capture] -> (bid_placed) -+-> [Auctioneer]     -> [Auction Website]
                                                 +-> [Bid Streamer]   -> [Auction Website]
                                                 +-> [Bidder Tracker] -> [Audit DB]
```
