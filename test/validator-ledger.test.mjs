// Unit tests for the strict Step 4 book ledger completeness validator.
// Proves that missing/null/pending/invalid statuses or missing metadata in active/completed
// chapters HARD-FAIL validation, while valid ledgers (and inventory-only inactive chapters) PASS.
import assert from 'node:assert/strict';
import { validateBookLedgerObject } from '../scripts/validate-knowledge.mjs';

function runLedgerCheck(ledger, extractedChapters = new Set()) {
  const errors = [];
  const stats = validateBookLedgerObject(
    ledger,
    'test-ledger.json',
    extractedChapters,
    (_label, msg) => errors.push(msg)
  );
  return { errors, stats };
}

// 1. Valid active chapter (all 3 statuses: extracted, merged, skipped) + inactive chapter with null status -> PASS
{
  const { errors, stats } = runLedgerCheck({
    bookId: 'sample',
    activeChapters: [5],
    completedChapters: [],
    items: [
      { id: 'ch01-sec-1-1', chapterNum: 1, kind: 'section', printedPage: 1, pdfPage: 6, status: null, targetPath: null, mergedInto: null, skipReason: null },
      { id: 'ch05-sec-5-1', chapterNum: 5, kind: 'section', printedPage: 166, pdfPage: 171, status: 'extracted', targetPath: 'chapters/ch05.json#sections[0]', mergedInto: null, skipReason: null },
      { id: 'ch05-subh-1', chapterNum: 5, kind: 'subheading', printedPage: 167, pdfPage: 172, status: 'merged', targetPath: null, mergedInto: 'ch05-sec-5-1', skipReason: null },
      { id: 'ch05-subh-2', chapterNum: 5, kind: 'subheading', printedPage: 168, pdfPage: 173, status: 'merged into ch05-sec-5-1', targetPath: null, mergedInto: null, skipReason: null },
      { id: 'ch05-note-1', chapterNum: 5, kind: 'concept', printedPage: 169, pdfPage: 174, status: 'skipped', targetPath: null, mergedInto: null, skipReason: 'Editorial humor footnote with no technical content.' },
    ],
  });
  assert.equal(errors.length, 0, `Expected 0 errors, got: ${errors.join('; ')}`);
  assert.equal(stats.activeTotal, 4);
  assert.equal(stats.extracted, 1);
  assert.equal(stats.merged, 2);
  assert.equal(stats.skipped, 1);
}

// 2. Active chapter item with status=null -> MUST FAIL
{
  const { errors } = runLedgerCheck({
    bookId: 'sample',
    activeChapters: [5],
    items: [
      { id: 'ch05-sec-5-1', chapterNum: 5, kind: 'section', printedPage: 166, pdfPage: 171, status: null },
    ],
  });
  assert.ok(errors.some(e => e.includes('missing/invalid status')), `Expected status failure, got: ${errors}`);
}

// 3. Active chapter item with status="pending" -> MUST FAIL
{
  const { errors } = runLedgerCheck({
    bookId: 'sample',
    completedChapters: [5],
    items: [
      { id: 'ch05-sec-5-1', chapterNum: 5, kind: 'section', printedPage: 166, pdfPage: 171, status: 'pending' },
    ],
  });
  assert.ok(errors.some(e => e.includes('missing/invalid status')), `Expected pending failure, got: ${errors}`);
}

// 4. Extracted chapter discovered on disk even if omitted from activeChapters -> MUST FAIL if items lack status
{
  const { errors } = runLedgerCheck(
    {
      bookId: 'sample',
      activeChapters: [],
      items: [
        { id: 'ch05-fig-5-1', chapterNum: 5, kind: 'figure', printedPage: 166, pdfPage: 171, status: null },
      ],
    },
    new Set([5])
  );
  assert.ok(errors.some(e => e.includes('missing/invalid status')), `Expected disk-discovered chapter failure, got: ${errors}`);
}

// 5. Skipped item without reason -> MUST FAIL
{
  const { errors } = runLedgerCheck({
    bookId: 'sample',
    activeChapters: [5],
    items: [
      { id: 'ch05-con-1', chapterNum: 5, kind: 'concept', printedPage: 169, pdfPage: 174, status: 'skipped', skipReason: 'short' },
    ],
  });
  assert.ok(errors.some(e => e.includes('skipReason')), `Expected skipReason failure, got: ${errors}`);
}

// 6. Merged item pointing to non-existent target id -> MUST FAIL
{
  const { errors } = runLedgerCheck({
    bookId: 'sample',
    activeChapters: [5],
    items: [
      { id: 'ch05-subh-1', chapterNum: 5, kind: 'subheading', printedPage: 167, pdfPage: 172, status: 'merged', mergedInto: 'does-not-exist' },
    ],
  });
  assert.ok(errors.some(e => e.includes('unknown ledger item id')), `Expected mergedInto target failure, got: ${errors}`);
}

// 7. Extracted item missing targetPath -> MUST FAIL
{
  const { errors } = runLedgerCheck({
    bookId: 'sample',
    activeChapters: [5],
    items: [
      { id: 'ch05-sec-5-1', chapterNum: 5, kind: 'section', printedPage: 166, pdfPage: 171, status: 'extracted', targetPath: '' },
    ],
  });
  assert.ok(errors.some(e => e.includes('missing non-empty targetPath')), `Expected targetPath failure, got: ${errors}`);
}

console.log('ALL 7 STRICT LEDGER VALIDATOR TESTS PASSED.');
