# ART-47 · A new navigation benchmark for Firefox

> How Mozilla built nav-bench in Raptor—combining multi-site sessions, direct-mode TLS replay, latency modelling, and per-site Gecko profiles to cut CI noise to 1–1.5% CoV and expose real networking, GPU PGO, and accessibility bottlenecks.

- **Author / Organization:** Kash Shampur · Mozilla
- **Published:** 2026-12-07
- **Track:** Engineering Practice
- **Original Source:** https://blog.mozilla.org/performance/2026/12/07/a-new-navigation-benchmark-for-firefox/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/17 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Firefox's legacy pageload suite (tp6) tests 32 desktop and 27 mobile sites as isolated tasks behind a traditional proxy, leaving noisy single-site metrics (1.1%–5.0% CoV on Linux) that bury 3% regressions, masking cross-site browser/connection state, bypassing realistic per-origin TLS paths, and lacking tight integration between a single headline visual score and deep per-site diagnostic telemetry.
- **Target audience:** Performance engineers, browser and frontend infrastructure teams, CI/CD reliability engineers, and staff engineers designing low-noise automated regression benchmarks and replay harnesses.
- **Central argument:** A trustworthy CI performance benchmark requires engineering the harness as rigorously as the product: combining realistic multi-site state sharing, non-proxy direct-mode TLS replay, realistic network latency modelling, and relentless noise hygiene (exact video frame timestamps, eliminating hidden startup delays and in-window telemetry resets) with per-site profiling and internal subsystem counters—while remaining honest about what lab scores still have not proved in field telemetry.
- **Progression:** The article contrasts legacy isolated tp6 suites against Chromium's LoadLine2 to justify building nav-bench inside Raptor, details the 9-site/12-measurement scripted session and direct-mode mitmproxy architecture, quantifies CoV stability alongside four concrete noise-reduction and harness-bug fixes, showcases five real browser discoveries (PGO, wasted TLS handshakes, Happy Eyeballs v3, GPU PGO PerfStats, and accessibility profiling), introduces latency modelling that paradoxically lowers variance, and closes with an honest roadmap led by unmeasured lab-to-field telemetry correlation.

### How to Explain to Humans

Think of tp6 like testing 32 cars one at a time on an indoor treadmill with a noisy stopwatch: every run jitters by up to 5% and never tests how the engine behaves after driving across town. Mozilla built nav-bench as a continuous 9-stop city loop with real TLS doors (direct mode), a razor-sharp stopwatch (exact video timestamps, no background chores during timing), and an onboard diagnostic recorder (per-site Gecko profiles + PerfStats)—turning noisy 5% static into a crisp 1.4% signal that immediately catches real networking and rendering wins.

### How LLMs Should Operationalize This

Apply this article whenever designing, auditing, or denoising CI performance benchmarks: favor realistic multi-step stateful sessions combined via geometric mean over isolated micro-tasks; route recorded replay via direct loopback resolution rather than proxy-configured code paths; add explicit synthetic network latency so loopback does not hide connection-setup costs; eliminate measurement-window contamination (frame quantization, hidden startup timers, in-window telemetry resets); pair headline visual scores with internal subsystem counters and per-target profiles; and treat lab-to-field telemetry correlation as an explicit unverified requirement until measured.

## Core Principles

- **Benchmark Realistic Stateful Sessions, Not Isolated Micro-Tasks:** Running a scripted multi-site browsing session with hard loads, click sub-navigations, and cache-warm revisits exposes cross-site browser, cache, and connection interactions that isolated single-site suites miss.
- **Exercise Real Protocol Paths and Realistic Latency in Replay:** Proxy-configured zero-latency loopback replay bypasses production TLS/per-origin networking logic and masks connection waste; direct-mode host resolution and synthetic latency restore both realism and signal stability.
- **Debug Measurement Noise and Harness Contamination Like Product Bugs:** Video frame quantization, hidden startup timers, and telemetry resets inside the measurement window can manufacture 3–23% phantom regressions or double variance until hunted down with profiler evidence.
- **Pair Composite Headline Scores with Per-Target Profiles and Subsystem Counters:** A geometric-mean visual score gives clean alerting, but internal counters (PerfStats) and per-site profiles are essential to explain why a score moved—or to detect real subsystem gains when the top-level score stays flat.
- **Never Confuse Low-Noise Lab Stability with Field-Telemetry Correlation:** A quiet, repeatable lab score is only an intermediate proxy until its movements are empirically correlated against real-user field latency.

---

## 1. From Isolated tp6 Suites to Stateful Multi-Site Benchmarking in Raptor

- **Original heading:** A new navigation benchmark for Firefox, How we test pageload today & What nav-bench does
- **URL:** https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#raptor-session-benchmark-design

> **Plain idea:** Instead of testing dozens of sites in separate isolated jobs (tp6) or importing Chromium's LoadLine2 wholesale, Mozilla built nav-bench directly in Raptor so one continuous scripted session measures 9 real sites, 2 click sub-navigations, and a cache-warm revisit while plugging straight into Gecko profiling, PerfStats, and Perfherder alerting.

### Full Theory & Reasoning

Firefox's longstanding pageload suite, `tp6`, comprises 32 recorded sites on desktop and 27 on mobile, where every site runs as its own separate Raptor task and Perfherder suite. Each site's HTTP responses are recorded once with `mitmproxy` and replayed on every run to hold the network constant, reporting load timings such as First Contentful Paint (FCP) and Largest Contentful Paint (LCP) alongside video-derived visual metrics led by SpeedIndex (how quickly the visible viewport fills in, lower is better). Each `tp6` site alerts on eight metrics at a 2% threshold, which multiplies operational noise across dozens of independent suites while testing every page in a sterile single-site sandbox.

Drawing inspiration from existing Mozilla harnesses, a pageload metric proposed by Randell Jesup, and Chromium's `LoadLine2`, Mozilla designed `nav-bench` to run in CI starting June 2026 (`Bug 2033466`), with an Android version landing at the end of October 2026 (`Bug 2044104`). Rather than adopting LoadLine2 directly in CI, Mozilla implemented a similar multi-site session architecture inside Raptor so it could focus more heavily on visual metrics and reuse native `mitmproxy`, Browsertime, Gecko profiling (`Bug 2045822`, producing one profile per site), and `Perfstats` (Gecko's internal timing counters for styling, reflow, garbage collection, and compositing).

Each desktop `nav-bench` job starts a fresh browser for multiple cycles and executes the exact same Browsertime command manifest across nine recorded real sites spanning search, social, news, shopping, and documents: `google`, `facebook`, `yahoo`, `amazon`, `bbc`, `duckduckgo`, `reddit`, `google-docs`, `wikipedia`, and then `google-docs` a second time from the HTTP cache as a 'warm' load. On `bbc` (navigating to `https://www.bbc.com/news/` as `bbc-nav-load`, then clicking `a[href*="bbcindepth"]` via `click.bySelectorAndWait` as `bbc-nav-subnav`) and on `duckduckgo`, it triggers and times a soft/click navigation independently—producing 12 distinct measurements per cycle. Because sites run consecutively in one browser session, later sites inherit browser, cache, and connection state from earlier ones.

Although annotated Browsertime demo videos display multiple visual metric overlays, only SpeedIndex enters the final calculation: each of the 12 measurements converts its SpeedIndex into a score proportional to its inverse (higher is better), and the overall score is their geometric mean. Perfherder ingests every per-measurement score plus the overall score, alerting on all of them at a 2% threshold on desktop (`Bug 2084762`), and also tracks an experimental minimum SpeedIndex (`min-si`) across cycles inspired by Chen and Revels (2016) (`Bug 2089655`, not yet alerted on, though already observed catching valid changes). Desktop runs on both Firefox Nightly and Nightly-as-Release; Android runs on Fenix in both setups (and on Android emulators, `Bug 2086698`) with four sites (`amazon`, `bbc`, `duckduckgo`, `wikipedia`, three with a navigation action), remains hidden at tier 3 in Treeherder until data stabilizes (`Bug 2084618`), and publishes results at `https://performance.mozilla.org/navbench.html`.

### Principle & Rule

- **Build Session Benchmarks Inside Native Profiling Infrastructure:** When adopting a multi-site composite benchmark methodology, implement it inside your existing harness if doing so unlocks native per-target profiling, internal engine counters, and automated regression alerting. *(A benchmark that alerts without one-click profiles and internal subsystem counters forces engineers into slow manual reproduction; embedding the methodology in Raptor gave Mozilla immediate root-cause diagnostics.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- nav-bench runs on Raptor, loading 9 real recorded sites in one browser session with hard and soft click navigations, reporting one score proportional to inverse SpeedIndex (geometric mean across all 12 measurements); in CI since June 2026 (Bug 2033466), Android since end of October 2026 (Bug 2044104).
- Legacy tp6 has 32 desktop sites and 27 mobile sites, each its own Raptor test and Perfherder suite, replaying mitmproxy captures, reporting FCP, LCP, and video visual metrics (SpeedIndex), alerting on 8 metrics per site at 2%.
- Inspired by existing Mozilla frameworks, Randell Jesup's proposed pageload metric, and Chromium's LoadLine2; built in Raptor instead of running LoadLine2 in CI to leverage visual metrics, Gecko profiling (one profile per site, Bug 2045822), Perfstats (styling, reflow, GC, compositing), mitmproxy, and Browsertime.
- Exact desktop sequence: google, facebook, yahoo, amazon, bbc (+ click `a[href*="bbcindepth"]` as `bbc-nav-subnav`), duckduckgo (+ click), reddit, google-docs, wikipedia, google-docs again (warm HTTP cache load); only SpeedIndex goes into the final score.
- Desktop alerts at 2% on each measurement and overall score (Bug 2084762); experimental `min-si` tracked across cycles per Chen and Revels (2016) without alerts yet (Bug 2089655).
- Runs on Nightly and Nightly-as-Release; Android runs on Fenix (and emulators, Bug 2086698) with 4 sites (amazon, bbc, duckduckgo, wikipedia; 3 with a navigation action), currently tier 3 hidden in Treeherder (Bug 2084618); dashboard at `https://performance.mozilla.org/navbench.html`.

**What we infer for engineering:**
- Using the geometric mean of inverse SpeedIndex scores ensures that a 10% improvement on a fast page (e.g., 400 ms) carries the exact same weight as a 10% improvement on a slow page (e.g., 4,000 ms), preventing one heavy site from dominating the composite metric.
- Re-visiting `google-docs` at the end of the session tests cache eviction pressure and warm-cache parsing/script startup after eight intervening sites—something a single-site warm-load loop cannot replicate.

*The Browsertime session manifest and geometric-mean scoring pipeline below is an original pedagogical blueprint extending Mozilla's verbatim BBC manifest snippet to illustrate the full 12-measurement session contract.*

### Worked Example (Original Created Example): Stateful Multi-Step Navigation Manifest & Geometric-Mean Scorer

- **Scenario:** A web platform team wants to replace 25 noisy single-page Lighthouse jobs with a single stateful session benchmark that captures cold loads, in-app click transitions, and cache-warm revisits while emitting both a headline score and per-step profiles.
- **Implementation:** Define an ordered command list mixing `navigate` and `click.bySelectorAndWait` inside one browser lifecycle, attach per-step profiler markers, convert each step's SpeedIndex to `K / SpeedIndex`, and aggregate via geometric mean alongside `min-si`.

```text
// Browsertime session snippet (BBC load + click subnav + warm revisit)
[
  ["measure.start", "bbc-nav-load"],
  ["navigate", "https://www.bbc.com/news/"],
  ["measure.stop", ""],
  ["measure.start", "bbc-nav-subnav"],
  ["click.bySelectorAndWait", "a[href*=\"bbcindepth\"]"],
  ["measure.stop", ""],
  // ... remaining sites ...
  ["measure.start", "google-docs-warm"],
  ["navigate", "https://docs.google.com/document/..."],
  ["measure.stop", ""]
]

// Scoring aggregation across N=12 measurements and C=5 cycles:
// step_score(m) = SCALE_K / median_SpeedIndex(m)
// overall_score = exp( (1/N) * sum_{m=1..N} ln(step_score(m)) )  // geometric mean
// experimental_min_si(m) = min_{c=1..C} SpeedIndex(m, c)         // Chen & Revels (2016)
```

- **Outcome:** Produces one low-variance geometric-mean headline score for CI gating plus 12 granular sub-scores, `min-si` diagnostics, and one profiler trace per site for immediate triage.

### How to Apply Step by Step

1. Select a representative multi-category journey (search, content, commerce, interactive app) and include at least one click-triggered sub-navigation and one end-of-session cache-warm revisit.
2. Implement the session inside your existing CI harness so profiler capture, internal runtime counters, and regression alerting work out of the box without maintaining a parallel stack.
3. Score each measurement using a scale-invariant ratio (e.g., inverse SpeedIndex) and combine sub-scores via geometric mean so slow pages do not drown out fast pages.
4. Start new CI suites in a non-blocking observation tier (like Treeherder tier 3) until run-to-run variance stabilizes before enabling sheriffs or blocking merges.

- **Where to use:** Browser engines, large web applications, Electron/hybrid desktop apps, and mobile WebView shells where real user journeys span multiple routes, caches, and interaction transitions.
- **When NOT to use:** Micro-benchmarking an isolated pure algorithm (sorting, regex, crypto) where cross-step cache and session state would act as unwanted confounders rather than realistic signal.
- **Verification check:** Confirm that every sub-measurement emits an individual time-series plus a per-site profiler artifact, and verify that changing a single slow site's SpeedIndex by 10% moves the overall geometric mean by the exact same percentage as a 10% change on a fast site.

### Trade-Offs

- **Build in existing native harness (Raptor) vs. run external industry benchmark (LoadLine2) in CI?** Running LoadLine2 directly would yield immediate cross-browser apples-to-apples numbers, but building in Raptor prioritized Mozilla's visual metrics, Gecko profiling, PerfStats, and Browsertime/mitmproxy integration—deferring Chrome cross-browser parity to a later milestone (Bug 2044099).
- **Composite geometric-mean score vs. per-site alerts only?** A geometric mean smooths single-site jitter so broad 2–3% shifts stand out cleanly, but it can dilute a localized regression on one site—which is why Mozilla alerts at 2% on both the overall score and every individual measurement.

### Common Mistakes & Anti-Patterns

- Aggregating heterogeneous page timings with an arithmetic mean, allowing the slowest page to dominate the entire benchmark while fast-page regressions go unnoticed.
- Deploying a new CI benchmark directly to blocking tier-1 status before establishing baseline CoV stability across platforms.

### Knowledge Connections

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Shows a concrete 2026 CI fitness-function architecture combining a composite geometric-mean score, granular per-step alerts, and automated per-site profiling.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirms PRAG's emphasis on ruthless automated testing and integrating instrumentation directly into developer pipelines rather than relying on ad-hoc manual runs.

---

## 2. Direct-Mode Replay and Network Latency Modelling: Escaping the Loopback Illusion

- **Original heading:** What nav-bench does (Direct Mode) & More realistic network modelling
- **URL:** https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#direct-mode-and-network-realism

> **Plain idea:** Traditional proxy replay tricks the browser into taking proxy-only code paths and makes TCP/TLS connections artificially free over loopback. By routing real hostnames directly to 127.0.0.1:80/443 ('direct mode') and adding realistic connection/response latency (+100 ms / +50 ms), Mozilla unlocked real TLS/HTTP/2 testing—and paradoxically cut benchmark variance nearly in half.

### Full Theory & Reasoning

All nine recorded sites in `nav-bench` are loaded into a single `mitmproxy` session, avoiding per-site proxy restarts. Crucially, since October 8, 2026, `nav-bench` runs in 'direct' mode—built by Andrew Creskey (`:acreskey`) in `Bug 2073531` to eliminate proxy-mode distortion. Under direct mode, Firefox has no HTTP proxy configured at all; instead, every hostname resolves to `127.0.0.1` and traffic to ports 80 and 443 is routed to `mitmproxy`. Because Firefox believes it is talking directly to each origin by its real hostname, TLS handshakes, certificate/origin handling, and per-origin connection pooling execute the exact same production code paths users hit on the live web.

The article is careful to document the remaining protocol gaps in direct mode: DNS resolution is still faked locally for now, and HTTP/3 (QUIC) is turned off. Even with those constraints, direct mode immediately enabled networking experiments—such as evaluating wasted speculative TLS handshakes and Happy Eyeballs v3—that proxy-configured harnesses completely masked.

However, solving the proxy code-path problem exposed a second subtle distortion of local replay: running over loopback makes opening new connections essentially free (sub-millisecond RTT). That creates two hazards: first, wasteful networking behavior looks artificially cheap in the lab; second, replay-server CPU contention can dominate timings (as Mozilla noted when testing its wasted-TLS-handshake prototype, where part of the 2–2.5% score lift likely stemmed from lower CPU load on the replay server).

To counter the zero-latency loopback distortion, `:acreskey` prototyped a synthetic network latency model (`Bug 2063619`) that injects 100 ms onto every newly established connection and 50 ms onto every HTTP response not served from Firefox's HTTP cache. Across 10 Try jobs, this realism yielded a counterintuitive statistical bonus: overall CoV did not increase—it dropped from 1.2% to 0.8% on Linux and from 1.0% to 0.6% on macOS.

### Principle & Rule

- **Match Production Connection Semantics and Penalize Uncached Network Hops:** Configure replay harnesses so the system under test uses production host/TLS connection paths (no special proxy branch) and pays realistic deterministic latency on every new connection and cache miss. *(Zero-latency proxy replay both blinds benchmarks to real connection/cache regressions and amplifies local CPU scheduling jitter relative to total load time, whereas deterministic network latency raises signal-to-noise.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- All 9 site recordings are loaded into one mitmproxy session; since October 8, nav-bench runs in 'direct' mode built by Andrew Creskey (:acreskey, Bug 2073531) on both desktop and Android.
- In direct mode, Firefox has no proxy configured; every hostname resolves to 127.0.0.1 and ports 80 and 443 are sent to mitmproxy, so Firefox connects by real hostname and runs normal TLS handshakes and per-origin connection code paths.
- Explicit caveats: DNS is still faked for now, and HTTP/3 is turned off.
- Replay over loopback makes connections essentially free; in Bug 2063619, :acreskey prototyped adding 100 ms to every new connection and 50 ms to every response not served from HTTP cache.
- Across 10 Try jobs, this latency model reduced overall CoV from 1.2% to 0.8% on Linux and from 1.0% to 0.6% on macOS.

**What we infer for engineering:**
- Why did adding deterministic latency *lower* CoV? Two mechanisms work together: (1) adding a fixed deterministic component to the denominator (mean load time) shrinks relative variance from fixed local CPU jitter, and (2) spacing out loopback responses reduces bursty CPU contention between the browser and the co-located mitmproxy replay process.
- Because deterministic latency increases mean load time, teams adopting a latency model must verify that relative percentage sensitivity to CPU-only optimizations (like JS/layout improvements) does not become overly diluted—which is why combining headline scores with internal PerfStats counters matters.

*The direct-mode replay + latency-shaping blueprint below is an original engineering illustration synthesizing Mozilla's Bug 2073531 and Bug 2063619 mechanics.*

### Worked Example (Original Created Example): Direct-Mode Loopback Replay with Deterministic Connection & Miss Latency

- **Scenario:** A client networking team benchmarks HTTP/2 multiplexing and cache optimizations locally, but proxy-configured replay bypasses per-origin connection logic and 0.2 ms loopback RTT hides extra TCP/TLS handshakes.
- **Implementation:** Disable explicit proxy settings in the client, resolve recorded hostnames to `127.0.0.1` with ports 80/443 bound to the replay server, and inject deterministic delays (100 ms per new connection, 50 ms per network response so HTTP cache hits pay 0 ms).

```text
# 1. Client launches with NO proxy settings (exercises real origin TLS & pooling)
# 2. Local DNS override maps all recorded origins -> 127.0.0.1 (ports 80/443 -> mitmproxy)

# 3. Deterministic latency addon in replay server (modeled on Bug 2063619):
class DeterministicLatencyModel:
    NEW_CONN_DELAY_S = 0.100     # +100ms per new TCP/TLS connection
    UNCACHED_RESP_DELAY_S = 0.050 # +50ms per response served over network (0ms if client HTTP cache hit)

    async def client_connected(self, client):
        await asyncio.sleep(self.NEW_CONN_DELAY_S)

    async def response(self, flow):
        await asyncio.sleep(self.UNCACHED_RESP_DELAY_S)
```

- **Outcome:** Exercises real per-origin TLS and HTTP/2 multiplexing code paths, rewards HTTP cache hits and connection reuse realistically, and cuts CI run-to-run CoV (e.g., 1.2%→0.8% Linux, 1.0%→0.6% macOS).

### How to Apply Step by Step

1. Audit whether your replay harness forces the client onto a proxy-only code path (e.g., HTTP CONNECT proxy mode) and replace it with host-resolution loopback forwarding on ports 80/443.
2. Document explicitly which protocol layers remain emulated or disabled (such as faked DNS or disabled HTTP/3) so teams never over-extrapolate benchmark results to untested layers.
3. Introduce deterministic connection-setup and per-response network delays (calibrated to separate cache hits from network misses) and measure both CoV change and sensitivity to CPU-bound vs. network-bound regressions.
4. When evaluating networking patches on local replay, check replay-server CPU usage so server-side CPU savings are not misattributed solely to client improvements.

- **Where to use:** Any deterministic CI benchmark replaying recorded network traffic against browsers, mobile apps, API clients, or reverse proxies where TLS, connection pooling, HTTP/2, or caching affect latency.
- **When NOT to use:** Purely CPU-bound rendering or JavaScript micro-benchmarks where added network sleep would dominate wall-clock time and obscure small parser/JIT regressions.
- **Verification check:** Verify via packet capture or client network logs that the client connects to real hostnames on 127.0.0.1:443 with zero proxy CONNECT requests, that warm HTTP cache hits incur 0 ms synthetic response delay, and that CoV improves or stays within target across >=10 CI runs.

### Trade-Offs

- **Deterministic fixed latency (+100 ms conn / +50 ms response) vs. zero-latency loopback replay?** Fixed synthetic latency penalizes wasted connections/cache misses realistically and lowers CoV (1.2%→0.8% Linux, 1.0%→0.6% macOS), but adds wall-clock time to total load and can reduce the relative percentage visibility of purely CPU-bound optimizations.
- **Direct mode with faked DNS & HTTP/3 off vs. full live-network or QUIC emulation?** Direct mode over loopback captures real TLS and HTTP/2 per-origin paths with high repeatability while keeping replay deterministic; omitting live DNS and HTTP/3 leaves QUIC/DNS regressions blind until later harness upgrades.

### Common Mistakes & Anti-Patterns

- Testing networking or connection-pooling optimizations through a configured HTTP proxy that silently changes the client's connection-management state machine.
- Claiming real-world latency wins from a loopback replay benchmark without checking whether reduced replay-server CPU contention caused part of the speedup.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Reinforces Ousterhout's rule that performance measurements must reflect the real critical path; proxy-mode zero-latency replay measures an artificial critical path that hides wasted handshakes.
- **[extends] legacy-code** (sensing-and-separation): Shows how placing the test seam at the network-resolution boundary (DNS->127.0.0.1) preserves production TLS/connection behavior inside the client instead of altering production logic with proxy branches.

---

## 3. Noise Engineering, CoV Stability, and Hunting Down Harness-Induced Regressions

- **Original heading:** What we've learned so far
- **URL:** https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#benchmark-noise-engineering-and-harness-hygiene

> **Plain idea:** Getting nav-bench down to 1–1.5% desktop CoV wasn't magic—it came from measuring noise rigorously against tp6 and eliminating four sneaky harness flaws: noisy site clicks, 40 ms video-frame snapping, a hidden macOS 8-second font loader unmasked when removing idle waits, and Browsertime resetting Glean SQLite telemetry right inside the recorded video window.

### Full Theory & Reasoning

Mozilla evaluates benchmark stability using the Coefficient of Variation (`CoV = standard deviation / mean`, expressed as a percentage—lower means tighter run-to-run consistency). Across all desktop platforms, `nav-bench`'s overall score achieves a CoV of roughly 1% to 1.5%, and around 3% on Android, with individual per-site scores generally noisier than the overall score. Comparing June–November 2026 pushes on the same Linux CI machines, `nav-bench`'s overall score varied by 1.4% CoV whereas the 19 `tp6` sites still running on those machines spanned 1.1% to 5.0% CoV (illustrated by a typical site, `tp6 wikia`, at 2.0% CoV and the noisiest site, `tp6 fandom`, at 5.0% CoV). The author explicitly notes that part of `nav-bench`'s advantage comes from taking a geometric mean across all sites and cycles (and the quietest `tp6` sites match `nav-bench`), yet operationally the difference is decisive: a 3% shift stands out cleanly on `nav-bench` while disappearing inside the normal spread of a noisy `tp6` test.

Achieving that low variance required three deliberate test-design and harness-timing fixes informed by `tp6` history. First, site and interaction curation: because some live sites resist deterministic recording/replay and clicks inside Amazon and Wikipedia proved too noisy, Mozilla dropped those two clicks on desktop to prioritize stable data. Second, video frame timing (`Bug 2085019`): Browsertime had been snapping recorded video frame timestamps to a coarse 40 ms grid on Linux and macOS; keeping exact frame timestamps cut Try CoV by approximately 20% on Linux and 28% on macOS.

Third, runtime budget optimization uncovered a classic hidden startup confounder (`Bug 2084985`). As the site list expanded, Mozilla halved browser cycles from 10 to 5 to keep CI job duration steady and removed a 30-second idle wait per cycle, saving roughly 150 seconds per job. On macOS, however, that 30-second pause had silently masked Firefox's font loader, which launches 8 seconds after startup—causing font-loading work to collide with active measurements once the wait disappeared. Setting `gfx.font_loader.delay` to `0` forced font loading to run immediately and restored clean stability.

Finally, per-site Gecko profiles paid for themselves by catching a severe bug in the benchmark harness itself (`Bug 2090090`). Browsertime resets Glean (Firefox's telemetry subsystem) *inside* the recorded video window before each navigation. When Glean migrated its backing storage to SQLite, that reset became slower and caused Linux SpeedIndex to regress by 3% to 23% on every single site—even though Time to First Byte (TTFB), FCP, and load event times remained completely flat. Because the profiles showed the stall occurring inside Glean's reset rather than page rendering, the team landed a fix upstream in Browsertime and pulled it in-tree (`Bug 2083786`).

### Principle & Rule

- **Keep the Measurement Window Hermetically Free of Harness and Background Work:** Preserve native timing resolution (zero artificial grid snapping), flush or disable delayed startup background jobs deterministically, and never execute harness bookkeeping (like telemetry resets) inside the recorded timing window. *(Any quantization error, asynchronous startup timer, or harness housekeeping inside the timing window silently inflates CoV or fabricates massive false regressions that waste engineering triage hours.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- CoV = standard deviation / mean as a percent; desktop nav-bench overall CoV is ~1% to 1.5%, Android ~3%, per-site scores generally noisier than overall.
- On Linux (June–November 2026), nav-bench overall varied by 1.4% CoV vs. 19 tp6 sites on the same machines ranging 1.1%–5.0% (chart labels: `tp6 wikia` typical at 2.0% CoV, `tp6 fandom` noisiest at 5.0% CoV); a 3% change stands out on nav-bench but sits inside normal spread of a noisy tp6 test.
- Dropped Amazon and Wikipedia clicks on desktop because they were too noisy.
- Browsertime snapped video frames to a 40 ms grid on Linux and macOS; keeping exact timestamps cut CoV on Try by ~20% on Linux and ~28% on macOS (Bug 2085019).
- Reduced browser cycles from 10 to 5 as site list grew; removing a 30-second idle wait per cycle saved ~150 seconds per job (Bug 2084985), exposing macOS font loader starting 8 seconds after startup; fixed by setting `gfx.font_loader.delay` to `0`.
- Per-site Gecko profiles caught Browsertime resetting Glean telemetry inside the recorded video window; when Glean moved storage to SQLite, Linux SpeedIndex regressed 3%–23% across every site while TTFB, FCP, and load event stayed flat (Bug 2090090; fixed upstream in Browsertime and in-tree in Bug 2083786).

**What we infer for engineering:**
- A diagnostic signature of harness-window contamination is divergence between visual metrics (SpeedIndex) and navigation-timing milestones (TTFB, FCP, load event): whenever visual scores regress uniformly across every unrelated site while DOM/network timings stay flat, inspect what runs between `measure.start` and actual navigation dispatch.
- Arbitrary long sleeps (`sleep 30`) in legacy test harnesses often act as accidental load-bearing masks for undocumented background timers; removing them requires profiling the startup timeline on every OS to replace blind sleeps with explicit readiness flags or zero-delay prefs.

*The benchmark noise-triage diagnostic checklist below is an original engineering runbook distilled from Mozilla's four concrete denoising fixes.*

### Worked Example (Original Created Example): Harness Hygiene Audit: Separating Real Regressions from Measurement Contamination

- **Scenario:** Your CI visual pageload benchmark suddenly regresses 8–15% across every test site on Linux after an unrelated telemetry PR, while server-side timing and FCP remain unchanged.
- **Implementation:** Cross-check visual metrics against TTFB/FCP/load, inspect a per-site profiler trace spanning `measure.start` through navigation start, move harness resets outside `measure.start`, disable frame-timestamp snapping, and zero out deferred startup timers.

```text
HARNESS HYGIENE INVARIANTS (BEFORE EVERY TIMED STEP):
1. Pre-window housekeeping  : reset_telemetry(); clear_temp_state();  // MUST finish BEFORE measure.start
2. Startup determinism      : pref('gfx.font_loader.delay', 0); await startup_idle_signal();
3. Raw timestamp fidelity   : video_capture(snap_grid_ms=None);     // Avoid 40ms quantization
4. Triangulation rule       :
   IF visual_metric regresses across ALL sites AND (TTFB, FCP, load_event) == FLAT:
      -> Inspect [measure.start .. navigationStart] in per-site profile for harness-injected stalls!
5. CoV gate                 : Track CoV = stdev / mean over rolling pushes; drop or isolate steps > target CoV.
```

- **Outcome:** Eliminates phantom regressions from harness bookkeeping, prevents macOS/OS-specific background timer collisions, and shrinks CoV by 20–28% from exact frame timestamps alone.

### How to Apply Step by Step

1. Compute and dashboard run-to-run CoV (`stdev / mean`) with known level shifts removed over multi-week push windows so you know the smallest real regression your benchmark can reliably distinguish.
2. Audit video/sampling pipelines for hidden timestamp quantization (like 40 ms frame snapping) and preserve raw capture timestamps.
3. When trimming idle waits to save CI compute, profile the startup timeline across every OS to catch delayed background initializers (like font loaders or updater checks) and trigger or disable them deterministically.
4. Enforce a strict boundary invariant: every harness setup/reset step (telemetry clear, storage cleanup, marker injection) executes strictly before `measure.start`, verified directly in profiler traces.

- **Where to use:** Any automated CI benchmark using screen recording, visual metrics, headless browsers, or synthetic load drivers where sub-5% regressions must be caught reliably without alert fatigue.
- **When NOT to use:** Coarse smoke tests checking only for 2×–5× catastrophic regressions, where engineering CoV down from 3% to 1% yields little incremental value.
- **Verification check:** Inspect a captured profiler trace from CI and verify zero harness-owned work occurs between `measure.start` and `navigationStart`, zero deferred background loaders fire mid-session on any OS, and overall CoV sits below your alerting threshold (e.g., <=1.5% for a 2% alert threshold).

### Trade-Offs

- **Drop noisy interactions (Amazon/Wikipedia clicks) vs. keep full realism despite higher CoV?** Dropping noisy clicks slightly narrows interaction coverage today, but a benchmark too noisy to alert on 2–3% shifts provides zero actionable feedback; stable signal first enables expanding coverage carefully later.
- **5 browser cycles vs. 10 cycles per CI job?** Halving cycles from 10 to 5 kept CI wall-clock time flat as the site list expanded, trading away some per-site sample count in exchange for broader site diversity and faster developer feedback.

### Common Mistakes & Anti-Patterns

- Relying on arbitrary multi-second idle sleeps (`sleep 30`) instead of explicit startup readiness hooks, leaving time bombs that detonate whenever someone optimizes CI duration.
- Investigating a sudden uniform visual regression across all benchmark sites as a rendering bug before comparing against TTFB/FCP and inspecting the harness's pre-navigation profiler window.

### Knowledge Connections

- **[updates] legacy-code** (working-with-feedback): Extends Feathers' feedback principles to CI performance testing: fast feedback (removing 150 s of idle wait) must be paired with deterministic startup isolation so noise never invalidates the signal.
- **[confirms] ai-engineering** (evaluation-methodology): Confirms that evaluation harnesses themselves introduce systematic bias and variance (frame snapping, in-window resets) that must be audited alongside the system under test.

---

## 4. What nav-bench Uncovered: PGO, Wasted TLS Handshakes, Happy Eyeballs v3, GPU PerfStats, and Accessibility

- **Original heading:** What it has found so far
- **URL:** https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#real-regressions-networking-and-subsystem-visibility

> **Plain idea:** Within months of landing in CI, nav-bench proved its worth across five distinct engineering layers: validating Linux PGO (+4–5%), exposing 244 abandoned TLS handshakes and verifying Happy Eyeballs v3 (+5–6% on key sites), catching a 2–8% GPU compositing win via PerfStats even when overall SpeedIndex stayed flat, and spotting a 490 ms Android accessibility hotspot.

### Full Theory & Reasoning

The true validation of a new benchmark is whether it catches meaningful engineering changes and helps teams explain them. First, on compiler optimization (`Bug 2052301`), `nav-bench` cleanly detected an expected ~4–5% improvement from a Profile-Guided Optimization (PGO) change on Linux Nightly-as-Release—providing strong empirical justification for running `nav-bench` continuously on Nightly-as-Release builds rather than Nightly alone.

Second and third, direct mode unlocked high-impact networking discoveries. In `Bug 2081804`, `:acreskey` observed that when Firefox has multiple queued requests for an unconnected host, it speculatively opens up to 6 TLS connections; if the first negotiates HTTP/2, the remaining five are dropped mid-handshake. Prototyping a change that holds back extra connections until the first negotiates its protocol eliminated roughly 244 abandoned handshakes across 3 cycles on Try and improved the overall `nav-bench` score by ~2–2.5% (with the candid caveat that part of the win probably reflected lower CPU work on the replay server, and non-replay gains remained to be confirmed). Soon after, when the Necko networking team enabled Happy Eyeballs v3 (`HEv3`) by default on desktop (`Bug 2091405`, shipped in Firefox 163), `nav-bench` alerted on 5–6% improvements on BBC, Amazon, and Facebook on Linux and BBC on macOS. Crucially, the root cause became clear only because Andrew Creskey inspected the per-site Gecko profiles: under HEv3, queued requests wait for the first connection to complete TLS and negotiate HTTP/2, then all multiplex into that single session so render-blocking CSS and JS arrive sooner.

Fourth, `Bug 2091474` illustrated why a headline visual score alone is never sufficient. When Windows PGO profile generation moved to GPU-equipped workers so training exercised hardware rendering paths instead of software WebRender, the overall `nav-bench` SpeedIndex score stayed flat. Yet the `PerfStats` counters automatically collected by `nav-bench` revealed compositing time dropping 2–8% on 11 of the 12 subtests (covering 8 of the 9 websites)—proving real efficiency gains in where CPU/GPU time is spent even when the visible paint deadline did not shift.

Fifth, because `nav-bench` runs as a clean scripted Raptor session, it proved straightforward to extend beyond default browsing into accessibility performance testing (`Bug 2093693`). In November, `:acreskey` added desktop and Android variants that launch Firefox with the accessibility service active from browser startup and all of its cache domains enabled. Profiles from the Android accessibility variant immediately surfaced concrete hotspots—such as roughly 490 ms spent in `LocalAccessible::BundleFieldsForCache`—turning Mozilla's Manifesto commitment to an open, accessible web into continuous, profiled CI accountability.

### Principle & Rule

- **Instrument Both User-Perceived Outcomes and Internal Subsystem Cost:** Collect per-target execution profiles and internal subsystem timing counters alongside every top-level benchmark score, and clone the same realistic session into accessibility/feature variants so non-default user populations receive equal performance protection. *(Top-level latency can remain flat when a non-critical-path subsystem speeds up by 8% (saving CPU/battery/headroom), while a 6% headline jump remains unexplainable without profiles tying it to specific protocol or critical-path resources.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Linux Nightly-as-Release PGO (Bug 2052301): nav-bench detected an expected ~4–5% improvement, supporting regular Nightly-as-Release execution.
- Wasted TLS handshakes (Bug 2081804): Firefox opens up to 6 TLS connections for queued requests to a new host and drops extras mid-handshake if the first negotiates HTTP/2; `:acreskey`'s prototype held extra connections back, removing ~244 abandoned handshakes over 3 cycles and improving overall score ~2–2.5% (caveat: part may come from less replay-server CPU; real-network gains TBD).
- Happy Eyeballs v3 (Bug 2091405, shipped in Firefox 163): Necko enabled HEv3 on desktop; nav-bench alerted on 5–6% improvements on BBC, Amazon, and Facebook (Linux) and BBC (macOS). Gecko profiles inspected by Andrew Creskey explained why: queued requests wait for first connection TLS + HTTP/2 negotiation, then multiplex into one session so render-blocking CSS and JS arrive sooner.
- Windows PGO on GPU workers (Bug 2091474): hardware rendering paths vs. software WebRender left overall SpeedIndex flat, but nav-bench PerfStats showed compositing time down 2–8% on 11 of 12 subtests (8 of 9 websites).
- Accessibility variants (Bug 2093693): added in November by `:acreskey` on desktop and Android with accessibility service started at browser startup and all cache domains enabled; Android profiles surfaced ~490 ms in `LocalAccessible::BundleFieldsForCache`.

**What we infer for engineering:**
- The GPU PGO finding (`Bug 2091474`) demonstrates an important systems-performance truth: off-critical-path optimizations (like faster GPU compositing) reduce frame-budget pressure, thermal throttling, and battery drain without necessarily moving a single-page SpeedIndex milestone—so discarding patches solely because a headline latency metric stayed flat throws away real efficiency gains.
- Running Nightly-as-Release alongside Nightly prevents PGO, compiler-flag, and release-branch regressions from sitting invisible until beta cutover.

*The two-layer CI telemetry & variant matrix below is an original synthesis modeling how teams replicate Mozilla's headline + PerfStats + profiler + accessibility-variant workflow.*

### Worked Example (Original Created Example): Two-Layer Benchmark Signal Matrix (Headline Visual Score + Subsystem Counters + Variant Profiles)

- **Scenario:** A platform team ships both networking changes (connection pooling) and rendering/accessibility updates, and needs CI to catch both user-visible paint shifts and off-critical-path CPU/compositing/a11y regressions.
- **Implementation:** Pair every benchmark job with (1) headline geometric-mean score alerts, (2) subsystem CPU/GPU timing counters (styling, reflow, GC, compositing), (3) automated per-site profiler snapshots, and (4) an opt-in CI variant running the exact same session with accessibility features enabled from startup.

```text
CI BENCHMARK TRIAGE MATRIX:
+-----------------------+--------------------+------------------------+--------------------------------+
| Signal Observed       | Headline Score     | Internal Counters      | Required Action                |
+-----------------------+--------------------+------------------------+--------------------------------+
| Network/Protocol Win  | +5-6% (e.g. HEv3)  | Lower TLS/connect CPU  | Open per-site profile -> verify|
|                       |                    |                        | critical CSS/JS arrived sooner |
| Off-Critical-Path Win | Flat (~0%)         | Compositing -2 to -8%  | Keep optimization; record CPU/ |
| (e.g. GPU PGO)        |                    | across 11/12 subtests  | GPU headroom gain explicitly   |
| Accessibility Variant | Higher latency     | Hot function ~490 ms   | File targeted hotspot bug on   |
| (a11y cache enabled)  | on a11y variant    | in BundleFieldsForCache| exact profiled C++/JS symbol   |
+-----------------------+--------------------+------------------------+--------------------------------+
```

- **Outcome:** Prevents discarding real subsystem efficiency wins, accelerates root-cause confirmation of protocol changes, and keeps accessibility performance continuously measured on real workloads.

### How to Apply Step by Step

1. Run your primary performance benchmark on release-configured builds (like Nightly-as-Release) in addition to development builds so PGO and compiler-flag shifts are caught early.
2. Export internal engine or framework subsystem counters (layout, compositing, GC, serialization, DB time) alongside every top-level user-latency metric.
3. Automate per-target profiler artifact generation on CI so diagnosing a 5% alert takes opening a trace rather than rebuilding and reproducing locally.
4. Clone your flagship session benchmark into targeted capability variants (such as accessibility services enabled at startup) to expose hidden hot paths for assistive-technology users.

- **Where to use:** Complex multi-subsystem products (browsers, game engines, mobile apps, distributed services) where networking, compiler flags, rendering, and accessibility all interact on the same user journeys.
- **When NOT to use:** Tiny single-purpose services where turning on continuous profiler artifacts and multiple build/feature variants costs more CI compute than the service's complexity justifies.
- **Verification check:** Verify that a recent performance alert links directly to a downloadable per-site profile and subsystem counter breakdown, and confirm that at least one accessibility or non-default configuration variant runs on the same workload.

### Trade-Offs

- **Run extra build/feature variants (Nightly-as-Release, accessibility) vs. minimize CI machine footprint?** Each variant multiplies CI worker demand, but Mozilla's findings (4–5% PGO detection on Nightly-as-Release and a 490 ms Android accessibility hotspot) show that untested configurations silently drift unless continuously measured.
- **Alert on internal subsystem counters vs. track them as diagnostic context only?** Alerting on every internal counter recreates alert fatigue (like tp6's 8 metrics × 32 sites), whereas tracking PerfStats alongside headline alerts lets engineers verify subsystem gains like the 2–8% GPU compositing speedup without drowning sheriffs.

### Common Mistakes & Anti-Patterns

- Rejecting or reverting a subsystem optimization solely because the top-level visual score did not move, without checking internal CPU/compositing/memory counters.
- Treating accessibility performance as a one-off manual audit rather than running an automated CI variant of your primary user-journey benchmark.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Confirms Ousterhout's measure-and-profile ethos: Gecko profiles turned an opaque 5–6% HEv3 alert and a 490 ms accessibility slowdown into exact, fixable mechanisms.
- **[extends] fundamentos-arq** (identifying-architecture-characteristics): Demonstrates treating accessibility performance as a first-class measurable architecture characteristic alongside default-user latency.

---

## 5. Closing the Lab-to-Field Gap: Telemetry Correlation, Synthetic Complements, and CI Ergonomics

- **Original heading:** What's next
- **URL:** https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#benchmark-evolution-and-field-correlation

> **Plain idea:** A clean 1.4% CoV lab score is only half the battle: Mozilla explicitly flags that unlike Chrome's LoadLine (-0.8 correlation with field latency), nav-bench has not yet been validated against real Firefox field telemetry—and maps out complementary synthetic suites, hot loads, Chrome parity, Android tier-2 promotion, and developer self-service via `mach try perf`.

### Full Theory & Reasoning

The most epistemically important caveat in the entire post sits in the roadmap: Mozilla has not yet measured whether improvements in `nav-bench` scores actually line up with faster page loads in real Firefox field telemetry. By contrast, Chrome has reported a strong correlation of `-0.8` between `LoadLine` scores and real-world page load latency in the field (negative because higher LoadLine score corresponds to lower latency). Highlighting this gap openly prevents teams from overfitting optimizations to a recorded 9-site lab fixture before verifying field validity.

To broaden diagnostic coverage without polluting `nav-bench`'s stability, Mozilla plans a portfolio of complementary workload expansions: finalizing the realistic network latency model (`Bug 2063619`), adding a 'hot' load mode (`Bug 2074525`) alongside cold and HTTP-cache warm loads, building a separate complementary benchmark composed of synthetic sites and distilled scenarios (`Bug 2084388`) to isolate targeted engine primitives that real-site recordings blur, and adding Chrome support (`Bug 2044099`) for cross-browser competitive comparisons.

On CI operations and developer workflow, three items balance cost, stability, and accessibility to engineers: expanding the Android site set beyond its initial four sites and promoting it from hidden tier 3 to visible tier 2 (`Bug 2084618`); adding a `mach try perf` entry (`Bug 2070994`) so engineers can trigger `nav-bench` comparisons on candidate patches effortlessly; and exploring more measurements per browser launch (`Bug 2081350`). Notably, early Try experiments with `Bug 2081350` reveal a classic benchmark trade-off: packing more measurements per launch preserves the overall geometric-mean CoV and saves a few minutes per CI job, but makes some individual site scores noisier.

### Principle & Rule

- **Triangulate Real-Site Lab Benchmarks with Synthetic Suites and Field Telemetry:** Treat a recorded real-site lab benchmark as one leg of a three-legged stool: pair it with distilled synthetic scenarios for narrow isolation, make it one-command runnable by developers on pre-merge patches, and validate its score correlation against real-user field telemetry. *(Without field correlation, teams risk optimizing replay artifacts; without synthetic complements, subtle engine regressions hide in complex real-page noise; without one-command Try tooling, regressions are caught after merge instead of before.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Planned next steps: realistic network modelling (Bug 2063619), expanding Android test set and promoting to tier 2 (Bug 2084618), more measurements per browser launch (Bug 2081350), a 'hot' load (Bug 2074525), a separate complementary test of synthetic sites and distilled scenarios (Bug 2084388), Chrome support for cross-browser comparison (Bug 2044099), and a `mach try perf` entry (Bug 2070994).
- Bug 2081350 caveat: early Try runs with more measurements per browser launch keep overall CoV steady and save a few minutes per job, but some individual sites get noisier.
- Field telemetry correlation caveat: Chrome reports a correlation of -0.8 between LoadLine scores and real-world page load latency in the field; Mozilla has not measured this correlation for nav-bench yet.

**What we infer for engineering:**
- Measuring lab-to-field correlation requires matching historical release/beta shifts in `nav-bench` (like HEv3 in Firefox 163 or PGO changes) against stratified Real User Monitoring (RUM) telemetry percentiles (p50/p75/p95 pageload) while controlling for external web changes and user device mix.
- Keeping synthetic/distilled micro-scenarios in a *separate* suite (`Bug 2084388`) rather than cramming them into `nav-bench` protects the composite real-site score from synthetic weighting bias.

*The lab-to-field correlation validation protocol below is an original blueprint illustrating how to empirically verify whether a CI benchmark predicts real-user latency.*

### Worked Example (Original Created Example): Lab-to-Field Benchmark Calibration Protocol (Closing the -0.8 Correlation Gap)

- **Scenario:** Your new CI session benchmark has achieved 1.4% CoV across six months of commits, and leadership asks whether optimizing it actually makes production users faster.
- **Implementation:** Collect a longitudinal series of releases/experiments that moved the lab score (e.g., PGO, HEv3, cache changes), pair each with stratified field RUM latency deltas on matching OS/channel cohorts, compute Spearman/Pearson correlation (targeting |r| >= 0.7–0.8), and audit any outlier release where lab moved but field stayed flat.

```text
LAB-TO-FIELD VALIDATION PIPELINE:
1. Gather >=10 release/experiment pairs (delta_lab_score, delta_field_pageload_p50_p75)
   matched by OS (Linux/macOS/Windows/Android) and controlled via A/B or adjacent-release windows.
2. Compute correlation r(delta_lab_score, delta_field_latency):
   - Reference benchmark: Chrome LoadLine reports r = -0.8 (higher score -> lower field latency).
3. Diagnose mismatches:
   - Lab improves, Field flat -> suspect replay artifact (e.g., loopback CPU, missing HTTP/3/DNS).
   - Field regresses, Lab flat -> add missing scenario (hot load, synthetic workload, or mobile tier).
```

- **Outcome:** Turns a stable lab metric into an empirically validated proxy for user experience and pinpoints exact realism gaps (such as HTTP/3 or mobile workloads) to prioritize next.

### How to Apply Step by Step

1. Publish an explicit 'known blind spots' list alongside every new benchmark (e.g., unmeasured field correlation, disabled HTTP/3, limited mobile site count) so stakeholders interpret scores accurately.
2. Keep synthetic/distilled micro-benchmarks in a separate complementary suite rather than mixing them into real-workload composite scores.
3. Provide a one-command pre-merge runner (like `mach try perf`) so engineers validate performance impact on patches before landing instead of waiting for post-merge regression alerts.
4. Validate CI speedups (such as packing more measurements per launch) against *both* overall CoV and individual per-site CoV so hidden per-site noise degradation does not slip through.

- **Where to use:** Engineering organizations maturing a CI performance benchmark from initial prototype (tier 3) into a release-gating decision signal across desktop and mobile.
- **When NOT to use:** Internal tooling with no field telemetry pipeline or no external user population, where lab measurements directly represent the entire target workload.
- **Verification check:** Confirm that developers can run the benchmark on a branch with a single CLI command, that per-site and overall CoV are both checked before changing cycle/launch packing, and that field-correlation validation is tracked as a concrete milestone.

### Trade-Offs

- **More measurements per browser launch (Bug 2081350) vs. fresh browser launches per cycle?** Packing more measurements into one launch saves several minutes per CI job while keeping overall CoV steady, at the cost of higher variance on some individual sites due to accumulated session/memory state.
- **Real recorded sites vs. synthetic distilled scenarios (Bug 2084388)?** Real recorded sites capture messy real-world DOM/CSS/JS/network interactions but resist easy recording and hide narrow engine bottlenecks; synthetic distilled tests isolate mechanisms cleanly but risk diverging from real web usage—which is why Mozilla keeps them as separate complementary suites.

### Common Mistakes & Anti-Patterns

- Declaring a lab benchmark 'proven for users' solely because its CI CoV is low, without measuring correlation against field RUM telemetry.
- Optimizing CI job duration by reusing browser launches across iterations while checking only the aggregate CoV and ignoring per-site variance blowups.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluation-methodology): Echoes offline-vs-online evaluation discipline: offline lab suites must be empirically calibrated against production user outcomes (like Chrome's -0.8 LoadLine correlation) rather than trusted blindly.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Models explicit multi-criteria trade-off analysis in benchmark engineering (CI runtime vs. per-site noise, real recorded sites vs. synthetic distilled suites).

---

## Diagrams & Visual Models

### Figure 1 (Inspected Chart — noise_timeseries_linux_blog.png) — Linux Push-to-Push Spread: nav-bench Overall (1.4% CoV) vs. tp6 wikia (2.0%) and tp6 fandom (5.0%)

- **What it shows:** Three stacked time-series plots across Linux autoland pushes from late June to mid-November 2026 (y-axis -10% to +10% from each test's usual baseline after removing known level shifts): top panel in blue shows `nav-bench overall score: spread 1.4% (CoV)` tightly hugging 0% inside a narrow ±1 SD band; middle panel shows `tp6 wikia: spread 2.0% (CoV)` ('a typical tp6 site') with wider ±2% band and an early-October ~-6% dip; bottom panel shows `tp6 fandom: spread 5.0% (CoV)` ('the noisiest tp6 site') swinging wildly across ±5% with frequent off-scale triangles (>±10%) and a mid-September +10% plateau.
- **How to read:** Each dot is one autoland push; the solid line is a 10-push rolling median; the shaded band spans ±1 standard deviation; triangles at ±10% mark off-scale outliers. Note the inverted sign convention: `nav-bench` is a score (up = faster), whereas `tp6` plots cold SpeedIndex (up = slower).
- **Key insight:** A real 3% performance shift pops unambiguously outside nav-bench's 1.4% ±1 SD band, whereas the exact same 3% shift is completely swallowed inside tp6 fandom's 5.0% CoV noise floor.

```text
Linux Autoland Push-to-Push Spread (Jun–Nov 2026 | % from usual value, level shifts removed)

[1] nav-bench overall score: spread 1.4% (CoV)                 [score: UP = faster]
 +10% |                                         ^                                  |
  +5% |                                                                            |
   0% |====~====~===~~====~====~===~===~====~====~====~====~===~====~===~===~======| (+/-1.4% band)
  -5% |                                        .                                   |
 -10% |                                                                            |

[2] tp6 wikia: spread 2.0% (CoV)  (a typical tp6 site)         [SpeedIndex: UP = slower]
 +10% | ^                                                                          |
  +5% |                                          .                                 |
   0% |~~--~~--~~---~~~---~~--~~~--~~---~~---~~--+--~~--~~---+---~~--~~--~~---~~---| (+/-2.0% band)
  -5% |                                                     \_/ (~-6% Oct dip)     |
 -10% |                                                                            |

[3] tp6 fandom: spread 5.0% (CoV) (the noisiest tp6 site)      [SpeedIndex: UP = slower]
 +10% | ^^      ^        ^        ^      ^ ^^ ^^^  [^^^^^]  ^    ^  ^^    ^   ^^  |
  +5% |  /\  .  . .   . /\   .  . /\  /\  .  .     |     |  .  /\   .  .   /\  .  |
   0% |-/--\---\-----/--/--\---/-\--\--\---/\-----/       \---/--\---/\---/--\---/ | (+/-5.0% band)
  -5% |  .  \__/  \_/ . .   \_/  .  .   \_/  \___/ .  .  .  \/ .  \_/  \_/  .  \_/ |
 -10% |               v            v v                     v             v   v    |
      +----------+------------+------------+------------+------------+-------------+
               Jul 1        Aug 1        Sep 1        Oct 1        Nov 1
  Legend: --- 10-push rolling median | (+/-X% band) = +/-1 SD | ^ / v = off-scale (>+/-10%)
```

### Figure 2 (Architecture Schematic — Original Synthesis) — End-to-End nav-bench Execution, Direct-Mode Replay, and Diagnostic Signal Architecture

- **What it shows:** How one Raptor/Browsertime job runs 5 fresh browser cycles over 9 real recorded sites (12 measurements including 2 click sub-navigations and 1 warm HTTP-cache revisit) via direct-mode loopback mitmproxy (no proxy configured, optional +100 ms/+50 ms latency model), capturing exact-timestamp SpeedIndex alongside PerfStats and per-site Gecko profiles.
- **How to read:** Follow top to bottom: startup hygiene (`gfx.font_loader.delay=0`, Glean reset strictly outside video window) → sequential 12-measurement session sharing browser/connection state → direct-mode loopback TLS/HTTP/2 replay (+ optional latency model) → dual telemetry outputs (headline geometric-mean score + PerfStats + per-site Gecko profiles) → Perfherder 2% alerting.
- **Key insight:** Separating harness housekeeping from the timed window while uniting direct-mode networking, geometric-mean visual scoring, PerfStats, and per-site profiling creates a single low-noise loop from CI alert straight to C++/protocol root cause.

```text
+----------------------------------------------------------------------------+
|  RAPTOR / BROWSERTIME JOB (5 Fresh Browser Cycles | Nightly & N-as-Release)|
|  Hygiene: gfx.font_loader.delay=0 | Glean reset OUTSIDE video window       |
|  Optional Variant: Accessibility service at startup + all cache domains    |
+-------------------------------------+--------------------------------------+
                                      |
                                      v
+----------------------------------------------------------------------------+
|  SINGLE BROWSER SESSION (12 Measurements Sharing Cache & Connection State) |
|  1.google -> 2.facebook -> 3.yahoo -> 4.amazon -> 5.bbc (+6.click subnav)  |
|  -> 7.duckduckgo (+8.click) -> 9.reddit -> 10.gdocs -> 11.wiki -> 12.gdocs |
|                                                              (WARM cache)  |
+------------------+---------------------------------------+-----------------+
                   | Direct Mode (No proxy; DNS->127.0.0.1)| Exact-timestamp
                   | Ports 80/443 -> real TLS & HTTP/2     | video frames
                   | (DNS faked, HTTP/3 off)               | (no 40ms snap)
                   v                                       v
+------------------------------------+   +-----------------------------------+
| SINGLE MITMPROXY SESSION (9 sites) |   | DUAL DIAGNOSTIC OUTPUTS           |
| + Prototype Latency (Bug 2063619): |   | 1) Inverse SpeedIndex -> GeoMean  |
|   +100ms / new connection          |   |    + experimental min-si          |
|   +50ms  / uncached HTTP response  |   | 2) PerfStats (style/reflow/GC/    |
|   (cuts CoV: 1.2->0.8% Linux,      |   |    compositing) + 1 Gecko Profile |
|              1.0->0.6% macOS)      |   |    per site (Bug 2045822)         |
+------------------------------------+   +-----------------+-----------------+
                                                           |
                                                           v
                                         +-----------------------------------+
                                         | PERFHERDER (2% Desktop Alerts on  |
                                         | overall + every sub-measurement)  |
                                         +-----------------------------------+
```

## Legacy tp6 vs. nav-bench Direct Mode vs. nav-bench with Latency Model

| Dimension | Legacy tp6 (Isolated Replay) | nav-bench Direct Mode (Production CI) | nav-bench + Latency Model (Bug 2063619) |
| --- | --- | --- | --- |
| Session & State Realism | 32 desktop / 27 mobile sites; each site runs in its own isolated Raptor task and suite | 9 desktop sites (12 measurements incl. 2 click sub-navs + warm google-docs) in 1 shared session; 4 sites on Android | Same stateful 9-site session, now explicitly rewarding HTTP cache hits over network fetches |
| Network & TLS Code Paths | Traditional proxy replay per site; proxy branches mask per-origin TLS connection logic | No proxy configured; hostnames -> 127.0.0.1:80/443 to single mitmproxy; real TLS/HTTP/2 (DNS faked, HTTP/3 off) | Direct mode + deterministic +100 ms per new connection & +50 ms per non-cached HTTP response |
| Linux Noise (CoV) & Alerting | 1.1%–5.0% CoV across 19 sites (wikia 2.0%, fandom 5.0%); 8 metrics/site alerting at 2% | 1.4% overall Linux CoV (1–1.5% desktop, ~3% Android); 2% desktop alerts on overall + each measurement | Overall CoV cut further across 10 Try jobs: 1.2%→0.8% Linux and 1.0%→0.6% macOS |
| Diagnostic Visibility | FCP, LCP, SpeedIndex per site; fragmented across dozens of Perfherder suites | Inverse SpeedIndex geometric mean + experimental min-si + PerfStats (styling/reflow/GC/compositing) + 1 Gecko profile/site + a11y variants | Same rich profiling/PerfStats visibility while reducing loopback replay-server CPU distortion |
| Key Known Caveats | 3% changes hidden inside noisy single-site spreads; no cross-site browser/connection state | Zero-latency loopback makes connections artificially free; field telemetry correlation not yet measured | Prototype stage (Bug 2063619); DNS still faked, HTTP/3 off, and field correlation still to be measured |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-12-07): Demonstrates in late 2026 how to govern pageload performance via a low-noise composite fitness function (nav-bench geometric mean, 1–1.5% desktop CoV, 2% Perfherder alerts) backed by internal subsystem counters (PerfStats) and automated per-site profiles—proving that top-level fitness metrics alone miss off-critical-path wins like the 2–8% GPU compositing reduction.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-12-07): Confirms Ousterhout's measure-before-and-after discipline with browser CI evidence: eliminating measurement distortion (40 ms video snapping, in-window Glean SQLite reset) and inspecting per-site Gecko profiles exposed exact mechanisms (244 wasted TLS handshakes, HEv3 HTTP/2 multiplexing, 490 ms in `LocalAccessible::BundleFieldsForCache`) invisible to intuition.
- **[UPDATES] legacy-code#working-with-feedback** (2026-12-07): Extends Feathers' feedback-loop design to automated performance CI: cutting cycle count (10→5), removing 30 s idle waits (~150 s saved/job) while fixing hidden startup timers (`gfx.font_loader.delay=0`), and modelling network latency simultaneously tighten signal-to-noise (CoV down to 0.6–0.8%) and keep feedback actionable.
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-12-07): Confirms core evaluation-methodology principles in systems benchmarking: harness bugs can fabricate 3–23% false regressions while lower-level timings stay flat, composite geometric means stabilize alerting, and even a 1.4% CoV lab score remains an unproven proxy until empirically correlated with real-world field telemetry (e.g., Chrome's -0.8 LoadLine correlation).
