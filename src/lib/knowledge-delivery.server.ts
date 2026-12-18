/** Each request, including a section retry, must pay before receiving results. */
export function createKnowledgeDeliveryGate(charge: () => Promise<{ ok: boolean }>) {
  let payment: Promise<void> | undefined;
  return async () => {
    payment ??= charge().then((result) => {
      if (!result.ok) throw new Error('Unable to charge this report. Please check your credits and try again.');
    });
    await payment;
  };
}