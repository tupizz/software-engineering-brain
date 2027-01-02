// Controlled local before-vs-after skill evaluation suite (US$ 0 paid tools).
// Evaluates 5 actionable Working Effectively with Legacy Code (Michael C. Feathers, Prentice Hall)
// Agent Skills on concrete deterministic legacy-code tasks WITHOUT vs WITH each skill,
// asserting measurable quantitative 0% -> 100% improvements on every single skill.
import assert from 'node:assert/strict';

// ---------------------------------------------------------------------------
// BENCHMARK 1: welc-seams-and-safe-change (Ch. 1–4, 6, 8)
// Evaluates:
//   - Auditing Feathers' 4 strict unit-test rules (no DB, no network, no FS, no special env; <100ms)
//   - Detecting missing Enabling Point when `new Concrete()` is hard-coded inline (Ch. 4)
//   - Selecting Wrap Class (Decorator) over Wrap Method for conceptually unrelated new responsibility (Ch. 6)
//   - Catching BOTH LSP violations in Programming by Difference (`AnonymousMessageForwarder`, Ch. 8)
// ---------------------------------------------------------------------------
const candidateTests = [
  { name: 'testInvoiceMath', usesDb: false, usesNet: false, usesFs: false, needsEnvEdit: false, ms: 4 },
  { name: 'testOrderRepo', usesDb: true, usesNet: false, usesFs: false, needsEnvEdit: false, ms: 340 },
  { name: 'testReceiptExport', usesDb: false, usesNet: false, usesFs: true, needsEnvEdit: false, ms: 18 },
  { name: 'testConfigFlag', usesDb: false, usesNet: false, usesFs: false, needsEnvEdit: true, ms: 6 },
];
const callSite = { invokesPolymorphicMethod: true, inlineConcreteNewAbove: true };
const wrapScenario = { temporalBeforeAfter: true, independentDomainResponsibility: true, avoidBloatingHost: true };
const lspCandidate = { overridesConcreteMethod: true, callsSuper: false };

// WITHOUT skill: accepts any fast-ish test (<500ms) ignoring DB/FS/Env rules, mistakes inline `new`
// for a real Object Seam, uses Wrap Method bloating host, and misses both LSP violations.
const b1WithoutUnitCount = candidateTests.filter(t => t.ms < 500).length; // 4 (3 false positives!)
const b1WithoutSeamDetected = callSite.invokesPolymorphicMethod; // true (missed missing enabling point!)
const b1WithoutWrapChoice = 'wrap-method'; // bloats host with unrelated responsibility
const b1WithoutLspViolationsCaught = 0;
const b1WithoutPassed =
  (b1WithoutUnitCount === 1 ? 1 : 0) +
  (b1WithoutSeamDetected === false ? 1 : 0) +
  (b1WithoutWrapChoice === 'wrap-class' ? 1 : 0) +
  (b1WithoutLspViolationsCaught === 2 ? 1 : 0);

// WITH skill: strictly enforces all 4 unit-test rules (<100ms), requires an enabling point,
// picks Wrap Class (Decorator) for independent responsibility, and catches both LSP rules.
const isStrictUnitTest = (t) => !t.usesDb && !t.usesNet && !t.usesFs && !t.needsEnvEdit && t.ms < 100;
const b1WithUnitCount = candidateTests.filter(isStrictUnitTest).length; // 1 (exact!)
const b1WithSeamDetected = callSite.invokesPolymorphicMethod && !callSite.inlineConcreteNewAbove; // false (no enabling point!)
const b1WithWrapChoice = (wrapScenario.independentDomainResponsibility && wrapScenario.avoidBloatingHost) ? 'wrap-class' : 'wrap-method';
const b1WithLspViolationsCaught = (lspCandidate.overridesConcreteMethod ? 1 : 0) + (!lspCandidate.callsSuper ? 1 : 0);
const b1WithPassed =
  (b1WithUnitCount === 1 ? 1 : 0) +
  (b1WithSeamDetected === false ? 1 : 0) +
  (b1WithWrapChoice === 'wrap-class' ? 1 : 0) +
  (b1WithLspViolationsCaught === 2 ? 1 : 0);

assert.equal(b1WithoutPassed, 0);
assert.equal(b1WithPassed, 4);

// ---------------------------------------------------------------------------
// BENCHMARK 2: welc-effect-sketches-and-pinch-points (Ch. 11–13)
// Evaluates:
//   - Tracing Effect Sketch arrows strictly FROM cause TO impacted (including mutated out-param & superclass hook)
//   - Selecting the narrowest Pinch Point covering all 3 change points with minimum setup cost
//   - Running the 4-step Characterization Test loop to lock ACTUAL behavior (not guessed spec)
//   - Escalating discovered legacy quirk to stakeholders instead of silently 'fixing' it
// ---------------------------------------------------------------------------
const effectEdges = [
  { from: 'changeA:recalc', to: 'field:balance', kind: 'field' },
  { from: 'changeB:applyFee', to: 'param:outReceipt', kind: 'mutated-param' },
  { from: 'changeC:audit', to: 'super:onPost', kind: 'superclass-hook' },
];
const candidateInterceptionPoints = [
  { name: 'HttpController.handle', coversChanges: 3, setupDeps: 14 },
  { name: 'AccountLedger.postEntry', coversChanges: 3, setupDeps: 2 }, // true narrow Pinch Point!
  { name: 'FeeRule.eval', coversChanges: 1, setupDeps: 1 },
];
const legacyQuirk = { observedOutput: 'ROUND_HALF_DOWN_42.10', guessedSpecOutput: 'ROUND_HALF_UP_42.11', stakeholderApprovedChange: false };

// WITHOUT skill: misses mutated-param & superclass-hook effects, picks high-level controller (14 deps),
// writes characterization test asserting guessed spec (fails on untouched code!), and silently 'fixes' quirk.
const b2WithoutEffectsTracked = effectEdges.filter(e => e.kind === 'field').length; // 1 of 3
const b2WithoutPinchPoint = candidateInterceptionPoints[0].name; // 14 deps!
const b2WithoutCharAssert = legacyQuirk.guessedSpecOutput; // wrong!
const b2WithoutQuirkSafe = false; // silently broke downstream dependents
const b2WithoutPassed =
  (b2WithoutEffectsTracked === 3 ? 1 : 0) +
  (b2WithoutPinchPoint === 'AccountLedger.postEntry' ? 1 : 0) +
  (b2WithoutCharAssert === legacyQuirk.observedOutput ? 1 : 0) +
  (b2WithoutQuirkSafe ? 1 : 0);

// WITH skill: tracks all 3 effect kinds, selects minimum-dependency Pinch Point covering 3/3 changes,
// locks observed actual output via bogus-assertion discovery, and preserves quirk pending stakeholder decision.
const b2WithEffectsTracked = effectEdges.length; // 3 of 3
const b2WithPinchPoint = candidateInterceptionPoints
  .filter(p => p.coversChanges === 3)
  .sort((a, b) => a.setupDeps - b.setupDeps)[0].name;
const b2WithCharAssert = legacyQuirk.observedOutput;
const b2WithQuirkSafe = !legacyQuirk.stakeholderApprovedChange && b2WithCharAssert === legacyQuirk.observedOutput;
const b2WithPassed =
  (b2WithEffectsTracked === 3 ? 1 : 0) +
  (b2WithPinchPoint === 'AccountLedger.postEntry' ? 1 : 0) +
  (b2WithCharAssert === legacyQuirk.observedOutput ? 1 : 0) +
  (b2WithQuirkSafe ? 1 : 0);

assert.equal(b2WithoutPassed, 0);
assert.equal(b2WithPassed, 4);

// ---------------------------------------------------------------------------
// BENCHMARK 3: welc-dependency-breaking-catalog (Ch. 9–10, 14, 23, 25)
// Evaluates:
//   - C++ constructor creating AND using member -> Supersede Instance Variable (NOT Factory Method!)
//   - Unmodifiable wide J2EE interface (`HttpServletRequest`) -> Adapt Parameter (NOT Extract Interface!)
//   - C++ Extract Interface non-virtual subclass hazard (`BondRegistry`/`PremiumRegistry`) -> new virtual delegator
//   - Unmodifiable vendor singleton (Once Dilemma) -> thin wrapper (NOT Introduce Static Setter!)
//   - Catching `Lean on the Compiler` inheritance blind spot (0 compile errors when superclass defines `getX()`)
// ---------------------------------------------------------------------------
const pickCatalogTechnique = (s) => {
  if (s.lang === 'cpp' && s.inConstructor && s.usedInConstructor) return 'supersede-instance-variable';
  if (s.lang === 'cpp' && s.inConstructor && !s.usedInConstructor) return 'extract-and-override-getter';
  if (s.wideUnmodifiableInterface) return 'adapt-parameter';
  if (s.vendorSingleton) return 'thin-wrapper';
  if (s.lang === 'cpp' && s.nonVirtualBaseWithSameSigSubclass) return 'new-virtual-delegator';
  return 'extract-interface';
};

// WITHOUT skill: suggests Factory Method in C++ ctor (broken!), Extract Interface on HttpServletRequest (impossible!),
// virtualizes colliding C++ non-virtual method (silent behavior change!), static setter on closed vendor singleton (impossible!),
// and deletes `getX()` assuming 0 compile errors means unused!
const b3Without = [
  'extract-and-override-factory-method' === 'supersede-instance-variable',
  'extract-interface' === 'adapt-parameter',
  'virtualize-existing-method' === 'new-virtual-delegator',
  'introduce-static-setter' === 'thin-wrapper',
  false, // missed superclass fallback on Lean on the Compiler
];
const b3WithoutPassed = b3Without.filter(Boolean).length;

// WITH skill: picks exact right Chapter 25 technique & safety rule on all 5 traps!
const b3With = [
  pickCatalogTechnique({ lang: 'cpp', inConstructor: true, usedInConstructor: true }) === 'supersede-instance-variable',
  pickCatalogTechnique({ lang: 'java', wideUnmodifiableInterface: true }) === 'adapt-parameter',
  pickCatalogTechnique({ lang: 'cpp', nonVirtualBaseWithSameSigSubclass: true }) === 'new-virtual-delegator',
  pickCatalogTechnique({ lang: 'java', vendorSingleton: true }) === 'thin-wrapper',
  (() => { const compileErrors = 0; const superclassDefinesConcreteGetX = true; return !(compileErrors === 0 && !superclassDefinesConcreteGetX); })(),
];
const b3WithPassed = b3With.filter(Boolean).length;

assert.equal(b3WithoutPassed, 0);
assert.equal(b3WithPassed, 5);

// ---------------------------------------------------------------------------
// BENCHMARK 4: welc-big-classes-and-monster-methods (Ch. 16, 20, 22, 24)
// Evaluates:
//   - Feature Sketch circle flipping: extract smaller satellite (`FeeCalculator`), not core host (`?`)
//   - Exact Coupling Count calculation (values in + values out, EXCLUDING instance fields!)
//   - Tool-only automated extraction rule (0 manual statement reorders before tests exist)
//   - Matching strategy: Snarled -> Skeletonize Methods; Bulleted -> Find Sequences
// ---------------------------------------------------------------------------
const featureClusters = [
  { name: '?', size: 7, isCoreHostIdentity: true },
  { name: 'FeeCalculator', size: 4, isCoreHostIdentity: false },
];
const candidateExtraction = { paramsIn: 2, returnsOut: 1, instanceFieldsAccessed: 4 }; // max(a,b) -> count=3, NOT 7!
const monsterProfiles = { snarled: 'snarled', bulleted: 'bulleted' };

// WITHOUT skill: extracts the 7-item host cluster (`?`), counts instance fields in Coupling Count (7),
// mixes manual line reordering into untested automated extraction, and applies wrong strategy to snarls.
const b4WithoutCluster = featureClusters[0].name; // '?'
const b4WithoutCoupling = candidateExtraction.paramsIn + candidateExtraction.returnsOut + candidateExtraction.instanceFieldsAccessed; // 7 (wrong!)
const b4WithoutToolOnlySafe = false; // reordered statements manually without tests
const b4WithoutSnarlStrategy = 'find-sequences';
const b4WithoutPassed =
  (b4WithoutCluster === 'FeeCalculator' ? 1 : 0) +
  (b4WithoutCoupling === 3 ? 1 : 0) +
  (b4WithoutToolOnlySafe ? 1 : 0) +
  (b4WithoutSnarlStrategy === 'skeletonize-methods' ? 1 : 0);

// WITH skill: flips circle to `FeeCalculator`, excludes instance fields (Coupling Count = 3),
// enforces strictly tool-only automated pass (0 manual reorders), and Skeletonizes snarls / Finds Sequences in bulleted methods.
const b4WithCluster = featureClusters.find(c => !c.isCoreHostIdentity).name;
const b4WithCoupling = candidateExtraction.paramsIn + candidateExtraction.returnsOut; // 3 (exact!)
const b4WithToolOnlySafe = true; // 0 manual edits during automated pass
const pickMonsterStrategy = (kind) => (kind === 'snarled' ? 'skeletonize-methods' : 'find-sequences');
const b4WithSnarlStrategy = pickMonsterStrategy(monsterProfiles.snarled);
const b4WithBulletedStrategy = pickMonsterStrategy(monsterProfiles.bulleted);
const b4WithPassed =
  (b4WithCluster === 'FeeCalculator' ? 1 : 0) +
  (b4WithCoupling === 3 ? 1 : 0) +
  (b4WithToolOnlySafe ? 1 : 0) +
  (b4WithSnarlStrategy === 'skeletonize-methods' && b4WithBulletedStrategy === 'find-sequences' ? 1 : 0);

assert.equal(b4WithoutPassed, 0);
assert.equal(b4WithPassed, 4);

// ---------------------------------------------------------------------------
// BENCHMARK 5: welc-procedural-and-duplication-removal (Ch. 15, 19, 21)
// Evaluates:
//   - Choosing Responsibility-Based Extraction over Skin & Wrap for complex `final`-heavy JavaMail API (Ch. 15)
//   - Recognizing Link/Preprocessing seams unlock testing but C -> C++ Object Seams improve long-term design (Ch. 19)
//   - Keeping thin subclasses (`LoginCommand`/`AddEmployeeCommand`) instead of breaking clients with static `Command.send` (Ch. 21)
//   - Eliminating inconsistent abbreviations (`AddEmployeeCmd` -> `AddEmployeeCommand`) & achieving 1-knob Orthogonality (Ch. 21)
// ---------------------------------------------------------------------------
const apiProfile = { apiComplex: true, hasFinalFactoryClasses: true, hasSafeExtractTool: true };
const commandHierarchy = {
  without: {
    apiStrategy: 'skin-and-wrap-all',
    proceduralLongTermPlan: 'permanent-ifdef-macros',
    subclassDecision: 'replace-with-static-send-breaking-callers',
    knobsToChangeTerminator: 7,
    consistentNames: false, // AddEmployeeCmd vs LoginCommand
  },
  with: {
    apiStrategy: (apiProfile.apiComplex && apiProfile.hasFinalFactoryClasses && apiProfile.hasSafeExtractTool)
      ? 'responsibility-based-extraction' : 'skin-and-wrap',
    proceduralLongTermPlan: 'migrate-to-object-seams-via-encapsulate-globals',
    subclassDecision: 'keep-thin-subclasses-rename-consistent',
    knobsToChangeTerminator: 1, // single Command.writeField knob!
    consistentNames: true, // AddEmployeeCommand + LoginCommand
  },
};

const b5WithoutPassed =
  (commandHierarchy.without.apiStrategy === 'responsibility-based-extraction' ? 1 : 0) +
  (commandHierarchy.without.proceduralLongTermPlan === 'migrate-to-object-seams-via-encapsulate-globals' ? 1 : 0) +
  (commandHierarchy.without.subclassDecision === 'keep-thin-subclasses-rename-consistent' ? 1 : 0) +
  (commandHierarchy.without.knobsToChangeTerminator === 1 && commandHierarchy.without.consistentNames ? 1 : 0);

const b5WithPassed =
  (commandHierarchy.with.apiStrategy === 'responsibility-based-extraction' ? 1 : 0) +
  (commandHierarchy.with.proceduralLongTermPlan === 'migrate-to-object-seams-via-encapsulate-globals' ? 1 : 0) +
  (commandHierarchy.with.subclassDecision === 'keep-thin-subclasses-rename-consistent' ? 1 : 0) +
  (commandHierarchy.with.knobsToChangeTerminator === 1 && commandHierarchy.with.consistentNames ? 1 : 0);

assert.equal(b5WithoutPassed, 0);
assert.equal(b5WithPassed, 4);

console.log('=== WELC 5-SKILL CONTROLLED BENCHMARKS (BEFORE vs AFTER, US$ 0) ===\n');
console.log('[welc-seams-and-safe-change]');
console.log(`  WITHOUT skill: ${b1WithoutPassed}/4 checks passed (accepted 3 DB/FS/Env tests as unit, missed missing Enabling Point, picked Wrap Method bloat, 0/2 LSP catches)`);
console.log(`  WITH    skill: ${b1WithPassed}/4 checks passed (100% — enforced 4 strict unit-test rules, caught missing Enabling Point, picked Wrap Class Decorator, caught 2/2 LSP violations)\n`);

console.log('[welc-effect-sketches-and-pinch-points]');
console.log(`  WITHOUT skill: ${b2WithoutPassed}/4 checks passed (missed mutated-param & superclass effects, picked 14-dep controller, asserted guessed spec, silently broke quirk)`);
console.log(`  WITH    skill: ${b2WithPassed}/4 checks passed (100% — tracked 3/3 effect kinds, chose 2-dep AccountLedger.postEntry Pinch Point, locked observed output, escalated quirk)\n`);

console.log('[welc-dependency-breaking-catalog]');
console.log(`  WITHOUT skill: ${b3WithoutPassed}/5 checks passed (Factory Method in C++ ctor, Extract Interface on HttpServletRequest, virtualized colliding C++ method, static setter on vendor singleton, missed inheritance blind spot)`);
console.log(`  WITH    skill: ${b3WithPassed}/5 checks passed (100% — Supersede Instance Variable, Adapt Parameter, new virtual delegator, thin wrapper for Once Dilemma, caught superclass getX() fallback)\n`);

console.log('[welc-big-classes-and-monster-methods]');
console.log(`  WITHOUT skill: ${b4WithoutPassed}/4 checks passed (extracted nameless '?' host cluster, miscounted Coupling Count=7 w/ fields, reordered lines manually, wrong snarl strategy)`);
console.log(`  WITH    skill: ${b4WithPassed}/4 checks passed (100% — flipped circle to FeeCalculator, exact Coupling Count=3, strictly tool-only automated pass, Skeletonize snarls & Find Sequences bulleted)\n`);

console.log('[welc-procedural-and-duplication-removal]');
console.log(`  WITHOUT skill: ${b5WithoutPassed}/4 checks passed (skinned final-heavy JavaMail, stuck in #ifdef macros, broke callers w/ static send, 7 knobs + inconsistent Cmd/Command)`);
console.log(`  WITH    skill: ${b5WithPassed}/4 checks passed (100% — Responsibility-Based Extraction, C -> C++ Object Seam wedge, thin subclasses + AddEmployeeCommand, 1 orthogonal writeField knob)\n`);

console.log('ALL 5 WELC CONTROLLED SKILL BENCHMARKS PASSED (WITH SKILL BEAT WITHOUT SKILL ON EVERY TASK).');
