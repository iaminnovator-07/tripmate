import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, getDocs, query, where, doc, updateDoc, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/auth";
import { Spinner } from "@/components/Loader";

export default function JoinByCode() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user)!;
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const q = query(collection(db, "trips"), where("joinCode", "==", code.trim().toUpperCase()));
      const snap = await getDocs(q);
      if (snap.empty) throw new Error("No trip found with that code.");
      const tripDoc = snap.docs[0];
      const data = tripDoc.data() as { memberIds: string[] };
      if (!data.memberIds.includes(user.uid)) {
        await updateDoc(doc(db, "trips", tripDoc.id), {
          memberIds: arrayUnion(user.uid),
          [`members.${user.uid}`]: {
            uid: user.uid,
            fullName: user.fullName,
            email: user.email,
            photoURL: user.photoURL ?? null,
            upiId: user.upiId ?? null,
          },
        });
      }
      navigate(`/trips/${tripDoc.id}`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to join");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={join} className="space-y-2">
      <input
        className="input uppercase tracking-widest"
        placeholder="ABC123"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        maxLength={8}
      />
      {err && <p className="text-xs text-red-300">{err}</p>}
      <button disabled={busy || !code} className="btn-primary w-full text-sm">
        {busy ? <Spinner size={14} /> : "Join trip"}
      </button>
    </form>
  );
}
