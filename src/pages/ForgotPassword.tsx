import { useState } from "react";
import { Link } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Logo } from "@/components/AppShell";
import { Spinner } from "@/components/Loader";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMsg("Reset link sent. Check your inbox.");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message.replace("Firebase: ", "") : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-strong w-full max-w-md rounded-2xl p-8">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={40} />
          <h1 className="font-display text-2xl font-semibold">Forgot password</h1>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input
            className="input"
            required
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {msg && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
              {msg}
            </div>
          )}
          {err && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {err}
            </div>
          )}
          <button disabled={busy} className="btn-primary w-full">
            {busy ? <Spinner size={16} /> : "Send reset link"}
          </button>
        </form>
        <div className="mt-5 text-center text-sm">
          <Link to="/login" className="text-[var(--primary)]">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
