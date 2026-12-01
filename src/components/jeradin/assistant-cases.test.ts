import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { citedSources, retrievalQuery, type AssistantSource } from '@/lib/assistant';
import { caseNewsTerms } from '@/lib/case-news';

const src = (n: number): AssistantSource => ({ n, title: `T${n}`, journal: 'J', year: '2025', authors: '', url: 'https://europepmc.org', evidenceId: null });

test('keeps only sources the answer actually cites', () => {
    assert.deepEqual(citedSources('Platelets fall [1][3]. Unknown [9].', [src(1), src(2), src(3)]).map(s => s.n), [1, 3]);
});
test('builds an open-access query from the meaningful words', () => {
    const q = retrievalQuery('How does dengue virus affect the liver?');
    assert.ok(q.includes('"dengue"'));
    assert.ok(q.includes('"liver"'));
    assert.ok(!q.includes('"does"'));
    assert.ok(q.includes('OPEN_ACCESS:Y'));
});

test('maps scientific pathogen names to outbreak report terms', () => {
    assert.deepEqual(caseNewsTerms(['SARS-CoV-2', 'Vibrio cholerae'], ''), ['COVID-19', 'cholera']);
});
test('falls back to diseases named in the title', () => {
    assert.deepEqual(caseNewsTerms([], 'Measles outbreak in schools'), ['measles']);
});
