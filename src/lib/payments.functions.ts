import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getPlanEntry } from "@/lib/plan-map";

// Signed-in only: resolves a known plan price and issues a checkout token bound to the caller,
// so the payment webhook only credits the account that actually started checkout.
export const resolvePaddlePrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { priceId: string; environment: "sandbox" | "live" }) => {
    if (typeof data?.priceId !== "string" || !getPlanEntry(data.priceId)) throw new Error("Unknown price");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    return { priceId: data.priceId, environment: data.environment };
  })
  .handler(async ({ data, context }) => {
    const { gatewayFetch, signCheckoutUser } = await import("@/lib/paddle.server");
    const response = await gatewayFetch(
      data.environment,
      `/prices?external_id=${encodeURIComponent(data.priceId)}`,
    );
    const result: { data?: Array<{ id: string }> } = await response.json();
    if (!result.data?.length) throw new Error("Price not available");
    return {
      paddlePriceId: result.data[0].id,
      userId: context.userId,
      checkoutSig: signCheckoutUser(data.environment, context.userId),
    };
  });
