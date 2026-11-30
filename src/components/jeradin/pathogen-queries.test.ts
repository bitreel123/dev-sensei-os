import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pathogenQueriesForDate, pathogenQueryPool } from './pathogen-queries';

describe('pathogenQueriesForDate', () => {
  it('starts with four distinct diseases at the epoch', () => {
    assert.deepEqual(pathogenQueriesForDate(new Date(0)), ['Malaria', 'Dengue virus', 'Tuberculosis', 'Influenza virus']);
  });

  it('wraps around the pool without repeating a disease', () => {
    const queries = pathogenQueriesForDate(new Date((pathogenQueryPool.length - 1) * 86_400_000));
    assert.equal(new Set(queries).size, 4);
    assert.equal(queries[0], pathogenQueryPool[pathogenQueryPool.length - 1]);
    assert.deepEqual(queries.slice(1), [...pathogenQueryPool.slice(0, 3)]);
  });
});
