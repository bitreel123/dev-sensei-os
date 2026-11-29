import { useState } from "react";
import { initializePaddle, getPaddleCheckout } from "@/lib/paddle";

type OpenOptions = {
  priceId: string;
  customerEmail?: string;
  successUrl?: string;
};

export function usePaddleCheckout() {
  const [loading, setLoading] = useState(false);

  async function openCheckout(opts: OpenOptions) {
    setLoading(true);
    try {
      await initializePaddle();
      const { paddlePriceId, userId, checkoutSig } = await getPaddleCheckout(opts.priceId);
      window.Paddle.Checkout.open({
        items: [{ priceId: paddlePriceId, quantity: 1 }],
        customer: opts.customerEmail ? { email: opts.customerEmail } : undefined,
        customData: { userId, checkoutSig },
        settings: {
          displayMode: "overlay",
          successUrl:
            opts.successUrl ||
            `${window.location.origin}/pricing?checkout=success`,
          allowLogout: false,
          variant: "one-page",
        },
      });
    } finally {
      setLoading(false);
    }
  }

  return { openCheckout, loading };
}
