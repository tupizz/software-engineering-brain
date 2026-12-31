# ART-21 · Impactful scheduling for GPU clusters

> How Ai2 replaced a gamed priority queue with hierarchical GPU time budgets, 7-day sliding fair-share, and a time-slicing contract—delivering 98% of owed compute while slashing debug p90 waits from 2 hours to 30 seconds and human maintenance repairs by 74%.

- **Author / Organization:** Jeremy Tryba · Ai2
- **Published:** 2026-10-09
- **Track:** Performance Engineering
- **Original Source:** https://allenai.org/blog/impactful-scheduling
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling
- **Verification Proof:** 10/10 independent Q&A · Ledger 14/18 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Under 2–3x GPU oversubscription across thousands of H100/B200/B300 GPUs, priority-based scheduling with optional preemptability degenerated into a tragedy of the commons: 100% of jobs declared HIGH priority, researchers parked no-op 'squatting' jobs to avoid multi-hour debug queues, static GPU monopolies wasted capacity during research lulls, and on-call engineers spent most ticket response time negotiating manual shutdowns of non-preemptable jobs on failing hosts.
- **Target audience:** ML infrastructure engineers, HPC/GPU cluster architects, platform engineering leads, SREs managing distributed training fleets, and research engineering managers governing shared compute budgets.
- **Central argument:** When compute demand exceeds supply by 2–3x, scheduling is an economic mechanism-design problem, not just a queue-tuning exercise. Replacing free priorities and static hardware monopolies with hierarchical GPU time budgets, a 7-day sliding fair-share tree, free unallocated backfill, and a bounded minimum-runtime time-slicing contract aligns individual incentives with organizational impact—making gaming costlier than honest budget debate while preserving 98% occupancy and automating host maintenance.
- **Progression:** The article establishes Ai2's four-metric infrastructure pyramid (Availability → Occupancy → Impact → Utilization), diagnoses the pathologies of priority scheduling as a tragedy of the commons, introduces proportional hierarchical GPU time budgets ('budgets not schedules'), pairs them with sliding-window hierarchical fair-share and a 6-step minimum-runtime scheduling contract, validates policy knobs via discrete-event simulation before a cluster-by-cluster rollout, reports 30-day production metrics, and candidly examines adoption friction, stateful interactive-session regressions, capacity fragmentation risk, and the next frontier (utilization).

### How to Explain to Humans

Think of a shared GPU cluster like a busy commercial kitchen with 3x more chefs than stoves. Giving everyone a free 'URGENT' stamp means every order becomes urgent; assigning each chef permanent private stoves leaves half the burners cold while someone else waits. Ai2 solved this by handing out weekly stove-hour budgets instead of permanent stoves, letting anyone cook for free on unused burners if they can step aside immediately, and requiring every chef to declare a short protected cooking slice (capped at 8 hours) so dishes rotate fairly and broken stoves can be repaired automatically.

### How LLMs Should Operationalize This

Apply this framework whenever designing or auditing multi-tenant GPU or batch compute schedulers under >1x demand: separate resource strategy (hierarchical time budgets owned by context-rich managers) from runtime dispatch (sliding-window fair-share with 7-day lookback), require every protected job to pay budget and declare a bounded `min_runtime` (e.g., <=8h) plus `resumable` status, keep occupancy near 100% via zero-cost preemptible unallocated backfill (`min_runtime=0`), scope job priority strictly intra-team, validate zero-sum policy knobs in a discrete-event simulator including synthetic short debug jobs, expose the exact queue-sorting metric in dashboards, and decouple stateful interactive dev sessions onto CPU/restorable infrastructure.

## Core Principles

- **Optimize the Compute Pyramid in Order:** GPU infrastructure builds sequentially from Availability (healthy hardware), to Occupancy (assigned time), to Impact (highest-value workloads chosen), and finally Utilization (active GPU efficiency during runs).
- **Make Gaming Costlier Than Honest Budget Debate:** Any free scheduling privilege (costless HIGH priority, opt-out preemption) will be maxed out by rational users; charge every protected GPU-hour against a team budget so squatting and inflation hurt the abuser directly.
- **Allocate Time Budgets, Not Static GPU Monopolies:** Assigning fixed physical GPUs creates idle troughs during research seasonality; hierarchical proportional time budgets over a sliding window preserve strategic ownership while letting bursty teams reclaim unused capacity.
- **Trade Bounded Protection for Universal Preemptability:** Replacing opt-out preemption with a bounded minimum-runtime contract (e.g., <=8h) guarantees meaningful progress for researchers while empowering the scheduler to converge fair-share and drain unhealthy hosts automatically.
- **Simulate Zero-Sum Policies with Synthetic Edge Cases:** Because scheduling redistributes finite compute, replay historical traces alongside hand-crafted underrepresented workloads (like short debug jobs) in a discrete-event simulator before rolling out policy knobs.
- **Expose the Exact Queue-Sorting Metric to End Folk Theories:** Opaque scheduling algorithms breed frustration and workarounds; live walkthroughs paired with dashboards displaying the exact queue-sorting metric and budget tracking turn operational friction into transparent trade-off discussions.

---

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

---

## Diagrams & Visual Models

### Figure 1 (Inspected Sunburst Diagram — Budgets not schedules) — Hierarchical Proportional GPU-Time Budget Tree (Cluster → Programs → Projects)

- **What it shows:** A two-ring sunburst chart partitioning 100% of Cluster Capacity into three programs—Program A (70%), Program B (20%), Program C (10%)—and subdividing each program into leaf projects displaying both local program share and parenthetical total-cluster share: A1 50% (35%), A2 30% (21%), A3 20% (14%), B1 80% (16%), B2 20% (4%), and C1 100% (10%).
- **How to read:** Read from root (center: 100% Cluster Capacity) outward to Programs (allocated by CEO / Lead Program Manager), then outward to Leaf Projects (allocated by Principal Investigators within each program; intra-project work governed by Lead Researchers). Multiply parent share by child share to obtain the parenthetical guaranteed claim on total cluster time.
- **Key insight:** Project A1's 35% global claim is structurally insulated from queue surges in Program B or C, translating executive research strategy directly into enforceable fair-share weights without carving idle physical GPU silos.

```text
                        CLUSTER CAPACITY (100%)
                     [Owner: CEO / Lead Program Mgr]
          ___________________________|___________________________
         |                           |                           |
         v                           v                           v
  +--------------+            +--------------+            +--------------+
  |  Program A   |            |  Program B   |            |  Program C   |
  |     70%      |            |     20%      |            |     10%      |
  | [Owner: PI]  |            | [Owner: PI]  |            | [Owner: PI]  |
  +------+-------+            +------+-------+            +------+-------+
   ______|______                  ___|___                        |
  |      |      |                |       |                       |
  v      v      v                v       v                       v
[A1]   [A2]   [A3]             [B1]    [B2]                    [C1]
50%    30%    20%              80%     20%                     100%
(35%)  (21%)  (14%)            (16%)   (4%)                    (10%)

Parenthetical values = effective share of total cluster capacity (sum = 100%).
Every protected GPU-hour deducts from its leaf node; unallocated (min_rt=0) is free.
```

### Figure 2 (Inspected Simulator Gantt Visualization — Simulations) — 24-Hour Discrete-Event Simulator Comparison: Baseline Priority vs. Budgeted Allocations

- **What it shows:** Two 24-hour GPU timelines across 8 nodes (nodes 0–7, 64 GPU rows) colored by 5 research teams (agents, earth, robotics, scaling, science), distinguishing solid protected execution, thin hatched interruptible execution, and vertical red/pink preemption edges. In baseline (left), scaling holds nodes 1–3 uninterrupted for 14 hours and agents holds node 0 for 12 hours; in allocations (right), jobs transition from solid protected slices (~2h) into hatched interruptible windows with frequent red preemption markers rotating all 5 teams smoothly across every node.
- **How to read:** Read horizontally along time (0 to 24 hours) and vertically by node/GPU (nodes 0–7). Solid blocks (`████`) cannot be preempted; hatched/striped bars (`====`) have crossed their `min_runtime` and can be rebalanced; vertical `|` bars mark preemption + requeue events. Compare color diversity per node between left and right panels.
- **Key insight:** Time-slicing via bounded minimum-runtime protection breaks 12–14 hour monopolistic GPU holds without creating idle gaps, unlocking fast entry for small debug jobs and fair cross-team rotation at near-100% occupancy.

```text
BASELINE (Priority + Opt-Out Preemption)      ALLOCATIONS (Fair-Share + Time-Slicing)
Node | 0h    4h    8h   12h   16h   20h  24h  Node | 0h    4h    8h   12h   16h   20h  24h
-----+--------------------------------------  -----+--------------------------------------
  0  | [AGENTS ███████████]|[EARTH][SCAL]|E    0  | [AG]==|[EA]==|[SC]|[RO]==|[EA]|[AG]|
  1  | [SCALING ██████████████]|[EA]|[RO]|R    1  | [SC]==|[EA]==|[SC]|[AG]==|[RO]|[SC]|
  2  | [SCALING ██████████████]|[RO]|[EA]|R    2  | [SC]==|[RO]======|[EA]==|[SC]==|[RO]|
  3  | [SCALING ██████████████]|[EA]|[RO]|S    3  | [SC]==|[EA]==|[RO]==|[SC]==|[EA]|[AG]|
  4  | [SC]|[RO]|[EA]|[AG]|[SC]|[RO]|[EA]|E    4  | [SC]==|[EA]==|[SC]|[RO]==|[EA]|[SC]|
  5  | [AG]|[EA]|[RO]|[SC]|[EA]|[SC]|[RO]|E    5  | [RO]=====|[EA]==|[RO]==|[EA]|[AG]|[R]
  6  | [RO]|[EA]|[RO]|[SC]|[EA]|[RO]|[AG]|S    6  | [RO]=====|[EA]==|[RO]==|[EA]|[SC]|[R]
  7  | [RO]|[SC]|[RO]|[AG]|[EA]|[RO]|[EA]|S    7  | [RO]==|[SC]|[RO]==|[EA]==|[AG]|[SC]|

Legend: [████] = protected (non-preemptible)   [====] = interruptible (past min_runtime)
        |      = preemption & auto-requeue     Teams: AG=agents EA=earth RO=robotics SC=scaling SCI=science
```

## GPU Cluster Scheduling Models Compared: Priority Queue vs. Static Monopolies vs. Budgeted Fair-Share

| Dimension | Legacy Priority + Opt-Out Preemption | Static Physical GPU Monopolies | Ai2 Budgeted Fair-Share + Time-Slicing |
| --- | --- | --- | --- |
| Resource Unit & Incentive | Free priority flags + concurrent non-preemptible caps; rewards gaming | Dedicated physical GPUs per team; strong ownership but rigid | Hierarchical % GPU-time budgets over 7-day window; gaming burns own team budget |
| Priority Inflation & Squatting | 100% HIGH priority starved lower tiers; widespread no-op squatting | Eliminates cross-team inflation, but silos waste unused capacity | Priority scoped strictly intra-team; debug jobs start in 30s (p90), removing squatting value |
| Occupancy & Bursty Demand | High occupancy (~98%) but unused slot caps lost forever | Poor occupancy during research seasonality (manual knapsack problem) | 98% steady occupancy (18% free unallocated backfill) + burst reclamation ('+30% compute feel') |
| Hardware Maintenance & On-Call Toil | Majority of on-call ticket time spent negotiating manual job shutdowns | Owners still block repairs on long-running non-preemptable jobs | Unhealthy hosts drain automatically at min_runtime (<=8h); -74% human-in-the-loop repairs |
| Queue Latency & Allocation Delivery | Debug p90: 2h; H100 median: 5m, p90: 2.8h; poor strategic alignment | Zero wait for idle monopoly owner; severe starvation for unreserved teams | 98% owed hours delivered (13/15 teams >=95%); debug p90: 30s; H100 median: 24s, p90: 1.8h |
| Key Operational Risks | Tragedy of the commons, silent starvation, burned-out on-call SREs | Chronic idle GPUs and political battles over fixed hardware splits | Interactive stateful dev-session preemption (>8h) and potential large-job capacity fragmentation |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#ai-architecture-user-feedback** (2026-10-09): Extends AI infrastructure design in Oct 2026 with production cluster-scheduling economics: under 2–3x GPU oversubscription, hierarchical fair-share time budgets plus an 8-hour max minimum-runtime contract outperform priority queues and physical monopolies—delivering 98% of owed compute, cutting debug p90 waits from 2h to 30s, and reducing human-in-the-loop hardware repairs by 74%.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-10-09): Confirms that zero-sum architectural trade-offs cannot be resolved by policing legacy rules; discrete-event simulation with synthetic edge cases makes trade-offs explicit before rollout while still requiring post-launch vigilance for secondary regressions (stateful interactive dev sessions and large-job capacity fragmentation).
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-10-09): Operationalizes a four-tier compute governance pyramid (Availability → Occupancy → Impact → Utilization) and proves that effective governance requires directly exposing the queue-sorting metric and budget tracking to users so transparent trade-offs replace gaming and folk theories.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-10-09): Confirms Ousterhout's principle that macro-level structural redesigns (time-slicing via bounded minimum-runtime contracts plus free unallocated backfill) deliver order-of-magnitude latency gains (debug p90 2h → 30s, H100 median 5m → 24s) unreachable by micro-tuning priority queues, while illustrating how new invariants can introduce secondary bottlenecks like fragmentation.
