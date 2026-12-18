import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createKnowledgeDeliveryGate } from '../lib/knowledge-delivery.server';

test('a selected-section retry pays before any report is delivered', async () => {
  const events: string[] = [];
  const deliver = createKnowledgeDeliveryGate(async () => {
    events.push('charged');
    return { ok: true };
  });
  await deliver();
  events.push('section');
  assert.deepEqual(events, ['charged', 'section']);
});

test('parallel sections share one payment within a request', async () => {
  let charges = 0;
  const deliver = createKnowledgeDeliveryGate(async () => {
    charges += 1;
    return { ok: true };
  });
  await Promise.all([deliver(), deliver(), deliver()]);
  assert.equal(charges, 1);
});

test('each repeated request is charged independently', async () => {
  let charges = 0;
  const charge = async () => { charges += 1; return { ok: true }; };
  await createKnowledgeDeliveryGate(charge)();
  await createKnowledgeDeliveryGate(charge)();
  assert.equal(charges, 2);
});

test('failed payment blocks every section without retrying the charge', async () => {
  let delivered = 0;
  let charges = 0;
  const deliver = createKnowledgeDeliveryGate(async () => {
    charges += 1;
    return { ok: false };
  });
  await Promise.allSettled([1, 2].map(async () => {
    await deliver();
    delivered += 1;
  }));
  assert.equal(delivered, 0);
  assert.equal(charges, 1);
});

test('a payment service error never delivers results', async () => {
  const deliver = createKnowledgeDeliveryGate(async () => { throw new Error('unavailable'); });
  await assert.rejects(deliver(), /unavailable/);
});