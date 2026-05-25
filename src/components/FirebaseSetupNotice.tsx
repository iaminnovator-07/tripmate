import { firebaseConfigured } from "../lib/firebase";
import { Logo } from "./AppShell";

/** Shown when VITE_FIREBASE_* env vars are missing. */
export function FirebaseSetupNotice() {
  if (firebaseConfigured) return null;
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-strong w-full max-w-xl rounded-2xl p-8">
        <div className="mb-5 flex items-center gap-3">
          <Logo size={40} />
          <div>
            <h1 className="font-display text-2xl font-semibold">Sygnix</h1>
            <p className="text-xs text-[var(--muted-foreground)]">Made by Sygnix</p>
          </div>
        </div>
        <h2 className="text-lg font-semibold">Connect Firebase to continue</h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Sygnix uses Firebase for auth, realtime data, and storage. Add the following environment
          variables, then reload.
        </p>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm">
          <li>Create a Firebase project & a Web App in the Firebase console.</li>
          <li>
            Enable <b>Email/Password</b> auth, <b>Firestore</b>, and <b>Storage</b>.
          </li>
          <li>
            Add these to your project env (e.g.{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5">.env</code>):
          </li>
        </ol>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-black/40 p-4 text-xs leading-relaxed">
          {`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`}
        </pre>
        <p className="mt-4 text-xs text-[var(--muted-foreground)]">
          Then create the demo accounts in Firebase Auth:
          <br />• demo@sygnix.app / demo123
          <br />• test@sygnix.app / test123
        </p>
      </div>
    </div>
  );
}
