import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { LogoMark } from "@/components/jeradin/logo";
import { motion } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password · Jeradin" },
      { name: "description", content: "Reset your Jeradin account password." },
      { property: "og:title", content: "Reset password · Jeradin" },
      { property: "og:description", content: "Reset your Jeradin account password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setSent(true);
    toast.success("Reset email sent — check your inbox");
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm"
      >
        <div className="flex items-center gap-3 justify-center">
          <LogoMark className="h-7 w-7 text-foreground" />
          <h1
            className="text-[32px] tracking-[-0.02em]"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            Reset password
          </h1>
        </div>
        <p className="mt-2 text-center text-[12px] text-foreground/55">
          We'll email you a link to set a new password.
        </p>

        {sent ? (
          <div className="mt-8 border border-foreground/25 p-5 text-[13px] text-foreground/80">
            If <span className="text-foreground">{email}</span> matches an account, a reset link is on
            its way. It expires in 1 hour.
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-3">
            <input
              type="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-background border border-foreground/25 px-3 py-3 text-[13px] focus:outline-none focus:border-foreground"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-foreground text-background px-4 py-3 font-mono text-[11px] uppercase tracking-[0.22em] hover:bg-foreground/90 disabled:opacity-50"
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-[12px] text-foreground/60">
          Remembered it?{" "}
          <Link to="/login" search={{}} className="text-foreground underline underline-offset-2">
            Sign in
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
