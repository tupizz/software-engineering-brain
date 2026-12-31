---
name: postgres-primary-fencing-architecture
description: "Use when designing, auditing, or hardening PostgreSQL high-availability failover and primary fencing across bare metal, AWS EC2, or GCP Compute Engine. Eliminates split-brain write windows by racing in-guest lockouts against out-of-guest L2 network cuts (veth down, AWS reversed secondary ENI force-detach, GCP VLAN Dynamic NIC deletion) with an explicit, tested fail-open vs. fail-closed policy."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Fencing a Postgres primary that might still be alive (Furkan Sahin · ClickHouse, 2026-11-04)"
  source_sections: "Sec. 1: Why Promotion, DNS Cutover, and Even Synchronous Replication Still Allow Split-Brain; Sec. 2: Parallel Fencing to Minimize Downtime—and Why In-Guest `pg_stop` and `hba` Are Not Enough; Sec. 3: Out-of-Guest Network Fencing: Bare-Metal `veth` Cuts and AWS Reversed Dual-NIC Force-Detach; Sec. 4: Fencing on GCP with Dynamic NICs: Why Standard Compute Engine Options Fail and Empirical Cutoff Timings; Sec. 5: The Parallel Lockout State Machine, Deliberate Fail-Open Policy, and Portable Takeaways"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/postgres-primary-fencing-architecture"
  raw_url: "https://software-engineering-brain.vercel.app/skills/postgres-primary-fencing-architecture/SKILL.md"
---

# PostgreSQL Primary Fencing & Split-Brain Prevention Architecture

> Source: **Fencing a Postgres primary that might still be alive (Furkan Sahin · ClickHouse, 2026-11-04)** — Sec. 1: Why Promotion, DNS Cutover, and Even Synchronous Replication Still Allow Split-Brain; Sec. 2: Parallel Fencing to Minimize Downtime—and Why In-Guest `pg_stop` and `hba` Are Not Enough; Sec. 3: Out-of-Guest Network Fencing: Bare-Metal `veth` Cuts and AWS Reversed Dual-NIC Force-Detach; Sec. 4: Fencing on GCP with Dynamic NICs: Why Standard Compute Engine Options Fail and Empirical Cutoff Timings; Sec. 5: The Parallel Lockout State Machine, Deliberate Fail-Open Policy, and Portable Takeaways.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Always fence the old PostgreSQL primary before running `pg_promote` by racing in-guest lockouts with a hot-removable data-plane network cut—never rely on DNS TTLs, synchronous replication, stateful firewalls, or `pg_hba.conf` alone.

## Workflow checklist

Progress:
- [ ] Step 1: Place an explicit `fence_old_primary` stage strictly before `SELECT pg_promote(true, 300)` in the failover pipeline, and start DNS cutover plus WAL archive backfill in parallel immediately after promotion.
- [ ] Step 2: Launch all applicable fencing mechanisms concurrently (`pg_stop`, `pg_hba.conf` reload, and the platform's out-of-guest network cut) with bounded timeouts and advance failover as soon as the first succeeds.
- [ ] Step 3: Audit `/etc/postgresql/<ver>/<cluster>/start.conf` on `postgresql-common` hosts so auto-start cannot resurrect a stopped primary after a VM reboot, and never treat `pg_hba.conf` reload as closing active PgBouncer or client TCP sessions.
- [ ] Step 4: On bare metal, isolate each VM in a network namespace behind a `veth` pair carrying public IPs, replication, and WAL uploads, fencing from the host via `timeout 10 sudo ip link set vetho<vm> down`.
- [ ] Step 5: On AWS EC2, reverse the default NIC order: keep management SSH on permanent device index 0 (`sshd` -> Unix socket) and place clients (`5432`/`6432`), DNS, replication, and WAL uploads on detachable device index 1; fence via `detach_network_interface(..., force: true)` and never re-attach or reuse the failed VM.
- [ ] Step 6: On GCP Compute Engine, place `nic0` in an egress-denied management VPC (SSH ingress only) and place all user/replication/default-route traffic on a VLAN Dynamic NIC; fence via `deleteNetworkInterface` and empirically measure last-packet cutoff and API completion latency.
- [ ] Step 7: Make the all-fences-failed policy explicit (fail-open for availability vs. fail-closed halting for operator paging), pin it with an automated regression test, and fire a high-severity alert whenever every fence fails.

## Structural blueprint

```text
Failover Pipeline (Unified Across Bare Metal / AWS / GCP):
  01 Detect -> 02 Confirm -> 03 Pick standby -> 04 Parallel Fence -> 05 Promote -> 06 DNS + 07 WAL fill

Step 04 Parallel Fan-Out (first success wins; policy pinned on total failure):
  ├── In-Guest (SSH): pg_stop (pg_ctlcluster -m immediate)  [kills sessions; watch start.conf reboot]
  ├── In-Guest (SSH): lockout-hba (pg_hba.conf reload)      [survives reboot; ignores open PgBouncer]
  └── Out-of-Guest L2 Network Cut (kills clients 5432/6432 + replication + WAL uploads):
        ├── Bare Metal : host `timeout 10 sudo ip link set vetho<vm> down`
        ├── AWS EC2    : mgmt=idx 0 (SSH intact) | user=idx 1 -> `detach_network_interface(force: true)`
        └── GCP CE     : nic0=mgmt VPC (deny egress) | VLAN 2 Dynamic NIC -> `deleteNetworkInterface`
```

## Gotchas & LLM anti-patterns

- Assuming synchronous replication prevents split-brain: single-standby async configs, `SET synchronous_commit = local/off`, `ANY 1` quorum peers, and WAL-written commits exposed after `Ctrl+C` or crash recovery all leak writes.
- Putting public database traffic on AWS device index 0 or a GCP regular secondary NIC—neither can be detached while the VM is running.
- Using stateful AWS Security Groups, GCP Firewall deny rules, or `pg_hba.conf` reloads to fence live primaries; all three allow existing TCP sessions (including PgBouncer pools) to keep writing.
- Using `pg_ctlcluster stop` without accounting for `postgresql-common`'s default `start.conf` auto-start, which revives the old primary if the VM reboots.
- Relying on cloud VM stops (`StopInstances` / Compute Engine stop) on the failover critical path without measuring real latency (up to 120 s graceful wait, 16–19 s on GCP even with `skipGuestOsShutdown`, plus Local SSD loss).
- Leaving all-fences-failed behavior implicit instead of testing and alerting on an explicit fail-open or fail-closed contract.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run an asymmetric-partition failover drill with a continuous writer (including a pooled PgBouncer session and a `SET synchronous_commit = local` session): verify the out-of-guest network fence drops the writer in <5 s even after `SIGKILL` breaks in-guest commands, confirm management SSH still collects post-mortem kernel logs on AWS/GCP, and verify an automated unit test pins the all-fences-failed policy.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking an AI coding agent to generate Terraform, Pulumi, or failover state-machine code for PostgreSQL HA, explicitly specify the cloud provider's hot-detachable NIC rules (AWS index 1 vs. GCP VLAN Dynamic NIC), forbid stateful firewall/SG fencing, and require a unit test pinning fail-open vs. fail-closed—otherwise models default to AWS's standard single-NIC or security-group templates that silently fail under real partitions.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#why-promotion-alone-risks-split-brain
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#parallel-fencing-and-in-guest-limits
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#bare-metal-and-aws-nic-fencing
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#gcp-dynamic-nic-fencing
- Interactive section: https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#fail-open-state-machine-and-portability
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary.md
- Original primary source: https://clickhouse.com/blog/fencing-a-postgres-primary-that-might-still-be-alive
