import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/jeradin/logo";
import { motion } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";

function safeNext(v: unknown): string | null {
  if (typeof v !== "string") return null;
  return /^\/(?![\/\\])[^\\\s]*$/.test(v) ? v : null;
}

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create your Jeradin account" },
      { name: "description", content: "Get 5 free credits. No card required." },
      { property: "og:title", content: "Create your Jeradin account" },
      { property: "og:description", content: "Get 5 free credits. No card required." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { next?: string } => { const n = safeNext(s.next); return n ? { next: n } : {}; },
  component: SignupPage,
});

function SignupPage() {
  const search = Route.useSearch();
  const next = search.next ?? "/chat";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState<string | null>(null);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") window.location.href = next;
    });
    return () => sub.subscription.unsubscribe();
  }, [next]);

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}${next}` },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    if (!data.session) {
      setCheckEmail(email);
      toast.success("Check your email to confirm your account");
      return;
    }
    toast.success("Account created");
    window.location.href = next;
  }


  async function signInGoogle() {
    const backTo = `${window.location.origin}/login?next=${encodeURIComponent(next)}`;
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: backTo });
    if (result.error) toast.error(result.error.message ?? "Sign in failed");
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
            Create account
          </h1>
        </div>
        <p className="mt-2 text-center text-[12px] text-foreground/55">
          5 free credits · No card required
        </p>

        {checkEmail ? (
          <div className="mt-8 border border-foreground/25 p-5 text-center space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-foreground">
              Confirm your email
            </div>
            <p className="text-[13px] text-foreground/70">
              We sent a confirmation link to <span className="text-foreground">{checkEmail}</span>. Click it to activate your account, then sign in.
            </p>
            <Link
              to="/login"
              search={{}}
              className="inline-block mt-2 border border-foreground/25 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.22em] hover:bg-foreground hover:text-background transition-colors"
            >
              Go to sign in
            </Link>
          </div>
        ) : (
        <>


        <button
          onClick={signInGoogle}
          className="mt-8 w-full border border-foreground/25 px-4 py-3 font-mono text-[11px] uppercase tracking-[0.22em] hover:bg-foreground hover:text-background transition-colors"
        >
          Continue with Google
        </button>

        <button
          onClick={() => { window.location.href = `/api/public/github/authorize?mode=login&return_to=${encodeURIComponent(next)}`; }}
          className="mt-2 w-full border border-foreground/25 px-4 py-3 font-mono text-[11px] uppercase tracking-[0.22em] hover:bg-foreground hover:text-background transition-colors inline-flex items-center justify-center gap-2"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden><path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 007.86 10.92c.58.1.79-.25.79-.55v-2.02c-3.2.7-3.88-1.36-3.88-1.36-.53-1.35-1.29-1.71-1.29-1.71-1.05-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.72 1.27 3.38.97.1-.75.4-1.27.74-1.56-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 015.79 0c2.2-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12v3.15c0 .3.21.66.8.55A11.5 11.5 0 0023.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>
          Continue with GitHub
        </button>

        <div className="my-5 flex items-center gap-3 text-foreground/40 text-[10px] uppercase tracking-[0.22em] font-mono">
          <span className="h-px flex-1 bg-foreground/10" /> or <span className="h-px flex-1 bg-foreground/10" />
        </div>

        <form onSubmit={signUp} className="space-y-3">
          <input
            type="email"
            required
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-background border border-foreground/25 px-3 py-3 text-[13px] focus:outline-none focus:border-foreground"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-background border border-foreground/25 px-3 py-3 text-[13px] focus:outline-none focus:border-foreground"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-foreground text-background px-4 py-3 font-mono text-[11px] uppercase tracking-[0.22em] hover:bg-foreground/90 disabled:opacity-50"
          >
            {loading ? "Creating…" : "Create account"}
          </button>
        </form>

        <div className="mt-6 text-center text-[12px] text-foreground/60">
          Have an account?{" "}
          <Link to="/login" search={{}} className="text-foreground underline underline-offset-2">
            Sign in
          </Link>
        </div>
        <div className="mt-2 text-center">
          <Link to="/" className="text-[11px] text-foreground/40 hover:text-foreground">
            ← Back home
          </Link>
        </div>
        </>
        )}
      </motion.div>

    </div>
  );
}
