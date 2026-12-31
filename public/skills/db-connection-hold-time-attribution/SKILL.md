---
name: db-connection-hold-time-attribution
description: "Use when a shared OLTP database hits a throughput ceiling or ProxySQL/pool connection exhaustion while CPU is low and query P90 latency looks healthy. Implements app-layer SQL comment tagging (`conn_tag`), proxy-layer per-caller connection hold-time aggregation, adjacent transaction cleanup, legacy InnoDB concurrency audits, and co-tenant safe-neighbor verification."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "We replaced Redis with MySQL for inventory reservations—and it scaled (Emilie Noel · Shopify, 2026-05-12)"
  source_sections: "Sec. 4: The Hidden Bottleneck: ProxySQL Connection Hold-Time Attribution, Checkout Cleanup, and InnoDB Concurrency; Sec. 5: Zero-Migration Shadow Cutover, Minimal Prototypes, and the Safe-Neighbors Principle"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/db-connection-hold-time-attribution"
  raw_url: "https://software-engineering-brain.vercel.app/skills/db-connection-hold-time-attribution/SKILL.md"
---

# Shared-Database Connection Hold-Time Attribution & Safe-Neighbor Tuning

> Source: **We replaced Redis with MySQL for inventory reservations—and it scaled (Emilie Noel · Shopify, 2026-05-12)** — Sec. 4: The Hidden Bottleneck: ProxySQL Connection Hold-Time Attribution, Checkout Cleanup, and InnoDB Concurrency; Sec. 5: Zero-Migration Shadow Cutover, Minimal Prototypes, and the Safe-Neighbors Principle.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

When throughput plateaus with low CPU and queuing, stop micro-optimizing queries; tag SQL by business process, measure total connection hold time per caller at the proxy, clean up long-holding co-tenant transactions, and re-evaluate legacy engine concurrency caps.

## Workflow checklist

Progress:
- [ ] Step 1: Confirm the bottleneck signature side by side: MySQL thread queuing + CPU spikes when queued work drains + ProxySQL backend connection exhaustion despite moderate average CPU and acceptable query P90.
- [ ] Step 2: Annotate every SQL statement at the application middleware layer with a low-cardinality business-process comment tag such as `/* conn_tag:checkout_completion */`.
- [ ] Step 3: Parse `conn_tag` in ProxySQL (or your connection pooler) to measure and aggregate total connection hold time per business process across full transactions—not just individual slow queries.
- [ ] Step 4: Target the top hold-time consumers across the entire shared path (even outside the new feature) to strip redundant primary reads, unnecessary transactions, and non-DB work held inside open transactions.
- [ ] Step 5: Audit legacy 'rule of thumb' database settings (especially `innodb_thread_concurrency`) against current hardware and CPU headroom before adding complex application-side batching.
- [ ] Step 6: Gate production rollout on 'safe neighbor' health: confirm co-tenant workflows (e.g., cart updates, payment processing, order creation) remain unaffected and writer/reader CPU maintain ample headroom under peak load.

## Structural blueprint

```text
App Layer Middleware:  /* conn_tag:<business_process> */ + SQL
       │
       ▼
ProxySQL Attribution:  Parse conn_tag -> Sum (tx_end - tx_start) per caller
       │
       ├──> Leaderboard: Rank top connection-second consumers (finds hidden co-tenants)
       ├──> Cleanup: Remove redundant primary reads (-50%) & transactions (-33%)
       ├──> Config Audit: Plot queuing vs CPU -> raise stale innodb_thread_concurrency
       └──> Safe-Neighbor Gate: Verify co-tenants + Writer CPU <50% & Reader CPU <16%
```

## Gotchas & LLM anti-patterns

- Relying only on slow-query logs misses fast queries wrapped inside long transactions or Ruby/HTTP work holding a connection idle.
- Embedding high-cardinality IDs (`request_id`, `order_id`) inside `conn_tag` blows up proxy metric cardinality and breaks digest aggregation.
- Building complex cross-request batching to save connections on an already-fast feature while leaving bloated adjacent checkout transactions untouched.
- Treating years-old database tuning parameters (`innodb_thread_concurrency`) as immutable truths even when hardware and workload profiles have completely changed.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a peak-traffic load test verifying >=95% of primary queries carry valid bounded `conn_tag` values, total primary reads and transactions drop measurably after cleanup, ProxySQL connection queuing disappears, and co-tenant latencies stay within SLA.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Feed the ProxySQL `conn_tag` connection-hold leaderboard alongside ORM call sites to an AI coding agent—it excels at spotting N+1 reads, redundant transactions, and external calls accidentally nested inside `ActiveRecord::Base.transaction` blocks.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#connection-attribution-and-pool-bottleneck
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#shadow-cutover-and-safe-neighbors
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory.md
- Original primary source: https://shopify.engineering/scaling-inventory-reservations
