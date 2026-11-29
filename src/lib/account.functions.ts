import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Env = "sandbox" | "live";

// Open (create) a Paddle customer portal session for the caller's active subscription.
export const openBillingPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { environment: Env }) => data)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row } = await supabase
      .from("subscriptions")
      .select("paddle_customer_id, paddle_subscription_id")
      .eq("user_id", userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row?.paddle_customer_id) {
      throw new Error("No subscription found for this account.");
    }

    const { getPaddleClient } = await import("@/lib/paddle.server");
    const paddle = getPaddleClient(data.environment);
    const portal = await paddle.customerPortalSessions.create(row.paddle_customer_id, [
      row.paddle_subscription_id,
    ]);
    return { url: portal.urls.general.overview };
  });

// Cancel the caller's active subscription at period end (grace period).
export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { environment: Env }) => data)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row } = await supabase
      .from("subscriptions")
      .select("paddle_subscription_id, status")
      .eq("user_id", userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row?.paddle_subscription_id) throw new Error("No active subscription.");
    if (row.status === "canceled") return { alreadyCanceled: true };

    const { getPaddleClient } = await import("@/lib/paddle.server");
    const paddle = getPaddleClient(data.environment);
    await paddle.subscriptions.cancel(row.paddle_subscription_id, {
      effectiveFrom: "next_billing_period",
    });
    return { ok: true };
  });

// Opportunistically expire canceled subscriptions past their period end.
// The cron sweep runs every 15 min; this makes a returning user see Free immediately.
export const reconcileExpiredCanceled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Only the caller's own account is reconciled; the cron sweep handles everyone else.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: subs } = await supabaseAdmin
      .from("subscriptions")
      .select("environment")
      .eq("user_id", context.userId)
      .eq("status", "canceled")
      .lt("current_period_end", new Date().toISOString());
    const envs = Array.from(new Set((subs ?? []).map((s) => s.environment)));
    if (!envs.length) return { updated: 0 };
    const { data: rows } = await supabaseAdmin
      .from("user_credits")
      .update({ plan: "free", monthly_credits: 5, balance: 5, updated_at: new Date().toISOString() })
      .eq("user_id", context.userId)
      .in("environment", envs)
      .neq("plan", "free")
      .select("user_id");
    return { updated: rows?.length ?? 0 };
  });
