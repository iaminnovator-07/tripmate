import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { ref as sRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { useAuthStore } from "@/store/auth";
import { Spinner } from "@/components/Loader";
import { randomCode } from "@/lib/utils";

export default function CreateTrip() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user)!;
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [budget, setBudget] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const code = randomCode(6);
      const ref = await addDoc(collection(db, "trips"), {
        name: name.trim(),
        description: desc.trim(),
        budget: budget ? Number(budget) : null,
        startDate: start || null,
        endDate: end || null,
        joinCode: code,
        ownerId: user.uid,
        memberIds: [user.uid],
        members: {
          [user.uid]: {
            uid: user.uid,
            fullName: user.fullName,
            email: user.email,
            photoURL: user.photoURL ?? null,
            upiId: user.upiId ?? null,
          },
        },
        createdAt: serverTimestamp(),
      });
      if (image) {
        const r = sRef(storage, `trips/${ref.id}/cover_${Date.now()}`);
        await uploadBytes(r, image);
        const url = await getDownloadURL(r);
        const { updateDoc, doc } = await import("firebase/firestore");
        await updateDoc(doc(db, "trips", ref.id), { imageURL: url });
      }
      navigate(`/trips/${ref.id}`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to create trip");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-2xl font-semibold">Create a new trip</h1>
      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
        Set up the basics — you can edit later.
      </p>

      <form onSubmit={submit} className="glass mt-6 space-y-3 rounded-2xl p-6">
        <input
          className="input"
          required
          placeholder="Trip name (e.g. Goa 2026)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          className="input min-h-[80px]"
          placeholder="Short description (optional)"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-[var(--muted-foreground)]">Start date</span>
            <input
              type="date"
              className="input"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-[var(--muted-foreground)]">End date</span>
            <input
              type="date"
              className="input"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
        </div>
        <input
          className="input"
          type="number"
          min="0"
          placeholder="Budget (optional)"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
        />
        <label className="block">
          <span className="mb-1 block text-xs text-[var(--muted-foreground)]">
            Cover image (optional)
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-[var(--muted-foreground)] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white"
          />
        </label>
        {err && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {err}
          </div>
        )}
        <button disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner size={16} /> : "Create trip"}
        </button>
      </form>
    </div>
  );
}
