# ART-32 · You’ve Got (Too Much) Mail: Behind the Scenes of the 3/25/26 Voice Outage

> How a routine Kubernetes vertical-scaling change dropped 17% of Discord sessions, OOM-crashed a gateway zone, and exposed an O(N) Erlang supervisor mailbox bottleneck coupled to etcd service discovery.

- **Author / Organization:** Bo Ingram & Stephen Birarda (Discord Engineering) · Discord
- **Published:** 2026-04-29
- **Track:** Systems Reliability
- **Original Source:** https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail
- **Verification Proof:** 10/10 independent Q&A · Ledger 14/17 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Explains how a seemingly routine Kubernetes resource-and-replica change on a stateful Elixir service triggered a multi-hop cascading outage lasting over three hours—and shows how to diagnose, recover from, and architecturally eliminate actor-mailbox bottlenecks, control-plane coupling, and cold-start thundering herds.
- **Target audience:** Distributed systems engineers, SREs, Elixir/BEAM backend developers, Kubernetes platform teams operating stateful workloads, and staff engineers designing backpressure, service discovery, and incident-recovery playbooks.
- **Central argument:** In distributed systems, sudden load hurtles through previously hardened bottlenecks and uncovers novel failure modes multiple hops away. Protecting stateful systems requires enforcing drain invariants before termination, re-tuning per-host rate limits when fleet topology changes, isolating control-plane heartbeats from data-plane connection pools, eliminating single-process O(N) mailbox bottlenecks, and treating live overload strictly as a Supply-vs-Demand economics problem.
- **Progression:** The postmortem traces the cascade hop by hop: (1) Kubernetes scale-down defeating stateful Elixir handoffs in us-east1-b (17% global session drop); (2) Process.monitor fan-out causing gateway OOM restarts under an un-retuned per-host rate limit; (3) voice state storms triggering O(N) selective-receive collapse in Holster and gun supervisors plus 60s etcd TTL dropouts across all 15 voice syncers; (4) iterative incident recovery moving from failed targeted and full restarts to rate limiting plus 2× VM capacity doubling; and (5) permanent engineering fixes and constraint-driven reliability principles.

### How to Explain to Humans

Think of a single postal clerk sorting a million-letter pile by rummaging through the entire bag from the front every time they need one specific receipt. When Discord accidentally terminated half the session pods in one zone, millions of reconnect notifications flooded the voice routing clerks—and because their own attendance check-in to etcd used the same jammed mailroom, all 15 clerks got marked absent from the directory at once.

### How LLMs Should Operationalize This

Apply this incident whenever auditing stateful Kubernetes migrations, Elixir/actor-model systems, HTTP connection pools, or cascading-outage playbooks: enforce pre-scale-down drain invariants via Kubernetes Validating Admission Webhooks; recalculate per-host rate limits whenever pod counts change and bound child-entity fan-out; never route control-plane discovery heartbeats (etcd TTL) through shared data-plane HTTP pools; replace single-process DynamicSupervisors on hot paths with PartitionSupervisor and direct lifecycle ownership to avoid O(N) selective-receive collapse; and resolve capacity crises by throttling demand before restarting and scaling supply.

## Core Principles

- **Enforce Stateful Drain Invariants Before Termination:** Never rely solely on termination-signal backstops to drain stateful in-memory workloads; reject scale-down updates at Kubernetes admission time until entity counts reach zero.
- **Recalibrate Per-Host Rate Limits When Fleet Topology Changes:** Per-host rate limits silently loosen when migrating from fewer large VMs to more numerous Kubernetes pods, and coordinator-only limits fail when child entities fan out unboundedly.
- **Isolate Control-Plane Heartbeats from Data-Plane Connection Pools:** Routing TTL-based service discovery refreshes (etcd) through the same connection pool supervisors as external RPC traffic turns a data-plane spike into cluster-wide hash-ring ejection.
- **Shard Single-Process Supervisors and Protect Actor Hot Loops:** In actor runtimes like BEAM/Elixir, a single GenServer performing O(N) selective receive on child spawns enters mathematical runaway under burst load; shard with PartitionSupervisor, drop or rate-limit excess messages, and keep busy hot loops free of blocking calls.
- **Frame Every Capacity Crisis as Supply vs. Demand Economics:** Restarting overloaded services without throttling inbound demand or expanding capacity merely triggers a cold-start thundering herd; effective recovery systematically reduces demand, increases supply, or both.

---

## 1. Kubernetes Scale-Down, Failed Stateful Handoffs, and Process Monitor Fan-Out

- **Original heading:** The Buildup & Dropping Sessions
- **URL:** https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#k8s-drain-failure-and-monitor-cascade

> **Plain idea:** A routine Kubernetes PR to vertically scale Elixir session pods cut the replica count by 50% in one zone. Because a pre-handoff safety check delayed draining past the Kubernetes termination grace period, 17% of all Discord sessions died ungracefully at once—unleashing a massive storm of Erlang :DOWN notifications across every downstream service monitoring them.

### Full Theory & Reasoning

Discord's Realtime Infrastructure team was migrating stateful Elixir services—which host thousands of in-memory processes per node powering guilds (servers), presence, calls, and per-device user sessions—onto Kubernetes, the company's blessed deployment platform. Because every connected device (web, desktop, or even a hypothetical smart fridge) owns a session process carrying all WebSocket chat and presence pushes, taking any host offline safely requires handing off all in-memory entities to another node first. Standard Discord deployments enforce this by watching an entity-count metric per server and only terminating a pod or host once that count reaches zero.

Before March 25, 2026, engineers noticed weekend CPU utilization running hotter than desired on the newly migrated sessions cluster. To test whether elevated BEAM scheduler utilization stemmed from fixed per-pod overhead or scaled linearly with session count, they opened a PR to vertically scale the cluster—giving each pod more CPU and memory while proportionally reducing the total pod replica count. At 12:13 PDT, the change rolled out to the first availability zone (us-east1-b).

Applying the decreased replica count caused Kubernetes to immediately target 50% of the zone's session pods for termination. As a fallback safety net, the sessions service attempts to hand off its in-memory processes when it receives a termination signal from Kubernetes. However, an internal safety check designed to wait for other in-progress events to finish stalled the start of handoffs until the Kubernetes termination grace period elapsed, causing Kubernetes to kill the pods before draining even began. Across Discord's three equally balanced zones, losing half of one zone abruptly dropped 17% of all active sessions globally.

In Elixir's actor model, millions of single-threaded GenServer processes pull and handle one message at a time from their mailboxes, and coordinate liveness via `Process.monitor` (or Discord's more scalable `ZenMonitor`). Whenever a monitored process exits for any reason, every monitoring entity automatically receives a `{:DOWN, ...}` message in its mailbox—normally letting guilds stop sending updates when a user closes Discord. Killing 17% of sessions simultaneously multiplied that single outage into a fan-out storm: one `{:DOWN, ...}` message per dropped session for every gateway, guild, and call entity monitoring it.

### Principle & Rule

- **Gate Destructive Scale-Downs Before Termination Signals Fire:** Enforce stateful workload draining as a pre-condition in the orchestrator (e.g., a Kubernetes Validating Admission Webhook) rather than assuming SIGTERM handlers will finish inside terminationGracePeriodSeconds. *(Termination hooks run on a hard wall-clock deadline and can silently deadlock behind unrelated in-flight safety checks, turning a routine config tweak into a 17% fleet drop and downstream monitor storm.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Incident lasted March 25, 2026 from 12:13 PDT until 15:30 PDT; users mostly could not start or join calls and saw 'Awaiting Endpoint'. Authored by Bo Ingram (Senior Staff Engineer, Realtime Infrastructure) and Stephen Birarda (Senior Staff Engineer, Audio/Video infrastructure), published April 29, 2026.
- Stateful Elixir hosts run thousands of in-memory processes (guilds, presence, calls, sessions); normal deployments monitor an entity count and only stop a server/pod when it reaches zero.
- To test whether hot weekend CPU/scheduler utilization was fixed per-pod overhead or scaled with sessions, the team vertically scaled pods (more CPU/memory, proportionally fewer pods).
- At 12:13 PDT in the first zone, Kubernetes terminated 50% of pods; a safety check waiting for other in-progress events prevented backstop handoffs from starting before Kubernetes' termination grace period elapsed, ungracefully stopping 17% of sessions across three equally balanced zones.
- Elixir GenServers process one message at a time from a mailbox; Process.monitor (or ZenMonitor) delivers {:DOWN, ...} messages—firing one message per dropped session to every monitoring entity.

**What we infer for engineering:**
- Rolling deployments and replica-count reductions follow different Kubernetes execution paths: even if a rolling-update controller respects drain gates, a direct spec.replicas decrease immediately selects pods for deletion unless intercepted by an admission webhook or PodDisruptionBudget-aware operator.
- Whenever a single actor is monitored by N downstream actors (e.g., 1 session monitored by gateway + dozens of guilds + active calls), ungraceful termination acts as an N× message amplifier across the distributed cluster.

*The Kubernetes Validating Admission Webhook snippet below is an original blueprint illustrating Discord's postmortem safeguard blocking stateful scale-downs until per-pod entity counts reach zero.*

### Worked Example (Original Created Example): Kubernetes Validating Admission Webhook for Stateful Drain Verification

- **Scenario:** An engineer submits a PR scaling a stateful Elixir Deployment from 60 pods down to 30 larger pods in one zone. Without admission gating, Kubernetes immediately sends SIGTERM to 30 pods holding live sessions.
- **Implementation:** Intercept UPDATE requests on labeled stateful workloads when `new.spec.replicas < old.spec.replicas`, query live entity counts on candidate pods to be terminated, and reject the scale-down with an actionable message if any target pod still reports `entity_count > 0`.

```text
// ValidatingAdmissionWebhook handler (pseudocode)
func validateScaleDown(oldDeploy, newDeploy Deployment) AdmissionResponse {
  if newDeploy.Spec.Replicas >= oldDeploy.Spec.Replicas {
    return Allow()
  }
  targetPods := selectScaleDownCandidates(oldDeploy, oldDeploy.Spec.Replicas - newDeploy.Spec.Replicas)
  for _, pod := range targetPods {
    count, err := queryElixirEntityCount(pod.IP) // e.g., /internal/drain_status
    if err != nil || count > 0 {
      return Deny(fmt.Sprintf(
        "scale-down blocked: pod %s still hosts %d active entities; drain to 0 first", pod.Name, count,
      ))
    }
  }
  return Allow()
}
```

- **Outcome:** Unsafe replica reductions fail fast at admission time before a single pod receives SIGTERM, turning a silent termination-grace-period race into an explicit, safe operational workflow.

### How to Apply Step by Step

1. Inventory every stateful workload migrated to Kubernetes whose in-memory state requires graceful handoff before pod exit.
2. Expose an authoritative per-pod `entity_count` endpoint and deploy a Validating Admission Webhook that rejects any replica scale-down while target pods have `entity_count > 0`.
3. Audit SIGTERM/PreStop backstop hooks for internal wait loops or safety checks that could exceed `terminationGracePeriodSeconds` and block draining from starting.
4. Test scale-down PRs in a canary zone with simulated live sessions and verify zero ungraceful `:DOWN` spikes before rolling out vertical-scaling experiments.

- **Where to use:** Any Kubernetes-hosted stateful service holding in-memory sessions, actors, shards, or WebSocket state that must hand off cleanly before node removal.
- **When NOT to use:** Strictly stateless request-response APIs where dropping a pod mid-flight only requires normal readiness-probe removal and connection draining.
- **Verification check:** Attempt a synthetic `kubectl scale --replicas` reduction on a staging pod with 1 active session and confirm the admission webhook rejects the request until the pod drains to 0 entities.

### Trade-Offs

- **Admission-time scale-down rejection vs. relying on PreStop/SIGTERM handoff hooks?** Admission webhooks add an explicit drain step before shrinking clusters, slightly slowing rare scale-downs, but guarantee that no race with `terminationGracePeriodSeconds` can silently drop live state.
- **Vertical scaling via simultaneous pod replacement vs. blue-green/canary pool swap?** Modifying resources and shrinking replicas in one Deployment PR is simpler to author, whereas adding a separate larger-pod pool and draining the old pool avoids abrupt replica-count cuts altogether.

### Common Mistakes & Anti-Patterns

- Assuming a rolling-deploy drain safeguard also protects direct replica scale-downs in Kubernetes.
- Nesting blocking pre-handoff safety checks inside a SIGTERM handler without bounding their wait time well below `terminationGracePeriodSeconds`.

### Knowledge Connections

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Shows how a critical availability invariant (zero-entity drain before pod removal) becomes an automated runtime fitness function enforced by a Kubernetes Validating Admission Webhook.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Enforcing drained state at admission time defines the ungraceful scale-down error out of existence rather than relying on fragile runtime cleanup under a tight grace timeout.

---

## 2. Zonal Gateway OOM and Per-Host Rate-Limit Drift After Migration

- **Original heading:** Reconnecting Users
- **URL:** https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#zonal-gateway-oom-and-rate-limit-drift

> **Plain idea:** When 17% of sessions died in us-east1-b, co-located gateways told those clients to reconnect immediately. Because the start-session rate limit was still configured per-host from an older, fewer-node VM architecture, the larger Kubernetes pod count let far too many concurrent session starts through—OOM-crashing every gateway in us-east1-b and disconnecting the remaining healthy users in that zone too.

### Full Theory & Reasoning

Discord's gateway service is the WebSocket ingress and egress layer for every connected client. On startup, a client connects to a gateway, which calls the sessions service to create a session and loads the servers, channels, DMs, and profile data needed to populate the app, then keeps the socket open to dispatch real-time events. Because surprise session exits happen routinely (cloud hardware issues, network glitches, tunnels on a train, bugs), each gateway monitors its users' sessions and immediately instructs clients to reconnect upon receiving a `:DOWN` message—optimistically trying to resume on a gateway in the same zone as the session, or starting a brand-new session if the old one is gone.

At 12:13 PDT, all 17% of dropped sessions resided in `us-east1-b`, and because Discord co-locates gateway connections in the same zone as sessions for locality, the initial `:DOWN` flood slammed `us-east1-b` gateways simultaneously. Normally, Discord's start-session rate limit applies backpressure against reconnection floods. However, that rate limit had not been re-tuned after migrating from VMs to Kubernetes.

Because the Kubernetes deployment ran a significantly higher pod count than the older VM fleet, keeping the old per-host rate limit silently raised the aggregate cluster-wide admission ceiling. More concurrent session starts poured through at once, increasing serialization pressure and spiking memory consumption across all gateway nodes in `us-east1-b`. Telemetry charts (`System Memory Capacity`) show memory shooting to nearly 100% capacity just before 12:15 PDT, triggering OOM crashes and restarts across the zone, while `Gateway identifies over time` shows a sharp peak at 12:15 dropping to ~40% of peak and tapering back to baseline just after 12:30.

The zonal gateway OOM amplified the blast radius a second time: it severed WebSocket connections for the remaining users in `us-east1-b` whose sessions were still completely healthy. Both cohorts—users with intact sessions and users with dropped sessions—then failed over to `us-east1-c` and `us-east1-d` gateways. Healthy-session users resumed immediately, while dropped-session users began creating fresh sessions, feeding a massive wave of disconnect-and-reconnect events directly into Discord's Audio/Video infrastructure.

### Principle & Rule

- **Express Backpressure as Cluster Budgets, Not Static Per-Host Constants:** Derive per-instance rate limits dynamically from a global or zonal concurrency budget divided by active replica count, and re-verify every limit whenever migrating between VM and Kubernetes pod topologies. *(A fixed per-host rate limit silently multiplies total allowed throughput whenever horizontal replica count grows, turning a protective backpressure mechanism into a memory-exhaustion trigger during reconnect storms.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Gateway is the WebSocket ingress/egress point; it monitors each user's session and tells the client to reconnect on :DOWN, optimistically resuming in the same zone or starting a new session.
- All affected sessions were in us-east1-b with co-located gateway connections in us-east1-b.
- The start-session rate limit hadn't been re-tuned after migration; running a higher pod count than the previous VM architecture meant the per-host rate limit allowed more aggregate capacity through, increasing serialization from more concurrent session starts.
- Memory usage on us-east1-b gateway nodes spiked to nearly 100% just before 12:15 (OOM restarts); Gateway identifies spiked at 12:15, dropped to ~40% of peak, and tapered to normal just after 12:30.
- The OOM terminated gateway connections for the remainder of us-east1-b users (whose sessions stayed alive); both groups failed over to us-east1-c and us-east1-d.

**What we infer for engineering:**
- Co-locating gateways and sessions in the same availability zone optimizes steady-state latency and cross-AZ network cost, but creates correlated zonal blast radius unless zonal rate limits and fast cross-AZ failover are load-tested together.
- Any VM-to-Kubernetes migration checklist must explicitly audit static per-host tunables—not only rate limits, but also connection pool sizes, retry budgets, and memory ceilings—because changing pod density alters aggregate cluster math.

*The topology-aware rate-limit configuration calculation below is an original creation showing how to prevent silent limit drift across VM-to-Kubernetes migrations.*

### Worked Example (Original Created Example): Topology-Aware Rate Limit Budgeting Across VM-to-K8s Migrations

- **Scenario:** A service previously ran on 20 large VMs with a safe per-host session-start cap of 500/sec (10,000/sec zonal budget). Migrating to 80 smaller Kubernetes pods while keeping `per_host_limit = 500` silently turns the zonal ceiling into 40,000/sec—4× higher than downstream serialization and pod memory can survive.
- **Implementation:** Store the invariant as `zonal_budget_rps` + `per_pod_memory_safe_rps`, and compute each pod's effective limit at startup/reconcile as `min(zonal_budget_rps / active_pods_in_zone, per_pod_memory_safe_rps)`.

```text
# Declarative backpressure config (safe across VM <-> K8s migrations)
rate_limits:
  session_start:
    zonal_budget_rps: 10000          # Global/zonal serialization & downstream ceiling
    per_pod_memory_safe_rps: 150     # Verified under pod RAM limit (e.g., 8 GiB)
    effective_pod_rps: "min(zonal_budget_rps / max(zone_replicas, 1), per_pod_memory_safe_rps)"
# 20 VMs  -> min(10000/20=500, 500) = 500/s per VM  (10k/s zone)
# 80 Pods -> min(10000/80=125, 150) = 125/s per Pod (10k/s zone, zero OOM)
```

- **Outcome:** Changing replica counts or vertical pod sizing automatically preserves both per-pod memory safety and aggregate downstream protection, preventing silent 4× limit inflation during migrations.

### How to Apply Step by Step

1. Audit every per-host rate limit, semaphore, and connection pool multiplier before migrating a service from VMs to Kubernetes.
2. Replace static per-host constants with a dual bound: an aggregate zonal/cluster budget divided by active replicas, capped by a load-tested per-pod memory/CPU ceiling.
3. Simulate a 20% single-zone session loss in load testing to verify gateway memory stays bounded and healthy-session users in the same zone are not knocked offline by OOM restarts.
4. Verify cross-zone failover paths (`us-east1-b` -> `c`/`d`) preserve live sessions cleanly while applying backpressure to new session creation.

- **Where to use:** Stateful edge gateways, WebSocket brokers, auth/session services, and any tier undergoing VM-to-container or horizontal replica-count changes.
- **When NOT to use:** Tiny single-node internal tools where aggregate throughput never approaches memory or downstream serialization bounds.
- **Verification check:** Double the staging pod count and assert that aggregate admitted session-start RPS across the zone remains <= `zonal_budget_rps` and peak pod memory stays below 75% under a reconnect storm.

### Trade-Offs

- **Tighter start-session backpressure vs. faster post-incident user reconnect?** Tighter limits lengthen the reconnect tail slightly for already-dropped users, but prevent gateway OOMs that would disconnect the remaining 83% of healthy users in the same zone and hammer downstream services.
- **Same-zone gateway/session affinity vs. zone-agnostic routing?** Same-zone affinity lowers latency and cross-AZ egress cost during normal operation, but concentrates reconnect storms into one zone unless failover to peer zones (`c`/`d`) triggers smoothly before memory exhaustion.

### Common Mistakes & Anti-Patterns

- Copying VM-era per-host rate limits verbatim into Kubernetes manifests with 2×–5× more pods without re-checking aggregate cluster throughput.
- Allowing reconnect storms for dropped users to OOM-crash shared gateway nodes and knock offline adjacent users whose backend sessions are still healthy.

### Knowledge Connections

- **[confirms] arch-hard-parts** (managing-distributed-workflows): Illustrates how uncalibrated backpressure at an ingress hop converts a localized upstream fault into an amplified secondary failure and downstream traffic wave.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Demonstrates a classic migration risk: moving an unchanged operational parameter (per-host rate limit) into a denser deployment topology introduces a latent elasticity failure mode.

---

## 3. The O(N) Selective-Receive Supervisor Bottleneck and Fatal etcd Coupling

- **Original heading:** Overloading Voice Syncers
- **URL:** https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#supervisor-selective-receive-and-etcd-coupling

> **Plain idea:** When millions of voice disconnects and reconnects flooded Discord's 15 voice syncers, every outbound HTTPS call to the 25,000+ SFU fleet funneled through two single-process Erlang supervisors (Holster.Pool and gun) that scanned their entire mailbox on every child spawn. Worse, etcd service-discovery heartbeats used the exact same jammed pools—so every voice syncer missed its 60-second TTL and dropped out of the cluster hash ring.

### Full Theory & Reasoning

Every session in a Discord call holds a 'voice state' tracked by call-owning services (`discord_guilds` for guild channels, `discord_calls` for DM/Group DM calls). Those services forward voice state updates to the **voice syncers** service (15 instances at the time), which places and manages active calls by sending continuous HTTPS RPCs to Discord's global fleet of **more than 25,000 external Selective Forwarding Units (SFUs)** that proxy end-to-end-encrypted media near call participants. When process monitors notified call owners of dropped sessions, they sent disconnecting voice state updates to voice syncers, and each syncer sent a **disconnect RPC** to the relevant SFU notifying it that the session was disconnecting; whenever the last session disconnected from an active call, the syncer issued a **blocking stop RPC** to the SFU before cleaning up its own state. As users reconnected, syncers dispatched RPCs to recreate calls and reconnect sessions—producing an abrupt multi-fold spike in Voice State Updates just before 12:14 and a massive flood of outbound HTTPS connections.

Outbound HTTPS calls in voice syncers passed through Discord's internal **Holster** library, which pools connections from the Erlang HTTP client **gun**. Critically, spawning a new connection traversed **two single-process Erlang supervisors**: one `Holster.Pool DynamicSupervisor` for anything using a pool, and one global `gun` connection supervisor for all gun connections. Because each supervisor is a single GenServer, spawning a child triggers a **selective receive**—linearly scanning the supervisor's mailbox queue to find the child's startup ACK. Postmortem testing proved that a **~100k-message mailbox adds ~1ms** to process spawn time; once queues grow toward **1M messages with 100/s spawn requests** (including the 1ms+ selective-receive overhead), throughput collapses and catching up becomes mathematically impossible.

The two supervisors failed with distinct severity. When the global `gun` connection supervisor backed up, **new** outbound connections timed out, but existing pooled connections could still be checked out. When `Holster.Pool DynamicSupervisor` backed up, **both new and existing connections** timed out because callers could not even check out an existing connection from the pool within the request timeout. Starting at 12:13, aggregate mailbox length across all 15 voice syncers climbed steadily from 0M past 1M, and `Endpoint Select/Create Success` plummeted to near zero at 12:14.

The catastrophic multiplier was hidden control-plane coupling: voice syncers place processes on a consistent hash ring backed by **etcd**, periodically refreshing health registrations before a **60-second TTL** expires—and the **etcd HTTP client went through the exact same Holster and gun supervisors**. Once `Holster.Pool` backed up, instances could not refresh etcd and dropped completely out of the hash ring. Using **Recon** (featured in Fred Hebert's *Erlang in Anger*) to sort live BEAM processes by mailbox length immediately pinpointed `Holster.Pool`'s `DynamicSupervisor` at #1. Only a single lucky instance, **`2-8`**, caught up, drained its mailbox, and re-announced in etcd; because each entity has primary, secondary, and tertiary ring placements, `2-8` alone handled a **3/15** share of global syncer traffic, causing the brief endpoint-creation recovery spike just before 12:17.

### Principle & Rule

- **Eliminate Shared Single-Actor Bottlenecks and Separate Discovery Transport:** Never funnel high-churn connection creation through a single unsharded supervisor performing selective receive, and never share that pool with TTL-based service discovery heartbeats. *(Selective receive turns mailbox backlog into O(N) per-spawn latency (positive feedback runaway), and sharing the pool with etcd heartbeats converts transient overload into total cluster membership loss.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Call-owning services (discord_guilds, discord_calls) forward voice state updates to 15 voice syncers, which send HTTPS RPCs to >25,000 external E2EE SFU instances; when a session exits, the call owner sends a disconnecting voice state update and the syncer sends a disconnect RPC to the SFU, and when the last session leaves an active call, the syncer sends a blocking stop RPC to the SFU before cleaning up its own state.
- Outbound HTTPS calls go through Holster (internal library) pooling Erlang gun connections, passing through two single-GenServer supervisors: Holster.Pool DynamicSupervisor and the global gun connection supervisor.
- Spawning a child performs a selective receive scanning the mailbox for a child ACK; postmortem testing confirmed ~100k mailbox adds ~1ms to spawn time, and at 1M queue with 100/s spawn requests (including 1ms spawn delay) catching up becomes impossible.
- gun supervisor backup blocks new connections; Holster.Pool DynamicSupervisor backup blocks both new and existing pooled checkouts.
- etcd service discovery (consistent hash ring with 60s TTL) shared the exact same supervisors, causing all 15 voice syncers to drop out of etcd starting at 12:13 (mailbox climbing 0M -> 1M+, Endpoint Select/Create Success dropping near zero at 12:14).
- Recon (referenced with Erlang in Anger) sorted live processes by mailbox length and proved Holster.Pool DynamicSupervisor was #1; lone survivor instance 2-8 recovered and handled 3/15 of global syncer traffic (primary/secondary/tertiary ring), causing the brief spike before 12:17.

**What we infer for engineering:**
- The selective-receive failure mode is a classic metastable superlinear collapse: as queue length Q grows, service time per spawn scales linearly with Q (~1ms per 100k), so once arrival rate × service time >= 1, even dropping external traffic back to moderate levels cannot drain the queue without restarting or shedding.
- Even after sharding a data-plane connection pool with PartitionSupervisor, keeping a dedicated lightweight client/supervisor tree exclusively for control-plane heartbeats (etcd, Consul, ZooKeeper, health checks) provides defense-in-depth bulkhead isolation.

*The Elixir supervision tree refactoring below is an original blueprint illustrating Discord's postmortem replacement of a single DynamicSupervisor + global gun supervisor with PartitionSupervisor plus dedicated etcd pool isolation.*

### Worked Example (Original Created Example): Sharding Elixir Connection Pools with PartitionSupervisor and Control-Plane Bulkheads

- **Scenario:** An Elixir service makes thousands of concurrent outbound HTTPS RPCs to external endpoints while also sending periodic 60s TTL keepalives to etcd over HTTP. Under load spikes, a single DynamicSupervisor mailbox stalls both RPCs and etcd.
- **Implementation:** Shard data-plane connection pools across `PartitionSupervisor` (one `DynamicSupervisor` per scheduler/partition), have each pool directly supervise/link its own `gun` connection process (bypassing `gun_sup`), and dedicate a completely separate pool for etcd discovery.

```text
# application.ex — Sharded data-plane pools + isolated etcd control-plane pool
children = [
  # 1. Isolated control-plane HTTP pool: SFU spikes can NEVER block etcd 60s TTL
  {Holster.Pool, name: :etcd_control_pool, pool_size: 8},

  # 2. Sharded data-plane supervisors: eliminates single-GenServer selective-receive bottleneck
  {PartitionSupervisor,
   child_spec: DynamicSupervisor,
   name: VoiceSyncer.HolsterPoolSupervisors}
]

# Checkout / spawn routes by hash of target SFU endpoint:
DynamicSupervisor.start_child(
  {:via, PartitionSupervisor, {VoiceSyncer.HolsterPoolSupervisors, sfu_host}},
  {Holster.Pool, [host: sfu_host, manage_gun_lifecycle: :inline]}
)
```

- **Outcome:** Pool checkouts and connection spawns parallelize across independent supervisors, eliminating global `gun` supervisor contention while guaranteeing etcd heartbeats stay healthy during outbound SFU RPC storms.

### How to Apply Step by Step

1. Profile production BEAM/Elixir services with `:recon.proc_count(:message_queue_len, 20)` during load tests to detect any singleton GenServer or DynamicSupervisor accumulating queues under burst spawns.
2. Replace singleton hot-path `DynamicSupervisor` bottlenecks with `PartitionSupervisor`, and remove nested global library supervisors (such as Erlang's `gun` supervisor) by owning connection lifecycles inside each pool.
3. Audit every control-plane dependency (etcd, Consul, DNS, telemetry, health probes) and move its HTTP/RPC client onto an isolated bulkhead pool completely decoupled from user/data-plane traffic.
4. Add explicit alerting on per-pool and critical-process mailbox queue lengths instead of relying solely on node-wide aggregate mailbox metrics.

- **Where to use:** High-fan-out Elixir/Erlang services (and analogous actor-model systems in Akka, Orleans, Go channels) managing thousands of outbound connections alongside TTL-based service discovery.
- **When NOT to use:** Low-throughput batch workers making a handful of outbound requests per second where a single supervisor never builds meaningful mailbox depth.
- **Verification check:** Inject a synthetic 10× outbound HTTP spike to unreachable endpoints in staging and verify that (1) etcd TTL refreshes succeed with zero misses and (2) no single supervisor process exceeds 1,000 queued messages.

### Trade-Offs

- **Shared HTTP client library across all traffic vs. dedicated control-plane bulkhead pools?** A single shared pool maximizes connection reuse and reduces configuration surface, but couples fate between external RPC storms and internal cluster health; a tiny dedicated control-plane pool costs negligible RAM while preventing hash-ring collapse.
- **Global library supervisor (`gun_sup`) vs. inline connection lifecycle inside `Holster.Pool`?** Using the library's default global supervisor keeps integration trivial out of the box, whereas managing `gun` process lifecycles directly inside each pool requires deeper ownership of crash/cleanup semantics in exchange for eliminating the global serialization bottleneck.

### Common Mistakes & Anti-Patterns

- Routing etcd/Consul heartbeats or Kubernetes health probes through the same connection pool or supervisor tree as high-churn external user RPCs.
- Treating Erlang/Elixir supervisors as infinitely scalable free wrappers without accounting for single-GenServer mailbox serialization and O(N) selective receive during child startup.

### Knowledge Connections

- **[confirms] arch-hard-parts** (discerning-coupling): Exposes hidden operational coupling: seemingly independent concerns (SFU media routing vs. etcd service registration) became fate-shared through a shared internal HTTP pooling library.
- **[updates] pragmatic-programmer** (concurrency): Adds a real-world BEAM/actor caveat to concurrency guidance: message-passing eliminates shared-memory locks, yet a single shared actor/supervisor performing selective receive recreates a lethal serial bottleneck.

---

## 4. Incident Recovery Choreography: Why Restarts Failed Until Demand Dropped and Supply Doubled

- **Original heading:** Hook, Line, & Syncer: Bringing Voice Back Online
- **URL:** https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#supply-demand-incident-recovery

> **Plain idea:** Restarting one sick voice syncer at a time failed because healthy nodes got crushed by failover traffic; restarting the entire cluster at once also failed under a cold-start thundering herd. Full recovery only succeeded when Discord attacked both sides of the economics equation—clamping down upstream spawn rate limits (including an unbounded child-syncer loophole in guilds) and doubling the cluster from 15 to 30 instances.

### Full Theory & Reasoning

Querying etcd revealed that most voice syncer instances were out of the hash ring (not accepting new syncers) while still holding pre-impact calls. Hoping to preserve ongoing calls, engineers first tried **targeted recovery** of individual nodes: at **12:43**, they restarted the voice syncers application on instance `2-13`, and at **12:47**, after `recon` confirmed mailbox backup, they killed and restarted only the `Holster.Pool DynamicSupervisor` on instance `2-1`. Both recovered momentarily, re-announced in etcd, and dispatched some SFU RPCs—then immediately re-entered mailbox runaway. Because most peers were absent from the ring, newly healthy nodes absorbed oversized secondary and tertiary failover traffic (and `2-1` also absorbed pending RPC retries for its pre-existing syncers).

Next, at **13:05**, engineers attempted a **full cluster restart** to maximize the number of concurrent healthy instances sharing load—effectively 'restarting the Discord' for A/V and triggering recreation of millions of active calls. Initial RPCs succeeded and moved some calls past 'Awaiting Endpoint', but the **cold-start thundering herd** overwhelmed every node again; by **13:09**, all restarted instances had ever-growing mailboxes with split failure modes (some hitting `Holster.Pool`, others `gun`), leaving the cluster unable to open new connections.

With restarts alone proving metastable, responders switched to two parallel levers: **reducing inbound demand** and **increasing cluster supply**. Auditing upstream call-owner services (`calls`, `streams`, and `guilds`) revealed that syncer creation rate limits were outdated or unset—and the `guilds` limit had a subtle structural flaw: it only rate-limited spawning the **coordinator** voice syncer per guild while allowing **unbounded spawning of child syncers** for every voice channel in that guild (each needing at least one SFU connection). Meanwhile, increasing supply was painfully slow because A/V infrastructure had not yet migrated to Kubernetes: adding 15 new voice syncer nodes required provisioning GCP VMs via **Terraform**, configuring them with **Salt**, and manually registering them as ring candidates in **etcd**.

The demand-side limits shipped first. By **13:43**, `calls`, `streams`, and `guilds` enforced low syncer spawn limits and engineers executed another full cluster restart. Mailboxes still grew, **but with a decisive structural shift**: the backed-up supervisor was now consistently the `gun` supervisor rather than `Holster.Pool`. Because `Holster.Pool` stayed responsive, nodes checked out already-pooled connections, **remained announced in etcd**, balanced their syncer counts (restoring to near-equal values at 13:44–13:45), and served a subset of SFU RPCs. That partial stability unlocked targeted 'whack-a-mole' restarts: at **14:03**, restarting instance `2-3` produced a clean full recovery (aided by lower limits, off-peak/incident attrition reducing global syncers, and fewer secondary/tertiary failovers). By **14:15**, 4 of 5 restarted instances were fully healthy just as the **15 new Salt-provisioned VMs** came online—doubling cluster capacity to 30 and halving per-instance syncer load with zero mailbox queuing. By **14:26**, the final backed-up node restarted and the doubled cluster was completely healthy (user-facing incident closed at 15:30 PDT).

### Principle & Rule

- **Throttle Demand Before Restarting a Metastable Cluster:** When restarting a degraded cluster triggers immediate re-saturation, stop repeating bare restarts; apply strict upstream admission limits (covering child fan-out) and expand capacity before cycling nodes. *(In a consistent hash ring under failover, restarting single nodes exposes them to 3× failover surges and restarting all nodes triggers a cold-start thundering herd; only lowering arrival rate below recovery throughput breaks the metastable loop.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 12:43: full app restart on 2-13; 12:47: killed/restarted only Holster.Pool DynamicSupervisor on 2-1 after recon confirmed backup; both briefly recovered then re-collapsed due to secondary/tertiary failover overload and (on 2-1) pending RPC retries.
- 13:05: full voice syncers cluster restart ('restarts the Discord' for A/V, recreating millions of calls); overwhelmed by cold-start thundering herd by 13:09 with split failure modes across instances.
- Upstream rate limits on call-owner services (calls, streams, guilds) were outdated or unset; guilds only limited spawning the coordinator syncer per guild while allowing unbounded child syncers for each voice channel.
- Scaling voice syncers was manual and slow (GCP VMs in Terraform, configured by Salt, manually added to etcd ring) because A/V had not yet migrated to Kubernetes.
- 13:43: low syncer spawn limits live on calls, streams, and guilds + full cluster restart -> backed-up supervisor shifted consistently to gun (not Holster.Pool), keeping pooled connections usable and all instances announced in etcd.
- 14:03: targeted restart of 2-3 fully recovered (lower limits, fewer global syncers, healthier ring); 14:15: 4 of 5 restarted instances fully recovered AND 15 new Salt-provisioned instances doubled capacity (halving per-instance syncer count); 14:26: final backed-up instance restarted and doubled cluster fully healthy.

**What we infer for engineering:**
- The shift at 13:43 from `Holster.Pool` failure to `gun`-only failure illustrates a valuable incident-response principle: even a partial mitigation that preserves control-plane membership (staying in etcd) eliminates failover amplification and makes subsequent targeted node restarts succeed.
- Slow manual capacity provisioning (Terraform + Salt + manual etcd registration) turns a 5-minute elasticity operation into a 45+ minute recovery tax during a SEV—making Kubernetes migration a direct MTTR multiplier, not just a developer-experience upgrade.

*The two-level hierarchical rate limiter and recovery runbook below are original creations capturing Discord's guilds coordinator-vs-child loophole fix and staged supply/demand recovery sequence.*

### Worked Example (Original Created Example): Hierarchical Fan-Out Rate Limiter + Metastable Recovery Runbook

- **Scenario:** A call-owning service spawns one coordinator per guild and K child workers per active voice channel, where a single huge guild can fan out into 50+ outbound SFU endpoint selections despite a coordinator-level rate limit.
- **Implementation:** Enforce token buckets at BOTH the leaf action (child syncer / endpoint selection) and upstream caller, and script incident recovery in strict order: (1) clamp leaf demand, (2) pre-provision extra supply, (3) stabilize ring membership, (4) cycle remaining saturated nodes.

```text
# 1. Bound leaf fan-out, NOT just parent coordinator creation
def spawn_channel_syncer(guild_id, channel_id) do
  with :ok <- RateLimiter.allow?(:upstream_channel_syncer_spawn),
       :ok <- RateLimiter.allow?(:voice_syncer_endpoint_select) do
    VoiceSyncers.start_channel(guild_id, channel_id)
  else
    :rate_limited -> {:error, :shed_retry_with_jitter}
  end
end

# 2. Metastable Ring Recovery Order:
# Step A: Lower leaf spawn + endpoint-selection limits (break Holster/etcd collapse)
# Step B: Trigger parallel capacity expansion (+100% nodes)
# Step C: Restart cluster gently so all nodes stay registered in etcd
# Step D: Roll targeted restarts on any lagging nodes once ring is balanced
```

- **Outcome:** Large guilds cannot bypass backpressure via child fan-out, and incident responders break metastable overload systematically instead of cycling through doomed cold-start restarts.

### How to Apply Step by Step

1. Audit all rate limits on hierarchical entities (e.g., guild -> channels, tenant -> workers) to ensure limits apply at the actual leaf resource unit that consumes downstream RPCs or connections.
2. Verify every service's rate-limit and load-shedding switches are configured, tested, and toggleable in seconds during an incident (not outdated or unset).
3. Maintain a fast, automated scale-out path (such as Kubernetes horizontal scaling) for critical stateful control planes so adding 2× supply takes minutes rather than an hour of manual VM/etcd work.
4. During a hash-ring outage, treat repeated post-restart collapse as a metastable signal: throttle demand and stabilize service-discovery membership before attempting targeted node restarts.

- **Where to use:** Live incident response on consistent-hash clusters, stateful routing control planes, and any system susceptible to cold-start thundering herds or failover amplification.
- **When NOT to use:** Isolated single-node hardware crashes where peers have abundant headroom and a simple restart immediately clears the fault.
- **Verification check:** Run a chaos drill dropping 50% of ring nodes under synthetic call load; confirm upstream leaf rate limits engage cleanly, etcd registration holds, and scaling out restores normal latency without manual VM steps.

### Trade-Offs

- **Targeted node restarts (preserving live calls) vs. full cluster restart?** Targeted restarts protect active sessions when the ring is mostly healthy, but fail catastrophically when most peers are absent from etcd because each restarted node absorbs 3× failover load; full restart only works once upstream demand is throttled.
- **Aggressive load shedding during recovery vs. attempting 100% call restoration immediately?** Shedding/throttling slows initial reconnection for some callers, but prevents the cold-start thundering herd that otherwise leaves nearly 100% of new calls stuck in 'Awaiting Endpoint' indefinitely.

### Common Mistakes & Anti-Patterns

- Rate-limiting only a parent coordinator object while leaving child-entity fan-out completely unbounded.
- Repeating full cluster restarts on a metastable system without first lowering inbound demand or adding supply, repeatedly recreating the same cold-start thundering herd.

### Knowledge Connections

- **[updates] arch-hard-parts** (managing-distributed-workflows): Shows how distributed failover choreography (primary/secondary/tertiary consistent hashing) creates severe overload amplification during partial outages unless paired with leaf-level admission control.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms that dormant safety mechanisms (outdated/unset rate limits) fail right when needed unless actively verified and exercised.

---

## 5. Postmortem Hardening, Bottleneck Migration, and Actor Hot-Loop Discipline

- **Original heading:** Making Improvements & Guided by Constraints
- **URL:** https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#postmortem-hardening-and-constraint-principles

> **Plain idea:** Fixing yesterday's bottleneck (like Discord's ScyllaDB databases via API circuit breaking) just lets the next traffic spike expose a deeper bottleneck downstream. Discord turned the 3/25/26 outage into six concrete architectural upgrades—from Kubernetes admission webhooks and PartitionSupervisor to multi-region A/V re-architecture—and distilled four durable reliability rules for actor-based distributed systems.

### Full Theory & Reasoning

Discord translated its postmortem into six layered improvements spanning prevention, blast-radius reduction, observability, and long-term architecture: (1) a **Kubernetes Validating Admission Webhook** for Elixir workloads that rejects scale-down updates until every targeted pod has drained its entities; (2) load-tested **concurrency hardening in Holster/gun**—replacing `Holster.Pool`'s single supervisor with a **`PartitionSupervisor`** to spread pool operations across independent supervisors, and moving **`gun` connection lifecycle management directly into `Holster.Pool`** to eliminate the global `gun` supervisor entirely; (3) **defense-in-depth rate limiting**, tuning upstream voice-syncer limits (with optional load-shedding tooling to enforce recreation limits) and adding new **endpoint-selection rate limits** inside voice syncers to bound outbound connections.

To shrink Mean Time to Resolution (MTTR) even during unrelated future failures, Discord also overhauled telemetry and platform velocity: (4) **targeted pooling & RPC observability**, adding dedicated monitoring on HTTP connection-pool mailboxes plus exhaustive instrumentation/logging of etcd service-discovery announcements and voice-syncer-to-SFU RPC traffic; (5) **generic critical-process Elixir monitoring and Kubernetes convergence**, moving away from coarse aggregate proxy metrics (like whole-node mailbox health) toward generic monitoring of the most critical processes across all Elixir services, while continuing to migrate VM workloads onto Kubernetes so scaling takes a single command; and (6) **long-term A/V control-plane re-architecture**, horizontally scaling control-plane services across **multiple regions** for regional fault tolerance and smoother worldwide distribution of outbound connection spikes.

Stepping back in *Guided by Constraints*, the authors highlight a humbling truth of reliability engineering: **bottlenecks migrate**. In prior large-load incidents at Discord, recovery was historically limited by **ScyllaDB** databases. A project from the previous year added automatic **circuit breaking** to surgically cut API demand under overload—so during 3/25/26, ScyllaDB performed admirably, and the traffic surge hurtled onward until it uncovered the novel supervisor bottleneck in voice syncers.

Finally, Discord synthesizes three operational disciplines that apply far beyond one outage: (a) frame every capacity constraint explicitly as an **economics problem—increase supply or reduce demand**—to guide both live mitigation and postmortem action items; (b) **master your runtime toolbox**—Elixir and the BEAM VM let engineers inspect any process's state/mailbox via `recon`, restart a targeted supervisor, or even **hotpatch** a live process for extra observability; and (c) **design around single-threaded 'hot loop' failure modes** in message-passing systems using rate limiting, dropping inbound messages, aggressive timeouts, disallowing synchronous calls in the busiest processes, and upstream semaphores that aid recovery even when they cannot fix the root bug directly.

### Principle & Rule

- **Harden the Hot Loop, Observe Critical Processes, and Expect Bottlenecks to Migrate:** Treat every fixed bottleneck as an invitation for load to hit the next downstream hot loop; protect busy single-threaded actors with bounded queues, non-blocking calls, per-process mailbox metrics, and multi-region horizontal scale. *(Aggregate host metrics hide lethal per-process queue pileups until collapse, and fixing upstream layers (like ScyllaDB circuit breaking) inevitably increases peak load reaching downstream control planes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Six postmortem improvements: (1) Kubernetes validating admission webhook asserting drained pods before scale-down; (2) PartitionSupervisor replacing Holster.Pool's single supervisor + moving gun lifecycle into Holster.Pool (removing global gun supervisor); (3) tuned upstream rate limits with optional load shedding + new endpoint-selection rate limits in voice syncers; (4) HTTP connection-pool mailbox monitors + expanded etcd announcement and SFU RPC logging/instrumentation; (5) generic critical-process Elixir monitoring (replacing coarse aggregate mailbox proxy metrics) + migrating more workloads to Kubernetes for single-command scaling; (6) multi-region horizontal re-architecture of A/V control plane.
- Bottleneck migration: historically ScyllaDB databases limited recovery during large-load incidents; after adding automatic surgical API circuit breaking the prior year, ScyllaDB performed admirably and the bottleneck shifted to voice services.
- Supply vs. Demand framing: every capacity constraint is an economics problem—increase supply (add services) or reduce demand (rate limit inbound traffic).
- BEAM/Elixir toolbox: engineers can inspect any process's state/mailbox, do targeted supervisor restarts, or hotpatch live processes for observability.
- Single-threaded hot-loop mitigations: rate limiting, dropping inbound messages, aggressive timeouts, disallowing synchronous calls in busiest processes, and upstream semaphores.

**What we infer for engineering:**
- Aggregate node-level queue metrics suffer from dilution: one fatally backed-up singleton supervisor at 1M messages can look benign when averaged across 50,000 idle session processes, whereas max/p99 per-process mailbox telemetry catches runaway queues in seconds.
- Postmortem fixes should deliberately pair prevention (admission webhook) with blast-radius containment (PartitionSupervisor, endpoint-selection limits, multi-region) and faster diagnosis (generic critical-process telemetry), because unrelated triggers will inevitably recreate sudden load again.

*The generic Elixir critical-process mailbox monitor and hot-loop design audit checklist below are original creations operationalizing Discord's postmortem observability and actor-loop rules.*

### Worked Example (Original Created Example): Generic Critical-Process Mailbox Telemetry & Hot-Loop Guard (Elixir/BEAM)

- **Scenario:** An Elixir fleet tracks only total mailbox size per host, missing early buildup in a single critical pool supervisor or service-discovery worker until the node drops out of etcd.
- **Implementation:** Run a lightweight periodic telemetry poller sampling `message_queue_len` on explicitly registered critical processes (supervisors, pools, etcd announcers) plus top-N mailbox offenders via `Process.info/2`, and enforce bounded hot-loop policies (shedding/timeouts, zero blocking sync calls).

```text
defmodule CriticalMailboxPoller do
  @critical_names [Holster.Pool, :etcd_announcer, VoiceSyncer.Coordinator]

  def emit_metrics do
    for name <- @critical_names, pid when is_pid(pid) <- [Process.whereis(name)] do
      case Process.info(pid, [:message_queue_len, :reductions]) do
        [message_queue_len: qlen, reductions: reds] ->
          :telemetry.execute([:beam, :critical_process], %{queue_len: qlen, reductions: reds}, %{name: name})
        nil -> :ok
      end
    end
  end
end
# Hot-loop rules for busy GenServers:
# 1. Disallow blocking GenServer.call/3 inside hot loops -> use cast/async + aggressive timeouts
# 2. Drop or shed excess inbound messages when queue_len > threshold
# 3. Alert on critical_process.queue_len > 1_000 (not node-wide average!)
```

- **Outcome:** Engineers spot runaway mailbox buildup in any critical supervisor across every Elixir service within seconds—long before queues reach 100k or 60s service-discovery TTLs expire.

### How to Apply Step by Step

1. After fixing any major bottleneck (like database circuit breaking), immediately load-test downstream services to discover where the next migrating bottleneck lives before production traffic finds it.
2. Instrument critical singletons, supervisors, and connection-pool coordinators individually for queue depth and latency across all services using a shared generic telemetry module.
3. Audit your busiest single-threaded processes/event loops against the five hot-loop defenses: rate limits, load shedding/message dropping, aggressive timeouts, zero blocking synchronous calls, and upstream semaphores.
4. Write a short runtime-introspection cheat sheet for on-call engineers (e.g., `recon` commands on BEAM, `pprof`/`jstack`/async-profiler on other runtimes) and practice using it in game days.

- **Where to use:** Postmortem remediation design, reliability roadmap prioritization, and architectural reviews of actor-model or event-loop-based distributed backends.
- **When NOT to use:** Never hotpatch live production processes casually outside high-severity incident debugging without strict post-incident cleanup and reproducible code commits.
- **Verification check:** Verify every critical service exports per-process queue-depth metrics for its top supervisors/pools, has an explicit Supply-and-Demand playbook lever, and passes a synthetic burst test without blocking hot loops.

### Trade-Offs

- **Generic per-process critical telemetry vs. coarse node-wide aggregate metrics?** Per-process critical telemetry increases metric cardinality slightly, but eliminates diagnostic blind spots and dramatically cuts MTTR when a single supervisor quietly backs up to 1M messages.
- **Multi-region control plane vs. single-region control plane with global SFU edge?** Multi-region control planes add cross-region coordination and architectural complexity, but provide regional fault tolerance and smooth out worldwide spikes in outbound SFU RPC connections.

### Common Mistakes & Anti-Patterns

- Stopping reliability testing after fixing yesterday's bottleneck (e.g., ScyllaDB), assuming downstream layers can absorb the higher traffic wave that now survives upstream.
- Relying exclusively on aggregate host-level mailbox or CPU averages that mask a single saturated hot-loop actor.

### Knowledge Connections

- **[confirms] fundamentos-arq** (event-driven-architecture): Confirms that asynchronous message-passing architectures still collapse under unbounded queue growth unless backpressure, shedding, and per-queue observability are built in.
- **[confirms] philosophy-design** (designing-for-performance): Echoes Ousterhout's critical-path focus: identify and keep the hot loop lean and non-blocking rather than optimizing cold code while leaving a serial O(N) bottleneck on the critical path.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Incident Architecture Flowchart) — Multi-Hop Cascade Topology of the 3/25/26 Discord Voice Outage

- **What it shows:** Maps the exact Elixir service graph from Discord's inspected diagram—Client -> Gateway -> Sessions Cluster -> Process.monitor -> discord_guilds & discord_calls -> Voice Syncers -> SFU Fleet & etcd—annotated with how the 12:13 PDT 50% zonal pod scale-down cascaded through every hop.
- **How to read:** Read left-to-right from the trigger in `us-east1-b` Sessions Cluster (17% global drop) along two parallel failure paths: back left to Gateway (un-retuned per-host rate limit -> OOM -> failover to `c`/`d`), and right through `Process.monitor` `:DOWN` fan-out into call owners and Voice Syncers, where shared Holster/gun supervisor queues severed both SFU HTTPS RPCs and etcd 60s TTL service registration.
- **Key insight:** One ungraceful scale-down four hops upstream knocked out global voice routing because every hop lacked calibrated isolation—un-gated K8s drain, un-retuned gateway rate limits, unbounded guild child-syncer fan-out, and fate-shared etcd/SFU HTTP supervisors.

```text
  [Trigger 12:13 PDT: K8s vertical-scale PR cuts 50% pods in us-east1-b -> grace period expires -> 17% sessions dropped]
                                                      |
  +---------------------------------------------------+------------------------------------------+
  |                                     ELIXIR REALTIME CLUSTER                                  |
  |                                                                                              |
  |  +-----------+   WebSocket   +-----------+  Create/Resume  +------------------+              |
  |  |  Discord  | ------------> |  Gateway  | --------------> | Sessions Cluster |              |
  |  |  Client   | <------------ | (us-e1-b) | <-- :DOWN ----- |  (-17% global)   |              |
  |  +-----------+  Reconnect    +-----------+                 +--------+---------+              |
  |                 flood -> OOM ~12:15                                 |                        |
  |                 Failover -> us-east1-c/d       Process.monitor :DOWN|                        |
  |                                                +--------------------+--------------------+   |
  |                                                v                                         v   |
  |                                       +----------------+                        +---------------+   |
  |                                       | discord_guilds |                        | discord_calls |   |
  |                                       +-------+--------+                        +-------+-------+   |
  |                                               |   Voice State Updates (spike ~12:14)    |           |
  |                                               +--------------------+--------------------+           |
  |                                                                    v                                |
  |                                                          +--------------------+                     |
  |                                                          |   Voice Syncers    | (15 instances)      |
  |                                                          | [Holster + gun     |                     |
  |                                                          |  mailboxes -> 1M+] |                     |
  |                                                          +----+----------+----+                     |
  +---------------------------------------------------------------|----------+--------------------------+
                                                   HTTPS RPC      |          | Service Registration (60s TTL)
                                                   (blocked!)     v          v (blocked -> all 15 dropped!)
                                                        +------------+    +------+
                                                        | SFU Fleet  |    | etcd |
                                                        | (>25,000)  |    | Ring |
                                                        +------------+    +------+
```

### Figure 2 (Original Postmortem Architecture Comparison) — Voice Syncers Outbound Pool Architecture: Before vs. After Postmortem Fixes

- **What it shows:** Contrasts the pre-incident dual single-GenServer supervisor funnel (shared by SFU RPCs and etcd heartbeats) against Discord's postmortem design using PartitionSupervisor, inline gun lifecycle ownership, endpoint-selection rate limits, and protected service-discovery flow.
- **How to read:** Compare top (Before) and bottom (After): in Before, both SFU RPC storms and 60s etcd heartbeats queue behind two serial O(N) selective-receive supervisors; in After, outbound work is rate-limited at endpoint selection, sharded across N independent PartitionSupervisor buckets, and spawns gun connections inline without a global gun supervisor.
- **Key insight:** Replacing a singleton DynamicSupervisor with PartitionSupervisor and removing the global gun supervisor turns an O(N) serial collapse point into parallel, rate-limited pools that cannot starve etcd registration.

```text
BEFORE (3/25/26 Incident — Serial O(N) Selective-Receive Funnel + Fate-Shared etcd)
===================================================================================
  SFU RPC Storm (Disconnect/Stop/Reconnect) ---+
                                               v
  etcd 60s TTL Heartbeats -------------------> [ SINGLE Holster.Pool DynamicSupervisor ]
                                                  (1 GenServer | O(N) selective receive:
                                                   ~1ms @ 100k queue -> blocks NEW + EXISTING!)
                                                               |
                                                               v
                                               [ SINGLE Global gun Connection Supervisor ]
                                                  (1 GenServer | blocks NEW connections)
                                                               |
                                               Timeout -> SFU RPCs plummet + etcd 60s TTL expires

AFTER (Postmortem Hardening — Sharded Pools + Inline gun Lifecycle + Defense-in-Depth)
======================================================================================
  Upstream Limits (+ Load Shedding) -> Endpoint Selection Rate Limit -> Voice Syncers
                                                                             |
                  +----------------------------------------------------------+
                  v (PartitionSupervisor — N parallel supervisors)
   +-------------------------------+   +-------------------------------+     +------------------+
   | Holster.Pool Partition [0]    |   | Holster.Pool Partition [1..N] |     | Per-Pool Mailbox |
   | (owns gun lifecycle inline;   |   | (owns gun lifecycle inline;   |     | & Critical-Proc  |
   |  NO global gun supervisor!)   |   |  NO global gun supervisor!)   |     | Telemetry/Alerts |
   +---------------+---------------+   +---------------+---------------+     +------------------+
                   +-----------------+-----------------+
                                     v
                     SFU Fleet (>25k) & etcd Heartbeats Stay Responsive
```

## Incident Recovery Interventions on 3/25/26: Supply, Demand, and Bottleneck Outcomes

| Intervention (PDT) | Supply / Demand Action | Dominant Bottleneck & etcd State | Outcome & Root Explanation |
| --- | --- | --- | --- |
| 12:43 & 12:47 Targeted Restarts (2-13 app, 2-1 Holster.Pool) | Neither demand throttled nor supply added (15 nodes) | Holster.Pool DynamicSupervisor immediately re-backed up; nodes dropped back out of etcd | Failed: healthy restarted nodes absorbed oversized secondary/tertiary failover load plus pending RPC retries. |
| 13:05 Unthrottled Full Cluster Restart | Maximized concurrent healthy nodes (15), but demand still unbounded | Split failure modes (Holster.Pool & gun) by 13:09; unable to open new connections | Failed: cold-start thundering herd recreating millions of calls re-saturated every node in 4 minutes. |
| 13:43 Rate-Limited Full Cluster Restart | Reduced demand: low syncer spawn limits set on calls, streams, and guilds | Bottleneck shifted exclusively to gun supervisor; Holster.Pool stayed responsive -> all 15 stayed in etcd | Partial recovery: pooled connections worked, syncer counts balanced, eliminating failover amplification. |
| 14:03–14:26 Targeted Restarts + Capacity Doubling (+15 VMs at 14:15) | Lower demand + 2× supply (15 -> 30 instances via Terraform/Salt/etcd) | Instance 2-3 recovered at 14:03; 4/5 healthy + 15 new VMs halved load -> all mailboxes drained to 0 by 14:26 | Full cluster recovery: combined demand limits, healthier ring, and halved per-node load permanently broke runaway queuing. |

## Impact on Foundational Books (2026 Evidence)

- **[CONFIRMS] arch-hard-parts#discerning-coupling** (2026-04-29): Confirms SAHP's warning on hidden operational coupling: routing etcd service-discovery refreshes (60s TTL) through the exact same Holster/gun HTTP connection pool supervisors as external SFU RPC traffic caused a data-plane reconnect spike to eject all 15 voice syncers from the cluster hash ring.
- **[CONFIRMS] arch-hard-parts#managing-distributed-workflows** (2026-04-29): Demonstrates how multi-hop event choreography (`Process.monitor` `:DOWN` fan-out from Sessions -> Gateway, `discord_guilds`, `discord_calls` -> Voice Syncers -> SFUs) amplifies a localized 17% session drop into zonal gateway OOMs and global voice control-plane collapse when intermediate backpressure and leaf rate limits are miscalibrated.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-04-29): Updates architectural governance with concrete 2026 Kubernetes and BEAM fitness functions: enforcing stateful pod drain-to-zero via a Kubernetes Validating Admission Webhook and replacing coarse node-level mailbox proxies with generic per-process monitoring of critical actors across all services.
- **[UPDATES] pragmatic-programmer#concurrency** (2026-04-29): Updates actor-model concurrency advice with a sharp production caveat from BEAM/Elixir: single-threaded GenServers eliminate shared-memory races, yet funneling child spawns through a single supervisor performing O(N) selective receive (~1ms at 100k queue) creates an unrecoverable serial bottleneck requiring PartitionSupervisor sharding and inline lifecycle ownership.
