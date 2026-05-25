import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { doc, onSnapshot, collection, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/auth";
import type { Trip, Expense, SettlementRecord } from "@/lib/types";
import { FullPageLoader } from "@/components/Loader";
import ExpensesTab from "@/components/trip/ExpensesTab";
import SettlementsTab from "@/components/trip/SettlementsTab";
import ChatTab from "@/components/trip/ChatTab";
import MemoriesTab from "@/components/trip/MemoriesTab";
import AnalyticsTab from "@/components/trip/AnalyticsTab";
import MembersPanel from "@/components/trip/MembersPanel";
import { Receipt, Wallet, MessageSquare, Images, BarChart3, FileDown, Users } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const TABS = [
  { id: "expenses", label: "Expenses", icon: Receipt },
  { id: "settlements", label: "Settlements", icon: Wallet },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "memories", label: "Memories", icon: Images },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
] as const;

export default function TripDetails() {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user)!;
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("expenses");
  const [membersOpen, setMembersOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    const unsubT = onSnapshot(doc(db, "trips", id), (snap) => {
      if (!snap.exists()) {
        setTrip(null);
        return;
      }
      setTrip({ id: snap.id, ...(snap.data() as Omit<Trip, "id">) });
    });
    const unsubE = onSnapshot(
      query(collection(db, "trips", id, "expenses"), orderBy("createdAt", "desc")),
      (snap) =>
        setExpenses(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, "id">) }))),
    );
    const unsubS = onSnapshot(
      query(collection(db, "trips", id, "settlements"), orderBy("createdAt", "desc")),
      (snap) =>
        setSettlements(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SettlementRecord, "id">) })),
        ),
    );
    return () => {
      unsubT();
      unsubE();
      unsubS();
    };
  }, [id]);

  if (trip === undefined) return <FullPageLoader label="Loading trip…" />;
  if (trip === null)
    return (
      <div className="glass mx-auto max-w-md rounded-2xl p-8 text-center">
        <p className="text-lg font-semibold">Trip not found</p>
        <Link to="/dashboard" className="btn-primary mt-4 inline-block">
          Back to dashboard
        </Link>
      </div>
    );
  if (!trip.memberIds.includes(user.uid))
    return (
      <div className="glass mx-auto max-w-md rounded-2xl p-8 text-center">
        <p className="text-lg font-semibold">You're not a member of this trip</p>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Ask the trip owner for the join code.
        </p>
        <Link to="/dashboard" className="btn-primary mt-4 inline-block">
          Back to dashboard
        </Link>
      </div>
    );

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="glass overflow-hidden rounded-2xl">
        <div className="h-36 w-full bg-gradient-to-br from-[var(--primary)]/40 to-[var(--accent)]/40 md:h-48">
          {trip.imageURL && (
            <img src={trip.imageURL} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h1 className="font-display text-2xl font-semibold">{trip.name}</h1>
            {trip.description && (
              <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{trip.description}</p>
            )}
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="chip">
                Code: <b className="ml-1 tracking-wider">{trip.joinCode}</b>
              </span>
              <span className="chip">{trip.memberIds.length} members</span>
              <span className="chip">Total spent: {formatCurrency(total)}</span>
              {trip.budget ? (
                <span className="chip">Budget: {formatCurrency(trip.budget)}</span>
              ) : null}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setMembersOpen(true)}
              className="btn-ghost inline-flex items-center gap-2"
            >
              <Users size={16} /> Members
            </button>
            <Link
              to={`/trips/${trip.id}/invoice`}
              className="btn-primary inline-flex items-center gap-2"
            >
              <FileDown size={16} /> Invoice
            </Link>
          </div>
        </div>
      </div>

      <div className="glass sticky top-[60px] z-30 flex flex-wrap gap-1 rounded-2xl p-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 min-w-[110px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm transition-all ${active ? "bg-white/10 text-white shadow-inner" : "text-[var(--muted-foreground)] hover:text-white"}`}
            >
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      <div>
        {tab === "expenses" && <ExpensesTab trip={trip} expenses={expenses} />}
        {tab === "settlements" && (
          <SettlementsTab trip={trip} expenses={expenses} settlements={settlements} />
        )}
        {tab === "chat" && <ChatTab trip={trip} />}
        {tab === "memories" && <MemoriesTab trip={trip} />}
        {tab === "analytics" && <AnalyticsTab trip={trip} expenses={expenses} />}
      </div>

      {membersOpen && <MembersPanel trip={trip} onClose={() => setMembersOpen(false)} />}
    </div>
  );
}
