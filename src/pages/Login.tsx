import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Logo } from "@/components/AppShell";
import { Spinner } from "@/components/Loader";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      await setPersistence(auth, browserLocalPersistence);
      await signInWithEmailAndPassword(auth, email.trim(), password);
      navigate(from, { replace: true });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Login failed";
      setErr(msg.replace("Firebase: ", ""));
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (which: 1 | 2) => {
    setEmail(which === 1 ? "demo@sygnix.app" : "test@sygnix.app");
    setPassword(which === 1 ? "demo123" : "test123");
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-strong w-full max-w-md rounded-2xl p-8">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={40} />
          <div>
            <h1 className="font-display text-2xl font-semibold">Welcome back</h1>
            <p className="text-xs text-[var(--muted-foreground)]">Sign in to your Sygnix account</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            required
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            type="password"
            required
            className="input"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />

          {err && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {err}
            </div>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Spinner size={16} /> : "Sign in"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-sm">
          <Link to="/forgot" className="text-[var(--muted-foreground)] hover:text-white">
            Forgot password?
          </Link>
          <Link to="/signup" className="text-[var(--primary)]">
            Create account
          </Link>
        </div>

        <div className="mt-6 rounded-xl border border-white/5 bg-white/5 p-3">
          <p className="mb-2 text-xs text-[var(--muted-foreground)]">Demo accounts</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fillDemo(1)}
              className="btn-ghost flex-1 !py-2 text-xs"
            >
              demo@sygnix.app
            </button>
            <button
              type="button"
              onClick={() => fillDemo(2)}
              className="btn-ghost flex-1 !py-2 text-xs"
            >
              test@sygnix.app
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] uppercase tracking-[0.25em] text-[var(--muted-foreground)]">
          Made by Sygnix
        </p>
      </div>
    </div>
  );
}
