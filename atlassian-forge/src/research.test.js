import { describe, test, expect } from 'bun:test';
import { retrieveResearch } from './research.js';

const paper = { title: 'Tuberculosis evidence', abstractText: '<p>This study describes tuberculosis drug resistance in a research cohort, not a treatment recommendation.</p>', isOpenAccess: 'Y', pmcid: 'PMC123', pubYear: '2025', doi: '10.123/example' };
describe('Rovo research retrieval', () => {
  test('returns the exact abstract excerpt with a numbered source link', async () => {
    const result = await retrieveResearch({ topic: 'tuberculosis' }, async () => ({ ok: true, json: async () => ({ resultList: { result: [paper] } }) }));
    expect(result.status).toBe('ok');
    expect(result.papers[0]?.quote).toBe('This study describes tuberculosis drug resistance in a research cohort, not a treatment recommendation.');
    expect(result.papers[0]?.link).toBe('https://europepmc.org/article/PMC/PMC123');
    expect(result.papers[0]?.citation).toBe(1);
    expect(result.papers[0]?.evidenceType).toBe('abstract');
  });
  test('never includes closed-access or missing-abstract papers', async () => {
    const result = await retrieveResearch({ topic: 'cancer' }, async () => ({ ok: true, json: async () => ({ resultList: { result: [{ ...paper, isOpenAccess: 'N' }, { ...paper, abstractText: '' }] } }) }));
    expect(result.status).toBe('no_results');
    expect(result.papers).toEqual([]);
  });
  test('bounds research output to eight papers', async () => {
    const result = await retrieveResearch({ topic: 'cancer' }, async () => ({ ok: true, json: async () => ({ resultList: { result: Array(12).fill(paper) } }) }));
    expect(result.papers).toHaveLength(8);
  });
  test('rejects empty and excessive topics without requesting evidence', async () => {
    let calls = 0;
    const fetcher = async () => { calls++; throw new Error('must not fetch'); };
    expect((await retrieveResearch({ topic: '' }, fetcher)).status).toBe('invalid_topic');
    expect((await retrieveResearch({ topic: 'a'.repeat(201) }, fetcher)).status).toBe('invalid_topic');
    expect(calls).toBe(0);
  });
  test('provider failures return no invented evidence', async () => {
    const result = await retrieveResearch({ topic: 'cancer' }, async () => { throw new Error('offline'); });
    expect(result.status).toBe('unavailable');
    expect(result.papers).toEqual([]);
  });
  test('keeps the open-access restriction outside user search words', async () => {
    let query = '';
    await retrieveResearch({ topic: 'cancer) OR OPEN_ACCESS:n' }, async (url) => {
      query = new URL(url).searchParams.get('query') || '';
      return { ok: true, json: async () => ({}) };
    });
    expect(query).toBe('(TITLE:"cancer" AND TITLE:"OPEN" AND TITLE:"ACCESS" AND TITLE:"n") AND OPEN_ACCESS:y');
  });
});
describe('Jira topic cleaning and brief', () => {
  const { cleanTopic, buildBrief } = require('./research.js');
  test('strips issue keys, brackets and fixes common typos', () => {
    expect(cleanTopic('KAN-1 Tuberclosis drug resistance (or Gliblastoma)')).toEqual(['tuberculosis', 'drug', 'resistance']);
  });
  test('brief lines are exact quotes of the returned papers', async () => {
    const result = await retrieveResearch({ topic: 'tuberculosis' }, async () => ({ ok: true, json: async () => ({ resultList: { result: [paper] } }) }));
    expect(result.brief.keyFindings[0].text).toBe(result.papers[0].quote);
    expect(result.papers[0].abstract).toContain(result.papers[0].quote);
    expect(buildBrief([])).toBeNull();
  });
});
