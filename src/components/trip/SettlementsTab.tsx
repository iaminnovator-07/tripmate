import { useState, useMemo } from "react";
import { QRCodeSVG } from "qrcode.react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Trip, Expense, SettlementRecord } from "@/lib/types";
import { computeBalances, simplifyDebts, type Transfer } from "@/lib/settlements";
import { formatCurrency } from "@/lib/utils";
import { buildUpiUri } from "@/lib/upi";
import { Avatar } from "@/components/Avatar";
import { useAuthStore } from "@/store/auth";
import { ArrowRight, Wallet, X, CheckCircle2 } from "lucide-react";
import { Spinner } from "@/components/Loader";

export default function SettlementsTab({
  trip,
  expenses,
  settlements,
}: {
  trip: Trip;
  expenses: Expense[];
  settlements: SettlementRecord[];
}) {
  const me = useAuthStore((s) => s.user)!;
  const balances = useMemo(
    () => computeBalances(trip.members, expenses, settlements),
    [trip.members, expenses, settlements],
  );
  const transfers = useMemo(() => simplifyDebts(balances), [balances]);
  const [pay, setPay] = useState<Transfer | null>(null);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="glass rounded-2xl p-5">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Balances
        </h3>
        {balances.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">No data.</p>
        ) : (
          <ul className="space-y-2">
            {balances.map((b) => (
              <li key={b.uid} className="flex items-center gap-3 rounded-lg bg-white/5 p-2.5">
                <Avatar name={b.name} src={trip.members[b.uid]?.photoURL} />
                <div className="flex-1">
                  <div className="text-sm font-medium">{b.name}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Paid {formatCurrency(b.paid)} · Share {formatCurrency(b.share)}
                  </div>
                </div>
                <div
                  className={`text-right font-semibold ${b.net >= 0 ? "text-[var(--success)]" : "text-[var(--destructive)]"}`}
                >
                  {b.net >= 0 ? "+" : ""}
                  {formatCurrency(b.net)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="glass rounded-2xl p-5">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Suggested settlements
        </h3>
        {transfers.length === 0 ? (
          <div className="rounded-xl bg-white/5 p-4 text-sm text-[var(--muted-foreground)]">
            Everyone is settled up. 🎉
          </div>
        ) : (
          <ul className="space-y-2">
            {transfers.map((t, i) => {
              const involvesMe = t.fromUid === me.uid || t.toUid === me.uid;
              return (
                <li
                  key={i}
                  className={`flex items-center gap-3 rounded-xl p-3 ${involvesMe ? "bg-[var(--primary)]/10 border border-[var(--primary)]/30" : "bg-white/5"}`}
                >
                  <Avatar name={t.fromName} src={trip.members[t.fromUid]?.photoURL} size={28} />
                  <ArrowRight size={14} className="text-[var(--muted-foreground)]" />
                  <Avatar name={t.toName} src={trip.members[t.toUid]?.photoURL} size={28} />
                  <div className="flex-1 text-sm">
                    <b>{t.fromName}</b> pays <b>{t.toName}</b>
                  </div>
                  <div className="font-semibold">{formatCurrency(t.amount)}</div>
                  {t.fromUid === me.uid && trip.members[t.toUid]?.upiId && (
                    <button
                      onClick={() => setPay(t)}
                      className="btn-primary !px-3 !py-1.5 text-xs inline-flex items-center gap-1"
                    >
                      <Wallet size={14} /> Pay
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {pay && <UpiModal trip={trip} transfer={pay} onClose={() => setPay(null)} />}
    </div>
  );
}

function UpiModal({
  trip,
  transfer,
  onClose,
}: {
  trip: Trip;
  transfer: Transfer;
  onClose: () => void;
}) {
  const receiver = trip.members[transfer.toUid];
  const upi = receiver?.upiId;
  const [busy, setBusy] = useState(false);

  const markAsPaid = async () => {
    setBusy(true);
    try {
      await addDoc(collection(db, "trips", trip.id, "settlements"), {
        tripId: trip.id,
        fromUid: transfer.fromUid,
        toUid: transfer.toUid,
        amount: transfer.amount,
        status: "paid",
        createdAt: serverTimestamp(),
        paidAt: serverTimestamp(),
      });
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setBusy(false);
    }
  };

  const uri = upi
    ? buildUpiUri({
        upiId: upi,
        name: receiver.fullName,
        amount: transfer.amount,
        note: `Sygnix: ${trip.name}`,
      })
    : "";
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur"
      onClick={onClose}
    >
      <div
        className="glass-strong w-full max-w-sm rounded-2xl p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Pay {receiver.fullName}</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5">
            <X size={16} />
          </button>
        </div>
        <div className="text-2xl font-semibold">{formatCurrency(transfer.amount)}</div>
        {upi ? (
          <>
            <p className="text-xs text-[var(--muted-foreground)]">UPI · {upi}</p>
            <div className="mx-auto mt-4 inline-block rounded-2xl bg-white p-4">
              <QRCodeSVG value={uri} size={200} />
            </div>
            <a href={uri} className="btn-primary mt-4 block w-full">
              Open UPI app
            </a>
            <p className="mt-3 text-xs text-[var(--muted-foreground)]">
              Scan with any UPI app or tap "Open" on mobile.
            </p>
          </>
        ) : (
          <div className="mt-4 rounded-xl bg-white/5 p-6 text-sm text-[var(--muted-foreground)]">
            {receiver.fullName} has not added a UPI ID. Pay them using your preferred method (cash,
            bank transfer).
          </div>
        )}
        <button
          onClick={markAsPaid}
          disabled={busy}
          className="btn-ghost mt-4 w-full flex items-center justify-center gap-2 border border-white/10 text-white hover:bg-white/5"
        >
          {busy ? (
            <Spinner size={16} />
          ) : (
            <CheckCircle2 size={16} className="text-[var(--success)]" />
          )}
          Mark as paid
        </button>
      </div>
    </div>
  );
}
