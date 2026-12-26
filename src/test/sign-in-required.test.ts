import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';

// Rule: nobody reads, searches, saves or exports anything on Jeradin without an account.
const files = ['health-evidence', 'publication-analysis', 'search-dossier', 'case-news', 'molecule', 'dataset-basket', 'assistant', 'review-run'];

for (const name of files) {
  test(`${name}: every server action checks the signed-in account`, () => {
    const source = readFileSync(`src/lib/${name}.functions.ts`, 'utf8');
    const actions = source.split('createServerFn(').slice(1);
    assert.ok(actions.length > 0);
    for (const action of actions) assert.ok((action.split('.handler(')[0] ?? '').includes('.middleware([requireSupabaseAuth])'), `${name} has an action open to visitors`);
  });
}
