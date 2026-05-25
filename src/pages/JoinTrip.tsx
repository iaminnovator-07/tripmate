import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { collection, getDocs, query, where, doc, updateDoc, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/auth";
import { FullPageLoader } from "@/components/Loader";

export default function JoinTrip() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { user, loading } = useAuthStore();
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate(`/login`, { state: { from: `/join/${code}` } });
      return;
    }
    (async () => {
      try {
        const q = query(
          collection(db, "trips"),
          where("joinCode", "==", (code ?? "").toUpperCase()),
        );
        const snap = await getDocs(q);
        if (snap.empty) {
          setErr("Trip not found.");
          return;
        }
        const t = snap.docs[0];
        const data = t.data() as { memberIds: string[] };
        if (!data.memberIds.includes(user.uid)) {
          await updateDoc(doc(db, "trips", t.id), {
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
        navigate(`/trips/${t.id}`, { replace: true });
      } catch (e: unknown) {
        setErr(e instanceof Error ? e.message : "Failed");
      }
    })();
  }, [code, user, loading, navigate]);

  if (err)
    return (
      <div className="glass mx-auto mt-20 max-w-md rounded-2xl p-6 text-center">
        <p className="font-semibold">Couldn't join trip</p>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">{err}</p>
      </div>
    );
  return <FullPageLoader label="Joining trip…" />;
}
