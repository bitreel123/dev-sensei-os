import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

// Every Jeradin workspace page sits behind sign-in. The session lives in the browser,
// so this gate runs client-side only; server functions check the account again themselves.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login", search: { next: location.href } });
  },
  component: () => <Outlet />,
});
