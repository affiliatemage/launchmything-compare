import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparisonQuery, comparisonRows, examplePairs, searchChoices, selection } from './compare.mjs';

function product(id, slug, category, type = 'apps') {
  return { id, slug, type, data: { name: slug, category } };
}
const a = product(1, 'ink & paper', 'Notes');
const b = product(2, 'quick-capture', 'Notes');
const c = product(3, 'green-room', 'Audio');
const site = product(4, 'green-room', 'Audio', 'websites');
const items = Object.freeze([a, c, site, b]);

test('pairs prefer the same category, suppress reversals and respect limits', () => {
  assert.deepEqual(examplePairs(items, 'apps', 1), [[a, b]]);
  assert.deepEqual(examplePairs([a, b], 'apps'), [[a, b]]);
  assert.deepEqual(examplePairs(items, 'apps', 0), []);
  assert.deepEqual(selection(items, 'type=apps').chosen, [a, b]);
});

test('share links preserve special characters and type-scoped slugs', () => {
  const query = comparisonQuery(a, c);
  assert.match(query, /%26/);
  assert.deepEqual(selection(items, query).chosen, [a, c]);
  assert.equal(selection(items, 'type=websites&right=green-room').chosen[1], site);
});

test('an obsolete or cross-type slug leaves its side open', () => {
  const result = selection(items, 'type=websites&left=green-room&right=quick-capture');
  assert.deepEqual(result.chosen, [site, null]);
  assert.match(result.error, /unavailable/);
  assert.throws(() => comparisonQuery(a, site), TypeError);
});

test('a duplicate choice keeps the left entry, including aliases', () => {
  const alias = product(1, 'old-name', 'Notes');
  const result = selection([...items, alias], 'type=apps&left=old-name&right=ink+%26+paper');
  assert.deepEqual(result.chosen, [alias, null]);
  assert.match(result.error, /different/);
  assert.throws(() => comparisonRows(a, alias), TypeError);
});

test('empty results remain empty and ambiguous catalogues fail explicitly', () => {
  assert.deepEqual(selection([], 'type=apps').chosen, [null, null]);
  assert.throws(() => selection([a, a], 'type=apps'), TypeError);
  assert.throws(() => selection(items, ''), TypeError);
});

test('picker matches every term, ignoring case and existing choices', () => {
  assert.deepEqual(searchChoices(items, 'apps', '  NOTES   capture '), [b]);
  assert.deepEqual(searchChoices(items, 'apps', 'Notes', [a, null]), [b]);
});

test('feature order, case and repeated spaces do not create differences', () => {
  const x = { ...a, data: { features: ['Inline tags', 'Search'], pricing: 'free' } };
  const y = { ...b, data: { features: ['SEARCH', 'inline  tags'], pricing: ' FREE ' } };
  assert.deepEqual(comparisonRows(x, y, { differencesOnly: true }), []);
  assert.equal(comparisonRows(x, y).length, 2);
});

test('preserves zero, false and fields available on only one side', () => {
  const x = { ...a, data: { fields: { Cost: 0, Offline: false } } };
  const y = { ...b, data: { fields: { Export: 'CSV' } } };
  assert.deepEqual(comparisonRows(x, y).map(r => [r.left, r.right]),
    [['0', 'Not listed'], ['false', 'Not listed'], ['Not listed', 'CSV']]);
});
