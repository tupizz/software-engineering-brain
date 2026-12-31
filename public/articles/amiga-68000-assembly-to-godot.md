# ART-03 · Porting my 1993 Amiga game to Godot, with an LLM reading the 68000 assembly

> How Claude Code rebuilt a 34k-LOC C++ port in one evening and decoded 72,758 lines of undocumented 68000 assembly via byte-identical vasm oracles, pixel diffs, and CLI telemetry—plus the subtle semantic bugs and tacit hardware quirks only a human caught.

- **Author / Organization:** Rabah Shihab · Rabah Shihab
- **Published:** 2026-09-01
- **Track:** AI-Native Software Engineering
- **Original Source:** https://www.babyloniantwins.com/blog/porting-a-1993-amiga-game-to-godot/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot
- **Verification Proof:** 10/10 independent Q&A · Ledger 21/24 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Porting decades-old, undocumented, bare-metal legacy software (34,000 lines of 2010 C++ and 72,758 lines of 1993 Motorola 68000 assembly) into a modern engine without losing hand-tuned game feel, breaking hidden memory/map invariants, or drowning in manual hex-editing and multi-store release drudgery.
- **Target audience:** Staff engineers modernizing legacy systems, game engine and emulation engineers, AI-assisted migration leads, and builders designing verification oracles and human-in-the-loop release pipelines for coding agents.
- **Central argument:** Modern frontier coding agents with terminal access can reverse-engineer obscure, poorly represented codebases (like bare-metal 1993 Amiga 68000 assembly) by working backwards from reader code and building layered ground-truth oracles—byte-identical binary rebuilds, zero-diff pixel comparisons, and headless CLI telemetry. Yet speed outpaces human review, making explicit human boundaries indispensable for byte-equivalent ambiguities, hidden architectural invariants, unrecorded hardware/platform quirks, subjective feel, and irreversible publishing actions.
- **Progression:** The field report progresses from the 1993 Baghdad Amiga 500 bare-metal origins and a three-step July 4th experiment, to building headless CLI test instrumentation and porting 34k lines of C++ in one evening while preserving clocks and fudge constants; then to reconstructing a byte-identical 68000 vasm build before decoding all binary formats and embedding the retro game inside the modern one; and finally to an unsparing audit of subtle semantic bugs, tacit tvOS input history, multi-store release automation, 15-year review mining, and epistemic honesty about unverified AI claims.

### How to Explain to Humans

Think of this as digital archaeology with a tireless lab partner. Before translating 72,758 lines of 1993 assembly into Godot, the AI first proved it could rebuild the original 1993 floppy binaries byte-for-byte and re-render every level with zero differing pixels—turning every guess into a checkable fact. It moved so fast it rebuilt a months-long C++ engine in one evening, yet it still needed the original 1993 author to catch an invisible guard hitting through 13 tiles of rock, explain a decade-old Apple TV input quirk nobody wrote down, and click the final Publish button.

### How LLMs Should Operationalize This

Apply this field report whenever migrating undocumented legacy software with coding agents: (1) establish a byte-identical or bit-exact build/execution oracle of the legacy artifact before translating anything; (2) instrument the target app with deterministic headless CLI flags (`--level`, `--pose`, `--drive`, `--probe`, `--screenshot`) to convert subjective behavior into telemetry; (3) preserve original simulation clocks, unit systems, and hand-tuned fudge constants instead of prematurely 'cleaning' them onto idiomatic framework primitives; (4) verify extracted formats against pixel/output diffs and escalate byte-equivalent ambiguities to humans; (5) audit bounds, execution order, hidden invariants, and unverified LLM explanations; and (6) keep strict human approval gates on irreversible external actions.

## Core Principles

- **Rebuild the Legacy Oracle Byte-for-Byte Before Porting:** Making the original legacy source assemble into bit-identical shipping binaries turns every reverse-engineering hypothesis into an objective byte comparison instead of guesswork.
- **Instrument Applications for Headless Agent Play:** Adding deterministic CLI flags for state setup, scripted input, state probing, and frame capture converts vague interactive checks into machine-readable telemetry an agent can iterate on autonomously.
- **Preserve Original Clocks, Units, and Fudge Constants:** Hand-tuned simulation constants (like per-tick multiplicative drag or asymmetric collision probes) are mathematically coupled to their original tick rate and movement routine; 'tidying' them onto idiomatic framework primitives silently destroys behavior.
- **Trust Reader Code Over Human Memory—and Escalate Byte Ties:** Binary formats and runtime invariants live in the code that consumes them, not in 30-year-old recollections; when two interpretations fit every byte identically, the agent must stop and ask a human.
- **Code Alone Cannot Capture Tacit Hardware History or Implicit Invariants:** Even when physics equations match, unrecorded platform workarounds, dropped bounds, update-order flips, and implicit state coupling require deliberate human playtesting and invariant verification.
- **Keep Human Gates on Irreversible Actions and Unverified Explanations:** Automate deterministic asset rendering, form filling, and review triage, but keep humans in charge of authentication, publishing/pricing approvals, visual font checks, and auditing plausible-sounding AI hypotheses.

---

## 1. Headless Agent Instrumentation and Fidelity-First C++ Porting

- **Original heading:** Introduction, Why I tried again, How it was run & Step one: 34,000 lines of C++ in an evening
- **URL:** https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#headless-harness-and-fast-porting

> **Plain idea:** By giving Claude Code terminal access and five deterministic CLI flags to drive and inspect the game without a human, the agent ported a 34,000-line C++ engine into Godot 4 in a single evening—and kept the game feeling right by resisting idiomatic rewrites and preserving original tick rates, units, and 15-year-old fudge constants verbatim.

### Full Theory & Reasoning

Rabah Shihab originally built Babylonian Twins in 1993 in Baghdad on an Amiga 500 with 512KB of RAM, no hard drive, plugged into a TV, under sanctions with no internet, no game development resources, only one copy of the Amiga Hardware Reference Manual, and a few hours of electricity per day (with Murtadha Salman on art and Mahir AlSalman on music; constant floppy swapping and 50°C summers killed his disk drive three times). 'By hand' in pure 68000 assembly meant taking over the entire machine at startup (`move.l #$dff000,a0`, `lea save(pc),a1`, `move.w #$4000,intena(A0)` with his 1993 comment `'Get the system from the AMIGA'`), driving the copper list, blitter registers, hardware joystick port, and CIA fire-button pin directly, and restoring the OS only between levels to load files from floppy. First commercial game made in Iraq, it sat shelved after Commodore's collapse and sanctions until an Amiga forum tracked Shihab down in 2008 from his brother's YouTube uploads; in 2010 the team hand-ported it to iPhone in ~34,000 lines of C++ over months of nights and weekends, reaching over two million downloads.

In 2026, after an earlier LLM had needed several hinted rounds a year prior just to decipher the binary level maps, Shihab deliberately tested Claude Fable 5 in Claude Code on sparse Amiga assembly—reasoning that scarce training-set representation would expose genuine problem-solving rather than memorization. Over the July 4th weekend he designed a three-step conditional plan: (1) the safe control ask—porting the 34,000-line 2010 C++ engine to Godot 4; (2) the unfair ask—rebuilding the original 72,758 lines of mostly uncommented 68000 assembly in Godot at its native 50 Hz; and (3) the greedy ask—embedding the 1993 rebuild inside the modern game as a second launchable mode. All three succeeded, with the previously stubborn level format decoded in a single zero-hint pass.

The operational lever was giving the agent closed-loop terminal feedback plus custom headless CLI instrumentation. Early on, the agent added five flags to the Godot build—`--level=<name>`, `--pose=<spec>`, `--drive=<spec>` (frame-by-frame scripted buttons), `--probe` (dump switch/gate/door/key state), and `--screenshot=<path>`—turning subjective questions like 'does the jump feel right' into machine-readable telemetry (`drive[btw_jump:2.2] pos=(25.44, 24.04) vel=(0.00, -14.51) ground=false apex_y=22.48`). It also maintained two headless pre-checks before showing anything to the author (compiling every script and building every level), while running `vasm` and `FS-UAE` on the Amiga side. Crucially, two checks were NOT automated: there was no automated image diff on the modern port (only human screenshot review), and nothing automated could verify subjective game feel.

On Wednesday night, Step 1 moved with startling speed—unedited timestamps show `22:23` Godot 4 scaffold/TMX pipeline, `22:44` both twins playable (21 minutes from empty project), `23:19` all 38 entity types ported, `00:35` full screen flow (menus, map, story, save), and `02:15` exporting to macOS, iOS, and Android—followed by three days (July 2–4) of feel tuning with his thirteen-year-old son (jump arcs, trampoline timing, mashing-friendly hit detection). Two fidelity-first engineering choices prevented subtle behavioral drift: first, keeping gameplay in tile units (`1.0` = one 48px tile) at the exact original 60 Hz clock because multiplicative per-tick drag (`GROUND_DRAG_FACTOR = 0.85f; velocity.x *= GROUND_DRAG_FACTOR`) produces totally different friction and acceleration curves at 50 Hz vs. 60 Hz without crashing or showing up in diffs—meaning the retro build kept 50 Hz and the modern build kept 60 Hz so each set of hand-tuned constants transplanted verbatim. Second, rejecting Godot's tutorial-default `CharacterBody2D` and `move_and_slide()` in favor of a plain `Node2D` carrying the 150-line collision routine verbatim—including both foot-offset fudge values (`+ 0.5` in `var bottom := pos.y + dim.y / 2 + 0.5 + i + fraction` to center feet in the tile, and the stray `+ 0.49` in `if int(bottom) == int(pos.y + dim.y / 2 + 0.49): continue`), both asymmetric horizontal probes (`var right := pos.x` and `var left := pos.x - dim.x / 4`), and the 15-year-old comments that served as the only specification.

### Principle & Rule

- **Instrument First, Transplant Invariants Verbatim:** When porting behavior-sensitive legacy software with an AI agent, add deterministic headless CLI hooks for driving and probing state, and transplant original simulation clocks, units, and magic fudge constants verbatim instead of rewriting them onto idiomatic framework abstractions. *(Headless telemetry lets the agent verify physics and state transitions autonomously, while verbatim clocks and collision math prevent silent, non-crashing behavioral drift that is nearly impossible to spot in code diffs.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 1993 Amiga 500 specs: 512KB RAM, no hard drive, plugged into TV, Baghdad under sanctions, no internet, one Amiga Hardware Reference Manual, few hours of electricity/day, 50°C summers + floppy swapping killed disk drive 3 times; art by Murtadha Salman, music by Mahir AlSalman.
- Bare-metal startup code takes over the machine (`move.l #$dff000,a0`, `lea save(pc),a1`, `move.w #$4000,intena(A0)` — comment `'Get the system from the AMIGA'`), controlling copper list, blitter, joystick port, and CIA fire-button pin directly.
- 2010 hand port took months of nights/weekends (~34,000 lines of C++), featured by Apple and Google, >2M downloads.
- Claude Fable 5 in Claude Code added 5 CLI flags (`--level`, `--pose`, `--drive`, `--probe`, `--screenshot`), emitting telemetry like `drive[btw_jump:2.2] pos=(25.44, 24.04) vel=(0.00, -14.51) ground=false apex_y=22.48`, plus 2 headless checks (compile all scripts, build all levels).
- Wednesday Step 1 timestamps: 22:23 scaffold, 22:44 playable twins (21 min), 23:19 all 38 entity types, 00:35 full screen flow, 02:15 macOS/iOS/Android export; 3 days feel tuning (July 2–4) with 13-year-old son.
- Kept 48px tile units, fixed 60 Hz clock (`GROUND_DRAG_FACTOR = 0.85f` per tick; changing tick silently alters acceleration curves without crashing or showing up in diffs) separate from 50 Hz retro clock, and plain `Node2D` porting the 150-line collision routine verbatim (with `+ 0.5` and `+ 0.49` foot-offset fudge values, asymmetric horizontal probes `right := pos.x` and `left := pos.x - dim.x / 4`, and original comments) instead of `CharacterBody2D` / `move_and_slide()`.

**What we infer for engineering:**
- Using an older, clean-room or rare-architecture codebase as a benchmark separates genuine LLM reasoning from memorized boilerplate patterns.
- In any porting project (not just games), 'idiomatic modernization' of core numerical or state-machine loops should be deferred to a post-parity phase guarded by telemetry regression suites—never mixed into the initial translation pass.

*The CLI headless verification harness below is an original blueprint generalizing Shihab's `--level`/`--pose`/`--drive`/`--probe`/`--screenshot` pattern for any interactive or stateful legacy port.*

### Worked Example (Original Created Example): Headless Telemetry CLI Driver for Behavior-Sensitive Ports

- **Scenario:** You are porting a fixed-timestep simulation or interactive app to a new engine and need an AI agent to verify movement curves, triggers, and visual state without a human clicking through menus.
- **Implementation:** Expose five deterministic CLI flags that bypass menus, place entities at exact coordinates, inject frame-indexed inputs, log fixed-tick physics/state metrics to stdout, and optionally save a single screenshot before exiting.

```text
# 1. Pre-flight headless gates (fail fast before human review)
./engine --headless --check-scripts
./engine --headless --build-all-levels

# 2. Deterministic behavior probe (60 Hz fixed tick preserved)
./engine --headless \
  --level=level_01 \
  --pose="p1:24.0,24.0;p2:26.0,24.0" \
  --drive="jump:0..12,right:0..45" \
  --probe \
  --screenshot=/tmp/l01_jump_apex.png

# Expected machine-readable stdout:
# tick=60Hz unit=48px_tile drag=0.85/tick
# drive[jump_arc:2.2] pos=(25.44, 24.04) vel=(0.00, -14.51) ground=false apex_y=22.48
# probe switches={s1:off} doors={d1:closed} keys=[]
```

- **Outcome:** Agents iterate rapidly against concrete numerical baselines (apex height, terminal velocity, trigger states) while human review focuses strictly on visual polish and subjective feel.

### How to Apply Step by Step

1. Before porting features, add deterministic CLI hooks (`--level`, `--pose`, `--drive`, `--probe`, `--screenshot`) plus headless script-compile and content-build gates.
2. Identify all tick-rate-dependent math (multiplicative drag, frame counters, timers) and lock the target simulation to the exact original fixed tick rate and unit system.
3. Port hand-tuned core loops (collision, scheduling, scoring) verbatim first—explicitly preserving legacy fudge constants and comments as executable specification.
4. Schedule dedicated human playtesting/dogfooding sessions immediately after structural parity to catch feel and visual issues that headless telemetry cannot score.

- **Where to use:** Legacy game ports, real-time simulations, DSP/audio engines, embedded UI migrations, and any port where subtle numerical timing defines user experience.
- **When NOT to use:** Greenfield products with no existing behavioral fidelity contract where native framework abstractions (`CharacterBody2D`, modern physics) are an intentional design upgrade.
- **Verification check:** Compare fixed-tick trajectory telemetry (`pos`, `vel`, `apex_y`) and entity state dumps against the legacy build at identical tick rates, confirming zero divergence before touching idiomatic refactors.

### Trade-Offs

- **Port custom physics verbatim on plain Node2D vs. adopt Godot's CharacterBody2D?** Verbatim porting carries legacy quirks (`0.49`, asymmetric probes) and forfeits engine conveniences, but guarantees exact original movement feel without weeks of mysterious physics mismatch debugging.
- **Keep dual clocks (50 Hz retro + 60 Hz modern) vs. unify to one tick rate?** Dual clocks add minor host-switching complexity when entering/exiting modes, but unifying clocks breaks every per-tick multiplicative constant (`0.85` per frame) across one of the two games.

### Common Mistakes & Anti-Patterns

- Letting a coding agent 'clean up' legacy fudge numbers (`0.49`), asymmetric offsets, or tick rates into textbook engine primitives before parity tests exist.
- Relying exclusively on headless script compilation and telemetry probes while skipping human playtesting for feel, rhythm, and visual regressions.

### Knowledge Connections

- **[updates] legacy-code** (characterization-tests): Shows how CLI-driven telemetry (`--pose`, `--drive`, `--probe`) automates characterization testing of legacy movement and state logic inside AI coding loops.
- **[confirms] philosophy-design** (comments-describe-non-obvious): Confirms Ousterhout's thesis: when tests and docs are absent, inline comments explaining non-obvious constants (`0.49`, asymmetric probes) literally become the specification.

---

## 2. Reconstructing a Byte-Identical Legacy Build Oracle Before Translating

- **Original heading:** Step two: the 68000 assembly
- **URL:** https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#byte-identical-oracle-reconstruction

> **Plain idea:** Before translating a single line of the 72,758-line 68000 assembly, the agent spent 15 minutes making the 1993 sources reassemble on an Apple Silicon Mac into byte-identical shipping binaries—turning every future claim about the legacy codebase into an objective byte comparison.

### Full Theory & Reasoning

On Sunday afternoon, July 5th, Shihab handed over the real stress test: 72,758 lines of Motorola 68000 assembly spread across 26 files, written for a 512KB machine with virtually no comments and no documentation. Decades of storage decay had damaged the corpus further—a 2008 transfer had truncated long filenames so every `include` and `incbin` pointed at missing paths, and one of the five level source files was cut off partway through a data table with no backup copy.

Without being asked, the agent refused to jump straight into translation. First, it reconstructed a reproducible modern toolchain (`vasm` on Apple Silicon plus `FS-UAE` for booting) and iterated until freshly assembled output matched the shipped 1993 binaries byte-for-byte. Unedited timestamps: `14:34` import Amiga sources/assets/references, `14:49` `vasm` reproduces shipped binaries byte-identically (15 minutes), `15:20` disk images rebuilt, and `15:42` the rebuilt demo boots and plays in `FS-UAE`. Weeks later, Shihab realized this unrequested step was the single most important engineering decision in the entire project: once source-to-shipped-binary parity existed, every hypothesis about memory layouts, assets, or behavior could be settled by comparing bytes.

Achieving byte parity exposed two deep assembler-dialect traps that naive porting would have missed. First, `ASM-One` (1993) and `vasm` (modern) encode valid instructions differently—for example, `ASM-One` encodes `cmp #4,d0` as `CMPI` whereas `vasm` picks a different, equally legal opcode, so merely disabling optimizations is necessary but not sufficient. Rather than mutating the original 1993 source files, the agent wrote a non-destructive preprocessing pass bridging five dialect differences and remapping every truncated filename. Second, with no linker or relocation, the 1993 sources laid out Amiga RAM manually using `org` directives (`org $6a000`, `Mapadd: incbin"btwins:binary/L1/Map1.b"`, `org mapadd+73*1024`, `GLBtable: dc.w $3333,50,20,100`, `dc.w SahamR-grb,26`—where `saham` is Arabic for arrow—and `org glbtable+2*1024`, leaving only a 352-byte margin since Level 1 used 74,400 of 74,752 bytes). Because `ASM-One` allows `org` to rewind the location counter backwards while `vasm` cannot, the agent's first workaround accidentally emitted 800 zero bytes for a `ds.b 800` inside a rewound block instead of skipping 800 bytes—shifting everything after it (including the copper list) by 944 bytes so the game assembled, booted, and drew garbage.

Even after fixing the 944-byte shift, ~108 bytes scattered through the variable region still differed from the shipped files. The model offered a compelling forensic explanation: `ASM-One` assembles straight into live memory, and the 1993 floppy binaries were saved out of RAM *after* the game had already been run—meaning shipped binaries captured dirty post-run variable state whereas clean assembly zero-initializes them, and the code writes those variables before reading them so the zeros are harmless. Crucially, Shihab adds an explicit epistemic caveat at the end of his post: the 108-byte explanation is the one part he is least sure of because he accepted the LLM's claim, moved on, and never personally verified it—a sharp reminder that plausible AI forensics still require human verification when stakes matter.

### Principle & Rule

- **Establish a Bit-Exact Legacy Build Before Changing a Single Line:** Before reverse-engineering or rewriting legacy binaries, build a non-destructive compatibility preprocessor that reproduces the original shipped artifact byte-for-byte, and explicitly audit every residual byte mismatch rather than waving it away. *(A bit-exact build proves your understanding of toolchain semantics, memory offsets, and untouched source integrity—catching silent layout shifts (like a 944-byte offset error) that still 'assemble and boot' while corrupting runtime data.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 72,758 lines of 68000 assembly across 26 files, almost no comments, no docs; 2008 transfer shortened filenames breaking includes; 1 of 5 level source files truncated partway through a data table.
- Timeline on July 5th: 14:34 import sources, 14:49 vasm reproduces shipped binaries byte-identically on Apple Silicon Mac (15 min), 15:20 disk images rebuilt, 15:42 rebuilt demo boots and plays in FS-UAE.
- Non-destructive preprocessor bridged 5 ASM-One vs. vasm dialect differences (e.g., `cmp #4,d0` encoded as `CMPI` in ASM-One) and rebuilt filename mappings without editing 1993 sources.
- Manual `org` memory layout (`org $6a000`, `org mapadd+73*1024`, `org glbtable+2*1024`; Level 1 map uses 74,400 of 74,752 bytes = 352-byte margin; `SahamR-grb` where `saham` = Arabic for arrow).
- Rewound `org` + `ds.b 800` emitted 800 zero bytes instead of skipping, shifting subsequent code and copper list by 944 bytes (assembled and booted, drew wrong output).
- ~108 remaining differing bytes in variable area explained by model as post-run ASM-One RAM snapshot (zeros harmless if written before read); author explicitly warns at end of post he never personally checked this 108-byte claim.

**What we infer for engineering:**
- Never editing original archival sources—keeping all compatibility shims in a deterministic build-time preprocessor—preserves provenance and makes it trivial to verify whether a bug came from 1993 or from the modern build script.
- Whenever an agent explains away residual test/byte mismatches as 'harmless dirty state' (like the 108 bytes), a static read-before-write check or symbol-table verification should be run automatically so unverified stories cannot mask real regressions.

*The non-destructive legacy build-oracle pipeline below is an original blueprint capturing the preprocessing, byte-diff, and symbol-audit workflow demonstrated with ASM-One and vasm.*

### Worked Example (Original Created Example): Non-Destructive Legacy Build Oracle with Residual Byte Audit

- **Scenario:** You inherit undocumented legacy sources from an obsolete compiler/assembler dialect alongside shipped reference binaries and need a rock-solid oracle before porting.
- **Implementation:** Keep archival sources read-only, run a scripted dialect/path preprocessor into a build directory, assemble/compile, compare every output byte against reference binaries, and require any non-zero diff to be mapped to verified BSS/write-before-read symbols.

```text
#!/usr/bin/env bash
set -euo pipefail
# 1. Never mutate archival sources (read-only mount/dir)
python3 tools/dialect_bridge.py \
  --src-ro archive_1993/ \
  --filename-map tools/2008_truncated_map.json \
  --out build/preprocessed/

# 2. Build with modern assembler (optimizations disabled + dialect shims)
vasmm68k_mot -Fhunkexe -no-opt build/preprocessed/level1.s -o build/level1.bin

# 3. Byte-for-byte diff + automated audit of any residual mismatch
python3 tools/audit_byte_diff.py \
  --built build/level1.bin \
  --shipped archive_1993/shipped/level1.bin \
  --symbols build/level1.sym \
  --allow-dirty-ram-only-if-write-before-read
```

- **Outcome:** Detects silent layout/offset bugs immediately (like a 944-byte shift from a rewound `org` + `ds.b`), keeps 1993 sources pristine, and converts unverified 'dirty snapshot' claims into audited symbol proofs.

### How to Apply Step by Step

1. Freeze the original legacy source tree as read-only and collect every surviving shipped binary or reference output as ground truth.
2. Write a deterministic preprocessing/shim layer to bridge obsolete compiler/assembler dialects and broken paths instead of hand-editing legacy files.
3. Iterate until the rebuilt binary matches shipped output byte-for-byte (and boots/executes cleanly in an emulator or reference runtime).
4. For any remaining byte differences, verify via symbol map and control-flow analysis rather than accepting an LLM's plausible narrative unchecked.

- **Where to use:** Retro/embedded software preservation, assembly/COBOL/Fortran migrations, compiler upgrades, and legacy binary reverse-engineering where reference artifacts survive.
- **When NOT to use:** Migrations where no reference binary or production traffic/output exists to validate against, or where toolchain reconstruction takes longer than re-specifying a trivial module from scratch.
- **Verification check:** Confirm `cmp` / `sha256sum` parity between freshly built and shipped binaries (with any residual diff bytes explicitly accounted for by verified write-before-read symbols) and verify clean boot in the reference emulator.

### Trade-Offs

- **Invest upfront in a byte-identical legacy build vs. jump straight into translating to the new language?** Spending 15–60 minutes rebuilding the legacy toolchain feels like a detour when binaries already exist, yet it pays massive dividends by turning every later reverse-engineering dispute into an instant objective test.
- **Maintain a dialect preprocessor vs. patch legacy sources in place?** A preprocessor adds a tiny build step, but preserves pristine archival sources and isolates every modern translation assumption in one auditable script.

### Common Mistakes & Anti-Patterns

- Assuming 'it assembles and boots in the emulator' proves layout correctness—a 944-byte shift from rewound `org` + `ds.b` still assembled and booted while corrupting the copper list.
- Accepting a persuasive LLM forensic narrative (like 'those 108 differing bytes are harmless dirty RAM written before read') without independently verifying it.

### Knowledge Connections

- **[updates] legacy-code** (working-with-feedback): Extends Feathers' edit-and-pray vs. cover-and-modify principle to bare-metal legacy ports: a byte-identical build oracle is the ultimate fast feedback loop before touching 30-year-old code.
- **[confirms] anthropic-parallel-c-compiler** (gcc-oracle-and-agent-roles): Confirms the same core insight as ART-01 in a totally different domain: an independent, bit-exact external oracle (here 1993 binaries + vasm/FS-UAE, there GCC) multiplies coding-agent reliability.

---

## 3. Code-First Binary Archaeology, Pixel-Diff Oracles, and Dual-Engine Embedding

- **Original heading:** The formats (all subsections) & Step three: the old game inside the new one
- **URL:** https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#code-first-binary-archaeology-and-pixel-verification

> **Plain idea:** Rather than staring at hex dumps or trusting 33-year-old human memory, the agent worked backwards from the 68000 reader routines, checked every extracted level pixel-for-pixel until zero pixels differed, escalated byte-equivalent ambiguities to the author, and embedded the decoded 1993 game inside the modern Godot release in under two hours.

### Full Theory & Reasoning

Every undocumented binary format in Babylonian Twins was cracked by one consistent method: ignore guesswork and trace backwards from the assembly code that reads the bytes (the level loader alone is 1,652 lines of uncommented 68000). For level maps—headerless, dimensionless arrays of tile indices inside compressed chunks referencing 256 16×16 pixel tiles—the agent read the draw routine, deduced grid width and height from constants elsewhere in the source, and extracted all five levels cleanly on its first attempt. It then re-rendered every level from its extracted data and compared it pixel-by-pixel against full-level captures Shihab had taken in 2020. The pixel diff refused to go green, highlighting every differing pixel in white (`sky-diff-level2.png`): the entire sky (color index 31 left transparent in the tile atlas while the copper repainted scanlines from a 24-word `backgndcol` gradient table `$09FF`..`$0CDF`) and the animated water color cycle. To human eyes, the first rebuild merely looked vaguely 'flat'; the pixel oracle pinpointed both missing copper effects and drove all five full-level images to **zero differing pixels** (Level 1 alone spans 600 tiles, 9,600 pixels wide).

Cross-reading multiple consumers of the same data structure uncovered the entire invisible gameplay layer. Each 16-bit map cell packs three documented fields (the post leaves bit 9 unmentioned): bits 15..10 hold a 6-bit invisible physics property (`0..63`), bit 8 (1 bit) selects between the two tile banks, and bits 7..0 (8 bits) index which of the 256 16×16 tile pictures to draw. While the draw loop masks off the low byte, the collision routine masks the top six bits (`and.w #$fc00,d6`, `lsr.w #2,d6`, `lsr.w #8,d6`) and dispatches each documented property code (other codes in `0..63` are not listed in the post): `1` = solid ground, `2` and `3` = climbable (handled by `cbCheck`), `10..13` = hurts with four directional knockback codes (handled by `Checkrmh`, handing painful cases to label `rmhEnjury`—Shihab's 1993 spelling of 'injury'), `14` = kills outright, and `63` = door. To verify how those flags were painted, the agent even assembled Shihab's 1,254-line 1993 map editor `MEDITOR.S` (written in four days, Feb 5–8, 1993, co-designed with partner Udai at Mesopotamia Software, with a surviving 1994 panel bitmap), loaded Level 2 into expected RAM addresses, and booted it in an emulator in 2026 with `CURRENT FLAG 0001` active. Similarly, enemies live outside the map in per-screen `25×20`-tile object tables using three sentinel conventions: `$1111` marks an empty screen or end of screen, `$2222` marks a dead object (do not draw, advance to next), and any other value (such as `$3333`) marks a live object. Each live object row stores words in a fixed header order followed by routine-specific parameters: sentinel marker, `frame`, screen-local `x` and `y` coordinates (e.g., `Scr0: dc.w $3333,50,23,17`), then a behavior routine encoded as an offset from a base label (`hiddenwallR-lrb` for the crumbling-wall routine, `SahamR-grb` for the arrow thrower, `GreatTR-LRb`, `GkeyT-GTT`), followed by parameter words whose meaning only that routine understands; the agent decoded all fields by tracing the per-frame walker routine and validated every object in all five levels in world coordinates against the rendered maps.

Code-first forensics repeatedly beat human memory and even recovered lost history. First, most 1993 data files scramble their 16-byte headers using a key stored inside the file to deter disk editors; noticing that the retail loader `GAME.S` had no unscrambling step at all, the agent deduced `GAME.S` was an older file written before scrambling was added and used a sector map inside `GAME.S` to recover the lost two-disk retail set. Second, for 33 years Shihab was certain doors were painted into tile maps; the agent reconciled the contradiction between empty sky holes in the map data and door logic in code, proving doors are stamped onto the map at runtime by 18-byte object records as 1×4 tile columns (`$528/$53C/$550/$564` closed solid vs. `$129/$13D/$151/$165` open passable, exactly one sheet-column right). Third, when decoding planar Amiga sprite sheets (five separate 1-bit bitplanes in plane-major strips plus a transparency mask), it hit true mathematical ambiguity: a buffer of size `frames * width * height * 2 * 5` fits both double-width frames and two stacked rows (one per facing direction, drawn frame-by-frame rather than mirrored) byte-for-byte. Rather than silently guessing, the agent flagged the ambiguity and asked Shihab, who confirmed it was two stacked facing rows (his 1993 choice).

With all formats verified, Step 3—embedding the 1993 rebuild inside the modern Godot game—took one evening (`21:58` to `23:43`, under two hours versus the week Shihab expected before cutting the feature). The retro build runs as an isolated guest with its own namespace and scene host, cleanly switching the engine physics clock to 50 Hz on entry and back to 60 Hz on exit. Importantly, the shipping download contains zero Amiga code: Python scripts decoded all packed chunks, planar graphics, and music once offline on Shihab's machine into standard PNG, WAV, and JSON, while every gameplay behavior was rewritten in GDScript.

### Principle & Rule

- **Decode From Reader Code, Verify Against Pixel/Data Oracles, Escalate Byte Ties:** Derive undocumented legacy schemas strictly by tracing all code paths that read them, validate extraction with zero-tolerance output diffs against historical captures, and force agents to ask humans whenever multiple interpretations satisfy every byte identically. *(Human recollections decay over decades and eyes overlook subtle 'flat' omissions, whereas reader-code tracing plus pixel-exact diffs expose hidden runtime mechanisms (like copper gradients and runtime-stamped doors) while explicit tie-escalation prevents silent structural guesses.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Level loader is 1,652 lines of uncommented 68000; 256 tiles of 16×16 pixels per level; headerless compressed maps extracted on first pass for all 5 levels; pixel-by-pixel check vs. 2020 captures reached 0 differing pixels across all 5 levels (Level 1 = 600 tiles / 9,600px wide) after adding copper sky gradient and water color cycle.
- 16-bit map cell (bit 9 unmentioned in post): bits 15..10 = 6-bit property (0..63, masked `$fc00` + `lsr #2` + `lsr #8`), bit 8 = tile bank selector, bits 7..0 = tile index (256 16×16 pictures); documented values: `1` solid, `2`/`3` climbable (`cbCheck`), `10..13` directional hurt (`Checkrmh` -> `rmhEnjury`), `14` instant kill, `63` door.
- `MEDITOR.S` (1,254 lines, written Feb 5–8, 1993, co-designed with Udai at Mesopotamia Software, surviving 1994 panel bitmap) assembled and booted in emulator in 2026 editing Level 2 with `CURRENT FLAG 0001`.
- Object tables: per `25×20`-tile screen, sentinels `$1111` (empty/end of screen), `$2222` (dead/do not draw), any other value like `$3333` (live), followed by `frame`, screen-local `x` and `y`, routine offset from a base label (`hiddenwallR-lrb` crumbling wall, `SahamR-grb` arrow thrower, `GreatTR-LRb`, `GkeyT-GTT`), and routine-specific parameter words.
- `GAME.S` lacked 16-byte header unscrambling (other files scramble headers with a key stored inside the file) -> inferred older file written before scrambling was added -> sector map recovered lost 2-disk retail set.
- Doors are not in tile maps (overturning author's 33-year belief; maps have empty sky holes): 18-byte runtime records stamp 1×4 columns (`$528/$53C/$550/$564` closed vs `$129/$13D/$151/$165` open, one sheet-column right).
- Copper sky: color index 31 transparent, 24-word `backgndcol` table (`$09FF`..`$0CDF`); `sky-diff-level2.png` stayed white until sky & water cycle were implemented.
- Planar sprites (5× 1-bit bitplanes + mask): `frames * width * height * 2 * 5` ambiguous between double-width and two stacked facing rows (drawn frame-by-frame, not mirrored) -> agent flagged and asked; author confirmed two stacked facing rows.
- Step 3 took 21:58–23:43 (isolated guest namespace/scene host, 50 Hz <-> 60 Hz switching); offline Python decoded assets once to PNG/WAV/JSON so shipping build contains zero Amiga code.

**What we infer for engineering:**
- Separating one-time offline asset extraction (legacy binary -> standard PNG/WAV/JSON) from runtime engine logic eliminates emulation overhead, licensing/ROM entanglement, and cross-platform portability risks in the shipping product.
- Re-assembling legacy authoring tools (like `MEDITOR.S`) inside an emulator is an underrated validation technique: it lets engineers inspect legacy metadata through the exact visual lens originally used to author it.

*The code-first decoder + pixel-diff verification pipeline below is an original blueprint illustrating how to enforce zero-pixel divergence and explicit ambiguity escalation when extracting legacy binary formats.*

### Worked Example (Original Created Example): Zero-Diff Binary Extraction Pipeline with Ambiguity Gate

- **Scenario:** An agent is writing Python extractors for undocumented legacy map, palette, and sprite files to convert them once into portable PNG and JSON assets.
- **Implementation:** Decode each field strictly from cross-referenced reader routines, render the extracted output, diff pixel-by-pixel against reference captures (emitting a high-contrast mask on any non-zero delta), and halt with a structured question if two structural hypotheses fit the byte count identically.

```text
def verify_extracted_level(extracted_png, reference_capture_png, diff_out_png):
    diff_mask = compute_pixel_diff_mask(extracted_png, reference_capture_png)
    diff_pixels = count_nonzero(diff_mask)
    if diff_pixels > 0:
        save_binary_mask(diff_mask, diff_out_png)  # white = mismatch, black = match
        raise AssertionError(
            f'Pixel oracle failed: {diff_pixels} differing pixels -> inspect {diff_out_png}'
        )

def assert_unambiguous_layout(byte_len, candidate_shapes):
    valid = [s for s in candidate_shapes if s.byte_size() == byte_len]
    if len(valid) > 1:
        raise HumanClarificationRequired(
            f'Byte-equivalent ambiguity ({byte_len}B): {valid}. Escalating to human.'
        )
```

- **Outcome:** Missing visual subsystems (like copper sky gradients and animated water cycles) cannot slip past as 'close enough', while byte-equivalent layout ties (like double-width vs. two-row sprites) are resolved cleanly in seconds by a domain owner.

### How to Apply Step by Step

1. Point the agent at every routine that reads a legacy data structure (both rendering/output and physics/business-logic consumers) before inspecting raw hex dumps.
2. Write standalone offline Python/script decoders that transform proprietary legacy binaries into standard portable formats (PNG, WAV, JSON) once at build time.
3. Compare re-rendered outputs pixel-for-pixel (or record-for-record) against historical captures and treat any non-zero diff as an unrecovered subsystem until diff == 0.
4. Instruct the agent explicitly: whenever two structural readings match the byte length and checksum equally, stop and escalate to the human instead of picking arbitrarily.

- **Where to use:** Reverse-engineering proprietary file formats, game/CAD/industrial data migrations, mainframe record unpacking, and embedding legacy modes inside modern host apps.
- **When NOT to use:** Well-documented open formats with official parsers, or lossy redesigns where pixel/bit fidelity to historical artifacts is explicitly undesired.
- **Verification check:** Verify zero differing pixels (or records) across every extracted artifact against reference captures, confirm all runtime-injected entities (like doors) reconcile with map/state dumps, and verify the shipping artifact carries zero legacy binary code.

### Trade-Offs

- **One-time offline decoding to PNG/WAV/JSON vs. embedding an emulator or runtime binary decoder?** Offline decoding requires rewriting behavior in the target engine's language (risking subtle logic bugs), but yields native cross-platform builds (iOS, Android, Steam), clean debuggability, and zero emulator/ROM shipping baggage.
- **Demand zero-pixel diff vs. accept 'looks good to the human eye'?** Zero-pixel diff slows initial sign-off by surfacing subtle visual omissions (like missing sky gradients and water cycles), but eliminates silent atmospheric regressions that humans feel as 'flatness' without knowing why.

### Common Mistakes & Anti-Patterns

- Trusting the original author's decades-old mental model ('doors are definitely in the tile map') over contradicting evidence in the runtime code.
- Allowing an agent to silently guess when a binary layout has a byte-equivalent ambiguity (`2 * width` vs. `2 stacked rows`), baking structural errors into every downstream asset.

### Knowledge Connections

- **[updates] legacy-code** (understanding-unfamiliar-code): Updates Feathers' code-reading techniques with LLM-driven binary archaeology: cross-referencing all consumers of a packed word (`16-bit map cell`) recovers undocumented domain semantics faster and more accurately than human recall.
- **[confirms] arch-hard-parts** (architectural-modularity): Confirms that isolating a legacy subsystem behind a clean namespace, scene host, and clock-switching boundary lets two incompatible architectures coexist safely inside one deliverable.

---

## 4. Silent Semantic Porting Bugs, Hidden Invariants, and Tacit Hardware History

- **Original heading:** Where it was wrong & The trampoline bug
- **URL:** https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#semantic-bugs-hidden-invariants-and-tacit-physics

> **Plain idea:** Because the AI moved faster than the author could read, plausible-looking ports hid six classes of subtle bugs—from a guard shoving through 13 tiles of solid rock and a twin-swap feature corrupting map tiles, to a trampoline that felt too high not because of physics math, but because of an undocumented decade-old tvOS input workaround.

### Full Theory & Reasoning

The most dangerous bugs in AI-assisted porting are not syntax errors or crashes—they are semantically valid translations that drop one boundary check, flip an update order, or violate an implicit invariant, slipping past automated checks for weeks until a human plays through the exact scenario. The signature example in Level 2 was the phantom guard bug (`guard-bug-level2.png`): walking along a lower corridor (`y=103..108`, waterfall left, stone pillar ahead) with zero enemies on screen, the player mysteriously took hits from a spear-carrying doorman (`48×64px`) standing 13 tiles above at `(155, 90)` through solid rock. In the original 68000 assembly, the guard's vertical shove range was fenced on BOTH sides (`sub.w d1,d4`; `cmp.w #4,d4 / bpl Sg.Far` for 4+ rows below, AND `cmp.w #-2,d4 / bmi SG.far` for too far above). The port kept the lower bound and dropped the upper one, turning a 3-row check into an infinite vertical death beam down the entire map column.

Four smaller semantic translation errors followed the same pattern of looking clean in code while breaking gameplay: (1) rendering a hidden second tile layer 'faithfully' exposed every secret passage and fake wall from the start because the original never renders it until a door opens or wall crumbles; (2) updating enemies *before* players instead of *after* caused trampoline jumps to double-count, launching the player twenty tiles into the air; (3) parsing a door's requirement string `"p1,p2,p3,p4"` (meaning all four palms) as a single literal key name prevented the tutorial exit from ever opening; and (4) computing sound-loop lengths as stereo when the sound effects were mono cut every sound off halfway and restarted it.

The costliest failure came from a seemingly harmless modernization request by Shihab himself: 'let the twins swap places at any distance' in the 1993 build. The agent obediently deleted the proximity check—and statues immediately started corrupting the level. Digging back into the 68000 routine revealed a classic hidden architectural invariant: that check was never a gameplay distance rule. Because of 1993 hardware constraints, the idle twin is physically stamped directly into the tile map as a statue, so swapping at overlapping coordinates stamps two statues on top of each other and eats each other's tiles. The guard went back in, and Shihab killed the feature on the 1993 build—noting candidly that he had made the exact same class of mistakes himself by hand in 2010, only slowly over months.

Finally, 'The trampoline bug' exposed the hardest limit of source-code-only porting: tacit platform history. Shihab reported simply, `'The trampoline feels too high.'` The math checked out—a 20-line simulation of the original integrator predicted `19.1` tiles, and the Godot build measured `19.5` tiles. The root cause was input semantics: the 2010 build was event-driven, and due to a years-old workaround shipped for a `tvOS` quirk, holding the jump button read as released until the player physically pressed again. Godot *polls* input continuously, keeping the hold active. Reproducing that historical accident is what made high bounces demand a fresh, well-timed press on phones—and what Shihab's hands expected. Nothing in the 2010 source records this because from the code's perspective nothing unusual happens; you had to have been there, holding the phone, working around a bug in a television.

### Principle & Rule

- **Audit Six Silent Porting Hazards Before Trusting Green Builds:** Treat every legacy-to-modern translation as suspect along six high-frequency fault lines—two-sided range fences, hidden/conditional layers, entity update ordering, delimiter/format parsing, implicit invariants behind 'arbitrary' guards, and event-vs-poll platform input semantics. *(Because LLMs translate rapidly and produce plausible code that compiles cleanly, these six bug classes survive unit checks and only surface via systematic invariant audits and human domain testing.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Level 2 guard bug (`guard-bug-level2.png`): spear doorman (48×64px) at `(155, 90)` hit player 13 tiles below (`y=103..108`) through solid rock; 68000 code checked both `cmp.w #4,d4` (`bpl Sg.Far`) and `cmp.w #-2,d4` (`bmi SG.far`), while port dropped the upper bound.
- Four smaller bugs: (1) rendering hidden 2nd tile layer exposed secret passages; (2) moving enemies before players double-counted trampoline jumps (20 tiles); (3) `"p1,p2,p3,p4"` parsed as single literal key broke tutorial exit; (4) stereo loop length on mono SFX cut sounds halfway.
- Twin-swap proximity check removal corrupted statues because idle twin is stamped into the map tiles as a statue; overlapping statues eat each other's tiles -> guard restored, feature killed on 1993 build.
- Trampoline bug: integrator simulation predicted `19.1` tiles, build measured `19.5` tiles; true cause was 2010 event-driven input with an unrecorded `tvOS` quirk workaround (held jump read as released until pressed again) vs. Godot's polled input.

**What we infer for engineering:**
- Before removing ANY legacy guard condition (like a distance check or rate limit) during modernization, force the agent to prove what state mutations happen when the guard is bypassed—Chesterton's Fence applies tenfold to memory-constrained legacy systems.
- When physics or numerical simulations match yet human testers still say 'it feels wrong', immediately suspect boundary layers outside the core equation: input polling vs. edge-triggering, frame-ordering/phase lag, or platform event buffering.

*The 6-point porting-hazard review checklist below is an original audit template synthesized directly from the six defect classes Shihab uncovered.*

### Worked Example (Original Created Example): Six-Axis Semantic Porting Audit (Chesterton's Fence + Boundary Check)

- **Scenario:** An AI coding agent finishes translating a legacy entity/interaction module and all build checks are green, but you want to catch silent semantic bugs before weeks of playtesting pass.
- **Implementation:** Run a targeted differential audit checking every translated branch against the 6 failure classes: dual-sided bounds, visibility/layer gating, tick update order, composite string parsers, audio/media channel metadata, and input edge-vs-level semantics.

```text
PORTING SEMANTIC AUDIT (REQUIRE EVIDENCE FOR EACH):
[1] Dual-Sided Bounds   : Verify BOTH min and max fences on every range check
    e.g., `d4 >= -2 and d4 < 4` (never drop upper/lower branch of signed diff)
[2] Tick Update Order   : Match exact entity order (e.g., Player -> Trampoline -> Enemy)
[3] Conditional Layers  : Confirm hidden/mask layers stay unrendered unless unlocked
[4] Composite Parsing   : Test multi-token strings (`"p1,p2,p3,p4"` -> set of 4 keys)
[5] Media Channel Math  : Verify mono vs. stereo sample stride & loop length
[6] Chesterton's Fence  : Before deleting any legacy guard (e.g., swap proximity),
    trace ALL map/memory writes to prove no structural invariant depends on it
[7] Input Semantics     : Distinguish edge-triggered events (just_pressed) vs. polled holds
```

- **Outcome:** Catches silent behavioral bugs during PR review instead of weeks later in playtesting, and preserves hidden structural invariants before 'quick' feature tweaks corrupt state.

### How to Apply Step by Step

1. Audit every translated signed-distance or range comparison for dropped upper/lower bounds (`min <= d < max`) and add unit tests covering far-above and far-below coordinates.
2. Document and assert the exact per-tick execution order across subsystems (players, triggers, enemies) rather than letting scene-tree order dictate update sequence.
3. Before removing any legacy guard or constraint for a new feature, trace every write to shared state (map tiles, memory buffers, database rows) to uncover hidden invariants.
4. When physics metrics pass yet users report 'wrong feel', inspect input semantics (edge-triggered `just_pressed` vs. level-polled `is_pressed`) and interview domain veterans for undocumented platform workarounds.

- **Where to use:** Code reviews of AI-translated legacy logic, engine migrations, cross-platform input rewrites, and feature additions on top of legacy architectures.
- **When NOT to use:** Clean-sheet rewrites where behavioral parity with legacy edge cases is explicitly abandoned in favor of a brand-new specification.
- **Verification check:** Confirm unit/probe tests exist for both sides of every range fence, explicit tick-order assertions pass, composite delimiter inputs parse into expected sets, and input hold vs. fresh-press behavior matches the legacy platform.

### Trade-Offs

- **Reproduce an accidental historical quirk (tvOS held-button release) vs. use standard modern input polling?** Reproducing the quirk looks 'weird' to a new reader who sees only the code, yet preserving it restores the exact timing skill and tactile memory returning players expect from the original game.
- **Keep legacy safety guard and cut a modern QoL feature vs. re-architect the underlying state representation?** Killing unrestricted twin-swap on the 1993 mode protected map-tile integrity immediately without rewriting how statues are stored, while keeping unrestricted enhancements scoped to the modern engine.

### Common Mistakes & Anti-Patterns

- Assuming that because an agent's numerical physics simulation matches (`19.1` vs `19.5` tiles), a human's 'it feels too high' report must be imagined.
- Deleting an 'annoying' legacy constraint (like swap proximity) without checking whether hardware-era state representation relies on it for memory/tile safety.

### Knowledge Connections

- **[confirms] legacy-code** (reasoning-about-effects): Directly illustrates Feathers' Effect Sketching: removing the swap proximity guard caused non-obvious downstream corruption because the idle twin mutates the shared map tile array.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms that silent logic bugs (dropped upper bounds, mono/stereo stride mismatches, single-key parsing) demand explicit assertions and boundary tests rather than trusting clean compilation.

---

## 5. Deterministic Release Automation, Review Mining, and Irreversible Human Gates

- **Original heading:** Then it shipped it & The original, released
- **URL:** https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#release-automation-review-mining-and-human-gates

> **Plain idea:** Beyond code porting, the agent automated the brutal multi-store shipping pipeline—rendering localized screenshots from the real game engine with real fonts, filling Steamworks forms via browser while leaving login and Publish clicks strictly to the human, and mining 15 years of Google Play reviews to expose a 15-year-old onboarding bug from a misspelled one-star comment.

### Full Theory & Reasoning

Shipping a cross-platform game across Apple App Store, Google Play, and Steam is notoriously evening-consuming: screenshots at five pixel sizes in eleven languages, a preview video, localized store text, and icons in six shapes across three storefronts that disagree on every specification. The agent automated this end-to-end with one strict engineering rule: **AI never renders the text in a store image**. Instead, the pipeline launches the real game at each store's exact pixel dimensions and target language, scripts the character to a chosen scenic spot, captures the real frame, and composites the caption band using the game's real font renderer and real translated strings. Even deterministic pipelines fail on edge cases—once, Russian and Korean captions came out as rows of empty tofu boxes (missing font glyphs), which Shihab caught by visually inspecting the output folder before uploading.

For store submission, the workflow adapted pragmatically to each platform's integration surface while maintaining a non-negotiable security and business boundary. Apple App Store and Google Play expose proper APIs, so the agent used them directly; Steamworks has far more form fields and no metadata-update API, so the agent drove a browser to fill store page fields, achievements, the demo checklist, and artwork uploads. Across every store, Shihab enforced a crisp human-in-the-loop gate: the human performs authentication (login) and personally presses every button that submits, publishes, sets pricing, or releases. The agent handles the repetitive form-filling drudgery; the human owns all irreversible external state transitions.

One of the highest-ROI automations was historical user-review mining. Because Google Play's official API exposes only the last seven days—useless for a title with fifteen years of player history—the agent pulled older reviews language-by-language via a public scraper, triaged all of them to separate genuine bug reports from noise, and presented a curated defect list for Shihab's approval. Buried in the pile was a misspelled one-star review most developers would scroll past: `'cant get through door on level one. opens but level dowsnt end'`. Read literally, it exposed a devastating 15-year-old UX defect missed by the author, testers, and two full rebuilds: opening an exit and walking through it are two separate actions, and the 11-language instructional prompt existed in only 2 of the 18 levels—missing on the very last free level, causing players evaluating whether to buy the full game to conclude it was broken. The fix shipped as v2.0.3 on both mobile stores.

Shihab closes the post with a model of epistemic transparency for AI-assisted engineering and technical writing. After 33 years, the original 1993 ADF disk image is free on itch.io (playable in FS-UAE, WinUAE, or real hardware), while the Definitive Edition is live on iOS/Android with a Steam demo and full Windows/Mac/Linux Steam release bundling the 1993 game. Just as Claude Fable 5 in Claude Code executed the port under his direction, it also drafted the blog post from his notes and both repositories before he spent a week editing it line by line. Confirming that all code, timestamps, and screenshots are real, he explicitly flags the single claim he never verified himself—the 108-byte post-run memory-snapshot explanation—reminding engineers that human accountability means surfacing uncertainty rather than polishing AI narratives into false certainty.

### Principle & Rule

- **Automate Deterministic Prep; Keep Humans on Irreversible Gates and Visual Sanity:** Generate localized release artifacts deterministically from real application fonts and strings, inspect output artifacts visually before upload, use browser automation only where APIs are absent, and strictly reserve login, pricing, submission, and release clicks for humans. *(Separating repeatable preparation from high-blast-radius external actions unlocks huge operational leverage without risking broken locales, credential leakage, or accidental public releases.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Release assets automated: screenshots at 5 pixel sizes in 11 languages, preview video, store text, icons in 6 shapes across 3 stores (App Store, Google Play, Steam).
- Rule: AI never renders text in store images; real game runs at target size/locale, walks character to spot, takes shot, composites caption band with real fonts and translated strings. Caught Russian and Korean missing-glyph empty boxes visually in output folder before uploading.
- Used official APIs for iOS/Android; drove browser on Steamworks (many form fields, no metadata update API: store fields, achievements, demo checklist, artwork uploads). Human handles login and clicks anything that submits, publishes, prices, or releases.
- Google Play official API only returns last 7 days -> agent scraped 15 years of reviews per language, extracted real defect reports for human approval.
- Misspelled 1-star review (`'cant get through door on level one. opens but level dowsnt end'`) uncovered 15-year-old bug: separate open/enter actions, 11-language prompt placed in only 2 of 18 levels, missing on last free level; fixed in v2.0.3.
- 1993 original ADF free on itch.io (FS-UAE, WinUAE, real hardware); Definitive Edition on iOS/Android + Steam (Win/Mac/Linux). Post drafted by Claude Fable 5 from notes/repos and edited line-by-line by author for a week; 108-byte snapshot claim explicitly flagged as unverified.

**What we infer for engineering:**
- Adding an automated glyph-coverage check (verifying every character in every localized string exists in the target TTF/OTF font atlas before compositing) prevents the Russian/Korean empty-box failure mode automatically.
- LLM triage over noisy, low-star historical support tickets or app-store reviews is a high-leverage blind-spot detector because LLMs read past poor spelling and emotional tone to surface literal product defects humans habitually skim over.

*The deterministic store-release & glyph-check pipeline below is an original blueprint codifying Shihab's real-engine screenshot rule, API-vs-browser split, and human approval gate.*

### Worked Example (Original Created Example): Deterministic Localized Store Pipeline with Glyph Gate & Human Publish Boundary

- **Scenario:** You need to ship localized store screenshots across 5 resolutions and 11 languages to App Store, Google Play, and Steam without AI-garbled text, missing Cyrillic/CJK glyphs, or accidental live publishes.
- **Implementation:** Check font glyph coverage for all locales first, capture screenshots from the real application using CLI `--level`/`--pose`/`--screenshot`, composite real font captions, stage uploads via APIs (or browser form-fill in draft mode), and pause for explicit human login and publish sign-off.

```text
# 1. Fail fast on missing glyphs (catches Russian/Korean tofu boxes before rendering)
python3 tools/check_font_glyphs.py --strings i18n/*.json --fonts assets/fonts/

# 2. Deterministic real-engine screenshot matrix (5 sizes x 11 locales)
for locale in en pt fr de es it ru ko ja zh ar; do
  for size in 1290x2796 2048x2732 1920x1080 1280x720 1080x1920; do
    ./game --headless --locale="$locale" --resolution="$size" \
      --level=palace_gate --pose="twins:hero_shot" --screenshot="out/${locale}_${size}.png"
    python3 tools/composite_real_font_caption.py "out/${locale}_${size}.png" "$locale"
  done
done

# 3. Upload drafts only -> HARD HUMAN GATE
# iOS/Android: official store APIs (draft track only)
# Steamworks : browser form-fill after human login
# FORBIDDEN FOR AGENT: login, submit-for-review, set-price, publish/release
```

- **Outcome:** Eliminates multi-evening manual screenshot and metadata drudgery while guaranteeing crisp localized typography and zero risk of unauthorized store releases.

### How to Apply Step by Step

1. Generate store visuals strictly by driving the real application via deterministic CLI flags and compositing captions with real game/app fonts—never use generative image models for UI/store text.
2. Add an automated glyph-coverage validator across all target scripts (Latin, Cyrillic, Korean, CJK, Arabic) plus a mandatory human visual spot-check of the output folder.
3. Use official APIs wherever available (App Store Connect, Google Play Developer API) and limit browser automation to draft form-filling on API-less dashboards (like Steamworks), keeping authentication and Submit/Price/Publish clicks exclusively human.
4. Run periodic LLM defect triage over full historical customer reviews (beyond short API lookback windows) and read low-star, poorly spelled complaints literally before approving fixes.

- **Where to use:** Multi-store mobile/desktop/game releases, localized marketing asset pipelines, browser-driven admin workflows lacking APIs, and historical user-feedback triage.
- **When NOT to use:** Fully unattended CI/CD release triggers where granting an AI agent live store credentials or publish authority would violate least-privilege and audit controls.
- **Verification check:** Verify zero missing glyphs across all 11 locales, inspect rendered screenshots in the staging folder, confirm the agent holds zero publish/pricing credentials, and ensure every triaged defect from review mining has human sign-off before shipping.

### Trade-Offs

- **Browser automation for API-less dashboards (Steamworks) vs. manual form entry?** Browser automation is more brittle than REST APIs when web UIs change, yet pairing agent form-filling with human login and final Submit/Publish clicks saves hours while keeping blast radius near zero.
- **Full-history review scraping + LLM triage vs. relying on 7-day official store API?** Scraping older public reviews adds a small ingestion script, but uncovers chronic conversion-killing bugs (like a missing exit prompt on the last free level) invisible in a rolling 7-day window.

### Common Mistakes & Anti-Patterns

- Letting generative AI paint localized text onto app-store screenshots instead of rendering real fonts from the live application.
- Giving a browser-driving agent unchecked permission to log in, set prices, or hit Publish—or publishing AI-generated forensic claims without flagging which parts were never human-verified.

### Knowledge Connections

- **[updates] ai-engineering** (ai-architecture-user-feedback): Shows a concrete 2026 feedback-loop pattern: using an LLM to mine 15 years of noisy, misspelled 1-star user reviews to discover a high-impact product defect missed by all internal testing.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirms Pragmatic Programmer's automation discipline: automate deterministic, repeatable release pipelines (real-engine screenshots, API uploads) while preserving clear human accountability at release gates.

---

## Diagrams & Visual Models

### Figure 1 (Inspected: sky-diff-level2.png + Layered Oracle Flow) — Layered Legacy Porting Oracles & The Level-2 Pixel Diff That Refused to Go Green

- **What it shows:** Two-stage ground-truth verification: first rebuilding 1993 sources byte-identically via `vasm` + `FS-UAE`, then diffing extracted map renders pixel-by-pixel against 2020 captures—where the inspected `sky-diff-level2.png` mask turns every matching platform, palm, chain, and cliff solid black while exposing the entire missing copper sky (color index 31) and animated waterfall columns in bright white.
- **How to read:** Read top-to-bottom for the oracle chain, and inspect the Level-2 diff mask on the right: black pixels (`#`) denote 0-error match on decoded 16×16 tiles and terrain; white gaps (` `) denote pixel mismatches that forced recovery of the 24-word `backgndcol` copper sky gradient and water color cycle until all 5 levels hit 0 differing pixels.
- **Key insight:** Human eyes dismissed the first Level-2 render as merely 'flat'; only a strict pixel-diff oracle proved two entire hardware copper effects were missing.

```text
1993 68000 Sources (26 files, 72,758 LOC)
  │  [1] Non-destructive ASM-One -> vasm preprocessor (5 dialect rules)
  ▼
Byte-Identical Binary Oracle (15 min) ──> Boots in FS-UAE
  │  [2] Decode formats from 1,652-LOC reader code -> Python PNG/JSON
  ▼
Pixel-by-Pixel Diff vs. 2020 Captures (sky-diff-level2.png):
+------------------------------------------------------------+
|   WHITE = MISMATCH (missing copper sky idx 31 + water)     |
|   #####        ########        ###   |  |  |  |   ######   |
|   ########  #################  ###  [palms/black] ######   |
|   ####   [WHITE WATERFALL]     ########################    |
|   #####      ##############         ########    ######     |
+------------------------------------------------------------+
  │  Fix: add 24-word backgndcol sky + water color cycle
  ▼
RESULT: 5 full-level images (Level 1 = 9,600px wide) -> 0 differing pixels
```

### Figure 2 (Inspected: guard-bug-level2.png) — The Level-2 Guard Bug: How Dropping One Bound Sent a Shove Through 13 Tiles of Rock

- **What it shows:** A vertical cross-section of Level 2 next to the waterfall: a spear-carrying doorman (`48×64px`) stands inside a red box at tile `(155, 90)` on a grass ledge by a palm tree, separated by ~13 tiles of solid rock from the player's corridor at `y=103..108` (cyan box by a stone pillar), connected by a downward column of yellow arrows showing where the ported shove check fired.
- **How to read:** Compare the 68000 two-sided fence on the right (`-2 <= d4 < 4`, covering only the guard's 3-row ledge) against the ported single-sided check that kept one fence and dropped the other, letting `d4` match every tile down the column.
- **Key insight:** Syntactically clean, crash-free translations of low-level branch pairs (`bpl` + `bmi`) easily drop one half of a range fence—creating phantom cross-room bugs invisible until human playtesting.

```text
  WATERFALL  |    GRASS LEDGE + PALM TREE         68000 ORIGINAL FENCE:
  ~~~~~~~~~  |   +-----------------------+        sub.w  d1,d4
  ~~~~~~~~~  |   | GUARD stands (155,90) |        cmp.w  #4,d4
  ~~~~~~~~~  |   +-----------+-----------+        bpl    Sg.Far  ; >=4 below
  ~~~~~~~~~  |   [===========|===========]        cmp.w  #-2,d4
  ~~~~~~~~~  |   [ SOLID ROCK| (13 tiles)]        bmi    SG.far  ; <-2 above
  ~~~~~~~~~  |   [           v  BUG:     ]
  ~~~~~~~~~  |   [           v  shove    ]        PORTED BUG:
  ~~~~~~~~~  |   [           v  reached  ]        Kept lower bound,
  ~~~~~~~~~  |   [           v  down col ]        DROPPED upper bound!
  ~~~~~~~~~  |   +-----------v-----------+        -> 3-row shove became
  ~~~~~~~~~  |   | CORRIDOR (y103..108)  |           infinite downward ray
  ~~~~~~~~~  |   | player hurt! [pillar] |
  ~~~~~~~~~  |   +-----------------------+
```

## Verification Layers in AI-Assisted Legacy Porting: What Each Oracle Catches vs. Misses

| Verification Layer | What It Catches Reliably | Blind Spots (What It Misses) | Concrete Case in Babylonian Twins |
| --- | --- | --- | --- |
| Byte-Identical Build Oracle (`vasm` + `FS-UAE`) | Dialect opcode drift, broken paths, memory/section offset shifts | Unverified explanations of residual dirty RAM bytes; target-engine port bugs | Caught `ds.b 800` rewound-`org` 944-byte shift breaking copper list; 108-byte hypothesis stayed unverified |
| Pixel-by-Pixel Diff Oracle (`sky-diff-level2.png`) | Missing hardware render effects, palette errors, map-decoder off-by-ones | Byte-equivalent structural ties (sprite row layout); dynamic runtime behavior & game feel | Turned vague 'flat' look into exact white diff mask catching copper sky gradient & water cycle -> 0 pixel diffs |
| Headless CLI Telemetry & Simulation (`--drive`, `--probe`) | Physics equations, jump apex, script compilation, level loading, trigger state dumps | Undocumented platform input quirks; unscripted cross-room collisions; aesthetic quality | Confirmed trampoline integrator (`19.1` vs `19.5` tiles) while completely missing the `tvOS` held-button input quirk |
| Human Playtesting, Visual Audit & Historical Reviews | Game feel, dropped bounds in unscripted corridors, font tofu boxes, tacit hardware quirks, 15-year UX gaps | Slow throughput; faded human memory of 33-year-old internal formats | Caught Level 2 guard bug, Russian/Korean empty glyph boxes, `tvOS` trampoline feel, and 1-star review exit-prompt bug (v2.0.3) |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] legacy-code#characterization-tests** (2026-09-01): Updates Feathers' characterization testing for 2026 AI-assisted ports: layering byte-identical legacy builds (`vasm`), zero-diff pixel oracles, and CLI `--drive`/`--probe` telemetry automates characterization at massive scale, yet unrecorded platform accidents (the 2010 `tvOS` held-button workaround) prove human playtesting remains indispensable.
- **[UPDATES] legacy-code#understanding-unfamiliar-code** (2026-09-01): Demonstrates that frontier LLMs with terminal tools can decipher 72,758 lines of undocumented 68000 assembly by working backwards from reader routines—even overturning the original author's 33-year-old false belief that doors lived in tile maps instead of runtime object records.
- **[CONFIRMS] philosophy-design#comments-describe-non-obvious** (2026-09-01): Confirms Ousterhout's principle in stark 2026 terms: inline 15-year-old comments explaining magic fudge numbers (`0.49`) and asymmetric probes (`dim.x / 4`) acted as the sole executable spec during AI porting, whereas undocumented invariants (idle twin stamped as a map statue; `tvOS` input quirk) caused the costliest porting bugs.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-09-01): Shows coding agents extending beyond pure code edits into full-stack operational loops: self-instrumenting target apps with CLI flags, driving legacy assemblers/emulators, rendering deterministic localized store assets, and mining 15 years of scraped reviews—while highlighting mandatory human escalation for byte-equivalent ambiguities and irreversible publish actions.
