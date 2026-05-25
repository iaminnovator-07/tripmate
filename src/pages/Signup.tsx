import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { ref as sRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";
import { Logo } from "@/components/AppShell";
import { Spinner } from "@/components/Loader";

export default function Signup() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [upiId, setUpiId] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (password.length < 6) {
      setErr("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      let photoURL: string | undefined;
      if (photo) {
        const r = sRef(storage, `avatars/${cred.user.uid}/${Date.now()}_${photo.name}`);
        await uploadBytes(r, photo);
        photoURL = await getDownloadURL(r);
      }
      await updateProfile(cred.user, { displayName: fullName, photoURL });
      await setDoc(doc(db, "users", cred.user.uid), {
        fullName,
        email: email.trim(),
        photoURL: photoURL ?? null,
        upiId: upiId.trim() || null,
        createdAt: serverTimestamp(),
      });
      navigate("/dashboard", { replace: true });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Signup failed";
      setErr(msg.replace("Firebase: ", ""));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-strong w-full max-w-md rounded-2xl p-8">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={40} />
          <div>
            <h1 className="font-display text-2xl font-semibold">Create account</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Start splitting smarter with Sygnix
            </p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input
            className="input"
            required
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <input
            className="input"
            required
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            className="input"
            required
            type="password"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
          <input
            className="input"
            placeholder="UPI ID (optional, e.g. you@upi)"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
          />
          <label className="block">
            <span className="mb-1 block text-xs text-[var(--muted-foreground)]">
              Profile image (optional)
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-[var(--muted-foreground)] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white"
            />
          </label>
          {err && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {err}
            </div>
          )}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Spinner size={16} /> : "Create account"}
          </button>
        </form>
        <div className="mt-5 text-center text-sm">
          <span className="text-[var(--muted-foreground)]">Already have one? </span>
          <Link to="/login" className="text-[var(--primary)]">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
