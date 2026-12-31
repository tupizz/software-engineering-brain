---
name: postgres-archive-replica-tuning
description: "Use when diagnosing high PostgreSQL read-replica lag, tuning WAL-archive shipping (`archive_timeout`, `wal_retrieve_retry_interval`, WAL-G upload concurrency), budgeting synchronous HA cross-AZ bandwidth and replica poll CPU, or deciding between WAL-archive shipping and streaming replication for read replicas vs. HA standbys."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "More load is faster: Tuning Postgres read replicas (Colton Shepard · ClickHouse, 2026-11-17)"
  source_sections: "Sec. 1: Why Low Load Makes Archive-Backed Postgres Read Replicas Slower; Sec. 2: The Baseline U-Shaped Curve: Measuring Lag Across Throughput Regimes; Sec. 3: Sensible Tuning: archive_timeout, Poll Floors, Re-Fetch Costs, and HA Network Bills; Sec. 4: Less Sensible Tuning: pg_switch_wal() Loops, p99 Cascades, and the WAL-G Daemon Hack; Sec. 5: Archive Shipping vs. Streaming Replication: Splitting Read Replicas from HA Standbys"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/postgres-archive-replica-tuning"
  raw_url: "https://software-engineering-brain.vercel.app/skills/postgres-archive-replica-tuning/SKILL.md"
---

# PostgreSQL WAL-Archive Read Replica Tuning & Topology Selection

> Source: **More load is faster: Tuning Postgres read replicas (Colton Shepard · ClickHouse, 2026-11-17)** — Sec. 1: Why Low Load Makes Archive-Backed Postgres Read Replicas Slower; Sec. 2: The Baseline U-Shaped Curve: Measuring Lag Across Throughput Regimes; Sec. 3: Sensible Tuning: archive_timeout, Poll Floors, Re-Fetch Costs, and HA Network Bills; Sec. 4: Less Sensible Tuning: pg_switch_wal() Loops, p99 Cascades, and the WAL-G Daemon Hack; Sec. 5: Archive Shipping vs. Streaming Replication: Splitting Read Replicas from HA Standbys.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Sweep lag across write rates to diagnose U-curve regime first; start archive read replicas at `archive_timeout=5s` and `wal_retrieve_retry_interval=500ms` with `recovery_target_timeline='latest'`, and reserve streaming replication for matched-hardware, read-free HA standbys.

## Workflow checklist

Progress:
- [ ] Step 1: Measure end-to-end replica visibility lag (both p50 and p99) using a 200 ms heartbeat writer + continuous replica poller across idle, moderate (2–12 MB/s), sweet-spot (25–50 MB/s), and peak write rates before tuning.
- [ ] Step 2: Classify the bottleneck regime on the U-curve: left-leg timer wait (`WAL rate << 16 MB / archive_timeout`), replay blocking (long replica queries without `hot_standby_feedback`), or right-leg upload saturation (increase `WALG_UPLOAD_CONCURRENCY`, not timer aggressiveness).
- [ ] Step 3: Apply the safe starting preset (`archive_timeout=5s`, `wal_retrieve_retry_interval=500ms`) while preserving `recovery_target_timeline='latest'` so read replicas survive HA failovers automatically.
- [ ] Step 4: Before lowering `archive_timeout` below 5 s, calculate synchronous HA cross-AZ traffic (`16 MB / archive_timeout × num_standbys`, e.g., 17 MB/s and >1 TB/day at 2 s with 2 standbys) and verify replica CPU & object-storage `GET` costs from missed-poll segment re-fetches.
- [ ] Step 5: Reject sub-second `pg_switch_wal()` loops and external daemon dependencies in `restore_command` for production (avoiding p99 backlog cascades, 12–17% primary TPS loss, and fragile WAL replay paths).
- [ ] Step 6: Split replication mechanisms by role: default read replicas to WAL archive shipping to protect primary VACUUM/disk/CPU, use streaming replication for HA standbys (~20 ms p99), and enforce `max_slot_wal_keep_size` on any streaming slot.

## Structural blueprint

```text
PostgreSQL Lag Diagnosis & Tuning Flow:
  1. Measure p50/p99 via 200ms heartbeat across write rates (idle -> max)
  2. Identify U-curve regime:
       ├── Left leg (idle / low MB/s) -> Set archive_timeout=5s + wal_retrieve_retry_interval=500ms
       ├── Right leg (>50-100 MB/s)   -> Increase WAL-G upload concurrency (e.g., 8), NOT lower timeout
       └── Query stall on replica     -> Check long queries blocking replay (no hot_standby_feedback)
  3. Cost & Tail Guardrails before going <5s:
       ├── Sync HA egress = (16 MB / archive_timeout) * HA_standbys  [2s x 2 = ~17 MB/s >1 TB/day]
       ├── Poll floor ~0.8s (Postgres re-fetches segment N on every miss -> fixed replica CPU)
       └── Hard Ban: pg_switch_wal() sub-second loops (-12-17% TPS, p99 cascade) & daemon replay deps
  4. Role-Split Topology:
       ├── HA Standbys   -> Streaming replication (~20ms p99, matched HW, no reads, max_slot_wal_keep_size)
       └── Read Replicas -> WAL archive shipping (~2-6s p99, recovery_target_timeline='latest')
```

## Gotchas & LLM anti-patterns

- Testing replica lag in an idle staging database and mistaking 60 s `archive_timeout` waiting for broken replication performance.
- Lowering `archive_timeout` to 1–2 s on a multi-AZ synchronous HA cluster without realizing each switch ships 16 MB to every standby (>1 TB/day at 2 s with 2 standbys).
- Setting `wal_retrieve_retry_interval=10ms` without accounting for Postgres's ~0.8 s sequential re-fetch cycle (re-downloading and decompressing segment N on every miss, spiking CPU on 2 vCPU replicas).
- Pinning `recovery_target_timeline` to skip the `.history` file lookup (~100 ms), which silently breaks read-replica continuity on HA failover.
- Running `pg_switch_wal()` loops below 1 s and trusting lower p50 median lag while p99 tail latency worsens (1.6 s -> 2.6 s) and primary TPS drops 12–17%.
- Converting read replicas to streaming replication without configuring `max_slot_wal_keep_size` or monitoring `hot_standby_feedback` VACUUM bloat on the primary.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify via a 200 ms heartbeat sweep that Moderate (`5s / 500ms`) holds idle lag near ~3–6 s (p50/p99), confirm cross-AZ HA bandwidth and replica CPU stay within budget, verify no `pg_switch_wal()` loop or daemon socket sits in production WAL replay, and pass an HA failover drill confirming archive replicas follow the new timeline automatically.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When an AI coding or SRE agent suggests lowering PostgreSQL `archive_timeout` or switching to streaming replication to fix a staging lag alert, prompt it to compute the `16 MB / archive_timeout × sync_ha_standbys` daily cross-AZ egress bill and check whether the symptom sits on the left or right leg of the WAL-archive U-curve before generating any config PR.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#archive-shipping-and-low-load-paradox
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#baseline-u-shaped-lag-curve
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#sensible-archive-and-poll-tuning
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#forced-wal-switching-and-walg-daemon
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#archive-shipping-vs-streaming-replication
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas.md
- Original primary source: https://clickhouse.com/blog/tuning-postgres-read-replicas
