import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanDataset } from '../lib/clean.ts';
import { parseCSV, exportCSV } from '../lib/audit.ts';

const rules = { labelColumn: 'label', allowedLabels: ['ok'] };
test('cleaning excludes overlapping issues once and preserves the original', () => {
  const source = parseCSV('id,label,note\n1,ok, hello \n2,bad,\n2,bad,\n3,ok,world');
  const snapshot = structuredClone(source);
  const result = cleanDataset(source, rules, { trim: true, remove: ['missing', 'duplicate', 'invalid-label'] });
  assert.equal(result.removed, 2);
  assert.equal(result.trimmedCells, 1);
  assert.equal(result.report.quality, 100);
  assert.deepEqual(result.dataset.rows, [['1', 'ok', 'hello'], ['3', 'ok', 'world']]);
  assert.deepEqual(source, snapshot);
  assert.deepEqual(parseCSV(exportCSV(result.dataset.headers, result.dataset.rows, false)), result.dataset);
});
test('selective cleaning retains unchecked issues and first duplicate occurrence', () => {
  const source = parseCSV('id,label\n1,bad\n1,bad\n2,ok');
  const result = cleanDataset(source, rules, { trim: false, remove: ['duplicate'] });
  assert.equal(result.removed, 1);
  assert.deepEqual(result.dataset.rows, [['1', 'bad'], ['2', 'ok']]);
  assert.equal(result.report.counts['invalid-label'], 1);
});
test('disabled recipe is lossless; a recipe can yield an empty result', () => {
  const source = parseCSV('label,note\nbad,  hello  ');
  const unchanged = cleanDataset(source, rules, { trim: false, remove: [] });
  assert.deepEqual(unchanged.dataset, source);
  assert.equal(unchanged.trimmedCells, 0);
  const empty = cleanDataset(source, rules, { trim: false, remove: ['invalid-label'] });
  assert.equal(empty.dataset.rows.length, 0);
  assert.equal(empty.report.quality, 0);
});
