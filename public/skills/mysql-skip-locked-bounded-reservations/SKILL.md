---
name: mysql-skip-locked-bounded-reservations
description: "Use when designing high-throughput inventory reservations, seat/ticket holds, or ACID mutual-exclusion pools in MySQL 8 to replace split Redis+SQL stores or contended single-row counters. Covers bounded unit-row pools, serialized inline replenishment, composite clustered primary keys, READ COMMITTED gap-lock prevention, canonical lock ordering, UNION ALL batching, and zero-migration shadow dual-write cutover."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "We replaced Redis with MySQL for inventory reservations—and it scaled (Emilie Noel · Shopify, 2026-05-12)"
  source_sections: "Sec. 1: Oversell Protection at Black Friday Scale and Why Split Redis + MySQL Breaks Atomicity; Sec. 2: One Row Per Unit with MySQL 8 SKIP LOCKED and a Bounded 1,000-Row Pool; Sec. 3: Four InnoDB Engineering Decisions: Composite PKs, READ COMMITTED, Lock Ordering, and UNION ALL; Sec. 5: Zero-Migration Shadow Cutover, Minimal Prototypes, and the Safe-Neighbors Principle"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/mysql-skip-locked-bounded-reservations"
  raw_url: "https://software-engineering-brain.vercel.app/skills/mysql-skip-locked-bounded-reservations/SKILL.md"
---

# MySQL 8 Bounded SKIP LOCKED Reservation Pool Design & Shadow Cutover

> Source: **We replaced Redis with MySQL for inventory reservations—and it scaled (Emilie Noel · Shopify, 2026-05-12)** — Sec. 1: Oversell Protection at Black Friday Scale and Why Split Redis + MySQL Breaks Atomicity; Sec. 2: One Row Per Unit with MySQL 8 SKIP LOCKED and a Bounded 1,000-Row Pool; Sec. 3: Four InnoDB Engineering Decisions: Composite PKs, READ COMMITTED, Lock Ordering, and UNION ALL; Sec. 5: Zero-Migration Shadow Cutover, Minimal Prototypes, and the Safe-Neighbors Principle.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Replace contended single-row counters or split Redis+SQL reservations with a bounded MySQL 8 SKIP LOCKED unit pool co-located with the ledger, using a composite clustered PK, per-transaction READ COMMITTED isolation, canonical cross-table lock ordering, and dual-write shadow cutover.

## Workflow checklist

Progress:
- [ ] Step 1: Build a minimal framework-free script (e.g., tiny Ruby/Python script + raw MySQL) and watch `SHOW ENGINE INNODB STATUS` in a second terminal before writing ORM/application code.
- [ ] Step 2: Model reservable stock as one row per unit inside a bounded pool capped to empirical flash-sale burst headroom (e.g., 1,000 rows per item/location) rather than materializing unbounded stock.
- [ ] Step 3: Implement background replenishment from the inventory ledger plus inline replenishment guarded by a single-item/location lock so concurrent reserves wait without triggering a thundering herd.
- [ ] Step 4: Define a composite clustered primary key leading with the `WHERE` filter columns (e.g., `(shop_id, inventory_item_id, inventory_group_id, id)`) and verify exactly 1 row lock per unit instead of 2.
- [ ] Step 5: Set `READ COMMITTED` per transaction on `SELECT ... FOR UPDATE SKIP LOCKED` paths to prevent empty-table `supremum` gap locks from blocking replenishment inserts.
- [ ] Step 6: Standardize cross-table lock acquisition order across reserve and claim (e.g., always `DELETE reservation_units` before `INSERT reserved_quantities`), batch multi-item carts with `UNION ALL`, and roll out via dual-write shadow mode + kill switch pod by pod.

## Structural blueprint

```text
Minimal Prototype (Script + MySQL + 2nd-terminal INNODB STATUS)
  └─> Table: reservation_units PK(shop_id, inventory_item_id, inventory_group_id, id)
        ├── Bounded Pool: <= 1,000 rows / (item, location)
        ├── Reserve TX (READ COMMITTED):
        │     ├── UNION ALL multi-item SELECT ... FOR UPDATE SKIP LOCKED (1 lock/row)
        │     ├── If pool empty -> Single-Replenisher Lock -> inline refill from ledger
        │     ├── (1) DELETE from reservation_units
        │     └── (2) INSERT into reserved_quantities
        ├── Claim TX (ACID with ledger): DELETE reserved_quantities + UPDATE ledger
        └── Rollout: Shadow Dual-Write (Redis truth) -> Flip (MySQL truth + Kill Switch) -> Pod-by-pod
```

## Gotchas & LLM anti-patterns

- Using an auto-increment `id` primary key forces InnoDB to lock both the secondary filter index and the clustered PK (2x lock overhead per reservation).
- Testing `SKIP LOCKED` only on non-empty pools hides `REPEATABLE READ` gap/supremum locks that deadlock replenishment the first time a flash sale drains the table.
- Touching `reserved_quantities` before `reservation_units` in reserve while claim deletes `reserved_quantities` creates circular-wait deadlocks under load.
- Materializing 1 row per unit for all ledger stock (e.g., 50,000 units x 10 locations = 500,000 rows) slows `SKIP LOCKED` scans dramatically.
- Triggering inline replenishment without a per-item lock causes a thundering herd of concurrent insert races when a hot SKU pool hits zero.
- Disabling legacy Redis dual-writes immediately on cutover destroys instant kill-switch rollback safety during pod-by-pod rollout.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify via `SHOW ENGINE INNODB STATUS` that reservations take 1 lock/row and 0 supremum gap locks on an empty pool; run concurrent flash-sale + reserve/claim stress tests confirming 0 deadlocks, 0 oversells, pool cap <=1,000 rows, and working kill-switch revert in staging.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking an AI coding agent to scaffold high-concurrency SQL migrations, explicitly specify the composite clustered PK, per-transaction `READ COMMITTED`, canonical table lock order, and a raw two-connection deadlock test—otherwise agents default to ORM auto-increment PKs and `REPEATABLE READ`.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#oversell-protection-and-redis-limits
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#bounded-skip-locked-unit-pool
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#innodb-locking-isolation-and-batching
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#shadow-cutover-and-safe-neighbors
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory.md
- Original primary source: https://shopify.engineering/scaling-inventory-reservations
