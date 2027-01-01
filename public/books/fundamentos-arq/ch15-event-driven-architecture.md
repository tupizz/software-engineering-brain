# FSA2 Chapter 15: Event-Driven Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 362–462 (PDF 362–462)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch15-event-driven-architecture
- **Ledger Coverage:** 70 extracted, 0 merged, 0 skipped (70/70 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Event-Driven Architecture (EDA) is a full-fledged distributed, asynchronous architectural style (not merely a pattern) built from decoupled event processors that asynchronously fire and react to events—either via choreographed pub/sub Brokers (maximum responsiveness, scalability, and 5★ evolvability/fault tolerance) or orchestrated Mediators (Camel/Mule/Spring Integration, BPEL, BPM for workflow control and recovery). Mastering EDA requires navigating payload granularity (data-based vs. key-based, stamp coupling, anemic events), event granularity (avoiding Swarm of Gnats and poison-event loops), reactive error repair (Workflow Event pattern), zero-loss Event Forwarding, request-reply messaging, and data topologies without reintroducing synchronous coupling.

## §15.1 · Request-Based vs. Event-Driven Models, Broker Topology, Poison Events, Events vs. Messages & Derived/Extensible Events (pp. 362–377)

> **Plain idea:** Richards & Ford assert EDA is a standalone architectural style (not just a pattern) contrasting sharply with the deterministic synchronous Request-Based model. In its choreographed Broker topology, decoupled event processors pass a relay-race baton via fire-and-forget initiating and derived events over pub/sub topics—strictly distinguishing Events (broadcast facts of what already happened) from Messages (point-to-point commands/queries), avoiding infinite Poison Event loops, and emitting Extensible Derived Events even when zero listeners exist yet.

**EDA as a Style & Request-Based vs. Event-Driven Models (Figure 15-1, pp. 362–364):** While many practitioners dismiss EDA as merely a pattern, the authors have built entire systems purely in EDA and classify it as a primary architectural style (also combinable into hybrids like event-driven microservices or space-based systems). Most apps follow the **Request-Based Model (Figure 15-1)**: a **request orchestrator** (UI, API layer, orchestration service, or integration hub) deterministically and synchronously routes a data-driven request (e.g., *retrieve my 6-month order history*) to **request processors** that query/update a database. An **Event-Driven Model**, conversely, reacts to occurrences (e.g., submitting a bid in an online auction after the current asking price is announced, triggering concurrent bid comparison).

**Choreographed Broker Topology & Retail Order Entry (Figures 15-2 & 15-3, pp. 365–371):** Built from **four core components**—**Initiating event**, **Event broker** (typically federated by domain, using pub/sub **topics**, **AMQP topic exchanges**, or **streams**), **Event processor** (service), and **Derived event**—choreographed EDA works like a **relay race** (each runner runs a leg, passes the baton, and is done). In **Figure 15-3** (*"Place an order for a book"*): `Order Placement` persists the order, returns an Order ID, and fires `order_placed` → three processors react in parallel: (1) `Notification` emails the customer and fires `email_sent` (unconsumed extensible hook); (2) `Inventory` decrements stock and fires `inventory_updated` → `Warehouse` reorders low stock and fires `stock_replenished` → `Inventory` updates stock **without** re-emitting `inventory_adjusted` to prevent a **Poison Event** (*WARNING, p. 369*: an event looping infinitely between services!); (3) `Payment` charges the card and emits `payment_applied` or `payment_denied` (listened to by `Notification`) → `Order Fulfillment` picks/packs and emits `order_fulfilled` → `Notification` & `Shipping` → `Shipping` emits `order_shipped` → `Notification`.

**Events vs. Messages (§15.2.1, pp. 371–373):** Four sharp distinctions separate **Events** from **Messages**: (1) *Intent:* an event announces **something that already happened** (`order_placed`), whereas a message is a **command or query** describing work to be done (`apply_payment`, `get_shipping_options`); (2) *Response:* events normally expect **no reply**, whereas messages normally expect a reply; (3) *Distribution:* events **broadcast one-to-many** (pub/sub), whereas messages target **one-to-one** (point-to-point); (4) *Channel artifact:* events travel on **topics, streams, or notification services**, whereas messages travel on **queues or messaging services**. The authors' **four-item quiz (pp. 372–373)** drives home the rule: (a) *"Adventurous Air Flight 6557, turn left heading 230 degrees"* = **Message** (command to 1 pilot even if others overhear); (b) *"In other news, a cold front has moved into the area"* = **Event** (already happened, broadcast, no reply); (c) *"Okay class, turn to page 145 in your workbooks"* = **Message** (tricky: broadcasting a command over pub/sub does NOT turn a command into an event!); (d) *"Hi everyone! Sorry I'm late for the meeting"* = **Event** (already happened, broadcast, no reply).

**Derived Events (§15.2.2, Figure 15-4) & Extensible Derived Events (§15.2.3, Figure 15-5, pp. 373–377):** A single event processor can emit multiple derived events depending on processing outcomes—e.g., `Payment`'s `payment_applied` (`creditcard_charged`) triggers parallel `Fraud Detection` (`fraud_detected`, `no_fraud_detected`) and `Credit Limit` (`limit_okay` optionally carrying remaining balance, `limit_warning` → `Notification`, and fatal `limit_exceeded` → `Notification`, `Decline Purchase`, or marketing `Extend Credit Limit`). As a best practice, every processor announces what it did even when **zero processors currently listen** (**Extensible Derived Event**, Figure 15-5: `Notification` emits `email_sent` which simply vanishes/is ignored today, providing a built-in hook so a future `Email Analyzer` can subscribe with zero edits to existing processors).

### Principle: Publish Past-Tense Facts as Extensible Events, Never Commands—and Guard Every Cycle Against Poison Loops
- **Rule:** Name events in past tense describing completed state transitions (`order_placed`, `email_sent`), always emit extensible derived events on pub/sub topics, reserve queues for imperative commands, and audit bidirectional service pairs for infinite poison-event loops.
- **Rationale:** Past-tense pub/sub events maximize semantic decoupling and 5★ evolvability, while explicit loop termination stops runaway message storms.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Asserts EDA is an architectural style (not merely a pattern) and contrasts Request-Based (Figure 15-1, 6-month order history) vs. Event-Driven (auction bid) (pp. 362–364).
- Defines the 4 broker topology elements (initiating event, federated event broker with topics/AMQP topic exchanges/streams, event processor, derived event), relay-race analogy, full Retail Order Entry flow (Figures 15-2 & 15-3), and WARNING on Poison Events (pp. 365–371).
- Lists all 4 distinctions between Events and Messages plus the 4-phrase quiz (Flight 6557 = Message, cold front = Event, page 145 = Message, late for meeting = Event) (pp. 371–373).
- Illustrates multi-outcome Derived Events (Fraud Detection + Credit Limit, Figure 15-4) and Extensible Derived Events (`email_sent` + future `Email Analyzer`, Figure 15-5) (pp. 373–377).

**What we infer:**
- Adding a `causationId` or hop counter header to every derived event lets brokers and consumers detect accidental Poison Event cycles automatically before queues saturate.

*The Retail Order Entry flow, Poison Event warning, and 4-phrase Event vs. Message quiz are directly from pp. 367–377.*

### Worked Example (Created): Event vs. Message Classification & Poison-Event Prevention in Retail Order Entry (pp. 368–377)
- **Scenario:** Classifying real-world triggers into Events vs. Messages and preventing an infinite loop between `Inventory` and `Warehouse` while preserving extensible hooks like `email_sent`.
- **Implementation:** Route past-tense facts over pub/sub topics, imperative commands over queues, suppress reciprocal re-emission on `stock_replenished`, and keep `email_sent` published for future subscribers.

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

- **Outcome:** Zero runaway event loops, clean separation of commands from facts, and zero-edit extensibility for future analytics processors.

### How to Apply
1. Audit every trigger: use pub/sub topics for past-tense events and point-to-point queues for imperative commands.
2. Draw the derived-event graph and check every cycle (like Inventory ↔ Warehouse) to guarantee explicit termination against Poison Events.
3. Emit extensible derived events for completed actions (`email_sent`) even when no downstream listener exists yet.
- **Where to use:** Highly reactive, parallel, extensible domains where multiple independent subsystems react to business state transitions (e-commerce orders, fraud/credit checks, auctions).
- **When NOT to use:** Deterministic CRUD/query reads requiring synchronous certainty (e.g., fetching 6-month order history—use the Request-Based model).
- **Verification:** Are all topic names past-tense facts (zero imperative commands on topics), and is every cyclic processor pair protected against Poison Event loops?

### Trade-Offs & Common Mistakes
- **Emitting Extensible Derived Events with zero current listeners vs. emitting only actively subscribed events** Publishing unconsumed events costs negligible broker overhead while unlocking 5★ evolvability (new consumers like `Email Analyzer` attach later with zero upstream edits); skipping them saves trivial traffic at the cost of forcing upstream edits whenever new analytics or workflows emerge.
- [Anti-pattern] Poison Event Loop: two event processors mutually triggering each other's derived events forever (e.g., `Inventory` re-emitting `inventory_updated` after `Warehouse`'s `stock_replenished`).
- [Anti-pattern] Disguising imperative commands ("turn to page 145") as events simply by publishing them onto a pub/sub topic.

### Links
- [extends] **pipeline-architecture/sec-12-3-teams-ratings-use-cases**: Chapter 12 explicitly directs non-deterministic, dynamic branching workflows away from Pipeline Architecture and into Chapter 15's Event-Driven Architecture.
- [builds-on] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: Choreographed EDA relies on Chapter 9's asynchronous distributed communication model while introducing non-deterministic workflow trade-offs.

- **Search terms:** event-driven architecture EDA request-based model broker topology initiating event derived event extensible event poison event relay race events vs messages Flight 6557 cold front page 145 late meeting AMQP topic exchange stream pub/sub Email Analyzer

---

## §15.2 · Async Responsiveness & Quantum Untangling, Broadcast, Data vs. Key Payloads, Anemic Events & Swarm of Gnats (pp. 377–403)

> **Plain idea:** Asynchronous messaging slashes user wait time from 3,100 ms to 25 ms (Responsiveness vs. Performance) and untangles Dynamic Quantum Entanglement between systems, while pub/sub Broadcast enables semantic decoupling (e.g., stock tickers / CEP). Architects must then balance two spectra: Payload Granularity (Data-Based 500 KB fast/stamp-coupled vs. Key-Based 30 B consistent/DB-heavy, avoiding Anemic Events by sending changed + prior values) and Event Granularity (splitting coarse `fraud_checked` into `fraud_detected`/`no_fraud_detected` without sliding into a Swarm of Gnats).

**Asynchronous Responsiveness vs. Performance & Dynamic Quantum Entanglement (Figures 15-6..15-8, pp. 377–383):** On a product comment service taking **3,000 ms** (checking profanity, abusive phrases like *"slow thinker"*, and product relevance vs. political rants), synchronous REST makes the user wait **3,100 ms** (`50 ms + 3,000 ms + 50 ms`), whereas asynchronous messaging acknowledges acceptance in **25 ms** (backend still takes `3,025 ms`). This separates **Responsiveness** (time to notify the user the action is accepted) from **Performance** (making end-to-end execution faster, e.g., parallelizing analyzers/caching). Caveat: async error notification is harder (requiring registered user messaging or Workflow Event error repair). Critically, synchronous calls across systems cause **Dynamic Quantum Entanglement (Figure 15-7)**: `Portfolio Management` blocking synchronously on `Trade Order` binds both into **1 quantum** (shared availability, latency, and scaling). Replacing the sync call with an async queue + async confirmation channel (**Figure 15-8**) untangles them into **2 independent quanta**.

**Broadcast & Semantic Decoupling (Figure 15-9, pp. 383–385):** Broadcasting events (such as live stock-exchange ticker prices) powers eventual consistency and **Complex Event Processing (CEP)**. Because the publisher emits ticker prices with zero knowledge of who listens or what actions they take, EDA achieves **semantic decoupling**.

**Data-Based vs. Key-Based Event Payloads & Stamp Coupling (Figures 15-10..15-12, Table 15-1, pp. 385–396):** **Data-Based Payloads (Figure 15-10)** carry all order attributes (e.g., **45 attributes, 500 KB**) so `Payment` and `Inventory` never query the database—maximizing performance, responsiveness, scalability, and bounded-context isolation. **Costs:** (1) multiple systems of record risk stale/out-of-order overwrites (e.g., customer immediately fixes 100 items → 1 item or wrong shipping address while old event is still in flight); (2) strict (JSON Schema/GraphQL/class) vs. loose contracts, **vendor MIME type** versioning in headers, and brittle deprecation; (3) **Stamp Coupling (Figure 15-11):** `Inventory` uses only `item_id` and `quantity` (**30 bytes**), yet breaks when an unused address or `status` field changes—and at **500 orders/sec**, sending 500 KB burns **250,000 KB/s** vs. **15 KB/s** for 30 bytes (Fallacy #3: bandwidth is NOT infinite, and cloud bandwidth is expensive!). **Key-Based Payloads (Figure 15-12, `{"order_id": "123"}`)** flip the trade-off: single system of record, simple schema-less contracts, zero stamp coupling, tiny bandwidth—but every listener must query the database, hurting scale/performance and failing when DB access is restricted. **Table 15-1 (p. 395)** summarizes all 6 criteria, noting this is per-event, not all-or-nothing!

**Anemic Events (Figure 15-13, pp. 396–398) & Event Granularity / Swarm of Gnats (Figures 15-14..15-17, pp. 398–403):** Sending only `customer_id` on `profile_updated` creates an **Anemic Event**: Service 1 doesn't know *what changed*, Service 2 doesn't know *whether to respond*, and Service 3 doesn't know *prior values* (absent from most DBs). Fix: include updated fields **plus prior values** (middle of payload spectrum!). Separately, **event granularity** sits between two extremes: **Too coarse (Figure 15-14)**—emitting one generic `fraud_checked` forces `Credit Card Locking`, `Customer Notify`, and `Purchase Profile` to all wake up and parse the payload; splitting into **`fraud_detected` and `no_fraud_detected` (Figure 15-15)** provides routing context outside the payload. **Too fine-grained = Swarm of Gnats antipattern (Figure 15-16)**—emitting separate `bill-to updated`, `ship-to updated`, and `phone updated` events for one profile edit floods the broker and obscures workflows. **Fix (Figure 15-17):** combine related edits into one cohesive state-change event (`profile_updated`) carrying before/after values. Rule: scope derived events to the **processing outcome or cohesive state change**.

### Principle: Calibrate Both Payload Context and Event Granularity Along Their Spectra—Never Extremes
- **Rule:** Pick data-based vs. key-based payloads per event (never globally), include changed + prior values on update events to prevent Anemic Events, split coarse outcome events (`fraud_detected` vs. `no_fraud_detected`), and coalesce field-level edits to avoid Swarm of Gnats.
- **Rationale:** Avoids both wasted bandwidth/stamp coupling on bloated events and paralyzed listeners or broker storms from under- or over-fragmented events.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasts 3,100 ms sync REST vs. 25 ms async comment service (3,000 ms processing; profanity/abusive/context checks) defining Responsiveness vs. Performance (Figure 15-6, pp. 377–380).
- Defines Dynamic Quantum Entanglement using Portfolio Management & Trade Order (Figures 15-7 & 15-8) and Broadcast / CEP / Semantic Decoupling using stock tickers (Figure 15-9) (pp. 381–385).
- Contrasts Data-Based (45 attributes, 500 KB, vendor MIME versioning, Stamp Coupling 30 B vs. 500 KB -> 250,000 KB/s vs. 15 KB/s at 500 orders/sec) vs. Key-Based (`{"order_id": "123"}`) with Table 15-1 and Figures 15-10..15-12 (pp. 385–396).
- Defines Anemic Events (Figure 15-13, Service 1/2/3 questions; fix = updated + prior values), coarse `fraud_checked` vs. `fraud_detected`/`no_fraud_detected` (Figures 15-14 & 15-15), and Swarm of Gnats (`bill-to`/`ship-to`/`phone updated` vs. single `profile_updated` with before/after values, Figures 15-16 & 15-17) (pp. 396–403).

**What we infer:**
- For update events, sending a structured `{ customerId, changes: { field: { before, after } } }` envelope hits the exact sweet spot between key-based minimalism, stamp-coupling restraint, and zero anemic ambiguity.

*The 500 orders/sec bandwidth math and `profile_updated` scenario come directly from pp. 391–403; the JSON envelope below is a created example realizing the book's mid-spectrum fix.*

### Worked Example (Created): Mid-Spectrum `profile_updated` Event Envelope & Bandwidth Math (pp. 391, 397, 403)
- **Scenario:** A customer updates billing address, shipping address, and phone number in one form submit. Avoid Anemic Events (ID only), Stamp Coupling (500 KB full record), and Swarm of Gnats (3 micro-events).
- **Implementation:** Emit a single cohesive `profile_updated` event containing the customer key plus only the mutated fields with explicit `before` and `after` values.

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

- **Outcome:** Service 1 sees exactly what changed, Service 2 decides immediately whether to act, Service 3 gets prior values, and the broker sees 1 compact event instead of 3 gnats.

### How to Apply
1. Use async channels whenever the user only needs quick acceptance (responsiveness) or to untangle two systems into separate quanta.
2. Choose data-based vs. key-based per event using Table 15-1 (scale/restricted DB -> data-based; frequent schema changes/bandwidth/single SoR -> key-based).
3. Check every update event for anemic ambiguity (add before/after deltas) and audit event types for overly coarse flags vs. Swarm of Gnats.
- **Where to use:** High-throughput event streams, stock tickers/CEP, e-commerce order processing, and cross-system quantum decoupling.
- **When NOT to use:** Avoid key-based payloads when consumers lack DB access across bounded contexts; avoid 500 KB data-based payloads when cloud bandwidth or frequent schema churn dominates.
- **Verification:** Have you measured unused fields in data-based payloads (stamp coupling), verified update events carry before/after context, and checked for per-field Swarm of Gnats?

### Trade-Offs & Common Mistakes
- **Data-Based Event Payloads vs. Key-Based Event Payloads (Table 15-1, p. 395)** Data-based payloads excel at performance, scalability, and restricted DB access but fail on contract management, stamp coupling, bandwidth utilization, and system fragility; key-based payloads invert all six criteria cleanly—making per-event selection essential.
- [Anti-pattern] Anemic Event: firing `profile_updated` with only `customer_id`, leaving listeners unable to tell what changed, whether to react, or what prior values were.
- [Anti-pattern] Swarm of Gnats: exploding one cohesive profile update into separate `bill-to`, `ship-to`, and `phone` micro-events that flood brokers and hide system flow.
- [Anti-pattern] Stamp Coupling: shipping 500 KB / 45-attribute orders to an Inventory service that reads only 30 bytes (`item_id`, `quantity`).

### Links
- [implements] **scope-of-architecture-characteristics/sec-7-2-architectural-quanta**: Figures 15-7 and 15-8 operationalize Chapter 7's definition of dynamic synchronous coupling by showing how async queues untangle Dynamic Quantum Entanglement.
- [extends] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: The 250,000 KB/s vs. 15 KB/s stamp-coupling calculation directly illustrates Chapter 9's Fallacy #3 ('Bandwidth is infinite').

- **Search terms:** asynchronous responsiveness vs performance 3100ms 25ms Dynamic Quantum Entanglement Portfolio Management Trade Order broadcast CEP semantic decoupling data-based key-based Table 15-1 stamp coupling 500KB 30 bytes vendor MIME anemic event Swarm of Gnats fraud_checked

---

## §15.3 · Reactive Error Handling (Workflow Event), Zero-Loss Event Forwarding & Request-Reply Messaging (pp. 403–419)

> **Plain idea:** Three operational mechanics make production EDA safe: (1) the Reactive Workflow Event pattern delegates malformed async messages (like `8756 SHARES`) immediately to a Workflow Processor for automated/AI or human-dashboard repair without stalling the main queue; (2) the Event Forwarding pattern plugs all 3 data-loss gaps using synchronous send + persistent queues, client acknowledge mode, and ACID commits + Last Participant Support (LPS); and (3) pseudo-synchronous Request-Reply uses a Request queue + Reply queue, preferring Correlation ID (CID) message selectors over per-request temporary queues.

**Reactive Architecture Workflow Event Pattern (§15.2.8, Figures 15-18 & 15-19, pp. 403–409):** Handling async errors without blocking subsequent queued messages relies on **delegation, containment, and repair** via a **workflow delegate (`Workflow Processor`)**. If the consumer hits an error, it immediately delegates the failed payload + exception info to an error channel and advances to the next message, preserving responsiveness. The `Workflow Processor` attempts deterministic or **ML/AI programmatic repair** and resubmits to the original queue; unfixable messages route to a **human operator dashboard** (resubmitting via `reply-to` header). **Book AAPL Trade Walkthrough (pp. 405–409, Figure 15-19):** Contract `ACCOUNT(String),SIDE(String),SYMBOL(String),SHARES(Long)` receives a basket where trade #4 is `2WE35HF6DHF,BUY,AAPL,8756 SHARES` → `TradePlacement` throws `java.lang.NumberFormatException`, delegates to `Trade Placement Error`, and continues processing trades #5–#6; `Trade Placement Error` strips `"SHARES"` → `8756` and resubmits, and `TradePlacement` succeeds! **Ordering caveat (p. 409):** resubmitted messages execute **out of order** (critical if `SELL IBM` must precede `BUY AAPL` in the same brokerage account). **Solution:** hold subsequent trades for that brokerage account in a temporary **FIFO** queue until the repaired trade finishes.

**Preventing Data Loss — Event Forwarding Pattern (§15.2.9, Figures 15-20 & 15-21, pp. 409–413):** Channels commonly run on **AMQP** brokers (**Amazon SNS, RabbitMQ, Solace, Azure Event Hubs**—exchange + binding rules routing to per-consumer queues), **Jakarta Messaging (JMS)** topics configured with **durable subscribers** (broker holds events while subscriber is offline), or **Apache Kafka** streaming (which uses distinct zero-loss techniques). **Figure 15-20** pinpoints **three data-loss opportunities** between Processor A → Broker → Processor B → DB, each eliminated by **Event Forwarding (Figure 15-21)**: (1) *Processor A or broker crashes before delivery* → **Synchronous send** (blocking wait until broker acknowledges disk write) + **Persistent queues** (guaranteed delivery persisted to disk/DB alongside memory); (2) *Processor B dequeues and crashes before finishing* (default auto-ack deletes immediately!) → **Client acknowledge mode** (keeps message on queue tagged with client ID so no sibling consumer grabs it, surviving B's crash); (3) *Processor B fails to write to DB* → **ACID database commit** + **Last Participant Support (LPS)** removing the message from the persistent queue ONLY after the DB commit completes.

**Request-Reply / Pseudo-Synchronous Processing (§15.2.10, Figures 15-22..15-24, pp. 413–419):** When an event processor needs an immediate answer (e.g., confirmation ID), EDA uses a **Request queue** + **Reply queue** (**Figure 15-22**): producer posts asynchronously, optionally does local work, then performs a blocking wait on the Reply queue. Two implementations exist: **(1) Correlation ID (CID) + Message Selector (Figure 15-23 — RECOMMENDED):** (Step 1) Producer sends `ID: 124 | CID: NULL`; (Step 2) Producer blocks on shared Reply queue with selector `WHERE CID = 124` (ignoring `ID: 855/CID: 120` and `ID: 856/CID: 122`); (Step 3–5) Consumer processes `124` and publishes reply `ID: 857 | CID: 124`; (Step 6) Selector matches and wakes producer. **(2) Temporary Reply Queue (Figure 15-24):** (Step 1) Producer creates dedicated temporary queue `Q998` and sends `ID: 124 | REPLY-TO: Q998`; (Step 2) Producer blocks on `Q998` (no selector needed); (Step 3) Consumer replies `ID: 857` to `Q998`; (Step 4) Producer receives reply and deletes `Q998`. Although simpler, creating and deleting a queue per request severely degrades broker performance under high volume and concurrency—hence the authors recommend **Correlation ID**.

### Principle: Delegate Async Errors Off the Hot Path, Close All 3 Data-Loss Gaps & Prefer Correlation IDs over Temp Queues
- **Rule:** Use the Workflow Event pattern for non-blocking async error repair (with per-account FIFO queues when order matters), enforce Synchronous Send + Persistent Queues + Client Ack + ACID/LPS for zero data loss, and choose Correlation ID selectors for request-reply messaging.
- **Rationale:** Eliminates head-of-line queue blocking, silent message drops, and broker thrashing under peak concurrency.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Details Reactive Architecture Workflow Event pattern (delegation, containment, programmatic/ML/AI or human dashboard repair) and the 6-step AAPL trade `2WE35HF6DHF,BUY,AAPL,8756 SHARES` `NumberFormatException` walkthrough plus per-account FIFO ordering fix (Figures 15-18 & 15-19, pp. 403–409).
- Cites AMQP brokers (Amazon SNS, RabbitMQ, Solace, Azure Event Hubs), JMS durable subscribers, and Kafka, then maps the 3 data-loss points (Figure 15-20) to Event Forwarding mitigations: synchronous send, persistent queues, client acknowledge mode, ACID commit, and Last Participant Support (Figure 15-21, pp. 409–413).
- Contrasts Request-Reply pseudo-synchronous processing via Correlation ID + message selector (`ID 124 / CID 124`, Figure 15-23, recommended) vs. Temporary Queue (`Q998` via `reply-to`, Figure 15-24, hurts broker under high concurrency) (pp. 413–419).

**What we infer:**
- Remember that using Request-Reply messaging—even though it runs over asynchronous queues—re-introduces synchronous blocking and binds Producer and Consumer into ONE architectural quantum (explicitly confirmed on pp. 455–456).

*The AAPL basket trade data, `NumberFormatException`, Event Forwarding checklist, and CID=124 / Q998 sequences come directly from pp. 406–419.*

### Worked Example (Created): AAPL Basket Trade Workflow-Event Repair & Zero-Loss Event Forwarding Sequence (pp. 406–417)
- **Scenario:** Processing an async basket of AAPL trades containing a malformed `8756 SHARES` string while guaranteeing zero dropped trades across network, broker, consumer, and DB failures.
- **Implementation:** Delegate the `NumberFormatException` immediately to `Trade Placement Error`, guard every hop with Event Forwarding (Sync Send + Persistent Queue + Client Ack + ACID/LPS), and use CID=124 selectors if a synchronous confirmation ID is required.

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

- **Outcome:** Bad messages never stall healthy trades, zero messages vanish across crashes, and shared CID reply queues sustain high-concurrency lookups without broker queue churn.

### How to Apply
1. Wire an error channel + Workflow Processor (plus human dashboard fallback) to every async consumer that ingests external or messy payloads.
2. Turn on Synchronous Send, Persistent Queues (or JMS durable subscribers), Client Acknowledge Mode, and ACID + LPS on every mission-critical hop.
3. When Request-Reply is unavoidable, use a shared Reply queue with Correlation ID selectors (`WHERE CID = <origID>`) instead of temporary queues.
- **Where to use:** Financial trading, order fulfillment, payments, and any mission-critical async EDA workflow where message drops or head-of-line stalls are unacceptable.
- **When NOT to use:** Avoid Request-Reply messaging when pure fire-and-forget suffices (Request-Reply re-entangles quanta); skip heavy disk persistence only for ephemeral high-rate telemetry where drops are acceptable.
- **Verification:** Have you disabled default auto-ack in favor of client acknowledge + LPS, tested consumer crash-recovery before DB commit, and verified Workflow Processor repair does not violate per-entity FIFO ordering?

### Trade-Offs & Common Mistakes
- **Correlation ID + Message Selector vs. Temporary Reply Queue (Request-Reply, pp. 415–419)** Temporary queues are simpler to code (no selector needed), but forcing the broker to create and destroy a queue per request crushes throughput and responsiveness under high volume; Correlation ID selectors reuse one shared reply queue cleanly.
- [Anti-pattern] Leaving brokers in default auto-acknowledge mode on critical queues, silently losing events whenever a consumer crashes mid-processing.
- [Anti-pattern] Debugging or retrying malformed messages inline inside the hot consumer thread, stalling every healthy message behind it in the queue.
- [Anti-pattern] Creating and deleting temporary reply queues per request under high-concurrency traffic.

### Links
- [related] **event-driven-architecture/sec-15-6-ratings-request-vs-event-and-auction-case-study**: Section 15.6 explicitly explains how Request-Reply messaging binds producer and consumer into a single architectural quantum even over async queues.

- **Search terms:** Workflow Event pattern reactive error handling delegation containment repair AAPL 8756 SHARES NumberFormatException FIFO ordering Event Forwarding data loss AMQP SNS RabbitMQ Solace Azure Event Hubs JMS durable subscriber synchronous send persistent queues client acknowledge auto-ack ACID Last Participant Support LPS request-reply pseudo-synchronous Correlation ID CID selector temporary queue Q998

---

## §15.4 · Mediated (Orchestrated) Event-Driven Topology, Camel/BPEL/BPM Delegation & 5-Step Walkthrough (pp. 420–438)

> **Plain idea:** When choreographed Broker EDA lacks workflow control, state tracking, or error recovery, the Mediator Topology introduces domain-scoped Event Mediators that orchestrate steps by sending point-to-point command messages to dedicated queues and awaiting acknowledgements. Architects route all events through a Simple Mediator (Apache Camel, Mule ESB, Spring Integration) and delegate Hard dynamic flows to BPEL (Apache ODE, Oracle BPEL) and Complex long-running human-approval flows to BPM (jBPM)—trading a bit of peak performance/decoupling for workflow control and restartability.

**Mediator Topology Architecture (Figure 15-25, pp. 420–422):** Addressing choreographed EDA's workflow-control and error-handling gaps, the **Mediator Topology** comprises five components: **initiating event**, **event queue**, **event mediator**, **event channels** (typically dedicated point-to-point queues), and **event processors**. Crucially, Mediated EDA primarily sends **messages (commands like `ship_order`)** rather than broadcast events: processors execute commands and reply to the mediator, **without** broadcasting derived events to the rest of the system. Production deployments use **multiple domain-scoped mediators** (e.g., Customer mediator + Order mediator) to eliminate a single point of failure and increase throughput.

**Three Mediator Complexity Tiers & Delegation Pattern (Figure 15-26, pp. 421–425):** Choose the mediator engine by workflow complexity: (1) **Simple Event Mediator** (custom Java/C# routing code in **Apache Camel, Mule ESB, or Spring Integration**) for straightforward orchestration and error handling; (2) **Hard Event Mediator** (**BPEL** — *Business Process Execution Language* XML engines like **Apache ODE** or **Oracle BPEL Process Manager**, built via GUI tools) for complex conditionals, dynamic routing, multicasting, and structured error directives; and (3) **Complex Event Mediator** (**BPM** — *Business Process Management* like **jBPM**) for **long-running transactions requiring human intervention** (e.g., pausing a `place_trade` exceeding a share threshold until a senior trader manually approves it). Because real systems mix all three, **Figure 15-26** recommends sending **every** initiating event through a **Simple Event Mediator**, which executes simple flows itself and delegates Hard/Complex events to BPEL/BPM!

**5-Step Retail Order Mediator Walkthrough (Figures 15-27..15-32, pp. 425–437):** Steps progress **serially** (1 → 2 → 3 → 4 → 5) while commands **within Steps 2, 3, and 4 execute concurrently**: **Step 1 (Fig 15-28):** sends `create-order` to `Order Placement` and receives Order ID ack; **Step 2 (Fig 15-29):** fires 3 parallel commands (`email-customer` placed, `apply-payment`, `adjust-inventory`) and waits for ALL 3 acks; **Step 3 (Fig 15-30):** fires 2 parallel commands (`fulfill-order` to `Order Fulfillment`, `order-stock` to `Warehouse`) and waits for acks; **Step 4 (Fig 15-31):** fires 2 parallel commands (`email-customer` ready for shipment, `ship-order` to `Shipping`); **Step 5 (Fig 15-32):** sends final contextual `email-customer` (shipped) and clears workflow state.

**Error Recovery, Hybrid Models & Trade-Offs (pp. 437–438):** Because the mediator owns workflow state in its persistent store, if `apply-payment` fails (expired credit card), the mediator **halts before Step 3**, persists state, and **restarts right at Step 3** once payment succeeds! **Trade-offs:** (1) hard to declaratively model highly dynamic edge cases—many systems therefore use a **Hybrid Mediator + Broker** model (mediator for general workflow, choreographed events for stockouts/dynamic exceptions); (2) mediators must scale alongside processors and can become bottlenecks; (3) tighter coupling and slightly lower performance/scalability than pure Broker EDA. Bottom line: **workflow control & error recovery vs. peak performance & scalability**.

### Principle: Match Mediator Weight to Workflow Complexity & Combine Mediator Control with Broker Dynamism
- **Rule:** Route initiating events through domain-scoped Simple Mediators (Camel/Mule/Spring Integration), delegate only truly complex conditional or human-in-the-loop workflows to BPEL/BPM, and pair Mediated EDA with Choreographed Broker events for dynamic exceptions.
- **Rationale:** Avoids spending months building BPM machinery for simple flows while delivering stateful pause/resume error recovery where choreographed events fall short.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines the 5-component Mediator Topology using point-to-point command messages, domain-scoped mediators (Customer, Order) to avoid SPOF, and zero processor-to-processor derived broadcasts (Figure 15-25, pp. 420–422).
- Classifies mediators into Simple (Apache Camel, Mule ESB, Spring Integration), Hard/BPEL (Apache ODE, Oracle BPEL Process Manager), and Complex/BPM (jBPM for long-running human approvals like `place_trade`) with the Simple-first delegation model (Figure 15-26, pp. 421–425).
- Walks through all 5 serial/parallel order steps (Figures 15-27..15-32), expired-card pause/resume at Step 3, Hybrid Mediator+Broker pattern, and the workflow-control vs. peak-performance trade-off (pp. 425–438).

**What we infer:**
- Modern workflow orchestrators such as Temporal, Camunda, or AWS Step Functions occupy the same architectural slot as BPEL/BPM mediators in Figure 15-26—providing durable state machines with pause/resume recovery.

*The 5-step retail order mediator sequence, expired-card pause/resume at Step 3, and Camel/BPEL/jBPM delegation tiers come directly from Figures 15-25..15-32 and pp. 420–438.*

### Worked Example (Created): 5-Step Mediated Order Workflow with Expired-Card Pause/Resume Recovery (Figs 15-27..15-32)
- **Scenario:** An Order Mediator orchestrates book checkout across 7 processors. At Step 2, `Payment` returns an expired-card error while `Inventory` and `Notification` succeed.
- **Implementation:** Because the mediator waits for all three Step 2 acknowledgements before firing Step 3, it halts progression, persists order state in its own data store, and resumes cleanly at Step 3 once payment succeeds.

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

- **Outcome:** Order Fulfillment never packs or ships an unpaid order—solving choreographed EDA's biggest error-recovery weakness while still running parallel commands within each stage.

### How to Apply
1. Split mediators by business domain (Customer mediator, Order mediator) so no single mediator becomes a SPOF or global bottleneck.
2. Classify workflows into Simple (Camel/Mule/Spring Integration), Hard (BPEL), and Complex human-in-the-loop (BPM/jBPM) using Figure 15-26's delegation model.
3. Adopt a Hybrid Mediator + Broker model when general steps are structured but exceptions (stockouts) need dynamic event reactions.
- **Where to use:** Multi-step business processes requiring strict step ordering, persistent state tracking, pause/resume error recovery, or human approvals.
- **When NOT to use:** Ultra-low-latency fire-and-forget broadcast streams (like live auction ticks or stock tickers) where a central mediator would only add bottleneck latency.
- **Verification:** Are mediators partitioned by domain (never one global monolith mediator), and are simple workflows kept out of heavy BPM engines?

### Trade-Offs & Common Mistakes
- **Choreographed Broker Topology vs. Orchestrated Mediator Topology (pp. 437–438)** Broker delivers maximum decoupling, peak throughput, scalability, and dynamic extensibility, but lacks workflow state, error coordination, and restartability; Mediator delivers explicit workflow control, persistent state, and pause/resume error recovery at the cost of mediator scaling bottlenecks, tighter coupling, and slightly lower peak performance.
- [Anti-pattern] Deploying one giant centralized Event Mediator for the entire company instead of domain-scoped mediators, creating a single point of failure and scaling bottleneck.
- [Anti-pattern] Using a heavyweight BPM engine (jBPM) for simple routing flows that Apache Camel could implement in days—or forcing Camel to manage month-long human-approval trades.

### Links
- [related] **pipeline-architecture/sec-12-3-teams-ratings-use-cases**: Apache Camel appears both as a Pipeline mediator in Chapter 12 and as the canonical Simple Event Mediator in Chapter 15.

- **Search terms:** mediated event-driven architecture mediator topology event mediator point-to-point commands Apache Camel Mule ESB Spring Integration BPEL Apache ODE Oracle BPEL BPM jBPM place_trade human approval delegation 5 steps pause resume hybrid broker

---

## §15.5 · EDA Data Topologies (Monolithic, Domain, Dedicated), Cloud, Common Risks, Observability Governance & Team Topologies (pp. 438–454)

> **Plain idea:** EDA supports three data topologies—Monolithic DB (zero sync calls, 1 quantum, DB bottleneck), Domain DB (better isolation/backpressure, risk of cross-domain sync calls), and Dedicated DB-per-Processor (highest fault/scale/change isolation, highest cost & risk of pervasive sync calls). Cloud platforms fit EDA naturally; governance is largely non-structural (observability logs & governance mesh tracking contract churn, unused stamp-coupling fields, and illicit synchronous calls), while Complicated-subsystem and Platform teams thrive far better than Enabling or large Stream-aligned teams.

**Three EDA Data Topologies & the Synchronous-Call Trap (Figures 15-33..15-38, pp. 438–450):** Using a 5-processor order flow (`Order Placement`, `Payment`, `Inventory`, `Order Fulfillment`, `Shipping`, **Figure 15-33**) where `Order Placement` must look up **current book stock** and **customer shipping options**: (1) **Monolithic DB Topology (Figure 15-34, pp. 440–442):** Most common; any processor queries data directly with **zero synchronous inter-processor calls**, while event channels act as backpressure. **Trade-offs:** poor fault tolerance (central DB outage downs all processors), DB concurrency scaling bottleneck, multi-processor schema change coordination, and forces **1 architectural quantum**. (2) **Domain DB Topology (Figures 15-35 & 15-36, pp. 442–446):** Groups processors into domains (`Order DB` vs. `Fulfill DB`). If `Fulfill DB` goes down, `Order Placement` stays up and `payment_applied` queues as backpressure; schema changes and DB scaling stay scoped per domain. **Trap (Figure 15-36):** `Order Placement` queries `Order DB` for stock, but must make a **synchronous call to `Shipping`** for shipping options—eroding fault tolerance and scalability! If cross-domain sync calls pile up, merge domains or revert to monolithic DB. (3) **Dedicated DB-per-Processor Topology (Figures 15-37 & 15-38, pp. 446–450):** Highest fault tolerance, scalability, and change control—but costly AND forces `Order Placement` into **synchronous calls to BOTH `Inventory` and `Shipping` (Figure 15-38)**! Best only when processors are genuinely self-contained.

**Cloud (§15.4, p. 450) & Four Common Risks (§15.5, pp. 450–451):** Cloud platforms match EDA's decoupled, elastic shape seamlessly via managed async services. Four **common risks**: (1) **Non-deterministic side effects** (unexpected derived events or missed responses); (2) **Static coupling & system fragility** via event payload contracts (hard to know every consumer before altering a contract); (3) **Excessive synchronous communication** (destroying EDA's core superpowers—signals EDA may be the wrong style); and (4) **Global state management** (very hard to determine whether an initiating event has finished or its current state across parallel async branches, even if the initiator tries subscribing to a "final" event).

**Observability Governance (§15.6, pp. 451–452):** Most EDA governance is **non-structural**, relying on **observability logs inside an overarching governance mesh** (some metrics collected manually). Two forms of structural decay require active tracking: (1) **Static coupling:** monitor event payload **contract rate of change** (especially dangerous on schema-less contracts given how hard end-to-end non-deterministic testing is) and continuously log **unused payload fields** at consumers to shrink contracts, save bandwidth, and curb **stamp coupling**; (2) **Dynamic coupling:** write automated fitness functions tracking **synchronous calls** between event processors via logs, source-code annotations, or standardized custom sync wrapper libraries—requiring review for every sync call, especially in Domain or Dedicated DB topologies.

**Team Topology Considerations (§15.7, pp. 452–454):** EDA is primarily **technically partitioned** across processors, channels, brokers, and DBs. **Stream-aligned teams:** struggle increasingly as EDA grows because one domain change modifies multiple processors and rewires derived events. **Enabling teams:** work **poorly** in EDA—experimentation inside an event flow disrupts stream teams' mental model and triggers excessive cross-team coordination. **Complicated-subsystem teams:** work **well**—complex algorithms isolate cleanly into dedicated event processors coordinating only on static event contracts. **Platform teams:** work **well**—managing brokers, event hubs, event buses, and channel infrastructure as shared platform capabilities.

### Principle: Choose the Most Isolated Data Topology That Avoids Synchronous Cross-Processor Queries—and Govern Sync & Stamp Decay
- **Rule:** Audit every event processor's read dependencies before splitting databases (merging domains if synchronous queries proliferate), and monitor unused payload fields plus illicit synchronous calls continuously via an observability governance mesh.
- **Rationale:** Preserves EDA's asynchronous decoupling and backpressure while stopping silent static/dynamic architectural decay.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Compares Monolithic DB (Figure 15-34), Domain DB (Figures 15-35 & 15-36, sync call to Shipping), and Dedicated DB-per-Processor (Figures 15-37 & 15-38, sync calls to Inventory & Shipping) on the 5-processor baseline (Figure 15-33) (pp. 438–450).
- Notes natural cloud alignment (§15.4) and details all 4 common risks: non-deterministic side effects, static contract fragility, excessive synchronous calls, and global state tracking (§15.5) (pp. 450–451).
- Defines non-structural observability/governance-mesh monitoring for contract churn, unused payload fields (stamp coupling), and synchronous-call fitness functions via logs/annotations/custom sync libraries (§15.6) (pp. 451–452).
- Evaluates all 4 Team Topologies: Stream-aligned (harder at scale), Enabling (poor fit), Complicated-subsystem (strong fit), and Platform (strong fit for brokers/hubs/buses) (§15.7) (pp. 452–454).

**What we infer:**
- When Dedicated or Domain DBs force `Order Placement` to query `Shipping` or `Inventory` synchronously, materializing local read-only projections (via CQRS / subscribed `inventory_updated` & `shipping_rules_updated` events) eliminates the sync calls while keeping separate databases.

*The Monolithic / Domain / Dedicated DB comparison and observability governance hooks come directly from Figures 15-33..15-38 and pp. 438–452.*

### Worked Example (Created): Observability Governance Mesh: Tracking Stamp Coupling & Illicit Synchronous Calls in EDA (p. 452)
- **Scenario:** After splitting `Order DB` from `Fulfill DB`, teams suspect `Order Placement` is sneaking synchronous HTTP calls to `Shipping` and consumers are ignoring 80% of `order_placed` fields.
- **Implementation:** Instrument consumer deserializers to emit field-access telemetry (flagging unused fields for contract pruning) and wrap sync clients with a tagged `@SyncCrossDomainCall` metric audited by a continuous fitness function.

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

- **Outcome:** Catches silent contract bloat and accidental synchronous re-coupling before they erode EDA's 5★ fault tolerance and 4★ scalability.

### How to Apply
1. Map every processor's read queries BEFORE choosing Monolithic, Domain, or Dedicated DB topology.
2. Stand up an observability governance mesh tracking contract churn, unused payload fields, and any synchronous processor-to-processor calls.
3. Assign broker/hub/channel infrastructure to Platform teams and isolate specialized analytics/algorithms in Complicated-subsystem event processors.
- **Where to use:** Cloud-native EDA systems scaling across multiple teams where database topology choices and runtime observability govern long-term architectural health.
- **When NOT to use:** Avoid Dedicated DB-per-Processor when processors constantly read each other's tables synchronously (prefer Domain DB, Monolithic DB, or async local projections).
- **Verification:** Can your observability mesh report every synchronous inter-processor call and every unused event-payload field in production?

### Trade-Offs & Common Mistakes
- **Monolithic DB vs. Domain DB vs. Dedicated DB-per-Processor in EDA (Figs 15-34..15-38)** Moving from Monolithic -> Domain -> Dedicated steadily raises fault tolerance, DB scalability, and schema change isolation, while steadily increasing database cost and the risk of cross-processor synchronous calls that destroy EDA decoupling.
- [Anti-pattern] Adopting Database-per-Processor blindly without auditing read dependencies, resulting in a mesh of synchronous REST calls across an 'event-driven' system (Figure 15-38).
- [Anti-pattern] Relying on Enabling teams to inject experiments into a large choreographed EDA event graph without tight stream-team alignment.

### Links
- [contrasts-with] **service-based-architecture/sec-14-2-data-cloud-risks-governance-teams**: Both styles offer monolithic, domain, and per-service DB topologies, but Service-Based prefers shared DBs for ACID transactions whereas EDA focuses on preventing synchronous inter-processor coupling.

- **Search terms:** EDA data topologies monolithic database domain database dedicated database per processor synchronous calls backpressure cloud risks global state governance observability mesh stamp coupling unused fields team topologies enabling complicated-subsystem platform

---

## §15.6 · 2nd Edition Characteristic Ratings, Request-Based vs. Event-Driven Selection (Table 15-2) & Go, Going, Gone Auction Case Study (pp. 454–462)

> **Plain idea:** Rated in the 2nd Edition at Cost `$$$`, Technical partitioning, `1 to many` quanta, EDA achieves three 5★ superpowers—Evolvability, Responsiveness, and Fault tolerance—plus 4★ Modularity, Maintainability, and Scalability (capped at 4★ instead of 5★ by the database), trading away Simplicity (2★) and Testability (2★, exploding non-deterministic event trees). Choose EDA over Request-Based models (Table 15-2) for flexible, action-driven, bursty real-time systems like the *Go, Going, Gone* online auction (`Bid Capture` → `bid_placed` → `Auctioneer`, `Bid Streamer`, `Bidder Tracker`).

**Exact 2nd Edition Ratings & Quanta Nuances (§15.8, Figure 15-39, pp. 454–458):** EDA is primarily **technically partitioned** (a domain spans multiple processors, brokers, contracts, and topics) with **Cost `$$$`** and **`1 to many` architectural quanta**. Crucially, **two factors collapse EDA back into 1 quantum** even over async queues: (1) multiple processors sharing a **single database instance**, or (2) **Request-Reply messaging** where Processor A blocks waiting for Processor B's immediate reply (e.g., an Order ID). **Superpowers (Figure 15-39, p. 455):** **Evolvability `5★`** (extensible derived-event hooks allow adding features with zero edits to existing processors/infra), **Responsiveness `5★`** (async communication + high parallelism), **Fault tolerance `5★`** (decoupled async processors queue events when downstream services are offline), plus **Modularity `4★`**, **Maintainability `4★`**, and **Scalability `4★`** (programmatic load balancing via **competing consumers and consumer groups**—capped at 4★ rather than 5★ due to the database; see Ch. 16 Space-Based for 5★!). **Deployability & Elasticity sit at `3★`**. **Weaknesses:** **Simplicity `2★`** and **Testability `2★`**—non-deterministic **event tree diagrams** explode into hundreds or thousands of scenarios! Additional hard trade-offs: poor global workflow control, error-handling isolation without a mediator (e.g., `Payment` fails while `Inventory` still decrements stock!), and extreme difficulty of **recoverability / restartability** (cannot simply replay an initiating event after other async actions already executed).

**Choosing Request-Based vs. Event-Driven Models (§15.8.1, Table 15-2, pp. 458–459):** Choose **Request-Based** for well-structured, data-driven queries (e.g., fetching customer profiles) where workflow certainty and control are paramount; choose **Event-Driven** for flexible, action-based workflows demanding high responsiveness, scale, and complex dynamic user processing. **Table 15-2 (p. 459)** contrasts all **7 advantages** (better response to dynamic user content, better scalability & elasticity, improves agility & change management, better adaptability & extensibility, better responsiveness & performance, better real-time decision making, reacts better to situational awareness) against all **4 trade-offs** (only supports eventual consistency, less control over processing flow, less certainty over event-flow outcome, difficult to test and debug).

**Online Auction Case Study — *Go, Going, Gone* (§15.9, Figure 15-40, pp. 459–462):** Online auctions have unknown bidder counts and intense closing-bell bursts—and conceptually, placing a bid (*"I bid $100 for that item"*) is an **event**, not a request! In **Figure 15-40**, **`Bid Capture`** receives the initiating bid, checks if it exceeds the previous bid, and fires **`bid_placed`** → three processors react concurrently: (1) **`Auctioneer`** updates the live auction website with the new asking price; (2) **`Bid Streamer`** streams the bid live to the site's bid history or individual bidders; and (3) **`Bidder Tracker`** persists bidder and bid into the database for tracking and auditing. Closing guidance (pp. 461–462): weigh EDA's complexity carefully—if most business processing is request-based, consider **Microservices (Ch. 18)** instead.

### Principle: Pay EDA's 2★ Simplicity/Testability Tax Only When You Need Its 5★ Evolvability, Responsiveness & Fault Tolerance
- **Rule:** Use Table 15-2 to match action-driven, real-time, bursty systems (like online auctions) to EDA—and route structured, deterministic, request-driven workloads to Service-Based or Microservices instead.
- **Rationale:** Prevents paying `$$$` operational cost and non-deterministic debugging pain on workloads that never needed async broadcast fan-out.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Publishes exact 2nd Edition ratings in Figure 15-39 (p. 455): Cost `$$$`, Technical, `1 to many` quanta, Simplicity 2★, Modularity 4★, Maintainability 4★, Testability 2★, Deployability 3★, Evolvability 5★, Responsiveness 5★, Scalability 4★, Elasticity 3★, Fault tolerance 5★.
- Explains why shared DB and Request-Reply collapse quanta to 1, why Scalability is 4★ (competing consumers/consumer groups, limited by DB vs. Ch. 16 Space-Based 5★), why Testability is 2★ (event tree diagrams), and why Payment-failure/replay recoverability is hard (pp. 455–458).
- Provides full Table 15-2 (7 advantages vs. 4 trade-offs of Event-Driven vs. Request-Based) (pp. 458–459).
- Walks through the *Go, Going, Gone* online auction example (`Bid Capture` -> `bid_placed` -> `Auctioneer`, `Bid Streamer`, `Bidder Tracker`, Figure 15-40) and advises Microservices (Ch. 18) for predominantly request-based workloads (pp. 459–462).

**What we infer:**
- Because EDA hits 5★ Evolvability/Responsiveness/Fault Tolerance while struggling on deterministic CRUD queries, many real-world platforms run a hybrid: Request-Based APIs for profile/catalog reads + Choreographed EDA for order, bid, and telemetry flows.

*The *Go, Going, Gone* online auction fan-out architecture and competing-consumers scaling pattern come directly from Figure 15-40 and pp. 456–461.*

### Worked Example (Created): *Go, Going, Gone* Online Auction Fan-Out with Competing Consumers (Figure 15-40, pp. 459–461)
- **Scenario:** In the final 60 seconds of a timed auction, thousands of bidders concurrently submit bids (`"I bid $100 for that item"`). The site must update live asking prices, stream real-time bid feeds, and record an immutable audit log simultaneously.
- **Implementation:** Treat each bid as an initiating event handled by `Bid Capture`, broadcast `bid_placed` to a pub/sub topic, and attach competing-consumer groups for `Auctioneer`, `Bid Streamer`, and `Bidder Tracker`.

```text
Bidder ("I bid $100") -> [Bid Capture] --(if > prior bid)--> Topic: [bid_placed]
  ├── Consumer Group 1: [Auctioneer xN]     -> updates live Auction website asking price
  ├── Consumer Group 2: [Bid Streamer xN]   -> pushes live bid history to website / bidders
  └── Consumer Group 3: [Bidder Tracker xN] -> persists bidder + bid to Audit DB (async backend)
  (Note: If Bidder Tracker DB slows down during closing burst, Bid Capture & Auctioneer stay 5★ responsive!)
```

- **Outcome:** Delivers 5★ responsiveness and fault tolerance plus 4★ scalability during closing-bell spikes, while allowing future fraud or recommendation processors to subscribe to `bid_placed` with zero code changes.

### How to Apply
1. Evaluate your workload against Table 15-2: confirm event-driven advantages (real-time reaction, situational awareness, 5★ responsiveness/evolvability) outweigh eventual consistency and 2★ testability.
2. Scale hot event processors independently using competing consumers / consumer groups while keeping DB bottlenecks in view (4★ cap).
3. Invest early in contract tests, distributed tracing, and event-tree scenario matrices to compensate for 2★ testability.
- **Where to use:** Online auctions, real-time trading/ticker feeds, e-commerce fulfillment, IoT/CEP analytics, and highly extensible multi-team reactive systems.
- **When NOT to use:** Predominantly request-based CRUD/query apps needing strong consistency, simple debugging, and deterministic flow control (choose Modular Monolith, Service-Based, or Microservices).
- **Verification:** Have you verified that no shared DB or hidden Request-Reply channel secretly collapses your EDA back into 1 quantum, and confirmed you can accept eventual consistency?

### Trade-Offs & Common Mistakes
- **Event-Driven Model vs. Request-Based Model (Table 15-2, p. 459)** EDA wins decisively on dynamic user response, scalability/elasticity, agility, extensibility (5★), responsiveness (5★), real-time decision making, and situational awareness—at the direct price of eventual consistency, less flow control, less outcome certainty, and hard testing/debugging (2★).
- [Anti-pattern] Choosing EDA for a predominantly synchronous request-based CRUD app, paying `$$$` and 2★ simplicity/testability with none of EDA's real-time reactive benefits.
- [Anti-pattern] Assuming an EDA system is multi-quantum while running all event processors against one shared database or chaining synchronous Request-Reply queues.

### Links
- [contrasts-with] **service-based-architecture/sec-14-3-ratings-quanta-and-go-green**: Service-Based Architecture (`$$`, Simplicity 3★, Testability 4★, ACID) is the pragmatic contrast to EDA (`$$$`, Simplicity 2★, Testability 2★, 5★ Responsiveness/Fault Tolerance/Evolvability).

- **Search terms:** EDA 2e star ratings Figure 15-39 cost $$$ technical 1 to many quanta simplicity 2 stars testability 2 stars event tree diagrams evolvability 5 stars responsiveness 5 stars fault tolerance 5 stars scalability 4 stars competing consumers consumer groups Table 15-2 request-based vs event-driven Go Going Gone online auction Bid Capture Auctioneer Bid Streamer Bidder Tracker

---

## All 40 Inspected Figures (Original Redraws)

### undefined (p. 364, PDF 364) — Request-Based Architectural Model
- **What it shows:** A Request Orchestrator holding Request State synchronously directing requests to three stateful Request Processors connected to a shared Database.
- **How to read:** Follow bidirectional synchronous arrows from Request -> Request Orchestrator -> Request Processors -> Database.
- **Key insight:** Best for deterministic, data-driven queries (like 6-month order history) where workflow control and immediate certainty dominate.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-1.svg

```text
[Request] <-> [Request Orchestrator (state)] <-> [Proc 1] [Proc 2] [Proc 3] <-> [Database]
```

### undefined (p. 367, PDF 367) — Basic Topology of Event-Driven Architecture
- **What it shows:** Initiating event entering a central Event Broker (with pub/sub event channels), consumed by decoupled Event Processors that asynchronously emit Derived Events back into broker channels.
- **How to read:** Trace dotted async arrows left-to-right through the broker channels and notice one derived event fanning out to three sibling processors.
- **Key insight:** Fire-and-forget asynchronous channels decouple processors completely until every derived event has settled.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-2.svg

```text
[Initiating event] -> (Channel 1) -> [Proc A] -> [Derived event] -> (Channel 2) -> [Proc B, C, D] -> (Channel 3) -> [Proc E]
```

### undefined (p. 369, PDF 369) — Retail Order Entry Event-Driven Topology
- **What it shows:** Complete choreographed book-ordering flow: Order Placement -> order_placed -> parallel Payment, Inventory (Warehouse replenish loop guarded against Poison Events), Notification (emitting unconsumed email_sent), Order Fulfillment, and Shipping.
- **How to read:** Start at top-left ('Place an order for a book') and trace parallel dotted branches; note Notification subscribing to 4 distinct lifecycle events.
- **Key insight:** Each processor passes the relay baton asynchronously and stops—while Inventory must not re-emit after stock_replenished to avoid infinite Poison Event loops.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-3.svg

```text
[Order Placement] -> (order_placed) -> [Payment] -> (applied/denied) -> [Fulfillment] -> (fulfilled) -> [Shipping] -> (shipped)
                         |                                  \__________________________________/
                         +-> [Inventory] <-> [Warehouse]              -> [Notification] -> (email_sent)
```

### undefined (p. 374, PDF 374) — Derived Events Generated in Response to Initial Event
- **What it shows:** Order Placement -> order_placed -> Payment -> payment_applied fanning out in parallel to Fraud Detection (2 outcomes: fraud_detected, no_fraud_detected) and Credit Limit (3 outcomes: limit_OK, limit_warning, limit_exceeded).
- **How to read:** Follow payment_applied branching left to Fraud Detection and right to Credit Limit, each emitting distinct outcome-specific derived events.
- **Key insight:** One initiating action triggers parallel evaluations that emit multiple outcome-specific derived events for specialized downstream consumers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-4.svg

```text
[Order Placement] -> (order_placed) -> [Payment] -> (payment_applied)
   (fraud_detected / no_fraud_detected) <- [Fraud Detection] <-+-> [Credit Limit] -> (Limit OK / warning / exceeded)
```

### undefined (p. 377, PDF 377) — Extensible Derived Events (Built-In Extension Hooks)
- **What it shows:** Order placement -> order_placed -> Payment/Inventory (emitting actively consumed events) and Notification -> email_sent with zero current subscribers.
- **How to read:** Contrast the actively consumed left side against email_sent on the right annotated 'No listener today (Extensible Hook)'.
- **Key insight:** Always emitting derived events—even unconsumed ones—lets future processors like Email Analyzer plug in with zero edits to existing code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-5.svg

```text
[Customer] -> [Order Placement] -> (order_placed) -> [Notification] -> (email_sent) [0 listeners today -> future Email Analyzer!]
```

### undefined (p. 379, PDF 379) — Synchronous vs. Asynchronous Communication
- **What it shows:** Top: Synchronous REST comment posting taking 3,100 ms user wait (50 ms + 3,000 ms + 50 ms). Bottom: Async messaging acknowledging user in 25 ms while backend still takes 3,000 ms.
- **How to read:** Compare WAIT-to-GO latency on the left Event Producer (3,100 ms vs. 25 ms) while the right Event Consumer stays at 3,000 ms in both.
- **Key insight:** Asynchronous communication boosts Responsiveness (user acknowledgment speed) without changing raw backend Performance.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-6.svg

```text
Sync REST:   [Producer 3100ms] --50ms--> [Consumer 3000ms] --50ms--> [GO]
Async Queue: [Producer   25ms] --25ms--> (Queue) --25ms--> [Consumer 3000ms]
```

### undefined (p. 381, PDF 381) — Dynamic Quantum Entanglement via Synchronous Coupling
- **What it shows:** Portfolio Management system making a synchronous blocking call to Trade Order system, fusing both inside a single dashed architectural quantum box.
- **How to read:** Notice the single outer red dashed quantum boundary enclosing both systems due to the solid synchronous arrow.
- **Key insight:** Synchronous calls entangle availability, responsiveness, and scalability across systems into one quantum.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-7.svg

```text
+----------- SINGLE ARCHITECTURAL QUANTUM -----------+
| [Portfolio Management] ==SYNC CALL==> [Trade Order] |
+----------------------------------------------------+
```

### undefined (p. 382, PDF 382) — Separate Architectural Quanta via Asynchronous Coupling
- **What it shows:** Portfolio Management and Trade Order enclosed in two separate dashed quantum boxes connected by an asynchronous queue arrow.
- **How to read:** Contrast the two separate dashed boundaries (Quantum 1 & Quantum 2) enabled by replacing the solid sync arrow with a dotted async arrow.
- **Key insight:** Asynchronous decoupling lets Portfolio Management keep accepting orders even while Trade Order is offline.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-8.svg

```text
+--- QUANTUM 1 ---+                    +--- QUANTUM 2 ---+
| [Portfolio Mgmt]| - - ASYNC QUEUE -> | [Trade Order]   |
+-----------------+                    +-----------------+
```

### undefined (p. 385, PDF 385) — Broadcast Capabilities & Semantic Decoupling
- **What it shows:** One Event Processor publishing an Event to a pub/sub topic that fans out simultaneously to three independent downstream Event Processors.
- **How to read:** Follow the single Event entering the topic pipe and splitting into three copies arriving at independent subscribers.
- **Key insight:** Semantic decoupling lets publishers broadcast facts (like stock ticker prices) without knowing who listens or what they compute.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-9.svg

```text
[Publisher] -> (Pub/Sub Topic: Event) -+-> [Subscriber 1]
                                       +-> [Subscriber 2]
                                       +-> [Subscriber 3]
```

### undefined (p. 386, PDF 386) — Data-Based Event Payloads (All Data Included)
- **What it shows:** Order Placement inserts into Order DB and broadcasts a full 45-attribute (500 KB) order_placed payload so Payment and Inventory process it with zero DB queries.
- **How to read:** Note that only Order Placement touches the Order DB; Payment and Inventory have zero arrows to the DB.
- **Key insight:** Eliminating consumer database reads maximizes performance, responsiveness, scalability, and bounded-context isolation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-10.svg

```text
[Order Placement] --(Insert)--> [Order DB]
        +-- (500KB full data) -> [Payment] & [Inventory]  (0 DB reads)
```

### undefined (p. 390, PDF 390) — Stamp Coupling in Data-Based Event Payloads
- **What it shows:** Order Placement sends a 45-attribute (500 KB) payload to Inventory, which reads only item_id & quantity (30 bytes), yet breaks when a new unused status field changes.
- **How to read:** Compare the two green fields used by Inventory against all muted unused fields and the red breaking arrow on the added status field.
- **Key insight:** Stamp coupling wastes huge cloud bandwidth (250,000 KB/s vs. 15 KB/s at 500 orders/s) and forces unnecessary consumer redeployments.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-11.svg

```text
[Order Placement: 45 fields / 500 KB + NEW status] -> [Inventory: uses ONLY item_id & quantity (30 B), still breaks!]
```

### undefined (p. 393, PDF 393) — Key-Based Event Payloads (Context Key Only)
- **What it shows:** Order Placement inserts into Order DB and emits only {"order_id":"123"}; Payment and Inventory both query Order DB to retrieve the order attributes.
- **How to read:** Compare the amber DB query arrows feeding Payment and Inventory here against zero DB reads in Figure 15-10.
- **Key insight:** Key-based payloads guarantee a single source of truth, tiny bandwidth, and zero stamp coupling at the cost of extra consumer database load.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-12.svg

```text
[Order Placement] --(Insert)--> [Order DB] --(Query)--> [Payment] & [Inventory]
        +-- ({"order_id":"123"}) -> [Payment] & [Inventory]
```

### undefined (p. 397, PDF 397) — Anemic Event (Insufficient Context for Processing)
- **What it shows:** Customer Profile emits profile_updated with only customer_id, leaving Service 1 (What changed?), Service 2 (Do I need to respond?), and Service 3 (What were prior values?) stuck.
- **How to read:** Read each downstream service's red question box showing why querying the database still cannot answer prior-value or diff questions.
- **Key insight:** Update events need changed fields plus prior values—sitting in the middle of the key-based to data-based spectrum.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-13.svg

```text
[Customer Profile] -> (profile_updated: ONLY customer_id) -> S1(What changed?) | S2(Act?) | S3(Prior values?)
```

### undefined (p. 399, PDF 399) — Coarse-Grained Event Antipattern (fraud_checked)
- **What it shows:** Fraud Detection emits a single generic fraud_checked event forcing Credit card locking, Customer notify, and Purchase profile to all wake up and inspect the payload.
- **How to read:** Notice the '?' marks on all three red consumer boxes indicating unnecessary wakeups and payload parsing.
- **Key insight:** Overly coarse events waste compute and bandwidth whenever consumers must inspect payload flags just to ignore non-matching outcomes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-14.svg

```text
[Fraud Detection] -> (fraud_checked) -> [Card locking ?] [Customer notify ?] [Purchase profile ?]
```

### undefined (p. 401, PDF 401) — Outcome-Specific Derived Events (Efficient Routing)
- **What it shows:** Fraud Detection splits outcomes into fraud_detected (consumed only by Credit card locking & Customer notify) and no_fraud_detected (consumed only by Purchase profile).
- **How to read:** Note the green checkmarks showing every subscriber receives only events it genuinely must process.
- **Key insight:** Encoding outcomes in distinct event types moves routing context outside the payload and eliminates wasted subscriber churn.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-15.svg

```text
[Fraud Detection] -+-> (fraud_detected)    -> [Card locking ✓] & [Customer notify ✓]
                   +-> (no_fraud_detected) -> [Purchase profile ✓]
```

### undefined (p. 402, PDF 402) — The Swarm of Gnats Antipattern
- **What it shows:** A single customer profile edit causes Customer Profile service to blast three separate fine-grained events: bill-to updated, ship-to updated, and phone updated.
- **How to read:** See the single customer submit multiplying into three separate red micro-events tied to the same business action.
- **Key insight:** Emitting per-field micro-events saturates brokers and proliferates tiny derived events that obscure the overall system workflow.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-16.svg

```text
[Customer edit] -> [Customer Profile] -+-> (Bill-to updated)
                                       +-> (Ship-to updated)  <-- SWARM OF GNATS!
                                       +-> (Phone updated)
```

### undefined (p. 403, PDF 403) — Avoiding Swarm of Gnats via Cohesive State-Change Event
- **What it shows:** Customer Profile emits a single cohesive profile_updated event carrying before-and-after values for all updated fields.
- **How to read:** Contrast the single green profile_updated event here against the three red micro-events in Figure 15-16.
- **Key insight:** Scope derived events to cohesive state changes or processing outcomes—simultaneously preventing Swarm of Gnats and Anemic Events.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-17.svg

```text
[Customer edit] -> [Customer Profile] -> (profile_updated: all updated fields before/after)
```

### undefined (p. 405, PDF 405) — Reactive Architecture Workflow Event Pattern
- **What it shows:** Event Consumer delegates bad messages asynchronously to a Workflow Processor (programmatic/AI repair -> resubmit to original channel) with fallback to a Human Operator Dashboard.
- **How to read:** Follow the red error path down to Workflow Processor and the green (auto-repaired) and purple (manual resubmit) return loops back to the Event channel.
- **Key insight:** Offloading error repair preserves both resilience and high consumer responsiveness by keeping the hot queue moving.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-18.svg

```text
[Producer] -> (Channel) -> [Consumer] --(err)--> (Err Ch) -> [Workflow Processor] -> [Human Dashboard]
                  ^                                                 |                        |
                  +------------------ auto-repaired ----------------+---- manual resubmit ---+
```

### undefined (p. 408, PDF 408) — Error Handling with Workflow Event Pattern (AAPL Trade)
- **What it shows:** 6-step flow: Trading advisor sends AAPL basket (1), Trade Placement hits NumberFormatException on '8756 SHARES' (2), delegates to Error queue (3), Trade Placement Error strips 'SHARES' -> 8756 (4), resubmits to Trade queue (5), Trade Placement succeeds (6).
- **How to read:** Follow numbered badges 1 through 6 alongside the 6-step legend box on the left.
- **Key insight:** Programmatic error delegates heal external data glitches automatically—while requiring per-account FIFO queues if trade order matters.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-19.svg

```text
[Advisor] -1-> (Trade Q) -6-> [Trade Placement] -2,3-> (Err Q) -4-> [Trade Error Fixer] -5-> (Trade Q)
```

### undefined (p. 411, PDF 411) — Three Data Loss Opportunities in Event-Driven Architecture
- **What it shows:** Red X markers at all three drop points: (1) Processor A -> Event channel, (2) Event channel -> Processor B, and (3) Processor B -> Database.
- **How to read:** Match each red numbered X along the message path to its crash failure box directly underneath.
- **Key insight:** Async pipelines lose data at three distinct boundaries unless each hop is explicitly hardened.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-20.svg

```text
[Proc A] --X(1)--> (Channel) --X(2)--> [Proc B] --X(3)--> [Database]
```

### undefined (p. 413, PDF 413) — Preventing Data Loss via Event Forwarding Pattern
- **What it shows:** All five Event Forwarding safeguards mapped to the 3 hops: Synchronous send + Persistent queues (Hop 1), Client acknowledge mode (Hop 2), and Last Participant Support + ACID transaction (Hop 3).
- **How to read:** Read left-to-right matching each green safeguard callout directly up to the link or store it protects.
- **Key insight:** Combining synchronous broker acks, disk persistence, client-ack retention, and ACID + LPS guarantees zero lost events end to end.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-21.svg

```text
[Proc A] -(Sync send)-> (Persistent Q) -(Client ack)-> [Proc B] -(LPS)-> [ACID DB]
```

### undefined (p. 415, PDF 415) — Request-Reply (Pseudo-Synchronous) Messaging
- **What it shows:** Two-queue pattern (Request queue + Reply queue) where Event Producer sends asynchronously, regains control (GO), and later performs a blocking WAIT on the Reply queue.
- **How to read:** Trace the top Request queue left-to-right and the bottom Reply queue right-to-left ending in the producer's blocking WAIT.
- **Key insight:** Enables immediate responses inside async EDA, while binding producer and consumer into one architectural quantum.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-22.svg

```text
[Producer] --(WAIT/GO)--> (Request queue) --> [Consumer]
[Producer] <---(WAIT)---- (Reply queue)   <-- [Consumer]
```

### undefined (p. 417, PDF 417) — Request-Reply Using Correlation ID (CID) & Selector
- **What it shows:** 6-step flow: Producer sends ID:124|CID:NULL (1), blocks on shared Reply queue with WHERE CID=124 skipping 855/120 & 856/122 (2), Consumer receives 124 (3), creates ID:857|CID:124 (4), enqueues reply (5), Producer receives match (6).
- **How to read:** Follow numbered badges 1..6 and notice the muted non-matching messages sitting safely in the shared Reply queue.
- **Key insight:** Recommended request-reply pattern: reusing one shared reply queue avoids per-request queue creation overhead.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-23.svg

```text
[Prod] -1-> (Req Q: ID 124) -3-> [Cons] -4,5-> (Shared Reply Q: 855/120, 856/122, 857/CID 124) -6[WHERE CID=124]-> [Prod]
```

### undefined (p. 419, PDF 419) — Request-Reply Using a Temporary Reply Queue
- **What it shows:** 4-step flow: Producer creates temporary queue Q998 and sends ID:124|REPLY-TO:Q998 (1), blocks on Q998 (2), Consumer replies ID:857 to Q998 (3), Producer reads and deletes Q998 (4).
- **How to read:** Trace steps 1..4 noting the dashed amber temporary queue Q998 created at step 1 and deleted at step 4.
- **Key insight:** Simpler than CID selectors, but broker queue creation/deletion per request hurts performance under high concurrency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-24.svg

```text
[Prod] -1(create Q998)-> (Req Q: REPLY-TO Q998) -> [Cons] -3-> (Temp Q998: ID 857) -4(delete Q998)-> [Prod]
```

### undefined (p. 422, PDF 422) — Event-Driven Mediator Topology
- **What it shows:** Initiating event -> Event queue -> Event Mediator dispatching point-to-point commands across four dedicated Event Channels to four Event Processors.
- **How to read:** Notice the hub-and-spoke amber mediator orchestrating point-to-point queues (unlike Figure 15-2's peer-to-peer pub/sub broker).
- **Key insight:** Centralizing workflow orchestration in domain-scoped mediators provides state tracking and error recovery at slight performance/coupling cost.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-25.svg

```text
[Initiating event] -> (Event Q) -> [Event Mediator] -+-> (Q1) -> [Proc 1]
                                                     +-> (Q2) -> [Proc 2]
                                                     +-> (Q3) -> [Proc 3]
                                                     +-> (Q4) -> [Proc 4]
```

### undefined (p. 425, PDF 425) — Mediator Delegation by Event Complexity
- **What it shows:** All initiating events enter a Simple Event Mediator (Camel/Mule/Spring Integration), which executes simple flows directly and forwards Hard dynamic flows to BPEL (Apache ODE/Oracle BPEL) and Complex human-approval flows to BPM (jBPM).
- **How to read:** Trace the three downward paths from Simple Event Mediator: green (direct processor), amber (BPEL), and purple (BPM).
- **Key insight:** Delegation matches every event to the lightest engine capable of handling it without forcing simple flows into heavy BPM.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-26.svg

```text
[Init Event] -> [Simple Mediator (Camel/Mule)] -+-> [Direct Processor]
                                                +-> [Hard Mediator (BPEL)] -> [Procs]
                                                +-> [Complex Mediator (BPM)] -> [Procs]
```

### undefined (p. 427, PDF 427) — Mediator Workflow Steps for Placing an Order
- **What it shows:** 5 serial steps (1 Place order -> 2 Process order -> 3 Fulfill order -> 4 Ship order -> 5 Notify customer) highlighting concurrent command execution within Steps 2, 3, and 4.
- **How to read:** Follow left curved arrows for strict serial progression between steps, and right green arrows showing concurrency inside Steps 2, 3, and 4.
- **Key insight:** Mediators combine serial phase gates (safety) with parallel intra-step dispatch (responsiveness).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-27.svg

```text
Step 1 (serial): Create order
  -> Step 2 (parallel): Email placed + Apply payment + Decrement inventory
  -> Step 3 (parallel): Pick/pack + Order stock
  -> Step 4 (parallel): Email ready + Ship order
  -> Step 5 (serial):   Email shipped
```

### undefined (p. 429, PDF 429) — Mediator Walkthrough — Step 1
- **What it shows:** Initiating book purchase enters Event Mediator; Step 1 is active (amber), dispatching [create-order] to Order placement while Steps 2–5 stay pending.
- **How to read:** Track amber = active step, green = completed, slate = pending across Figures 15-28 through 15-32.
- **Key insight:** Step 1 synchronously obtains an Order ID confirmation before releasing parallel downstream processing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-28.svg

```text
[placeOrder] -> [Mediator STEP 1: Create order] --[create-order]--> [Order placement]
```

### undefined (p. 431, PDF 431) — Mediator Walkthrough — Step 2
- **What it shows:** Step 1 completed (green); Step 2 dispatches three concurrent commands ([email-customer], [apply-payment], [adjust-inventory]) to Notification, Payment, and Inventory.
- **How to read:** Notice all three amber arrows firing concurrently; mediator blocks Step 3 until all three ack.
- **Key insight:** Parallel fan-out with a mediator join gate catches payment failures before warehouse fulfillment begins.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-29.svg

```text
[Mediator STEP 2] -+-> [email-customer]   -> [Notification]
                   +-> [apply-payment]    -> [Payment]
                   +-> [adjust-inventory] -> [Inventory]
```

### undefined (p. 433, PDF 433) — Mediator Walkthrough — Step 3
- **What it shows:** Steps 1–2 completed (green); Step 3 fires [fulfill-order] and [order-stock] concurrently to Order fulfillment and Warehouse.
- **How to read:** Follow the two active amber arrows routing cleanly to Order fulfillment and Warehouse.
- **Key insight:** If payment failed in Step 2, the mediator resumes precisely here at Step 3 once payment is corrected.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-30.svg

```text
[Mediator STEP 3] -+-> [fulfill-order] -> [Order fulfillment]
                   +-> [order-stock]   -> [Warehouse]
```

### undefined (p. 435, PDF 435) — Mediator Walkthrough — Step 4
- **What it shows:** Steps 1–3 completed (green); Step 4 dispatches [email-customer] (ready for shipment) to Notification and [ship-order] to Shipping concurrently.
- **How to read:** See the mediator reusing Notification with contextual payload while simultaneously instructing Shipping.
- **Key insight:** Contextual command messages let generic processors like Notification serve multiple workflow stages cleanly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-31.svg

```text
[Mediator STEP 4] -+-> [email-customer (ready)] -> [Notification]
                   +-> [ship-order]             -> [Shipping]
```

### undefined (p. 437, PDF 437) — Mediator Walkthrough — Step 5
- **What it shows:** Steps 1–4 completed (green); Step 5 sends final [email-customer] (order shipped) to Notification and clears all persisted workflow state.
- **How to read:** Steps 1–4 are all green; the single amber command finishes the lifecycle and closes the workflow.
- **Key insight:** Unlike choreographed Broker EDA, the mediator knows with certainty when the entire initiating business transaction is complete.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-32.svg

```text
[Mediator STEP 5] --[email-customer (shipped)]--> [Notification]  ==> Workflow complete & state cleared
```

### undefined (p. 440, PDF 440) — Simplified Order Entry EDA System (Baseline)
- **What it shows:** Five-processor EDA baseline (Order Placement, Payment, Inventory, Order Fulfillment, Shipping) used to evaluate Monolithic, Domain, and Dedicated database topologies.
- **How to read:** Note the clean asynchronous event flow before any database connections are attached in Figures 15-34..15-38.
- **Key insight:** Evaluating how Order Placement obtains stock count and shipping options exposes the core data-topology trade-offs in EDA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-33.svg

```text
[Order Placement] -> (order_placed) -> [Payment] -> (payment_applied) -> [Fulfillment] -> (fulfilled) -> [Shipping] -> (shipped)
                         +-> [Inventory] -> (inventory_updated)
```

### undefined (p. 442, PDF 442) — EDA Monolithic Database Topology
- **What it shows:** All five event processors connect directly to a single central Monolith DB; Order Placement reads both inventory and shipping options straight from the DB.
- **How to read:** Notice zero synchronous processor-to-processor calls, but all five processors converge on one DB cylinder.
- **Key insight:** Eliminates cross-processor sync coupling, at the cost of 1 quantum, shared DB fault radius, scaling ceiling, and schema coordination.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-34.svg

```text
[Order Placement] [Inventory] [Payment] [Fulfillment] [Shipping] ===(all read/write)===> [Single Monolith DB]
```

### undefined (p. 444, PDF 444) — EDA Domain Database Topology
- **What it shows:** Processors grouped into two domain databases: Order DB (Order Placement, Inventory, Payment) and Fulfill DB (Order Fulfillment, Shipping).
- **How to read:** Notice the two separate DB cylinders isolating ordering from fulfillment faults, scaling, and schema changes.
- **Key insight:** If Fulfill DB goes offline, Order Placement keeps accepting orders while payment_applied queues as broker backpressure.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-35.svg

```text
[Order Placement, Inventory, Payment] -> [Order DB]   |   [Fulfillment, Shipping] -> [Fulfill DB]
```

### undefined (p. 446, PDF 446) — Domain DB Risk: Cross-Domain Synchronous Call
- **What it shows:** Order Placement reads inventory locally from Order DB, but makes a bold red synchronous call across domain boundaries to Shipping service for shipping options.
- **How to read:** See the highlighted red diagonal arrow coupling Order Placement synchronously to Shipping across the two domain databases.
- **Key insight:** Cross-domain synchronous queries undermine Domain DB fault tolerance and scalability—re-evaluate boundaries if they proliferate.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-36.svg

```text
[Order Placement] --(local read)--> [Order DB]
        \=== SYNC CALL FOR SHIPPING OPTIONS ===> [Shipping] -> [Fulfill DB]
```

### undefined (p. 448, PDF 448) — EDA Dedicated Database-per-Processor Topology
- **What it shows:** Each of the five event processors owns its own dedicated bounded-context database (Order DB, Inv DB, Pay DB, Fulfill DB, Ship DB).
- **How to read:** Observe the strict 1-to-1 arrow from every single processor to its private DB cylinder.
- **Key insight:** Delivers maximum fault isolation, DB scaling, and schema autonomy when event processors are truly self-contained.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-37.svg

```text
[Order]->[Order DB] | [Inv]->[Inv DB] | [Pay]->[Pay DB] | [Fulfill]->[Fulfill DB] | [Ship]->[Ship DB]
```

### undefined (p. 450, PDF 450) — Dedicated DB Risk: Multiple Synchronous Calls
- **What it shows:** With dedicated per-processor DBs, Order Placement must issue TWO bold red synchronous calls—one to Inventory and one to Shipping—re-coupling the EDA system.
- **How to read:** Trace the two red synchronous arrows fanning out from Order Placement to Inventory and Shipping.
- **Key insight:** Audit read dependencies before adopting database-per-processor—too many synchronous lookups defeat EDA's core benefits.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-38.svg

```text
[Order Placement] ===SYNC===> [Inventory] (stock)
        \===========SYNC===> [Shipping]  (shipping options)
```

### undefined (p. 455, PDF 455) — Event-Driven Architecture: 2nd Edition Characteristic Ratings
- **What it shows:** Exact 2nd Edition scorecard: Cost $$$, Technical partitioning, 1 to many quanta, Simplicity 2★, Modularity 4★, Maintainability 4★, Testability 2★, Deployability 3★, Evolvability 5★, Responsiveness 5★, Scalability 4★, Elasticity 3★, Fault tolerance 5★.
- **How to read:** Contrast the three 5★ superpowers (Evolvability, Responsiveness, Fault tolerance) against the 2★ complexity/testing tax (Simplicity, Testability) and `$$$` cost.
- **Key insight:** EDA is an extreme-capability style: unbeatable on evolvability, responsiveness, and fault tolerance when teams can handle non-deterministic testing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-39.svg

```text
Cost: $$$ | Partition: Technical | Quanta: 1 to many
Simplicity: 2/5 | Modularity: 4/5 | Maintainability: 4/5
Testability: 2/5 | Deployability: 3/5 | Evolvability: 5/5
Responsiveness: 5/5 | Scalability: 4/5 | Elasticity: 3/5 | Fault tolerance: 5/5
```

### undefined (p. 461, PDF 461) — Case Study: Online Auction System (Go, Going, Gone)
- **What it shows:** Bidder ('I bid $100 for that item') -> Bid Capture -> bid_placed -> parallel fan-out to Auctioneer (live website price), Bid Streamer (live feed), and Bidder Tracker (Audit DB).
- **How to read:** Trace the single bid event fanning out asynchronously to two real-time website updaters and one background audit tracker.
- **Key insight:** Modeling bids as events rather than synchronous requests unlocks massive closing-bell responsiveness, fault tolerance, and scalability.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-15-40.svg

```text
[Bidder: $100] -> [Bid Capture] -> (bid_placed) -+-> [Auctioneer]     -> [Auction Website]
                                                 +-> [Bid Streamer]   -> [Auction Website]
                                                 +-> [Bidder Tracker] -> [Audit DB]
```
