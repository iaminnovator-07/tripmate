import { useState } from "react";
import {
  arrayRemove,
  arrayUnion,
  doc,
  updateDoc,
  deleteField,
  getDocs,
  collection,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Trip } from "@/lib/types";
import { Avatar } from "@/components/Avatar";
import { Spinner } from "@/components/Loader";
import { useAuthStore } from "@/store/auth";
import { X, UserPlus, Copy, Check } from "lucide-react";

export default function MembersPanel({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const me = useAuthStore((s) => s.user)!;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const inviteUrl = `${window.location.origin}/join/${trip.joinCode}`;

  const copyLink = async () => {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const addByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const q = query(collection(db, "users"), where("email", "==", email.trim().toLowerCase()));
      const snap = await getDocs(q);
      if (snap.empty) throw new Error("No Sygnix user with that email. Ask them to sign up first.");
      const u = snap.docs[0];
      const data = u.data() as {
        fullName: string;
        email: string;
        photoURL?: string;
        upiId?: string;
      };
      if (trip.memberIds.includes(u.id)) throw new Error("Already a member.");
      await updateDoc(doc(db, "trips", trip.id), {
        memberIds: arrayUnion(u.id),
        [`members.${u.id}`]: {
          uid: u.id,
          fullName: data.fullName,
          email: data.email,
          photoURL: data.photoURL ?? null,
          upiId: data.upiId ?? null,
        },
      });
      setEmail("");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const removeMember = async (uid: string) => {
    if (uid === trip.ownerId) return;
    if (!confirm("Remove this member?")) return;
    await updateDoc(doc(db, "trips", trip.id), {
      memberIds: arrayRemove(uid),
      [`members.${uid}`]: deleteField(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur"
      onClick={onClose}
    >
      <div
        className="glass-strong w-full max-w-md rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Members</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5">
            <X size={16} />
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-xs text-[var(--muted-foreground)]">Invite link</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="flex-1 truncate text-xs">{inviteUrl}</code>
            <button onClick={copyLink} className="btn-ghost !px-2 !py-1.5">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            Or share code: <b className="tracking-widest">{trip.joinCode}</b>
          </p>
        </div>

        <form onSubmit={addByEmail} className="mb-4 flex gap-2">
          <input
            className="input"
            type="email"
            placeholder="invite by email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button disabled={busy || !email} className="btn-primary inline-flex items-center gap-1">
            {busy ? <Spinner size={14} /> : <UserPlus size={14} />}
          </button>
        </form>
        {err && <p className="mb-3 text-xs text-red-300">{err}</p>}

        <ul className="space-y-2">
          {Object.values(trip.members).map((m) => (
            <li key={m.uid} className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
              <Avatar name={m.fullName} src={m.photoURL} />
              <div className="flex-1 min-w-0">
                <div className="truncate text-sm font-medium">
                  {m.fullName} {m.uid === trip.ownerId && <span className="chip ml-1">owner</span>}
                </div>
                <div className="truncate text-xs text-[var(--muted-foreground)]">{m.email}</div>
              </div>
              {m.uid !== trip.ownerId && me.uid === trip.ownerId && (
                <button
                  onClick={() => removeMember(m.uid)}
                  className="text-xs text-red-300 hover:text-red-200"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
