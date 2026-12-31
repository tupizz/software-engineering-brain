# Reference Article Sections for `cluster-scheduler-policy-simulation`

- Original source: https://allenai.org/blog/impactful-scheduling

## 4. Discrete-Event Policy Simulation and 30-Day Production Rollout Results

- **Original heading:** Simulations & Results
- **URL:** https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#discrete-event-simulation-and-results

> **Plain idea:** Because scheduling is zero-sum, Ai2 built a fast discrete-event simulator to tune parameters (7-day lookback, 8-hour max minimum runtime) and test synthetic short debug workloads before rollout. In production across a 30-day test window, teams received 98% of owed GPU hours, occupancy stayed at 98%, debug p90 waits plunged from 2 hours to 30 seconds, and H100 median queue waits fell from 5 minutes to 24 seconds.

### Full Theory & Reasoning

Changing cluster scheduling rules is inherently zero-sum: every GPU hour awarded to one researcher comes directly from another, and anyone who feels worse off will immediately look for new workarounds. Before touching production clusters, Ai2 built a compact discrete-event simulator that ingests a workload set with submission timestamps, requested GPU counts, and total runtimes, and jumps directly between schedulable events—simulating many days of preemptions, queue waits, and per-project GPU distributions in just a few seconds. They used this simulator to calibrate key policy knobs, including lookback window length (7 days) and the maximum allowed minimum runtime (8 hours).

Historical production logs alone were insufficient for validation. One pivotal hypothesis concerned 'debug workloads'—small GPU-count jobs declaring a minimum runtime of 15 minutes or less, just long enough to verify whether a training script launches cleanly or crashes on a bug or misconfiguration. Precise latency mattered enormously: a 1–2 minute wait unlocks interactive launch-and-fix development, whereas a 10-minute wait makes the workflow unusable. Because the old scheduler's slow queues had suppressed debug submissions, historical traces lacked enough debug-like jobs; Ai2 therefore constructed hand-built synthetic test cases. Simulation confirmed the hypothesis, predicting p90 debug wait times dropping from roughly 6 hours to 5 minutes, while side-by-side 24-hour Gantt visualizations (8 nodes / 64 GPUs across 5 teams: agents, earth, robotics, scaling, science) showed long 12–14 hour monolithic protected blocks giving way to smooth cross-team rotation.

Armed with simulation results, Ai2 rolled out the new scheduler cluster-by-cluster starting at the end of July (2026) and evaluated three criteria: (1) whether funded workloads received their time, (2) whether full occupancy held, and (3) whether researchers could reason about the scheduler. Defining 'time owed' as each team's allocation capped hour-by-hour at its actual demand, the 30-day production test delivered 98% of owed GPU hours across the board: 13 of 15 team allocations received 95% or more, with the worst case still receiving 90%. Cluster occupancy held steady at 98% both before and after the change under 2–3x oversubscription, with 18% of delivered GPU time coming from unallocated occupancy that filled gaps when funded projects were not ready to run.

Real-world latency outcomes beat the simulator's directional predictions. Debug workload p90 wait time plunged from 2 hours to 30 seconds (compared against the hand-crafted simulation's 6 hours to 5 minutes, with the author carefully noting that the smaller baseline sample of debug jobs carried higher measurement variance). General queue responsiveness improved across the board as a side effect of time-slicing: on Ai2's largest H100 cluster, median queue wait fell from 5 minutes to 24 seconds, and p90 wait dropped by roughly a third from 2.8 hours to 1.8 hours. Measured against all three original pathologies: (1) squatting lost both its upside (debug jobs start in under a minute) and gained a direct cost (squatting charges the abuser's budget); (2) priority inflation was neutralized by keeping priority declarations strictly intra-team so managers optimize their own budgets; and (3) automated host draining cut human-in-the-loop hardware repairs by 74%.

### Principle & Rule

- **Validate Scheduling Policies on Both Historical Traces and Suppressed Workloads:** Build a fast discrete-event simulator to sweep policy parameters before rollout, and inject synthetic scenarios for workloads that the old scheduler's pathologies suppressed from historical logs. *(Historical traces suffer from survivorship bias—users stop submitting short debug jobs when queues take hours—so hand-crafted synthetic benchmarks are essential to verify unlocked workflows before exposing production users to zero-sum shifts.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Built a small discrete-event simulator taking workloads (requested GPUs, total runtime) and submission schedules, jumping ahead to schedulable moments to simulate many days in a few seconds and tune lookback window (7 days) and max minimum runtime (8 hours).
- Hand-built test cases were required for debug workloads (small GPU count, <=15 min minimum runtime; 1–2 min feasible vs 10 min infeasible) because historical records lacked volume; simulator predicted debug p90 wait falling from ~6 hours to 5 minutes.
- Cluster-by-cluster rollout began at the end of July.
- 30-day production results (time owed = allocation capped hour-by-hour at actual demand): 98% of owed GPU hours delivered overall; 13 of 15 team allocations received >=95%, worst case 90%; occupancy stayed at 98% before and after under 2–3x demand; 18% of delivered GPU time was unallocated.
- Production latency: debug p90 fell from 2 hours to 30 seconds (noting smaller baseline sample size had higher variance); largest H100 cluster median wait fell from 5 minutes to 24 seconds and p90 wait fell by ~1/3 from 2.8 hours to 1.8 hours.
- Three pathologies resolved: squatting (<1 min debug start + charges squatter budget), priority inflation (priority only sorts within a team), on-call toil (-74% human-in-the-loop repairs).

**What we infer for engineering:**
- Defining 'time owed' with an hour-by-hour demand cap prevents a crucial measurement fallacy: a team that submitted zero jobs on Tuesday should not count as 'under-delivered' when evaluating scheduler accuracy.
- Using the exact same simulator codebase after launch (as Ai2 later did to investigate capacity fragmentation) turns a pre-launch validation script into a durable regression laboratory for future policy tweaks.

*The discrete-event simulator loop and demand-capped owed-hours metric formula below are original creations illustrating Ai2's event-jumping methodology and 30-day evaluation protocol.*

### Worked Example (Original Created Example): Discrete-Event Scheduler Simulator & Demand-Capped Delivery Metric

- **Scenario:** Before changing `max_min_runtime` from 12h to 8h on a 1,024-GPU cluster, you need to compare debug-job p90 latency, large-job wait times, and owed-hour delivery accuracy across candidate settings.
- **Implementation:** Use a min-heap of discrete timestamps (job arrival, `min_runtime` expiry, job completion) to jump directly between scheduling decisions, combine 30 days of historical traces with injected 15-minute debug jobs, and compute hour-by-hour demand-capped delivery.

```text
import heapq

def simulate(trace_jobs, synthetic_debug_jobs, lookback_h=168, max_min_rt_h=8):
    events = []  # min-heap of (timestamp, event_type, job)
    for job in trace_jobs + synthetic_debug_jobs:
        heapq.heappush(events, (job.submit_ts, 'ARRIVE', job))

    while events:
        now, ev_type, job = heapq.heappop(events)  # Jump directly to next schedulable moment
        apply_event(now, ev_type, job)
        for started in dispatch_fair_share(now, lookback_h, max_min_rt_h):
            heapq.heappush(events, (now + started.min_rt, 'MIN_RT_END', started))
            heapq.heappush(events, (now + started.remaining_rt, 'FINISH', started))

# 30-day evaluation metric (Ai2 hour-by-hour demand-capped formula)
def delivery_accuracy(team, hours):
    owed = sum(min(team.allocated_gpus_at(h), team.demanded_gpus_at(h)) for h in hours)
    delivered = sum(team.delivered_allocated_gpus_at(h) for h in hours)
    return delivered / owed if owed > 0 else 1.0
```

- **Outcome:** Simulates weeks of cluster behavior in seconds, surfaces debug-job latency gains and preemption churn before rollout, and aligns offline scoring with the exact production accuracy definition.

### How to Apply Step by Step

1. Build a fast event-jumping simulator (arrival, min-runtime expiration, completion events) so parameter sweeps run in seconds rather than real time.
2. Replay recent production traces AND construct synthetic scenarios for suppressed workloads (such as 1–8 GPU, <=15-minute debug jobs) to avoid survivorship bias.
3. Render side-by-side Gantt visualizations comparing baseline vs. candidate policies across nodes, teams, protected windows, interruptible windows, and preemption edges.
4. Roll out cluster-by-cluster and audit 30-day production accuracy using hour-by-hour demand-capped owed hours alongside occupancy, unallocated share, and median/p90 wait times.

- **Where to use:** Any major scheduling policy migration, knob tuning (lookback window, protection cap), or capacity-fragmentation investigation on shared clusters.
- **When NOT to use:** Over-investing in high-fidelity GPU kernel/network-level physics simulation when discrete-event job-level timing already gives directional accuracy on queue waits and fairness.
- **Verification check:** Compare simulated directional shifts (debug p90, general p90, occupancy, per-team delivery) against the first rolled-out cluster's 30-day telemetry and confirm simulator assumptions match production behavior.

### Trade-Offs

- **Historical trace replay alone vs. historical traces + hand-crafted synthetic scenarios?** Historical traces preserve realistic job sizes and bursts, but hide behaviors users gave up on (like short debug runs); synthetic scenarios carry modeling assumptions but are the only way to test newly unlocked user workflows.
- **Big-bang cluster cutover vs. incremental cluster-by-cluster rollout?** Cluster-by-cluster rollout bounds blast radius and lets engineers validate real outcomes safely, at the temporary cost of researcher confusion when different clusters behave differently during migration.

### Common Mistakes & Anti-Patterns

- Deploying zero-sum scheduling policy changes straight to production without simulation, discovering unintended queue-latency regressions only after user revolt.
- Evaluating fairness on raw uncapped allocation percentages instead of demand-capped hour-by-hour owed hours, which falsely penalizes the scheduler when a team had zero queued demand.

### Knowledge Connections

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Shows quantitative trade-off modeling in action: simulating zero-sum contention knobs before changing production invariants.
- **[confirms] philosophy-design** (designing-for-performance): Demonstrates order-of-magnitude latency gains (debug p90 2h -> 30s, median 5m -> 24s) from a structural time-slicing redesign rather than micro-tuning legacy priority queues.

---

## 5. Rollout Friction, Stateful Dev-Session Regressions, Fragmentation Risk, and the Utilization Capstone

- **Original heading:** Challenges & The future
- **URL:** https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#adoption-challenges-fragmentation-and-utilization

> **Plain idea:** Shipping the scheduler was only half the battle: mixed cluster behavior and legacy terminology confused researchers until live Q&A sessions and queue-sorting dashboards replaced folk theories. Meanwhile, the 8-hour protection cap hurt stateful interactive dev sessions (prompting a CPU-only cluster + restorable sessions roadmap), capacity fragmentation for huge jobs requires active investigation, and GPU utilization is the next frontier.

### Full Theory & Reasoning

The organizational learning curve proved steeper than Ai2 anticipated. Incremental cluster-by-cluster rollout meant researchers experienced inconsistent scheduling behavior depending on which cluster they targeted, and existing UIs kept legacy terminology—such as 'workload priority'—whose actual semantics had fundamentally changed (from global precedence to intra-team sorting). Written documentation alone failed to clear up the confusion, leading to early frustration and 'folk theories' about how the scheduler worked. The turning point was holding live explanatory sessions where engineers walked through real production scheduling decisions and answered questions directly, shifting research groups toward open communication about experimental GPU needs and informed budget trade-offs.

To sustain that clarity without perpetual meetings, Ai2 shipped new post-launch observability visualizations showing how actual assigned GPU time tracks expected allocations over time—and critically, directly exposing the exact metric used to sort the workload queue. Whenever a workload gets preempted, researchers now have one transparent screen to see exactly why, while budget owners gain clear visibility into GPU consumption across all projects under their purview.

Not every workflow improved under time-slicing. Beyond large distributed training runs, researchers launch interactive development sessions for data analysis and live testing of training code. Under the old scheduler, a researcher could hold such a session for up to a week; under time-slicing, sessions hit the 8-hour protected runtime cap and became preemptible whenever exceeding allocation. Ai2 had underestimated researchers' reliance on the volatile state inside those sessions—getting preempted meant waiting for a new session and painstakingly rebuilding state by hand. Rather than poking holes back into the GPU scheduling contract, Ai2 surveyed researchers and launched two roadmap projects: (1) investing in a dedicated CPU-only cluster adjacent to on-prem storage for data-prep dev sessions (preserving precious GPU clusters for GPU workloads), and (2) building restorable sessions for those CPU-only workloads so maintenance or time-slicing preemptions can seamlessly restore state elsewhere without manual rebuilding.

Two major technical fronts remain open. First, Ai2 is actively monitoring an emerging risk: capacity fragmentation potentially increasing queue wait times for the largest multi-node workloads. Their hypothesis is that jobs which previously relied on immediately interruptible preemptible slots (above a team's concurrent cap) now receive bounded minimum-runtime protection—reducing waste for those jobs, but giving the scheduler fewer simultaneous preemption opportunities to clear a huge contiguous block for a giant pending job. They are using both their simulator and production ground-truth telemetry to measure and reproduce this effect. Second, looking beyond Impact, Ai2 is now targeting the capstone of its four-metric pyramid—Utilization—optimizing bootstrapping, checkpointing, and training application efficiency so every scheduled GPU hour produces maximum scientific progress.

### Principle & Rule

- **Fix Workload Mismatches with Purpose-Built Tiers, Not Contract Exceptions:** When a scheduling invariant hurts a distinct secondary workflow (like stateful interactive dev sessions), route that workflow to dedicated appropriate hardware (CPU-only + restorable sessions) rather than weakening the primary cluster's preemption contract—and expose the exact queue-sorting metric to eliminate user folk theories. *(Carving non-preemptable exceptions back into GPU clusters recreates squatting and maintenance toil, while dedicated storage-adjacent CPU clusters and restorable sessions solve the real user need at far lower cost.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Learning curve was steeper than assumed due to mixed cluster behavior during incremental rollout and legacy UI terms ('workload priority') with changed semantics; documentation alone did not resolve confusion.
- Live explanatory sessions using real examples pivoted researchers from frustration and 'folk theories' to broader budget communication.
- Post-launch visualizations show assigned GPU time tracking expected allocations over time and directly expose the queue-sorting metric so users see why jobs were preempted and budget owners monitor projects.
- Interactive dev sessions (data analysis & testing training code) regressed from 1-week holds to an 8-hour protected cap, losing volatile state on preemption -> surveyed researchers -> two roadmap projects: CPU-only cluster next to on-prem storage for data-prep dev sessions, plus restorable sessions for CPU-only workloads.
- Investigating emerging capacity fragmentation risk: minimum-runtime protection on previously freely-interruptible jobs may reduce simultaneous preemption opportunities and increase wait times for the largest workloads (reproducing in simulator + measuring production ground truth).
- Next focus ('The future'): capstone of the pyramid — utilization — optimizing bootstrapping, checkpointing, and training applications.

**What we infer for engineering:**
- Renaming legacy UI concepts at cutover (e.g., changing 'Priority' to 'Intra-Team Priority' in CLI flags and web forms) directly prevents the semantic confusion Ai2 hit during incremental rollout.
- Monitoring p90 wait time segmented by job GPU-size bucket (e.g., 1–8 GPUs vs 64–256 GPUs vs 512+ GPUs) is the fastest way to catch capacity fragmentation before large flagship training runs quietly stall.

*The post-launch observability & fragmentation-monitoring dashboard blueprint below is an original creation operationalizing Ai2's post-launch lessons and roadmap safeguards.*

### Worked Example (Original Created Example): Transparent Scheduler Observability & Size-Bucket Fragmentation Guardrail

- **Scenario:** After launching a fair-share GPU scheduler, users complain about mysterious preemptions, interactive notebook users lose work after 8 hours, and a 512-GPU run waits longer than expected.
- **Implementation:** Ship a self-service queue-transparency panel exposing the exact fair-share sorting ratio and preemption cause, split queue-latency alerts by GPU-count bucket to detect fragmentation, and route stateful data-prep sessions to a storage-adjacent CPU tier with checkpoint/restore.

```text
POST-LAUNCH SCHEDULER OBSERVABILITY & ROUTING SPEC:
1. Queue Transparency Panel (per job / preemption event):
   - Budget Path           : program-a / project-a1 (35% target)
   - 7d Fair-Share Ratio   : 1.18 (over-allocated) vs Preemptor Ratio: 0.72 (under-allocated)
   - Protection Status     : elapsed 9h12m >= min_runtime 8h00m (eligible for rebalance)
   - Legacy UI Rename      : `priority` -> `intra_team_priority` (tooltip: sorts within project-a1 only)

2. Fragmentation Telemetry (alert if large-job p90 drifts upward while occupancy >= 95%):
   - Bucket S (1-8 GPUs)   : p90 wait target < 2m  (debug workflow health)
   - Bucket M (16-128 GPUs): p90 wait target < 2h
   - Bucket L (256+ GPUs)  : p90 wait + count of concurrent protected small jobs blocking gang-fit

3. Workload Tier Routing (preserve GPU contract purity):
   - Distributed Training / RL / GPU Debug -> GPU Cluster (<=8h min_runtime contract)
   - Interactive Data Prep / Code Editing  -> Storage-Adjacent CPU Cluster (restorable sessions)
```

- **Outcome:** Eliminates user folk theories, protects interactive developer productivity without re-introducing GPU squatting, and detects large-job fragmentation early enough to tune policies in simulation.

### How to Apply Step by Step

1. Rename legacy scheduler terms in UIs and CLIs (e.g., 'priority' -> 'intra-team priority') before rollout so old mental models do not linger.
2. Schedule live interactive walkthroughs using real cluster jobs during rollout—never rely on written documentation alone.
3. Expose the exact queue-sorting metric, 7-day allocation-vs-actual chart, and explicit preemption reason on every job page.
4. Survey affected interactive users and offload stateful data-prep dev sessions onto storage-adjacent CPU infrastructure with restorable sessions instead of exempting them from GPU preemption.
5. Track queue wait latency segmented by job GPU size (small debug vs. largest multi-node runs) alongside simulator experiments to detect capacity fragmentation early, then focus next on utilization (bootstrapping, checkpointing, training efficiency).

- **Where to use:** Post-launch adoption, change management, and steady-state operations for any shared compute scheduler migration.
- **When NOT to use:** Building custom restorable-session infrastructure prematurely before surveying users to verify whether stateless notebooks or automated checkpointing already suffice.
- **Verification check:** Confirm any researcher can click a preempted job and read both its 7-day fair-share sorting ratio and the competing allocation's ratio, and verify p90 queue latency is tracked separately for the largest multi-node job bucket.

### Trade-Offs

- **Exempting interactive GPU dev sessions from the 8-hour cap vs. building a CPU-only restorable-session tier?** Exempting dev sessions is an instant workaround but re-opens GPU squatting and manual maintenance drains; a storage-adjacent CPU cluster with restorable sessions takes roadmap investment but preserves GPU cluster economics and improves interactive UX simultaneously.
- **Protecting smaller burst jobs with `min_runtime` vs. keeping them freely interruptible for gang-scheduling huge jobs?** Minimum-runtime protection prevents wasted work on small and medium jobs, but can fragment cluster topology and delay giant multi-node jobs that need many contiguous GPUs freed at once—requiring active telemetry and possible cap tuning.

### Common Mistakes & Anti-Patterns

- Assuming written docs alone will drive adoption of a new scheduling paradigm while leaving legacy UI terms ('priority') unchanged, inviting user folk theories.
- Evaluating scheduler success solely by aggregate median queue wait while ignoring size-bucketed p90 latency for the largest distributed training jobs (masking capacity fragmentation).

### Knowledge Connections

- **[confirms] fundamentos-arq** (making-teams-effective): Confirms that sociotechnical adoption requires live alignment and shared observability—not just technical correctness and static wiki docs.
- **[extends] ai-engineering** (inference-optimization): Parallels compute utilization as the final optimization capstone (bootstrapping, checkpointing, kernel/app efficiency) after availability, occupancy, and scheduling impact are solved.

