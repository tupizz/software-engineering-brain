# Reference Article Sections for `gpu-fair-share-budget-scheduling`

- Original source: https://allenai.org/blog/impactful-scheduling

## 1. The Four-Metric Compute Pyramid and Priority-Queue Tragedy of the Commons

- **Original heading:** Introduction, Overcommitting & Tragedy of the commons
- **URL:** https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#metrics-pyramid-and-commons-pathologies

> **Plain idea:** Ai2 manages thousands of GPUs where researcher demand is 2–3x higher than supply. Their old priority scheduler with optional preemption broke down because free HIGH priority and unpreemptible slots incentivized 100% priority inflation, no-op GPU squatting, and constant on-call negotiations to repair failing machines.

### Full Theory & Reasoning

Ai2's AI Infrastructure team frames large-scale distributed training capacity around a four-layer pyramid of metrics that build strictly on each other: Availability (the foundation: how often hardware is healthy and ready for work), Occupancy (the fraction of available time assigned to a specific workload), Impact (how often the most valuable workloads are chosen to receive resources), and Utilization (the capstone: the fraction of GPU capacity actively used over a workload's lifetime). Having achieved high availability and occupancy, the team targeted Impact—transforming who gets compute from an ad-hoc operational battle into a transparent administrative budgeting process.

The operational scale makes scheduling errors expensive: Ai2 runs thousands of NVIDIA H100, B200, and B300 GPUs organized into clusters ranging from 88 to 1024 GPUs, serving roughly 150 internal researchers across the full model lifecycle of LLM and VLM training, robotics reinforcement learning (RL) simulation, and post-training for scientific agentic use cases. Demand chronically outstrips supply: at any moment, submitted workloads request 2–3x more GPUs than exist, meaning every available GPU hour has 2–3 competing research workloads.

Under their legacy priority-based scheduler, workloads could opt out of preemptability up to a per-team concurrent GPU cap, while preemptible workloads could burst above that cap onto idle GPUs. This structure produced three classic pathologies: (1) GPU 'squatting'—researchers parked no-op workloads they could attach to later because launching real-time debugging workloads had unacceptably high queue latency; (2) priority inflation—eventually 100% of scheduled workloads declared HIGH priority, completely starving lower priority tiers; and (3) severe on-call toil—because preemption was optional, on-call engineers spent a majority of their ticket response time manually negotiating organized shutdowns of non-preemptable workloads sitting on hosts with known hardware maintenance problems.

Early attempts to patch the system—tighter policing of priority flags and bypassing the scheduler via explicit GPU monopolies for important projects—treated symptoms rather than incentives. The root cause was a textbook 'tragedy of the commons': rational individuals competing for a scarce shared resource maximized local outcomes at the expense of global throughput and hardware health. As Jeremy Tryba notes via Ghodsi et al.'s 2011 Dominant Resource Fairness (DRF) paper, this economic dynamic transcends hardware generations: when a search company granted dedicated machines only to jobs guaranteeing high utilization, users quickly sprinkled infinite loops into their code to artificially inflate utilization metrics. Users always know their own job's value better than the organization does, and will hide that value or hoard capacity whenever the rules reward doing so.

### Principle & Rule

- **Diagnose Queue Pathologies as Incentive Failures:** Before tightening priority policies or adding manual overrides on an oversubscribed cluster, audit what rational users gain for free—any unpriced privilege (HIGH priority, opt-out preemption, utilization thresholds) will be gamed until it collapses. *(Policy enforcement cannot outrun rational self-interest under 2–3x oversubscription; only mechanism design that prices scarce guarantees restores global efficiency.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Four-metric pyramid from foundation to capstone: Availability -> Occupancy -> Impact -> Utilization.
- Hardware & scale: thousands of NVIDIA H100, B200, and B300 GPUs in clusters of 88 to 1024 GPUs serving ~150 internal researchers across LLM/VLM training, robotics RL simulation, and scientific agentic post-training, with 2–3x more GPUs requested than available at any moment.
- Old scheduler allowed opt-out of preemptability up to a per-team concurrent GPU cap (with preemptible jobs exceeding the cap on idle GPUs), leading to GPU squatting (no-op workloads due to slow debug launch latency), 100% of scheduled workloads using HIGH priority (starving lower tiers), and on-call engineers spending a majority of ticket response time negotiating shutdowns on hosts with known maintenance problems.
- Cites Ghodsi et al. (2011) Dominant Resource Fairness anecdote: a search company gave dedicated machines only to high-utilization jobs, causing users to sprinkle infinite loops into code to artificially inflate utilization.

**What we infer for engineering:**
- Measuring Occupancy separately from Utilization is critical because a cluster can report 98% occupancy while actual FLOP utilization is crippled by parked no-op squatting jobs or stalled I/O—masking massive compute waste.
- On-call ticket categorization (tagging tickets spent negotiating job drains) provides a concrete quantitative signal that opt-out preemption is taxing platform reliability.

*The cluster incentive-pathology audit rubric below is an original diagnostic artifact translating Ai2's observations into concrete telemetry queries for any shared compute platform.*

### Worked Example (Original Created Example): Shared GPU Cluster Incentive-Pathology Diagnostic Audit

- **Scenario:** Your ML platform team runs a 512-GPU cluster with 2.5x oversubscription. Occupancy looks healthy at 96%, yet researchers complain debug jobs take hours and SREs are drowning in hardware maintenance tickets.
- **Implementation:** Instrument all four layers of the compute pyramid and run four targeted pathology checks: priority-tier entropy, low-SM-utilization long-lived holds (squatting proxy), small-job p90 queue latency, and share of on-call tickets blocked on non-preemptable host drains.

```text
CLUSTER PATHOLOGY DIAGNOSTIC CHECKLIST:
1. Priority Inflation Check:
   share_high_priority = jobs_scheduled[priority == 'HIGH'] / total_jobs_scheduled
   # Red flag: > 80% (Ai2 hit 100%, starving all lower tiers)

2. Squatting Proxy Check:
   squat_gpu_hours = sum(gpu_hours where sm_util < 5% and duration > 30m)
   # Correlate with p90 queue wait of jobs requesting <= 8 GPUs & <= 15m runtime

3. Maintenance Toil Check:
   drain_negotiation_ratio = oncall_minutes_draining_non_preemptible / total_oncall_ticket_minutes
   # Red flag: > 25% (Ai2 saw > 50% of ticket response time)

4. Pyramid Separation Report:
   Availability (healthy_gpus / total_gpus) -> Occupancy (assigned / available)
   -> Impact (% owed hours delivered to funded priorities) -> Utilization (active_compute / assigned)
```

- **Outcome:** Exposes hidden tragedy-of-the-commons failure modes behind a deceptive 96% occupancy number, giving leadership objective evidence to replace priority queues with budgeted fair-share.

### How to Apply Step by Step

1. Report Availability, Occupancy, Impact, and Utilization as four separate top-level metrics—never conflate occupancy with utilization or research impact.
2. Measure priority-level distribution across scheduled jobs to detect priority inflation before lower tiers silently starve.
3. Correlate low-utilization long-running jobs against small-job queue wait latency to identify whether researchers are squatting because debug launches are too slow.
4. Track on-call hours spent coordinating manual job shutdowns on degraded hosts to quantify the hidden operational cost of non-preemptable jobs.

- **Where to use:** Any multi-tenant GPU, TPU, or HPC batch compute environment where aggregate demand consistently exceeds 1.2x available capacity.
- **When NOT to use:** Underutilized clusters (<60% occupancy) where queue waits are near zero and simple FIFO or coarse priority queues introduce no contention or gaming behavior.
- **Verification check:** Confirm your infrastructure dashboard separates all four pyramid metrics and flags priority-tier collapse (>80% top tier), idle parked allocations, and manual host-drain ticket load.

### Trade-Offs

- **Tighter priority policing vs. redesigning scheduler incentives?** Policing priorities is fast to attempt but creates permanent administrative friction and social escalation; redesigning incentives takes engineering investment upfront but scales cleanly without human gatekeepers on every job.
- **Allowing opt-out preemption for critical runs vs. universal bounded preemptability?** Opt-out preemption comforts job owners in the short term, but lets single jobs block maintenance on failing nodes and starve peers for weeks; universal preemptability after a protected slice requires resumable checkpointing but unlocks automated repairs.

### Common Mistakes & Anti-Patterns

- Tying dedicated hardware rewards directly to raw utilization thresholds, which invites Goodhart's Law gaming (like Ghodsi et al.'s infinite-loop padding).
- Celebrating high cluster occupancy (>95%) without checking whether parked no-op squatting jobs or inflated HIGH-priority queues are starving high-impact or short debug workloads.

### Knowledge Connections

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Shows how a layered governance pyramid (Availability -> Occupancy -> Impact -> Utilization) prevents local metric gaming in shared AI infrastructure.
- **[extends] ai-engineering** (ai-architecture-user-feedback): Extends AIE platform architecture discussions to multi-tenant training cluster economics where user incentives shape real-world throughput.

---

## 2. Budgets Not Schedules: Hierarchical GPU Time Ownership and Governance

- **Original heading:** Budgets not schedules
- **URL:** https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#hierarchical-gpu-time-budgets

> **Plain idea:** Giving teams permanent monopolies over physical GPUs fixes incentives but wastes hardware whenever research cycles lull. Instead, Ai2 gave leaders a hierarchical tree of proportional GPU-time budgets—making managers think like investors, charging every protected request to a real budget, and pushing allocation trade-offs to the manager closest to the work.

### Full Theory & Reasoning

The textbook cure for a tragedy of the commons is privatization: owners take care of property they control. Ai2 initially approximated privatization by carving out physical GPU monopolies for high-priority teams, but physical monopolies were far too coarse. Research compute demand is inherently seasonal—teams oscillate between data preparation, coding, debugging, and massive training runs. Whenever a monopoly holder had no jobs ready, their reserved GPUs sat idle while another team waited in the queue. Infrastructure engineers ended up manually solving a dynamic knapsack problem, trying to pack unpredictable research demand into static hardware schedules.

The conceptual breakthrough was shifting ownership from physical GPUs to a proportional share of GPU time. Because predicting exact future compute demand would require knowing the outcomes of novel scientific experiments in advance, demand cannot be forecast precisely. Strategic priority across research efforts, however, can be debated and funded upfront. Leadership shifts from micromanaging operational queues to thinking like investors: before workloads even exist, allocate percentages of cluster capacity down a hierarchical tree mirroring the organization.

In Ai2's hierarchical budget model (illustrated in the article's concentric allocation diagram), 100% of Cluster Capacity is split across top-level programs—for example, Program A (70%), Program B (20%), and Program C (10%)—and each program subdivides its share among leaf projects: Program A allocates 50% to Project A1 (35% of total cluster), 30% to Project A2 (21%), and 20% to Project A3 (14%); Program B allocates 80% to Project B1 (16%) and 20% to B2 (4%); Program C allocates 100% to Project C1 (10%). Thus Project A1 knows it holds a guaranteed 35% claim on total cluster capacity regardless of how many other projects queue elsewhere.

Crucially, nothing is free anymore: every GPU-time request must either be funded by a budget or forfeit preemption protection. Under the old system, HIGH priority and concurrent non-preemptible caps carried zero opportunity cost; under budgets, any squatting workload directly burns the owning team's own allocation on no-ops. Ai2 explicitly designed the economics to make gaming the scheduler more expensive than honestly engaging in the debate for a larger budget. To keep that debate healthy and fast, budget reviews occur frequently and are delegated to the manager with the richest local context: a lead researcher decides allocations within a project, a principal investigator (PI) decides within a research program, and a lead program manager or the CEO decides across programs.

### Principle & Rule

- **Fund Proportional Time Shares at Context-Localized Decision Nodes:** Replace static hardware reservations with a hierarchical tree of percentage GPU-time budgets summing to 100% at every branch, and delegate budget rebalancing to the manager closest to each trade-off boundary. *(Proportional time shares decouple strategic funding from volatile daily demand, eliminate idle physical monopolies, and internalize the cost of wasteful jobs inside the team that submitted them.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Assigning GPU monopolies failed due to research seasonality (idle GPUs while other teams wait), forcing infrastructure engineers to manually solve a dynamic knapsack problem into a static schedule.
- Future demand cannot be predicted precisely because it depends on novel science experiment outcomes, whereas strategic priority across research efforts can be debated and decided in advance ('think like investors').
- Hierarchical proportional diagram shows Cluster Capacity 100%: Program A 70% (Project A1 50% -> 35% total, A2 30% -> 21%, A3 20% -> 14%), Program B 20% (Project B1 80% -> 16%, B2 20% -> 4%), Program C 10% (Project C1 100% -> 10%).
- Every request must be funded by a budget or forfeit preemption protection ('nothing is free'); squatting spends team budget on nothing; strategy is to make gaming more expensive than honestly advocating for a larger budget.
- Context-localized governance: within a research project -> lead researcher; within a research program -> principal investigator; across programs -> lead program manager or CEO.

**What we infer for engineering:**
- Because sibling percentages always normalize to 100% of their parent node, adding or scaling cluster hardware (e.g., bringing a new B200 pod online) automatically scales every project's effective GPU-hour claim without renegotiating absolute quotas.
- Frequent, predictable budget review cadences are a structural safety valve: if researchers feel budget reviews are too rare or opaque, they will revert to hoarding or shadow workarounds even under a budget model.

*The YAML budget-tree specification and validator below are an original creation implementing Ai2's concentric hierarchical allocation model with explicit decision owners.*

### Worked Example (Original Created Example): Hierarchical GPU-Time Budget Tree Specification & Effective-Share Resolver

- **Scenario:** An AI research lab with three programs wants to translate executive research strategy into machine-readable cluster allocations without assigning fixed physical nodes.
- **Implementation:** Store the allocation tree in version-controlled config with explicit owner roles at each tier and a CI validator asserting every sibling group sums to 100% and computing leaf global claims.

```text
cluster_budget:
  owner: "CEO / Lead Program Manager"
  total_share: 1.00
  programs:
    - id: program-a
      owner: "PI - Foundation Models"
      share: 0.70
      projects:
        - { id: project-a1, owner: "Lead Researcher A1", share: 0.50 } # effective: 35%
        - { id: project-a2, owner: "Lead Researcher A2", share: 0.30 } # effective: 21%
        - { id: project-a3, owner: "Lead Researcher A3", share: 0.20 } # effective: 14%
    - id: program-b
      owner: "PI - Robotics"
      share: 0.20
      projects:
        - { id: project-b1, owner: "Lead Researcher B1", share: 0.80 } # effective: 16%
        - { id: project-b2, owner: "Lead Researcher B2", share: 0.20 } # effective: 4%
    - id: program-c
      owner: "PI - Science Agents"
      share: 0.10
      projects:
        - { id: project-c1, owner: "Lead Researcher C1", share: 1.00 } # effective: 10%
# Invariant: sum(program.share) == 1.00 AND for each program, sum(project.share) == 1.00
# Effective leaf share = parent_share * leaf_share (immune to sibling queue depth elsewhere)
```

- **Outcome:** Strategic compute shifts become auditable config edits approved by the right organizational owner, eliminating ad-hoc infrastructure tickets while guaranteeing every project's exact global share.

### How to Apply Step by Step

1. Model your organization's programs and projects as a hierarchical tree where each node's children declare proportional weights summing to 100%.
2. Assign an explicit decision owner at every level (lead researcher for intra-project, PI for intra-program, program manager or executive for cross-program splits).
3. Enforce budget accounting on all preemption-protected requests—eliminating free priority flags that bypass budget attribution.
4. Establish a recurring, lightweight budget-advocacy cadence so teams adjust weights transparently as experiments succeed or pivot.

- **Where to use:** Multi-team R&D, ML training, and simulation clusters where workloads have unpredictable seasonality and strategic importance varies across programs.
- **When NOT to use:** Hard real-time production inference fleets with strict latency SLAs where physical isolation or dedicated reserved replicas are legally or contractually required.
- **Verification check:** Verify that every protected job in the cluster maps to a leaf budget node, sibling weights sum to 100% at every tree level, and no unbudgeted job can acquire preemption protection.

### Trade-Offs

- **Proportional time budgets vs. static physical GPU reservations?** Static reservations guarantee instant zero-queue access for the owner, but severely degrade cluster occupancy during research lulls; proportional time budgets maintain ~98% occupancy and support bursting while requiring jobs to tolerate queueing and preemption.
- **Centralized exec-only allocation vs. delegated hierarchical budget tree?** Centralized allocation bottlenecks leadership on project-level tradeoffs they lack context to judge; hierarchical delegation lets leadership set macro program bets while PIs and lead researchers reallocate rapidly inside their own budgets.

### Common Mistakes & Anti-Patterns

- Carving permanent physical GPU silos for top projects, forcing infrastructure engineers to act as human knapsack solvers while idle GPUs mock queued teams.
- Leaving an unbudgeted 'VIP override' escape hatch that lets urgent jobs skip budget accounting, rapidly recreating 100% priority inflation.

### Knowledge Connections

- **[confirms] fundamentos-arq** (architecture-decisions): Reinforces pushing resource allocation decisions to the organizational level with the highest context while codifying global constraints structurally.
- **[confirms] arch-hard-parts** (no-best-practices): Demonstrates why 'privatize the commons' via static GPU monopolies had fatal seasonality trade-offs and required iterating to time-budget ownership.

---

## 3. Sliding-Window Hierarchical Fair-Share and the Time-Slicing Scheduling Contract

- **Original heading:** Fair-share & The scheduling contract
- **URL:** https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#fair-share-and-scheduling-contract

> **Plain idea:** Budgets only work when enforced dynamically over time. Ai2 combined a 7-day sliding-window hierarchical fair-share scheduler (with free preemptible backfill for unused GPUs) and a scheduling contract requiring every job to declare a bounded minimum runtime so long training runs rotate fairly and unhealthy hosts drain automatically.

### Full Theory & Reasoning

To turn manager-set budgets into live dispatch decisions, Ai2 paired its budgeting tool with a hierarchical fair-share scheduler. Jeremy Tryba explicitly notes the algorithm belongs to a proven lineage—dating back to the Hadoop Fair Scheduler (2009) and actively used in SLURM's Fair Tree and YARN's Fair Scheduler—while Ai2's innovation lies in the inputs: a hierarchy mirroring the live research program tree whose weights are dynamically governed manager budgets rather than static quotas.

The scheduler tracks actual occupancy over a sliding lookback window (defaulting to 7 days) and prioritizes workloads from under-utilized allocations above those from over-utilized allocations based on the ratio of actual occupancy to allocated time. Over a week-long horizon, every actively submitting group converges to its funded share. For bursty teams, this creates a dramatic experiential gain—researcher Chris Clark reported that 'the new scheduler makes it feel like we have an extra 30% compute,' because idle moments no longer forfeit a fixed concurrent slot limit forever; instead, the team can later burst beyond its steady allocation limit and get scheduled quickly without preemption to reclaim that compute.

To keep cluster occupancy near 100% even when funded teams temporarily have lower demand, the scheduler splits occupancy into two explicit classes: Allocated occupancy (charged to a budget, shifts the fair-share ratio, and is protected from preemption during its minimum runtime) and Unallocated occupancy (triggered by setting minimum runtime to 0; free of budget charge, immediately preemptible by any allocated request). Unallocated occupancy guarantees GPUs stay busy and teams never turn down spare compute cycles.

Fair-share alone still breaks on distributed training because training jobs routinely run for hours, days, or weeks—allowing a scheduled workload to monopolize GPUs long enough to prevent fair-share convergence, enable squatting, and block hardware repairs. Ai2 solved this with a 'scheduling contract' introducing time-slicing through a 6-step workload lifecycle: (1) the workload is submitted declaring its minimum runtime (the shortest occupancy needed for meaningful progress, capped at 8 hours) and whether it is resumable; (2) it is scheduled via fair-share weighted by actual-to-allocated occupancy ratio in the lookback window; (3) it runs protected for its minimum runtime, charged to its budget; (4) it continues running (still charged) as long as its allocation keeps prioritizing it over competing jobs; (5) once past minimum runtime, it may be preempted and automatically requeued back to step 2 if resumable; and (6) it completes and releases its resources. Beyond fairness, this contract produced an unexpectedly massive operational win: unhealthy hosts simply drain workloads as they cross their minimum runtime, automating repairs and reducing repairs requiring a human-in-the-loop by 74%.

### Principle & Rule

- **Pair Sliding Fair-Share with Bounded Minimum-Runtime Time-Slicing:** Enforce hierarchical budgets over a multi-day sliding window (e.g., 7 days), offer zero-cost unallocated backfill (`min_runtime=0`), and require every protected job to accept preemption once its declared minimum progress slice elapses. *(Sliding windows let bursty teams reclaim idle periods without wasting hardware, free backfill holds occupancy near 100%, and bounded minimum-runtime protection unlocks both fair-share convergence and zero-touch host draining.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Algorithmic lineage: hierarchical fair-share over a time window traces back to Hadoop Fair Scheduler (2009) and is active in SLURM's Fair Tree and YARN's Fair Scheduler; Ai2's novelty is feeding a research-program tree weighted by manager-set budgets.
- Default sliding lookback window is 7 days; sorts workloads from under-utilized allocations above over-utilized ones by ratio of actual occupancy to allocated time.
- Chris Clark quote: 'The new scheduler makes it feel like we have an extra 30% compute' because bursty teams can now burst beyond their allocation limit and reclaim unused capacity instead of permanently losing unused concurrent slot limits.
- Two occupancy classes: Allocated occupancy (charged to budget, affects fair-share, protected during min runtime) vs Unallocated occupancy (min_runtime = 0, free, unprotected from the outset, preemptible by any allocated request).
- Scheduling contract 6-step lifecycle: submit (min_runtime + resumable flag) -> schedule by fair-share ratio -> run protected & charged for min_runtime -> continue running & charged while prioritized -> preempt & requeue to step 2 -> complete & release.
- Unhealthy hosts drain workloads automatically as they reach minimum runtime, reducing repairs requiring a human-in-the-loop by 74%.

**What we infer for engineering:**
- Choosing the right `min_runtime` must balance checkpoint overhead against queue responsiveness: if a training job checkpoints every 30–60 minutes, setting `min_runtime` to 2–4 hours banks multiple checkpoints while letting the cluster rebalance rapidly.
- Non-resumable workloads (`resumable=false`) with long runtimes face higher wasted-work risk if preempted after `min_runtime`; explicitly exposing the `resumable` flag encourages teams to invest in automated checkpoint-and-resume.

*The scheduling-contract state machine and job submission spec below are an original creation codifying Ai2's 6-step workload lifecycle and automated host-draining rule.*

### Worked Example (Original Created Example): Scheduling Contract Lifecycle & Automated Host-Drain Evaluator

- **Scenario:** A cluster scheduler must dispatch both 256-GPU multi-day LLM training runs and opportunistic backfill jobs while safely draining a node flagged with NVLink/ECC errors without waking an on-call engineer.
- **Implementation:** Enforce the `min_runtime` (0..8h) and `resumable` fields at submission time, compute the 7-day hierarchical fair-share ratio for queue ordering, and trigger automatic drain-preemption on cordoned unhealthy hosts the instant `elapsed >= min_runtime`.

```text
# Job Submission Contract
job_spec:
  budget_node: "program-a/project-a1"  # 35% global cluster share
  gpus: 64
  min_runtime_minutes: 240             # Protected 4h slice (cap: 480m; 0 = free unallocated)
  resumable: true                      # Auto-requeue on preemption
  intra_team_priority: high            # Sorts ONLY within project-a1

# Scheduler Core Loop (6-Step Contract + Auto-Drain)
def fair_share_score(budget_node, window_days=7):
    return actual_allocated_gpu_hours(budget_node, window_days) / target_gpu_hours(budget_node, window_days)

def is_preemptible(job, host_unhealthy):
    if job.min_runtime_minutes == 0:
        return True  # Unallocated occupancy: free & immediately preemptible
    if job.elapsed_minutes < job.min_runtime_minutes:
        return False # Protected progress window
    if host_unhealthy:
        return True  # Automatic drain -> requeue if job.resumable else fail cleanly
    return exists_higher_priority_queued_job(lower_fair_share_score_than=job.budget_node)
```

- **Outcome:** Long training runs guarantee banked checkpoint progress, bursty teams reclaim idle capacity over 7 days, opportunistic backfill keeps occupancy near 98%, and failing nodes enter automated repair within <=8 hours with zero human negotiation.

### How to Apply Step by Step

1. Implement hierarchical fair-share dispatch (e.g., SLURM Fair Tree, YARN Fair Scheduler, or custom tree) using a 7-day sliding lookback window weighted by manager-set budget shares.
2. Require every job submission to declare `min_runtime` (with a hard ceiling like 8 hours) and `resumable`, treating `min_runtime = 0` as free, immediately preemptible unallocated occupancy.
3. Restrict user-specified job priority flags so they only break ties within the same team's budget node, never across competing teams.
4. Wire health-check cordoning directly to the scheduling contract so unhealthy hosts automatically preempt and requeue jobs as soon as `elapsed >= min_runtime`, triggering automated repair workflows.

- **Where to use:** Distributed training, RL simulation, and batch ML clusters running multi-hour/multi-day checkpointable workloads under heavy contention.
- **When NOT to use:** Workloads that genuinely cannot checkpoint or resume within the maximum protected window (e.g., 8 hours) and would lose days of unrecoverable work on any preemption.
- **Verification check:** Verify that `min_runtime = 0` jobs incur zero budget deduction and yield immediately to budgeted jobs, and test cordoning a node with an active job to confirm automatic preemption + requeue occurs right after `min_runtime`.

### Trade-Offs

- **Longer sliding lookback window (e.g., 14–30 days) vs. shorter window (7 days)?** Longer windows let teams bank larger burst credits across multi-week lulls, but allow a dormant team returning with massive debt-free credit to starve active teams for days; a 7-day default balances burst reclamation with responsive fairness.
- **Higher `min_runtime` cap (e.g., 24h) vs. tighter cap (8h)?** A higher cap reduces preemption/checkpoint overhead for slow-converging runs, but slows fair-share rebalancing, delays automated unhealthy-host draining, and increases queue latency for incoming jobs.

### Common Mistakes & Anti-Patterns

- Charging idle-capacity backfill jobs against team budgets, which discourages teams from using spare GPUs and collapses cluster occupancy.
- Allowing jobs to set unbounded `min_runtime` (e.g., 1 week), silently re-introducing non-preemptable squatting and manual on-call maintenance negotiations.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (concurrency): Applies explicit concurrency contracts and bounded resource holds to prevent indefinite starvation and livelock across shared compute.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Eliminates the entire operational exception class of 'negotiating manual host drains with job owners' by building bounded preemption directly into the normal scheduling contract.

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

