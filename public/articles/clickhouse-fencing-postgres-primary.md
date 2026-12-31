# ART-36 · Fencing a Postgres primary that might still be alive

> How ClickHouse Managed Postgres and Ubicloud race in-guest lockouts against bare-metal veth cuts, AWS secondary NIC force-detaches, and GCP Dynamic NIC deletions to prevent split-brain without blowing up failover downtime.

- **Author / Organization:** Furkan Sahin · ClickHouse
- **Published:** 2026-11-04
- **Track:** Systems Reliability
- **Original Source:** https://clickhouse.com/blog/fencing-a-postgres-primary-that-might-still-be-alive
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/18 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** During a PostgreSQL failover, an unreachable primary may actually still be alive and serving partitioned clients. Promoting a standby and flipping DNS does not stop writes to the old primary—even under synchronous replication—while naive cloud or in-guest fencing tricks either leave existing TCP connections alive, resurrect the old primary on reboot, or add tens of seconds directly to failover downtime.
- **Target audience:** Database reliability engineers (DBREs), managed-database control-plane engineers, cloud infrastructure architects, and backend/SRE teams operating high-availability PostgreSQL across bare metal, AWS, or GCP.
- **Central argument:** Fast, split-brain-safe PostgreSQL failover requires treating fencing as a parallel race of heterogeneous mechanisms whose out-of-guest tier cuts the data-plane network at the infrastructure layer—using reversed dual-NIC topologies where the user NIC is hot-detachable (AWS secondary NIC index 1, GCP Dynamic NIC on VLAN 2) or a host-level veth link cut on bare metal—paired with an explicit, test-pinned fail-open vs. fail-closed policy when every mechanism fails.
- **Progression:** The post opens with the 7-step failover pipeline and proves why promotion plus DNS cutover still allows split-brain writes across three PostgreSQL commit scenarios, examines why parallel fencing minimizes downtime, exposes the gaps in SSH-based in-guest tools (`pg_stop` and `hba`), details the exact out-of-guest network fences across bare metal (`veth`), AWS (reversed secondary NIC force-detach with real production logs), and GCP (Dynamic NIC deletion with empirical timings), and closes with the fail-open state machine and portable operational rules.

### How to Explain to Humans

Think of an unreachable primary database like a cash register in a back room whose intercom broke: just opening a second register out front does not stop customers already inside from handing money to the old one. Asking the old cashier politely to close (`pg_stop` or `pg_hba.conf`) fails if the intercom is dead, if existing customers stay at the counter, or if the cashier reboots and reopens. So you give every cloud VM two doors—a permanently wired service door for admins (NIC 0) and a removable customer door (NIC 1 on AWS or a Dynamic NIC on GCP)—and during failover you rip the customer door off the wall in ~1–2 seconds while still keeping the service door open to collect post-mortem logs.

### How LLMs Should Operationalize This

Apply this architecture whenever designing or auditing PostgreSQL high-availability failover: never assume `pg_promote`, DNS TTLs, or `synchronous_commit` prevent split-brain writes on a partitioned primary; run in-guest (`pg_stop`, `hba`) and out-of-guest network fences in parallel and race to the first success; avoid stateful firewalls/security groups (which spare established TCP sessions) and slow VM stops; provision cloud primaries with a reversed dual-NIC layout where index-0/`nic0` carries management SSH only and a hot-detachable user NIC (AWS secondary ENI or GCP Dynamic NIC on VLAN 2) carries clients, replication, and WAL uploads; audit `postgresql-common` `start.conf` reboot behavior; and make the fail-open vs. fail-closed policy explicit and tested.

## Core Principles

- **Standby Promotion and DNS Cutover Never Fence the Old Primary:** Because clients hold persistent TCP connections, DNS TTLs lag, and PostgreSQL allows writes to become visible via async replication, `synchronous_commit` overrides, `ANY 1` quorum peers, or canceled/restarted WAL commits, the old primary must be fenced before promotion.
- **Race In-Guest and Out-of-Guest Fences in Parallel:** Because fencing sits directly on the failover downtime critical path and individual mechanisms fail under different fault modes (SIGKILL, unreachable SSH, hung OS), launch every applicable fence concurrently and advance as soon as the first succeeds.
- **Reverse Cloud Dual-NIC Layouts So the Data Plane Is Hot-Detachable:** Put control-plane SSH on the permanent primary NIC (index 0 / `nic0`) and place clients, replication, and WAL uploads on a hot-removable NIC (AWS secondary ENI or GCP Dynamic NIC) so fencing cuts all active TCP flows in seconds while preserving diagnostic access.
- **Never Rely on Connection-Time or Stateful Filters to Fence Live Writers:** `pg_hba.conf`, AWS Security Groups, and GCP Firewall deny rules all spare already-established TCP sessions—including long-lived PgBouncer server connections—making them insufficient as standalone fences.
- **Make the All-Fences-Failed Policy Explicit and Test-Pinned:** Every control plane must consciously choose between fail-open (promote for availability even if all fences fail, pinned by tests) and fail-closed (page an operator and accept extended write unavailability); never leave this branch accidental.

---

## 1. Why Promotion, DNS Cutover, and Even Synchronous Replication Still Allow Split-Brain

- **Original heading:** Why do we need to fence, if we are already promoting a standby?
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#why-promotion-alone-risks-split-brain

> **Plain idea:** When a control plane loses contact with a Postgres primary, clients on the other side of a network partition may still be writing to it. Simply running `pg_promote` on a standby and updating DNS does not stop those writes—even with synchronous replication enabled—so fencing the old primary before promotion is mandatory to prevent split-brain and lost writes.

### Full Theory & Reasoning

Furkan Sahin frames managed PostgreSQL failover as a seven-step pipeline that runs the exact same orchestration code across bare metal, AWS, and GCP: (01) Detect, (02) Confirm, (03) Pick a standby, (04) Fence the old primary, (05) Promote, followed immediately in parallel by (06) DNS cutover and (07) Fill the WAL archive. Step 04 exists because an unreachable primary from the control plane's vantage point may still be alive and fully reachable by application clients across a network partition.

Without Step 04, promotion consists of running `SELECT pg_promote(true, 300)` on the chosen standby (at which point that standby stops acknowledging commits from the old primary) and updating DNS records so new connections route to the new primary. Neither step stops the old primary from accepting writes. On the DNS side, new clients continue routing to the old primary until cached TTLs expire, and clients with already-open TCP connections remain attached to the old primary indefinitely.

Crucially, stopping commit acknowledgements from the promoted standby also fails to block writes in three concrete PostgreSQL scenarios. First, in a single-standby cluster, replication is configured asynchronously so the primary never waits for the standby; even in a two-standby synchronous cluster, any client session can bypass waiting for itself by executing `SET synchronous_commit = local` or `SET synchronous_commit = off`. Second, in a two-standby cluster configured with quorum commit (`ANY 1`), promoting one standby still leaves the second standby acknowledging commits, allowing the old primary to keep committing normally.

Third, even if both standbys are completely disconnected, a connected client sending `COMMIT` hits a well-known PostgreSQL synchronous replication subtlety: the commit record is already written to the old primary's local WAL before waiting for a standby ACK. If the client cancels the waiting query (for example with `Ctrl+C` in `psql`), or if the old primary crashes and restarts, every subsequent session on the old primary observes that commit as committed. Therefore, the control plane must actively block the old primary from accepting any writes before promoting the standby.

### Principle & Rule

- **Fence Before Promotion—Never Trust Standby Disconnects or DNS:** Enforce an explicit primary-fencing step strictly before invoking `pg_promote`, regardless of whether the cluster uses synchronous replication, quorum commits, or short DNS TTLs. *(PostgreSQL commits are written to local WAL before waiting on standby ACKs, sessions can downgrade `synchronous_commit` locally, `ANY 1` quorums survive losing one standby, and existing TCP sockets ignore DNS updates.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Post is based on Furkan Sahin's PGConf.EU 2026 talk 'The Primary Is Down. Are You Sure?' (published Nov 4, 2026, 14-minute read).
- Failover sequence diagram shows 7 steps: 01 Detect -> 02 Confirm -> 03 Pick a standby -> 04 Fence the old primary -> 05 Promote -> parallel 06 DNS cutover and 07 Fill the WAL archive; same code runs on bare metal, AWS, and GCP.
- Standby promotion runs `SELECT pg_promote(true, 300)` and refreshes DNS; DNS TTL lets new clients hit the old primary while existing clients stay connected.
- Three reasons stopping promoted-standby ACKs fails to prevent writes: (1) single standby uses async replication, and even with two standbys any session can run `SET synchronous_commit = local` or `off`; (2) two standbys use quorum commit (`ANY 1`), so the remaining standby still ACKs; (3) even with both standbys disconnected, a client canceling `COMMIT` (`Ctrl+C` in `psql`) or a primary crash/restart makes the already-WAL-written commit visible to every session on the old primary.

**What we infer for engineering:**
- The PostgreSQL local-WAL commit visibility behavior means that synchronous replication only guarantees durability of acknowledged commits—it is NOT a distributed mutual-exclusion lock and cannot substitute for infrastructure-level fencing.
- Running Step 06 (DNS cutover) and Step 07 (Fill the WAL archive) in parallel right after promotion shortens time-to-write-recovery while ensuring point-in-time recovery (PITR) continuity is restored as quickly as possible on the new timeline.

*The split-brain reproduction trace below is an original pedagogical walkthrough illustrating the three PostgreSQL write-leakage scenarios described by Furkan Sahin.*

### Worked Example (Original Created Example): Why Unfenced Promotion Leaks Writes Under Synchronous Replication

- **Scenario:** A network partition isolates your control plane from the old primary (`pg-old`), while application servers and PgBouncer pools still reach `pg-old`. An operator proposes skipping fencing because the cluster has two standbys with `synchronous_standby_names = 'ANY 1 (stby1, stby2)'`.
- **Implementation:** Trace what happens on `pg-old` when `stby1` runs `SELECT pg_promote(true, 300)` without fencing `pg-old` first—covering both the surviving `stby2` quorum case and the total-disconnect cancel/crash case.

```text
-- Scenario A: Quorum ANY 1 (stby1 promoted, stby2 still connected to pg-old)
-- On stby1 (new primary): SELECT pg_promote(true, 300);
-- On pg-old (stale client connection bypassing DNS):
INSERT INTO orders(id, total) VALUES (9001, 150.00); -- stby2 ACKs -> COMMITTED on pg-old!

-- Scenario B: Session override (works even if all standbys are sync)
SET synchronous_commit = local;
INSERT INTO orders(id, total) VALUES (9002, 200.00); -- Skips standby wait -> COMMITTED!

-- Scenario C: Both standbys disconnected, default synchronous_commit = on
BEGIN;
INSERT INTO orders(id, total) VALUES (9003, 300.00);
COMMIT; -- Written to pg-old local WAL; waiting for standby ACK...
-- Client presses Ctrl+C (query cancel) OR pg-old crashes & restarts:
-- New query on pg-old: SELECT * FROM orders WHERE id = 9003; -> ROW IS VISIBLE (split-brain!)
```

- **Outcome:** Demonstrates concretely that all three paths commit divergent rows on `pg-old` after `stby1` is already accepting writes as the new primary, permanently losing writes or corrupting business invariants.

### How to Apply Step by Step

1. Model your failover state machine with an explicit `fence_old_primary` gate strictly before `SELECT pg_promote(true, 300)`.
2. Audit every database failover runbook and automated HA tool to verify it does not rely on DNS TTL expiry, PgBouncer reconnects, or `synchronous_standby_names` to stop writes.
3. Test failover specifically under an asymmetric partition (control plane blocked from primary, synthetic writer still connected to primary) rather than only testing clean VM power-offs.
4. Trigger DNS cutover and WAL archive backfill in parallel immediately after promotion completes to minimize total recovery window.

- **Where to use:** Any self-managed or managed PostgreSQL HA deployment (bare metal, cloud VMs, or Kubernetes operators) that performs automated or semi-automated standby promotion.
- **When NOT to use:** Planned, graceful switchovers where the old primary is healthy, reachable, and cleanly demoted/drained before the standby is promoted (though fencing still serves as a safety backstop if drain stalls).
- **Verification check:** During a chaos test with an asymmetric partition and a continuous writer (including a session with `SET synchronous_commit = local`), confirm zero writes succeed on the old primary after the new primary opens for traffic.

### Trade-Offs

- **Fence before promotion vs. promote immediately and clean up old primary asynchronously?** Promoting immediately shaves a few seconds off failover downtime, but guarantees a split-brain window where live clients keep committing to the old primary; fencing first trades 1–7 seconds of bounded downtime for data integrity.
- **Quorum commit (`ANY 1` across 2 standbys) vs. strict all-standby sync (`FIRST 2`)?** `ANY 1` preserves write availability when one standby lags or fails, whereas requiring both standbys stalls writes on any single standby hiccup; however, `ANY 1` explicitly means promoting one standby will NOT stall commits on the old primary, making external fencing mandatory.

### Common Mistakes & Anti-Patterns

- Assuming `synchronous_commit = on` makes split-brain impossible without fencing, overlooking local session overrides, `ANY 1` quorum peers, and WAL-written commit visibility after query cancellation or crash recovery.
- Testing HA failover only by killing the primary VM cleanly, which hides asymmetric network partitions where the primary stays alive and connected to application pools.

### Knowledge Connections

- **[updates] arch-hard-parts** (data-ownership-distributed-transactions): Grounds distributed single-writer ownership invariants from SAHP in exact PostgreSQL replication mechanics (`pg_promote`, `ANY 1` quorum, WAL commit visibility).
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Shows how deep risk analysis uncovers hidden database-engine semantics (like `Ctrl+C` commit visibility in PostgreSQL sync replication) that invalidate naive HA diagrams.

---

## 2. Parallel Fencing to Minimize Downtime—and Why In-Guest `pg_stop` and `hba` Are Not Enough

- **Original heading:** Minimizing downtime during fencing & Common fencing mechanisms across environments
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#parallel-fencing-and-in-guest-limits

> **Plain idea:** Because promotion must wait for fencing, every wasted second extends outage duration. Ubicloud's control plane races multiple fencing methods in parallel, combining SSH-based in-guest tools (`pg_stop` and `hba`) with out-of-guest infrastructure fences—because `pg_stop` gets undone by VM reboots, `hba` ignores already-open connections (like PgBouncer), and both die when SSH is unreachable.

### Full Theory & Reasoning

Fencing is strictly time-critical: the control plane cannot promote a standby until fencing completes, so every second spent fencing translates one-for-one into write downtime. To minimize this critical path, ClickHouse Managed Postgres—which runs on the open-source Ubicloud control plane co-developed by Ubicloud and ClickHouse (including veterans who have built managed Postgres together since the Citus Data and Microsoft days)—executes multiple fencing mechanisms simultaneously across its three supported environments (bare metal, AWS, and GCP) and proceeds with failover as soon as the very first mechanism reports success.

Across all three environments, two common in-guest fencing mechanisms run whenever the control plane still has SSH access to the underlying VM (even if PostgreSQL itself is unhealthy): `pg_stop` and `hba`. Each has a clean complementary strength and a fatal structural blind spot.

`pg_stop` shuts down the PostgreSQL cluster using `pg_ctlcluster` (invoked in production as `timeout 10 sudo pg_ctlcluster 18 main stop -m immediate`). That immediately terminates open sessions—but fails across reboots. On Debian/Ubuntu systems using `postgresql-common`, `start.conf` defaults to `auto`, and Ubicloud intentionally keeps auto-start enabled because in normal operation a VM reboot should bring PostgreSQL back automatically. However, that exact default means a fenced primary stopped by `pg_stop` will automatically restart and begin accepting writes again if the VM reboots for any reason.

The `hba` mechanism (`lockout-hba`) addresses reboot persistence by writing a restrictive `pg_hba.conf` and reloading PostgreSQL so the lockout sticks even after a reboot. However, as PostgreSQL's own documentation states for each record type, `pg_hba.conf` only 'matches connection attempts'. Existing open sessions—explicitly including long-lived PgBouncer server connections—never pass through `pg_hba.conf` validation again, so `hba` provides zero protection against already-connected writers. Worse, both `pg_stop` and `hba` depend entirely on SSH reachability into the guest VM; when the VM itself is unreachable or the OS is wedged, the control plane must fall back to an out-of-guest mechanism tailored to the VM provider.

### Principle & Rule

- **Combine Complementary Fences in Parallel—Never Depend on Guest-Only Reachability:** Run in-guest fences (`pg_stop` + `pg_hba.conf` reload) concurrently with an out-of-guest infrastructure fence, and never treat either `pg_stop` or `pg_hba.conf` alone as complete isolation. *(`pg_stop` kills active sessions but breaks on VM reboot under `start.conf` auto-start, `pg_hba.conf` survives reboots but ignores open PgBouncer/client sockets, and both fail when SSH or PostgreSQL reload fails.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Fencing is time-critical because standby promotion waits for it; Ubicloud runs multiple fencing approaches in parallel and proceeds as soon as the first one succeeds.
- ClickHouse Managed Postgres runs on the open-source Ubicloud control plane (co-built by Ubicloud and ClickHouse, with engineers who built managed Postgres together since Citus Data and Microsoft) across bare metal, AWS, and GCP.
- `pg_stop` uses `pg_ctlcluster` (`stop -m immediate`), but `postgresql-common`'s `start.conf` has auto-start baked in (kept intentionally for normal VM reboots), so a reboot resurrects the stopped primary.
- `hba` writes a new `pg_hba.conf` and reloads Postgres so it sticks after a reboot, but Postgres docs confirm `pg_hba.conf` only 'matches connection attempts'—open sessions, including long-lived PgBouncer server connections, are unaffected.
- Both `pg_stop` and `hba` require SSH access into the VM; if the VM is unreachable, an out-of-guest provider-specific mechanism is needed.

**What we infer for engineering:**
- Running `pg_stop` and `hba` sequentially instead of in parallel wastes up to the full SSH timeout (10 s per mechanism) during a host freeze, doubling failover latency before even invoking the cloud API.
- On self-managed Debian/Ubuntu Postgres servers without an external cloud control plane, fencing via `pg_ctlcluster stop` must also rewrite `/etc/postgresql/<ver>/<cluster>/start.conf` from `auto` to `manual` (or `disabled`) so an unexpected reboot cannot silently reintroduce a zombie primary.

*The parallel race matrix and hardened in-guest lockout snippet below are original creations illustrating how to fix the `start.conf` reboot trap and combine in-guest and out-of-guest fences.*

### Worked Example (Original Created Example): Hardening In-Guest Lockout (`start.conf` + `hba` + `stop`) Alongside Out-of-Guest Fencing

- **Scenario:** You operate self-managed Postgres 18 clusters on Ubuntu with PgBouncer and need in-guest fencing that neither leaks active PgBouncer sessions nor resurrects Postgres if the VM reboots—while still racing an external network fence.
- **Implementation:** Flip `postgresql-common`'s `start.conf` to `manual`, replace `pg_hba.conf` with reject-all, terminate active sessions via immediate cluster stop, and run this concurrently with your out-of-guest network cut.

```text
#!/usr/bin/env bash
# In-guest lockout (run in parallel with out-of-guest NIC/veth fence)
set -euo pipefail
PG_VER="${1:-18}" CLUSTER="${2:-main}"
CONF_DIR="/etc/postgresql/${PG_VER}/${CLUSTER}"

# 1) Prevent reboot resurrection (postgresql-common auto -> manual)
echo 'manual' | sudo tee "${CONF_DIR}/start.conf" >/dev/null

# 2) Persist connection rejection across any future manual start
printf 'local all postgres peer\nhost all all 0.0.0.0/0 reject\nhost all all ::/0 reject\n' \
  | sudo tee "${CONF_DIR}/pg_hba.conf" >/dev/null

# 3) Kill active client & long-lived PgBouncer connections immediately
timeout 10 sudo pg_ctlcluster "${PG_VER}" "${CLUSTER}" stop -m immediate
```

- **Outcome:** Closes both in-guest blind spots (reboot resurrection via `start.conf` and persistent PgBouncer connections under `pg_hba.conf`), while parallel out-of-guest fencing handles unreachable VMs or post-`SIGKILL` states.

### How to Apply Step by Step

1. Audit `/etc/postgresql/<version>/<cluster>/start.conf` on every `postgresql-common` host and verify how your failover runbook prevents auto-start resurrection after fencing.
2. Never rely on `pg_hba.conf` reload alone when PgBouncer or persistent application pools are present; pair it with session termination and external network isolation.
3. Execute in-guest SSH lockouts and out-of-guest infrastructure fences concurrently with bounded timeouts (e.g., 10 s), advancing promotion as soon as any authoritative fence completes.
4. Keep the failover orchestrator generic while abstracting only the platform-specific out-of-guest fence adapter (bare metal, AWS, GCP).

- **Where to use:** Multi-cloud or hybrid PostgreSQL control planes and any HA Postgres fleet using Debian/Ubuntu `postgresql-common` packaging and PgBouncer connection pooling.
- **When NOT to use:** Avoiding reboot-disabling `start.conf` changes on healthy primaries during routine maintenance—only mutate `start.conf` once the node is permanently demoted or slated for destruction.
- **Verification check:** Verify that reloading a reject-all `pg_hba.conf` leaves an existing PgBouncer session writing until `pg_stop` or the network fence runs, and confirm a fenced VM rebooting does not return as a writable primary.

### Trade-Offs

- **Keep `start.conf = auto` for fast crash recovery vs. set `manual` permanently?** Keeping `auto` lets a VM recover automatically from routine reboots without control-plane intervention, which is why Ubicloud keeps it—but it forces the failover system to rely on persistent `hba` lockouts or out-of-guest network fencing (and eventual VM destruction) so rebooted old primaries cannot rejoin.
- **Parallel fence race vs. sequential escalate-only-if-SSH-fails?** Sequential escalation avoids destructive API calls when SSH works, but adds the full SSH timeout (10 s+) to failover downtime whenever the VM is wedged; racing all mechanisms in parallel minimizes downtime because failed primaries are destroyed anyway.

### Common Mistakes & Anti-Patterns

- Assuming a `pg_hba.conf` reload immediately fences active writers while long-lived PgBouncer server connections stay open and continue committing.
- Stopping Postgres via `pg_ctlcluster` on a `postgresql-common` host without disabling auto-start or cutting external network access, allowing a reboot to resurrect the old primary.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms defensive engineering: assume any single mechanism (`pg_stop`, `pg_hba.conf`, SSH) will fail under real faults and layer independent safeguards in parallel.
- **[extends] philosophy-design** (define-errors-out-of-existence): Rather than trying to patch every corner case of reusing a fenced primary, never reusing failed primaries eliminates an entire category of reboot-resurrection bugs.

---

## 3. Out-of-Guest Network Fencing: Bare-Metal `veth` Cuts and AWS Reversed Dual-NIC Force-Detach

- **Original heading:** Fencing on bare metal & Fencing on AWS
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#bare-metal-and-aws-nic-fencing

> **Plain idea:** When you cannot trust or reach the guest OS, cut its network from outside. On bare metal, one host command (`ip link set vetho<vm> down`) severs the VM's network namespace instantaneously. On AWS, where VM stops are slow and security groups spare active connections, ClickHouse reverses the standard dual-NIC design—putting SSH on index 0 and all database traffic on detachable index 1—and force-detaches the user NIC.

### Full Theory & Reasoning

On bare metal, Ubicloud's control plane manages the physical host running each Postgres VM, giving it direct host-level network control. Every VM runs inside its own Linux network namespace connected to the host via a `veth` pair: `vethi<vm>` resides inside the namespace and `vetho<vm>` stays on the host. The host routes the VM's public IPv4 and IPv6 addresses to `vetho<vm>`, and the encrypted private network carrying replication traffic also traverses this same pair. Fencing reduces to a single host command: `timeout 10 sudo ip link set vetho<vm> down`. Per the `veth(4)` man page ('When either device is down, the link state of the pair is down'), clients, streaming replication, WAL uploads to object storage, and even the control plane's own SSH into the VM are all severed immediately. Postgres may keep running inside the namespace, but nothing outside can reach it, and the control plane can still destroy the VM through the host. The sole failure boundary is host reachability: if the physical host itself does not answer, all three mechanisms (`veth` cut, `pg_stop`, and `hba`) fail together because SSH to the guest also traverses that host.

On AWS, the control plane has no host access and can act outside the guest only through the EC2 API. The team evaluated four rejected EC2 API options—grouped by the author under three categories (stopping instances, security groups, and network ACLs), with no other categories tested: (1) `stop-instances --force` is slow because it still waits for a graceful OS shutdown; (2) `StopInstances` with the `skipOsShutdown` parameter (introduced in July 2025, which skips the OS shutdown) was also rejected because NIC detachment is faster and failover downtime cannot be wasted; (3) Security Groups are fast but stateful, so already-tracked TCP connections remain active; and (4) Network ACLs (NACLs) are more complicated and create additional resources that require cleanup.

Instead, Ubicloud detaches a network interface (NIC), which cuts both existing and new connections immediately. Because EC2 prohibits detaching a running instance's primary NIC at device index 0—while permitting hot-detach of secondary NICs—every AWS Postgres VM is provisioned with two NICs in the reverse of AWS's management-network documentation example (where the primary interface takes the public traffic). Device index 0 is the permanent **management NIC**, carrying only control-plane SSH (`sshd` connecting locally to Postgres over a Unix socket for health checks and in-guest lockout). Device index 1 is the **user NIC**, holding the public addresses and DNS target and carrying all client connections (`TCP 5432` for Postgres, `TCP 6432` for PgBouncer), streaming replication, and WAL uploads to object storage.

To fence on AWS, the control plane calls `client.detach_network_interface(attachment_id: network_interface.attachment.attachment_id, force: true)`. While AWS's API reference warns to use `force: true` only as a last resort on a failed instance, it is completely safe here because Ubicloud never reuses failed primaries—nothing ever re-attaches the user NIC, and the old VM is eventually destroyed. Real August 26, 2026 AWS failover logs prove the value of this design after a `SIGKILL`: at `21:19:40`, `timeout 10 sudo pg_ctlcluster 18 main stop -m immediate` exited with code 2 (`Cluster is not running.`) and `timeout 10 sudo postgres/bin/lockout-hba 18` exited with code 1 (`sudo pg_ctlcluster 18 main reload` failed with `CommandFail`). Just two seconds later at `21:19:42`, `detach_nic` succeeded (`fenced_unresponsive_primary`), triggering `strand_hopped` from `wait_representative_lockout` to `prepare_taking_over`. Thirteen seconds later, the control plane still fetched the old primary's kernel log over the surviving index-0 management NIC, confirming the hardware-level cut: `2026-08-26T21:19:42,694874+00:00 pcieport 0000:26:00.1: pciehp: Slot(36): Button press: will power off in 5 sec`.

### Principle & Rule

- **Split Control and Data NICs So Fencing Cuts All User Traffic Without Blinding Forensics:** On bare metal, sever the host-side `veth` interface; on AWS EC2, place management SSH on permanent device index 0 and all database traffic (clients, replication, WAL uploads) on detachable device index 1 so `detach_network_interface(..., force: true)` fences active flows in seconds while preserving post-mortem access. *(L2/PCIe NIC removal drops already-established TCP connections immediately (unlike stateful security groups), beats VM stop latency (even with `skipOsShutdown`), requires no NACL cleanup, and keeps management SSH alive on AWS for log collection.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Bare metal: each VM has its own Linux network namespace linked by a veth pair (`vethi<vm>` in namespace, `vetho<vm>` on host) carrying public IPv4/IPv6, encrypted private replication, WAL uploads, and control-plane SSH; host runs `timeout 10 sudo ip link set vetho<vm> down` (`veth(4)`: when either device is down, link state of pair is down).
- Bare metal caveat: host can still destroy the VM after veth down, but if the physical host is unreachable, all three mechanisms (`veth`, `pg_stop`, `hba`) fail.
- AWS rejected options (four specific options grouped under the author's three EC2 API categories—no other categories evaluated): (1) `stop-instances --force` is slow because it waits for a graceful OS shutdown; (2) `StopInstances` with `skipOsShutdown` (introduced in July 2025—no specific day cited—which skips the OS shutdown) was rejected because NIC detachment is faster and failover time cannot be wasted; (3) Security Groups are fast but stateful, so tracked connections remain active; (4) Network ACLs are more complicated and create additional resources needing cleanup.
- AWS reversed dual-NIC layout (opposite of AWS's management-network docs example, where the primary interface takes the public traffic): device index 0 = management NIC (control-plane SSH -> `sshd` -> Unix socket -> Postgres); device index 1 = user NIC (public IPs, DNS record, clients TCP 5432 / PgBouncer 6432, replication, WAL uploads).
- AWS fence API: `client.detach_network_interface(attachment_id: network_interface.attachment.attachment_id, force: true)`—safe because failed primaries are never reused or re-attached before destruction.
- Production AWS logs (Aug 26, 2026): at 21:19:40 `timeout 10 sudo pg_ctlcluster 18 main stop -m immediate` exited 2 ('Cluster is not running.') and `timeout 10 sudo postgres/bin/lockout-hba 18` exited 1 (`sudo pg_ctlcluster 18 main reload` CommandFail) after a SIGKILL; at 21:19:42 `detach_nic` fenced primary and transitioned `wait_representative_lockout` -> `prepare_taking_over`; 13 s later management NIC saved kernel log `pcieport 0000:26:00.1: pciehp: Slot(36): Button press: will power off in 5 sec`.

**What we infer for engineering:**
- Keeping the management NIC alive on AWS gives operators an underrated reliability dividend: you can retrieve kernel crash logs and OOM/SIGKILL evidence after fencing without ever reopening the database data plane.
- Because the bare-metal `veth` cut also severs WAL uploads to object storage, and the AWS user NIC cut severs WAL uploads too, the old primary cannot overwrite or race WAL segments in the archive against the newly promoted primary.

*The AWS dual-NIC Terraform/EC2 provisioning blueprint and force-detach guard below are original creations capturing ClickHouse/Ubicloud's reversed NIC topology and never-reattach invariant.*

### Worked Example (Original Created Example): AWS Reversed Dual-NIC Provisioning and Force-Detach Fence Handler

- **Scenario:** You are provisioning HA PostgreSQL EC2 instances and need an out-of-guest fence that drops active client, PgBouncer, replication, and WAL-upload flows in ~2 seconds without touching stateful security groups.
- **Implementation:** Attach the control-plane management ENI at `device_index = 0` (non-detachable) and the database user ENI at `device_index = 1` (detachable), bind Postgres/PgBouncer and DNS strictly to index 1, and fence by force-detaching index 1 while marking the VM terminally fenced.

```text
# 1) EC2 Launch Layout (reversed from standard AWS management-NIC example)
# device_index 0 -> mgmt_eni (private mgmt subnet, SSH only from control plane; sshd -> Unix socket)
# device_index 1 -> user_eni (public/DNS IP, TCP 5432/6432, replication, WAL uploads to S3)

# 2) Control-Plane Fence Adapter (AWS EC2)
def fence_aws_primary(ec2_client, vm):
    vm.mark_terminally_fenced()  # Invariant: control plane NEVER re-attaches user_eni
    ec2_client.detach_network_interface(
        AttachmentId=vm.user_nic_attachment_id,
        Force=True,
    )
    # Management NIC (device_index 0) remains up -> pull dmesg / kernel logs post-failover

# 3) Control-Plane Fence Adapter (Bare Metal Host)
# timeout 10 sudo ip link set "vetho${VM_ID}" down
```

- **Outcome:** Cuts all existing and new data-plane flows in ~2 seconds even after an in-guest `SIGKILL` breaks `pg_stop` and `lockout-hba`, while leaving index 0 intact on AWS for post-mortem log retrieval.

### How to Apply Step by Step

1. On bare metal, isolate each Postgres VM in its own network namespace behind a dedicated `veth` pair carrying public IPs, replication, and WAL uploads, and expose `ip link set vetho<vm> down` to the control plane.
2. On AWS EC2, reverse the default NIC order at provisioning time: attach management SSH at device index 0 and all database traffic (clients, PgBouncer, replication, WAL archive uploads) at device index 1.
3. Point database DNS records exclusively at the index-1 user NIC and ensure Postgres listens for TCP on the user NIC while control-plane in-guest tools connect over the local Unix socket via `sshd`.
4. Enforce a control-plane invariant that a force-detached user NIC is never re-attached and the fenced primary VM is scheduled for destruction after collecting diagnostic logs over index 0.

- **Where to use:** Bare-metal VM fleets managed by a custom control plane and AWS EC2 PostgreSQL deployments requiring sub-5-second split-brain isolation without replacing failed primaries in place.
- **When NOT to use:** Environments that attempt to rehabilitate and re-attach failed primary instances in place (AWS warns `force: true` detach is a last resort for failed instances) or single-NIC legacy EC2 instances that cannot be reprovisioned with a secondary user ENI.
- **Verification check:** Kill Postgres with `SIGKILL` (or block guest SSH), trigger failover, and confirm `detach_network_interface(force: true)` drops an active `psql`/PgBouncer TCP session within ~2–5 s while management SSH on index 0 still retrieves `dmesg` showing `pciehp` hotplug removal.

### Trade-Offs

- **Reversed dual-NIC force-detach on AWS vs. `StopInstances` with `skipOsShutdown`?** Dual-NIC provisioning adds upfront VPC/ENI wiring complexity, but detaches faster during failover and keeps the index-0 management NIC online for post-mortem log retrieval (which `StopInstances` destroys immediately).
- **Host-level `veth` cut on bare metal vs. separate out-of-band BMC/IPMI power fence?** Setting `vetho<vm> down` is instantaneous and surgically isolates one VM without disrupting neighbor VMs on the host, whereas IPMI power-off kills the entire physical host; the trade-off is that if the physical host itself is unreachable, `veth` cannot execute.

### Common Mistakes & Anti-Patterns

- Following AWS's default management-network diagram by putting public database traffic on device index 0—which makes the user NIC non-detachable while the EC2 instance is running.
- Using AWS Security Group rule removal as a fencing mechanism, forgetting that Security Groups are stateful and allow already-established client and replication connections to keep writing.

### Knowledge Connections

- **[confirms] fundamentos-arq** (architecture-decisions): Exemplifies documenting non-obvious infrastructure constraints (index-0 non-detachability and stateful SGs) as explicit architecture decisions that deliberately invert cloud vendor reference diagrams.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Illustrates systematic multi-option cloud trade-off evaluation across `StopInstances`, `skipOsShutdown`, Security Groups, NACLs, and secondary ENI detachment.

---

## 4. Fencing on GCP with Dynamic NICs: Why Standard Compute Engine Options Fail and Empirical Cutoff Timings

- **Original heading:** Fencing on Google Cloud
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#gcp-dynamic-nic-fencing

> **Plain idea:** Standard GCP Compute Engine networking cannot copy AWS's secondary ENI trick because regular secondary NICs on GCP are fixed at VM creation and cannot be detached, firewall rules spare existing connections, and stopping VMs takes 16–19 seconds even with `skipGuestOsShutdown`. GCP Dynamic NICs (GA Oct 30, 2025) solve this by putting user traffic on a hot-removable VLAN 2 sub-interface that stops packets in 0.7–2.5 seconds.

### Full Theory & Reasoning

On Google Cloud (GCP), just as on AWS, the control plane has no physical host access and must fence outside the guest via the Compute Engine API. Ubicloud systematically evaluated four obvious Compute Engine options and proved why every single one fails as a fast, complete PostgreSQL fence: (1) a VPC firewall deny rule fails because, per GCP documentation, 'Existing connections persist, and their associated traffic remains unaffected'; (2) removing the external IP fails because streaming replication over the internal IP keeps running, and on a single-NIC VM it also severs the control plane's own SSH over that address.

(3) Stopping or deleting the VM gives the guest 'up to a maximum of 120 seconds' for graceful shutdown and discards Local SSD data; while GCP's `skipGuestOsShutdown` skips the graceful wait, Ubicloud's empirical tests showed Google still marked the stop operation as done 16 to 19 seconds after the API call—far too slow for a low-downtime failover critical path; and (4) adding a regular secondary NIC fails because Compute Engine fixes regular NICs at VM creation time and does not allow detaching a regular secondary NIC from a running VM.

The breakthrough arrived on October 30, 2025, when **Dynamic NICs** reached General Availability on GCP. A Dynamic NIC is a VLAN sub-interface of a regular parent NIC that shares its parent NIC's bandwidth and queues—and crucially, as GCP's documentation states, 'Adding or removing Dynamic NICs doesn't require restarting or recreating the instance.' Ubicloud maps its dual-NIC pattern cleanly onto this primitive: `nic0` serves as the permanent management NIC inside a separate VPC that allows control-plane SSH ingress and denies all egress, while the user NIC is a Dynamic NIC on VLAN 2 inside the database's private subnet, carrying public addresses, replication, and the default routes.

Fencing on GCP then reduces to a single Compute Engine API call: `deleteNetworkInterface` targeting the VLAN 2 Dynamic user NIC. Because GCP's documentation only quotes the typical delay for adding a Dynamic NIC and states nothing about when live traffic actually stops after deletion, Ubicloud measured it directly. Across their trials, the very last packet on any user flow arrived **0.7 to 2.5 seconds** after the `deleteNetworkInterface` request, and Google marked the API operation as done **5.0 to 7.0 seconds** after the request—cutting failover fencing latency roughly 3× compared to `skipGuestOsShutdown` VM stops while preserving management-VPC access and Local SSD integrity during diagnostics.

### Principle & Rule

- **Match Fencing Primitives to Cloud Hot-Detach Rules—and Benchmark Undocumented Cutoff Latency:** On GCP, use a VLAN Dynamic NIC (never a regular secondary NIC or firewall rule) as the database user interface and verify both data-plane packet cutoff and control-plane operation-completion latencies empirically. *(Cloud networking primitives look deceptively similar across providers yet differ sharply in detachability; furthermore, vendor docs often omit real packet-drop timings needed to budget failover downtime accurately.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Rejected GCP Compute Engine options: (1) Firewall deny rule — docs state 'Existing connections persist, and their associated traffic remains unaffected'; (2) Remove external IP — internal replication continues and 1-NIC VM loses control-plane SSH; (3) Stop/delete VM — up to 120 s guest shutdown and Local SSD discarded; even with `skipGuestOsShutdown`, Google marked stop done in 16–19 s in tests; (4) Regular secondary NIC — cannot be detached (regular NICs are fixed at VM creation).
- GCP Dynamic NICs became GA on October 30, 2025; a Dynamic NIC is a VLAN sub-interface of a regular NIC sharing its parent's bandwidth and queues, removable without restarting or recreating the instance.
- GCP topology: `nic0` is the management NIC in a separate VPC allowing control-plane SSH in and denying all egress; user NIC is a Dynamic NIC on VLAN 2 in the database's private subnet carrying public addresses, replication, and default routes.
- Fence call: `deleteNetworkInterface`; measured trials showed last packet on any user flow arrived 0.7–2.5 s after the request, and Google marked the operation done 5.0–7.0 s after it.

**What we infer for engineering:**
- Denying all egress on `nic0`'s management VPC is a sharp defense-in-depth choice: once the VLAN 2 Dynamic user NIC (which holds the default routes) is deleted, the old primary cannot sneak outbound WAL uploads or callbacks out through `nic0`.
- Because last user packets stop in 0.7–2.5 s while the GCP API operation finishes in 5.0–7.0 s, waiting for the API operation completion gives an automatic 2.5–4.5 s safety buffer after the last in-flight packet before `pg_promote` runs.

*The GCP Dynamic NIC topology specification and packet-cutoff measurement harness below are original creations translating Ubicloud's GCP fencing architecture and measurement methodology.*

### Worked Example (Original Created Example): GCP Management VPC + VLAN 2 Dynamic NIC Fencing Blueprint & Cutoff Benchmark

- **Scenario:** You are porting an AWS dual-NIC Postgres failover design to GCP Compute Engine and must achieve sub-10-second fencing without losing Local SSDs or leaving established TCP connections alive.
- **Implementation:** Provision `nic0` in an egress-denied management VPC, attach a VLAN 2 Dynamic NIC in the database private subnet for all user/replication/default-route traffic, and benchmark both last-packet arrival and API operation completion on `deleteNetworkInterface`.

```text
GCP PRIMARY VM TOPOLOGY:
  nic0 (parent regular NIC) -> mgmt-vpc
    - Firewall: ALLOW ingress TCP/22 from control-plane CIDR ONLY
    - Firewall: DENY ALL egress (prevents WAL/replication leak via nic0)
  nic0.2 (Dynamic NIC, VLAN 2) -> db-private-subnet
    - Holds public IP, DNS record, client TCP 5432/6432, replication, default routes
    - Shares parent nic0 bandwidth & queues; hot-removable without VM restart

FENCE OPERATION & EMPIRICAL VERIFICATION:
  1. Start continuous TCP writer + packet capture (t0 = API request timestamp)
  2. Call Compute Engine API: instances.deleteNetworkInterface(nic='nic0.2')
  3. Measure t_last_packet - t0   (Ubicloud trials: 0.7s – 2.5s)
  4. Measure t_op_done - t0       (Ubicloud trials: 5.0s – 7.0s vs 16–19s VM stop)
```

- **Outcome:** Delivers a 5–7 second deterministic API fence (with user traffic actually dead in 0.7–2.5 s) that cuts active connections cleanly and preserves `nic0` SSH forensics.

### How to Apply Step by Step

1. Provision `nic0` on GCP inside a dedicated management VPC configured to allow only control-plane SSH ingress and deny all egress.
2. Attach a Dynamic NIC (e.g., VLAN 2) in the database private subnet for public addresses, client traffic, replication, WAL archive uploads, and default routes.
3. Implement the GCP out-of-guest fence via `deleteNetworkInterface` on the Dynamic NIC rather than firewall deny rules, external IP removal, or VM stops.
4. Run a live packet-capture trial in your target GCP region to verify both last-packet cutoff time and API operation completion time before relying on it in production SLAs.

- **Where to use:** Managed or self-hosted PostgreSQL HA clusters on GCP Compute Engine where low failover RTO (<10 s) and Local SSD preservation during diagnosis matter.
- **When NOT to use:** Legacy GCP machine types or VPC configurations that do not support Dynamic NICs, or workloads requiring separate dedicated physical NIC bandwidth/queues for management vs. data planes (since Dynamic NICs share parent NIC bandwidth and queues).
- **Verification check:** During a staging failover test, confirm that `deleteNetworkInterface` drops an active PgBouncer TCP write stream and internal replication within <3 s, completes the GCP API operation in <10 s, and blocks all outbound traffic from `nic0`.

### Trade-Offs

- **GCP Dynamic NIC (`deleteNetworkInterface`) vs. VM stop with `skipGuestOsShutdown`?** Dynamic NIC deletion requires VLAN sub-interface and two-VPC plumbing, but cuts user traffic in 0.7–2.5 s (5–7 s API done) and keeps Local SSDs and `nic0` SSH intact, whereas `skipGuestOsShutdown` still takes 16–19 s and discards Local SSD data.
- **Shared parent NIC bandwidth/queues (Dynamic NIC) vs. dedicated regular NICs?** Dynamic NICs share the parent `nic0`'s bandwidth and queues, so heavy data-plane saturation could theoretically compete with low-volume management SSH; however, regular GCP secondary NICs cannot be hot-detached at all, making Dynamic NICs the only viable hot-cut option.

### Common Mistakes & Anti-Patterns

- Assuming AWS's secondary ENI detach pattern transfers verbatim to GCP regular secondary NICs—regular GCP NICs are immutable after VM creation and cannot be detached.
- Trusting cloud vendor documentation without benchmarking undocumented data-plane cutoff latencies (packet stop vs. control-plane operation completion).

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Demonstrates empirical verification over assumption: when GCP docs omitted post-delete traffic-cutoff timing, Ubicloud measured both packet drop (0.7–2.5 s) and API completion (5–7 s) directly.
- **[confirms] arch-hard-parts** (no-best-practices): Proves there is no universal cloud 'best practice': the optimal fencing mechanism depends tightly on each provider's specific API semantics and release timeline (such as GCP Dynamic NICs GA in Oct 2025).

---

## 5. The Parallel Lockout State Machine, Deliberate Fail-Open Policy, and Portable Takeaways

- **Original heading:** When all options fail & Conclusion
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-fencing-postgres-primary#fail-open-state-machine-and-portability

> **Plain idea:** When every fencing mechanism fails—say the bare-metal host is unreachable or cloud APIs error out—a failover system faces a hard binary choice: stay down and page a human (fail-closed) or promote anyway (fail-open). Ubicloud/ClickHouse explicitly chose fail-open for availability, pinned that behavior with a test, and kept the failover state machine identical across bare metal, AWS, and GCP.

### Full Theory & Reasoning

Across bare metal, AWS, and GCP, the failover orchestration code is completely identical; only the list of lockout mechanisms attached to the primary resource changes per environment. In Ubicloud's state machine, the `lockout` step calls `decr_lockout`, iterates over `resource.lockout_mechanisms`, spawns one concurrent child job per mechanism via `bud Prog::Postgres::PostgresLockout, {"mechanism" => mechanism}`, and transitions via `hop_wait_lockout_attempt`.

Each child job attempts its assigned mechanism and reports `lockout_succeeded` when its command or cloud API call returns cleanly, or `lockout_failed` on an SSH error, a failed or timed-out command, or an EC2/cloud API error. If any child succeeds early, failover advances immediately. Crucially, when no child jobs remain running, the old primary counts as locked out **whatever the children reported**—even if every single mechanism reported `lockout_failed`. Meanwhile, the standby polls this lockout state once per second (`1 s`), and as soon as the primary counts as locked out, the standby promotes.

Sahin emphasizes that this **fail-open** behavior is completely intentional and explicitly pinned by an automated test in the repository. The alternative—a stricter **fail-closed** design—would refuse to promote when no fence succeeded and page an on-call engineer, leaving the database with zero writable primary (complete write outage) until a human intervened. Facing that classic CAP trade-off between availability and strict split-brain prevention under total control-plane/API failure, ClickHouse Managed Postgres and Ubicloud deliberately chose availability.

Finally, the article distills two portable engineering lessons that apply to any team running PostgreSQL even outside Ubicloud's control plane. First, on any server packaged with `postgresql-common`, always inspect `start.conf` and verify what a stopped primary will do on its next boot so auto-start never resurrects a fenced node. Second, any NIC-removal fencing design depends strictly on which NICs a cloud provider allows detaching from a running VM: on AWS, every NIC except device index 0; on GCP, exclusively Dynamic NICs, because regular NICs are permanently fixed when the VM is created.

### Principle & Rule

- **Keep Failover Orchestration Unified and Pin the All-Fences-Failed Policy in Code and Tests:** Isolate platform differences behind a uniform `lockout_mechanisms` fan-out interface, and write an explicit regression test pinning whether total fence failure promotes (fail-open for availability) or halts and pages (fail-closed for strict single-writer safety). *(Treating fail-open vs. fail-closed as a tested contract prevents accidental policy flips during refactors and ensures operators know the exact blast radius when a host or cloud API outage coincides with failover.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- State machine snippet: `label def lockout` calls `decr_lockout`, spawns one `Prog::Postgres::PostgresLockout` child per entry in `resource.lockout_mechanisms` via `bud`, and transitions via `hop_wait_lockout_attempt`.
- Each child reports `lockout_succeeded` when command/API returns, or `lockout_failed` on SSH error, failed/timed-out command, or EC2 API error.
- When no child is left, the old primary counts as locked out whatever the children reported; the standby checks once per second and then promotes.
- Fail-open is deliberate and pinned by a test in the repository; a stricter design would page a human and leave the database with no primary until someone acted—Ubicloud/ClickHouse chose availability.
- Conclusion: failover code is identical across AWS, bare metal, and GCP (only the fence differs); two portable takeaways: (1) check `postgresql-common` `start.conf` reboot behavior, and (2) hot-detachable NICs depend on provider rules (AWS: every NIC except device index 0; GCP: only Dynamic NICs because regular NICs are set at VM creation).

**What we infer for engineering:**
- Financial ledgers, healthcare systems, or strict regulatory workloads with zero tolerance for divergent commits may rationally choose the opposite branch (fail-closed + automated paging + external STONITH/quorum lease) while still reusing the exact same parallel-fence fan-out architecture.
- Whenever a fail-open promotion actually executes after 100% `lockout_failed` results, emitting a high-severity alert is still essential so operators can manually verify and terminate any surviving zombie primary.

*The configurable policy state machine and regression test below are original creations adapting Ubicloud's parallel `PostgresLockout` fan-out to explicitly assert and alert on fail-open vs. fail-closed policy.*

### Worked Example (Original Created Example): Test-Pinned Parallel Lockout Orchestrator with Explicit Fail-Open / Fail-Closed Contract

- **Scenario:** Your platform team runs one failover orchestrator across bare metal, AWS, and GCP and wants to prevent future refactors from accidentally flipping the behavior when all parallel fences fail.
- **Implementation:** Fan out all configured mechanisms concurrently, short-circuit to `locked_out` on the first `lockout_succeeded`, and handle total failure via an explicit policy (`fail_open` vs. `fail_closed`) verified by a unit test.

```text
class LockoutCoordinator:
    def resolve(self, outcomes: list[str], policy: str) -> str:
        if "lockout_succeeded" in outcomes:
            return "PROMOTE_STANDBY"        # First success wins immediately
        if policy == "fail_open":
            emit_critical_alert("ALL_FENCES_FAILED_FAIL_OPEN_PROMOTE")
            return "PROMOTE_STANDBY"        # Ubicloud/ClickHouse availability choice
        emit_critical_page("ALL_FENCES_FAILED_MANUAL_INTERVENTION_REQUIRED")
        return "HALT_WAIT_OPERATOR"         # Fail-closed consistency choice

def test_all_fences_failed_policy_is_pinned():
    c = LockoutCoordinator()
    assert c.resolve(["lockout_failed", "lockout_failed", "lockout_failed"], "fail_open") == "PROMOTE_STANDBY"
    assert c.resolve(["lockout_failed", "lockout_failed", "lockout_failed"], "fail_closed") == "HALT_WAIT_OPERATOR"
```

- **Outcome:** Guarantees unified multi-cloud orchestration, makes the availability-vs-consistency choice auditable in code review, and ensures total fence failures always trigger operator visibility.

### How to Apply Step by Step

1. Keep Steps 01–07 of your failover state machine identical across environments, injecting only the platform-specific `lockout_mechanisms` list.
2. Launch every mechanism in parallel as isolated child jobs with bounded timeouts and short-circuit to promotion on the first `lockout_succeeded`.
3. Decide explicitly with product/SRE stakeholders whether your tier uses fail-open (promote for availability when all fences fail) or fail-closed (halt and page), and pin that choice with an automated test.
4. Emit a high-severity alert whenever promotion proceeds via fail-open so on-call engineers immediately verify the fate of the unreachable old primary.

- **Where to use:** Multi-cloud database control planes, Kubernetes HA operators, and custom failover state machines managing stateful primaries.
- **When NOT to use:** Applying fail-open blindly to financial clearing, ledger, or double-spend-sensitive databases where a brief split-brain causes higher business damage than waiting for on-call confirmation.
- **Verification check:** Run an automated test where every `PostgresLockout` child returns `lockout_failed` (simulated SSH timeout + cloud API 500) and verify the state machine executes your exact pinned policy and emits the expected telemetry alert.

### Trade-Offs

- **Fail-open promotion vs. fail-closed halt-and-page when all fences fail?** Fail-open maximizes uptime during catastrophic host or control-plane/cloud-API outages (preventing extended zero-primary downtime waiting on humans), at the bounded risk of split-brain if the unreachable primary is actually still serving partitioned writers; fail-closed eliminates split-brain at the cost of indefinite write outage until manual intervention.
- **1-second standby polling of lockout state vs. direct push callback?** A 1-second poll adds at most ~1 second of jitter while keeping state transitions simple, crash-resilient, and decoupled across independent state-machine strands (`PostgresServerNexus`), avoiding lost wakeup signals.

### Common Mistakes & Anti-Patterns

- Leaving the all-fences-failed behavior implicit or untested so nobody discovers until a major cloud outage whether failover will promote or hang forever.
- Duplicating the entire failover state machine per cloud provider instead of sharing one unified workflow and swapping only the fencing adapter.

### Knowledge Connections

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Textbook real-world trade-off analysis: explicitly naming availability vs. split-brain risk, selecting fail-open for a managed Postgres SaaS, and pinning the decision in automated tests.
- **[confirms] philosophy-design** (modules-should-be-deep): Hiding bare-metal `veth`, AWS secondary ENI, and GCP Dynamic NIC mechanics behind a single `lockout_mechanisms` abstraction keeps the 7-step failover engine deep and uniform.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Visual) — Seven-Step Managed PostgreSQL Failover Sequence (Unified Across Bare Metal, AWS, and GCP)

- **What it shows:** A seven-stage directed pipeline running identical orchestration code across bare metal, AWS, and GCP: 01 Detect -> 02 Confirm -> 03 Pick a standby -> 04 Fence the old primary (highlighted critical gate) -> 05 Promote (`pg_promote(true, 300)`), which then forks in parallel into 06 DNS cutover and 07 Fill the WAL archive.
- **How to read:** Read strictly left to right from failure detection through promotion; note that Step 04 sits directly on the serial critical path before Step 05 (every second spent fencing extends write downtime), while Steps 06 and 07 launch concurrently right after promotion completes.
- **Key insight:** The control plane keeps Steps 01–07 completely platform-agnostic; only Step 04 fans out into parallel environment-specific fencing adapters, racing to the first success to minimize total downtime.

```text
                                                                               +-----------------------+
                                                                            +->| 06 DNS cutover        |
+---------+   +---------+   +-----------+   +===============+   +---------+ |  +-----------------------+
| 01      |   | 02      |   | 03 Pick a |   | 04 FENCE THE  |   | 05      |-+  (06 & 07 start together)
| Detect  |-->| Confirm |-->| standby   |-->| OLD PRIMARY   |-->| Promote |-+  +-----------------------+
+---------+   +---------+   +-----------+   +===============+   +---------+ +->| 07 Fill WAL archive   |
                                            (parallel race:                    +-----------------------+
                                             pg_stop + hba +
                                             veth / AWS NIC /
                                             GCP Dynamic NIC)
[Same orchestration code runs on bare metal, AWS, and GCP]
```

### Figures 2 & 3 (Inspected Cloud & Bare-Metal Topologies) — Dual-NIC Cloud Isolation (AWS/GCP) vs. Bare-Metal `veth` Namespace Cut

- **What it shows:** The two network paths entering a cloud Primary VM—Control Plane SSH on the permanent management NIC (`sshd` -> local Unix socket -> Postgres) vs. Clients (`TCP 5432/6432` via DNS), Standby replication, and WAL archive uploads on the hot-removable user NIC—contrasted with bare metal where host-side `vetho<vm>` down severs the entire VM network namespace at once.
- **How to read:** Trace the top path (management) versus the bottom three data-plane flows (clients, standby, WAL archive). On AWS/GCP, cutting the `[X] user NIC` kills all three data-plane paths instantly while keeping the top management SSH path alive for post-mortem logs; on bare metal, cutting `vetho<vm>` severs both management SSH and data flows inside the namespace while the host can still destroy the VM.
- **Key insight:** Separating management SSH onto the non-detachable primary NIC (`index 0` / `nic0`) and placing clients, replication, and WAL uploads onto a hot-removable NIC turns cloud L2 interface removal into a 1–7 second split-brain kill switch.

```text
CLOUD PRIMARY VM (AWS / GCP)                      +---- Primary VM ----------------------------+
+------------------+  SSH (health, lockout)       |                                            |
| Control plane    |----------------------------->| [mgmt NIC]-----> sshd                      |
+------------------+  (AWS idx 0 / GCP nic0)      |                   | (Unix socket)          |
                                                  |                   v                        |
+------------------+  TCP 5432/6432 (DNS)         |            +------------------------+      |
| Clients          |-----------------------+      |            | Postgres 5432          |      |
+------------------+                       |      |            | PgBouncer 6432         |      |
+------------------+  WAL replication      +----->| [X user]---+------------------------+      |
| Standby          |<----------------------+      |  NIC (AWS idx 1: force-detach;             |
+------------------+                       |      |       GCP VLAN 2 Dynamic NIC: delete)      |
+------------------+  WAL uploads          |      +--------------------------------------------+
| WAL archive (S3) |<----------------------+      BARE METAL: host runs `ip link set vetho<vm> down`
+------------------+                               -> severs vetho<vm><->vethi<vm> (cuts ALL traffic)
```

## PostgreSQL Primary Fencing Mechanisms Across Environments

| Mechanism / Platform | Cuts Existing Connections? | Survives VM Reboot? | Works Without Guest SSH? | Speed & Key Caveat |
| --- | --- | --- | --- | --- |
| `pg_stop` (`pg_ctlcluster stop -m immediate`) — All | Yes | No (`start.conf` auto-start resurrects it) | No | Fast when SSH works; fails after `SIGKILL` (exit 2) or hung OS |
| `hba` (`pg_hba.conf` rewrite + reload) — All | No (spares open & PgBouncer sessions) | Yes | No | Fast when Postgres can reload; zero effect on active writers |
| Host `ip link set vetho<vm> down` — Bare Metal | Yes (clients, replication, WAL, SSH) | Yes (host namespace link stays down) | Yes (needs host access) | Near-instant; fails only if the physical host itself is unreachable |
| Secondary User NIC `detach_network_interface(force: true)` — AWS | Yes (clients, replication, WAL) | Yes (never re-attached) | Yes (EC2 API) | ~2 s in production logs; requires reversed dual-NIC (mgmt=idx 0, user=idx 1) and never reusing VM |
| VLAN 2 Dynamic NIC `deleteNetworkInterface` — GCP | Yes (clients, replication, WAL) | Yes (NIC deleted) | Yes (Compute Engine API) | Last packet 0.7–2.5 s, op done 5.0–7.0 s; GA Oct 30, 2025; shares parent `nic0` bandwidth/queues |
| Stateful Cloud Firewalls / SGs or VM Stop (`skipGuestOsShutdown`) | Firewall/SG: No · VM Stop: Yes | VM Stop: Yes (discards Local SSD) | Yes (Cloud API) | Firewalls/SGs spare tracked TCP flows; GCP VM stop takes up to 120 s (16–19 s even with `skipGuestOsShutdown`) |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] arch-hard-parts#data-ownership-distributed-transactions** (2026-11-04): Updates single-writer data-ownership enforcement with Nov 2026 cloud-native PostgreSQL fencing mechanics: proves why synchronous replication (`ANY 1` quorum, session overrides, WAL-written commit visibility after `Ctrl+C`/crash) cannot prevent split-brain, and introduces reversed dual-NIC force-detach (AWS) and Oct 2025 Dynamic NIC deletion (GCP, 0.7–2.5 s packet cutoff) as fast out-of-guest fences.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-11-04): Confirms trade-off-driven architecture through two explicit quantitative decisions in ClickHouse/Ubicloud's control plane: choosing 0.7–2.5 s Dynamic NIC deletion over 16–19 s `skipGuestOsShutdown` VM stops on GCP, and choosing a test-pinned fail-open policy (prioritizing availability) over fail-closed human paging when every fencing mechanism fails.
- **[CONFIRMS] fundamentos-arq#analyzing-architecture-risk** (2026-11-04): Confirms deep architectural risk analysis by exposing three silent failure modes in textbook failover designs: stateful Security Groups and GCP firewall deny rules sparing active TCP connections, `pg_hba.conf` reloads ignoring long-lived PgBouncer connections, and `postgresql-common` `start.conf` resurrecting stopped primaries upon reboot.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-11-04): Confirms pragmatic defensive engineering: never trust an unreachable node to be dead, race heterogeneous in-guest and out-of-guest fences in parallel, and empirically benchmark undocumented vendor behavior (0.7–2.5 s packet drop vs. 5–7 s API completion on GCP Dynamic NICs) instead of guessing from docs.
