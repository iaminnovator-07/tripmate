import { useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { ref as sRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import type { Trip, Expense, ExpenseSplit } from "@/lib/types";
import { EXPENSE_CATEGORIES } from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { Avatar } from "@/components/Avatar";
import { Spinner } from "@/components/Loader";
import { equalSplit, round2 } from "@/lib/settlements";
import { formatCurrency, fmtDate } from "@/lib/utils";
import { Plus, Receipt, Trash2, X } from "lucide-react";

export default function ExpensesTab({ trip, expenses }: { trip: Trip; expenses: Expense[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Expenses
        </h2>
        <button
          onClick={() => setOpen(true)}
          className="btn-primary inline-flex items-center gap-2"
        >
          <Plus size={16} /> Add expense
        </button>
      </div>
      {expenses.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center">
          <Receipt size={28} className="mx-auto text-[var(--muted-foreground)]" />
          <p className="mt-2 font-medium">No expenses yet</p>
          <p className="text-sm text-[var(--muted-foreground)]">
            Add your first expense to start splitting.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {expenses.map((e) => (
            <ExpenseRow key={e.id} expense={e} trip={trip} />
          ))}
        </ul>
      )}
      {open && <AddExpenseModal trip={trip} onClose={() => setOpen(false)} />}
    </div>
  );
}

function ExpenseRow({ expense, trip }: { expense: Expense; trip: Trip }) {
  const me = useAuthStore((s) => s.user)!;
  const payer = trip.members[expense.paidBy];
  const myShare = expense.splits.find((s) => s.uid === me.uid)?.share ?? 0;

  const del = async () => {
    if (!confirm("Delete this expense?")) return;
    await deleteDoc(doc(db, "trips", expense.tripId, "expenses", expense.id));
  };

  return (
    <li className="glass flex items-center gap-3 rounded-xl p-3">
      <div className="rounded-lg bg-white/10 p-2 text-[var(--primary)]">
        <Receipt size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="truncate font-medium">{expense.title}</div>
          <div className="font-semibold">{formatCurrency(expense.amount)}</div>
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
          <div className="truncate">
            <span className="chip mr-1">{expense.category}</span>
            Paid by <b className="text-white">{payer?.fullName ?? "—"}</b> ·{" "}
            {fmtDate(expense.createdAt as { seconds: number } | null)}
          </div>
          <div>your share: {formatCurrency(myShare)}</div>
        </div>
      </div>
      {(me.uid === expense.createdBy || me.uid === trip.ownerId) && (
        <button
          onClick={del}
          className="text-[var(--muted-foreground)] hover:text-red-400"
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      )}
    </li>
  );
}

function AddExpenseModal({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const me = useAuthStore((s) => s.user)!;
  const memberList = Object.values(trip.members);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<(typeof EXPENSE_CATEGORIES)[number]>("Food");
  const [paidBy, setPaidBy] = useState(me.uid);
  const [participants, setParticipants] = useState<string[]>(memberList.map((m) => m.uid));
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const amt = Number(amount) || 0;
  const splits = useMemo<ExpenseSplit[]>(() => {
    if (splitMode === "equal") return equalSplit(amt, participants);
    return participants.map((uid) => ({ uid, share: round2(Number(custom[uid]) || 0) }));
  }, [amt, participants, splitMode, custom]);
  const splitSum = splits.reduce((s, x) => s + x.share, 0);
  const splitOk = Math.abs(splitSum - amt) < 0.05 && participants.length > 0;

  const toggle = (uid: string) =>
    setParticipants((p) => (p.includes(uid) ? p.filter((x) => x !== uid) : [...p, uid]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!splitOk) {
      setErr(`Splits (${splitSum.toFixed(2)}) must equal amount (${amt.toFixed(2)})`);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const ref = await addDoc(collection(db, "trips", trip.id, "expenses"), {
        tripId: trip.id,
        title: title.trim(),
        amount: amt,
        category,
        paidBy,
        splits,
        note: "",
        createdAt: serverTimestamp(),
        createdBy: me.uid,
      });
      if (receipt) {
        const r = sRef(storage, `trips/${trip.id}/receipts/${ref.id}_${Date.now()}`);
        await uploadBytes(r, receipt);
        const url = await getDownloadURL(r);
        await updateDoc(doc(db, "trips", trip.id, "expenses", ref.id), { receiptURL: url });
      }
      onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur"
      onClick={onClose}
    >
      <div
        className="glass-strong w-full max-w-lg rounded-2xl p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Add expense</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            className="input"
            required
            placeholder="What was it for?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              className="input"
              required
              type="number"
              step="0.01"
              min="0"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs text-[var(--muted-foreground)]">Paid by</span>
            <select className="input" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {memberList.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </label>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs text-[var(--muted-foreground)]">Split between</span>
              <div className="flex gap-1 rounded-lg bg-white/5 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSplitMode("equal")}
                  className={`rounded px-2 py-1 ${splitMode === "equal" ? "bg-white/10" : ""}`}
                >
                  Equal
                </button>
                <button
                  type="button"
                  onClick={() => setSplitMode("custom")}
                  className={`rounded px-2 py-1 ${splitMode === "custom" ? "bg-white/10" : ""}`}
                >
                  Custom
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              {memberList.map((m) => {
                const checked = participants.includes(m.uid);
                return (
                  <div
                    key={m.uid}
                    className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(m.uid)}
                      className="accent-[var(--primary)]"
                    />
                    <Avatar name={m.fullName} src={m.photoURL} size={26} />
                    <span className="flex-1 text-sm">{m.fullName}</span>
                    {splitMode === "custom" && checked && (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="input !w-24 !py-1 text-sm"
                        placeholder="0.00"
                        value={custom[m.uid] ?? ""}
                        onChange={(e) => setCustom({ ...custom, [m.uid]: e.target.value })}
                      />
                    )}
                    {splitMode === "equal" && checked && (
                      <span className="w-24 text-right text-sm text-[var(--muted-foreground)]">
                        {formatCurrency(splits.find((s) => s.uid === m.uid)?.share ?? 0)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-1 text-right text-xs text-[var(--muted-foreground)]">
              Split total:{" "}
              <span className={splitOk ? "text-[var(--success)]" : "text-red-300"}>
                {formatCurrency(splitSum)}
              </span>{" "}
              / {formatCurrency(amt)}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs text-[var(--muted-foreground)]">
              Receipt (optional)
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-[var(--muted-foreground)] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white"
            />
          </label>

          {err && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {err}
            </div>
          )}
          <button disabled={busy || !splitOk} className="btn-primary w-full">
            {busy ? <Spinner size={16} /> : "Save expense"}
          </button>
        </form>
      </div>
    </div>
  );
}
