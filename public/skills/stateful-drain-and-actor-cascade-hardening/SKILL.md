---
name: stateful-drain-and-actor-cascade-hardening
description: "Use when migrating stateful services to Kubernetes, auditing Elixir/actor-model backends for mailbox bottlenecks and cascading outages, calibrating rate limits after topology changes, or designing metastable incident-recovery playbooks. Produces admission drain guards, topology-aware leaf rate limits, control-plane pool bulkheads, PartitionSupervisor sharding, critical-process queue telemetry, and a Supply-vs-Demand recovery runbook."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "You’ve Got (Too Much) Mail: Behind the Scenes of the 3/25/26 Voice Outage (Bo Ingram & Stephen Birarda (Discord Engineering) · Discord, 2026-04-29)"
  source_sections: "Sec. 1: Kubernetes Scale-Down, Failed Stateful Handoffs, and Process Monitor Fan-Out; Sec. 2: Zonal Gateway OOM and Per-Host Rate-Limit Drift After Migration; Sec. 3: The O(N) Selective-Receive Supervisor Bottleneck and Fatal etcd Coupling; Sec. 4: Incident Recovery Choreography: Why Restarts Failed Until Demand Dropped and Supply Doubled; Sec. 5: Postmortem Hardening, Bottleneck Migration, and Actor Hot-Loop Discipline"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/stateful-drain-and-actor-cascade-hardening"
  raw_url: "https://software-engineering-brain.vercel.app/skills/stateful-drain-and-actor-cascade-hardening/SKILL.md"
---

# Stateful Drain & Actor-Cascade Reliability Hardening

> Source: **You’ve Got (Too Much) Mail: Behind the Scenes of the 3/25/26 Voice Outage (Bo Ingram & Stephen Birarda (Discord Engineering) · Discord, 2026-04-29)** — Sec. 1: Kubernetes Scale-Down, Failed Stateful Handoffs, and Process Monitor Fan-Out; Sec. 2: Zonal Gateway OOM and Per-Host Rate-Limit Drift After Migration; Sec. 3: The O(N) Selective-Receive Supervisor Bottleneck and Fatal etcd Coupling; Sec. 4: Incident Recovery Choreography: Why Restarts Failed Until Demand Dropped and Supply Doubled; Sec. 5: Postmortem Hardening, Bottleneck Migration, and Actor Hot-Loop Discipline.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Gate stateful scale-downs before termination, isolate control-plane heartbeats from sharded data-plane pools, bound leaf fan-out by cluster budget, and throttle demand before restarting any metastable cluster.

## Workflow checklist

Progress:
- [ ] Step 1: Deploy a Kubernetes Validating Admission Webhook (or drain-aware operator) that blocks replica scale-down on stateful workloads until every target pod reports `entity_count == 0`, and verify SIGTERM backstop checks cannot stall past `terminationGracePeriodSeconds`.
- [ ] Step 2: Audit every VM-to-Kubernetes migration for static per-host rate limits, deriving per-pod limits from `min(zonal_budget / active_pods, per_pod_memory_safe_rps)` and enforcing limits on leaf fan-out actions (child channels/endpoints), not just parent coordinators.
- [ ] Step 3: Eliminate singleton hot-path supervisors/actors (`DynamicSupervisor` / global client supervisors) performing O(N) selective receive by sharding with `PartitionSupervisor` and owning connection lifecycles inline inside each pool.
- [ ] Step 4: Bulkhead TTL-based service discovery heartbeats (etcd/Consul) onto a dedicated HTTP/RPC pool completely separated from high-churn external data-plane traffic.
- [ ] Step 5: Replace reliance on coarse node-wide mailbox averages with generic per-process queue-depth telemetry and alerts on all critical supervisors, pools, and discovery workers, plus document live runtime introspection commands (`recon`).
- [ ] Step 6: Codify a Supply-vs-Demand recovery runbook for consistent-hash clusters: clamp leaf demand and verify service-discovery stability before restarting nodes, and maintain single-command horizontal scale-out.

## Structural blueprint

```text
1. ADMISSION GUARD    : K8s ValidatingWebhook -> deny scale-down if any target pod entity_count > 0
2. TOPOLOGY LIMITS    : per_pod_rps = min(zonal_budget / zone_pods, pod_ram_safe_rps)
                        + leaf-level token buckets (child syncers + endpoint selection)
3. POOL & HOT-LOOP    : [Control-Plane Pool: etcd 60s TTL]  ||  [PartitionSupervisor -> N Pools (inline gun)]
                        Hot-loop rules: no blocking sync calls, aggressive timeouts, drop excess msgs
4. OBSERVABILITY      : Generic per-process queue_len alerts (top supervisors/pools) + recon runbook
5. RECOVERY PLAYBOOK  : Clamp Demand (leaf limits) -> Stabilize Ring (etcd) -> Expand Supply (2x) -> Cycle Lagging Nodes
```

## Gotchas & LLM anti-patterns

- Assuming rolling-update drain hooks protect manual or vertical-scaling PRs that decrease `spec.replicas` directly.
- Keeping VM-era per-host rate limits unchanged after moving to a higher Kubernetes pod count, silently inflating aggregate zone throughput into gateway OOMs.
- Rate-limiting only a parent coordinator entity (like a guild) while leaving child-entity spawning (voice channels -> SFU connections) completely unbounded.
- Sharing one internal HTTP pooling library between external RPC storms and internal TTL-based etcd/Consul registration, turning overload into cluster-wide hash-ring ejection.
- Repeating targeted or full restarts on a metastable hash ring without throttling inbound demand first, recreating failover amplification or cold-start thundering herds.
- Monitoring only aggregate node mailbox depth, which hides a single 1M-message supervisor bottleneck behind tens of thousands of idle processes.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run three staging chaos checks: (1) attempt `kubectl scale` down on a pod with active entities and confirm admission rejection; (2) simulate a 20% zonal session drop and confirm gateway memory stays <75% with zero collateral disconnects; (3) inject a 10× outbound RPC burst and verify etcd TTL stays green and no single supervisor exceeds 1,000 queued messages.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking an AI agent to author Kubernetes scaling PRs, rate-limit configs, or Elixir supervision trees, explicitly prompt it to check (1) drain admission guards on replica decreases, (2) aggregate cluster RPS after pod-count changes, (3) leaf-level fan-out bounds, and (4) control-plane pool isolation—LLMs routinely default to static per-host limits and shared HTTP clients unless constrained.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#k8s-drain-failure-and-monitor-cascade
- Interactive section: https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#zonal-gateway-oom-and-rate-limit-drift
- Interactive section: https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#supervisor-selective-receive-and-etcd-coupling
- Interactive section: https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#supply-demand-incident-recovery
- Interactive section: https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail#postmortem-hardening-and-constraint-principles
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/discord-voice-outage-too-much-mail.md
- Original primary source: https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
