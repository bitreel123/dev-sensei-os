import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { buildResearchQuery, newsMatches, type EvidenceEntry } from '../../lib/health-evidence';
import { searchGroups, splitByRecency } from '../../lib/search-terms';

test('an everyday question searches the condition under its lay and medical names, without filler words', () => {
  assert.deepEqual(searchGroups('How do human have Stomach ulcer'), [['stomach ulcer', 'gastric ulcer', 'peptic ulcer']]);
  assert.equal(buildResearchQuery('How do human have Stomach ulcer'), '((TITLE_ABS:"stomach ulcer" OR TITLE_ABS:"gastric ulcer" OR TITLE_ABS:"peptic ulcer")) AND OPEN_ACCESS:Y');
  assert.deepEqual(searchGroups('what causes stomach ulcers in children'), [['stomach ulcer', 'gastric ulcer', 'peptic ulcer'], ['children']]);
});
test('names that contain a filler word are kept whole, and a search of only filler words is not emptied', () => {
  assert.deepEqual(searchGroups('human papillomavirus vaccine'), [['hpv', 'human papillomavirus'], ['vaccine']]);
  assert.deepEqual(searchGroups('how do we'), [['how'], ['do'], ['we']]);
});
test('the fallback search drops the title and abstract restriction but keeps the same terms', () => {
  assert.equal(buildResearchQuery('heart attack aspirin', new Date(), true), '(("heart attack" OR "myocardial infarction") AND "aspirin") AND OPEN_ACCESS:Y');
});
test('a report matches when it uses the medical name for the searched condition', () => {
  const entry = { title: 'Peptic ulcer bleeding after surgery', summary: '' } as EvidenceEntry;
  assert.equal(newsMatches(entry, 'how do people get a stomach ulcer'), true);
  assert.equal(newsMatches(entry, 'heart attack'), false);
});
test('results from the last twelve months are listed as recent and earlier or undated ones as older', () => {
  const items = [{ published_at: '2026-06-01T00:00:00Z' }, { published_at: '2025-12-01T00:00:00Z' }, { published_at: null }];
  const { recent, older } = splitByRecency(items, '2026-12-26T00:00:00Z');
  assert.deepEqual(recent, [items[0]]);
  assert.deepEqual(older, [items[1], items[2]]);
});
