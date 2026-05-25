import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { collection, onSnapshot, orderBy, query, collectionGroup, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/auth";
import { Skeleton } from "@/components/Loader";
import { formatCurrency } from "@/lib/utils";
import { computeBalances } from "@/lib/settlements";
import type { Trip, Expense } from "@/lib/types";
import {
  Plus,
  Users,
  Wallet,
  TrendingUp,
  Hash,
  ArrowUpRight,
  ArrowDownLeft,
  Settings,
} from "lucide-react";
import JoinByCode from "./JoinByCode";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)!;
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    const q = collection(db, "trips");
    return onSnapshot(q, (snap) => {
      const all = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Trip, "id">) }));
      const filtered = all.filter((trip) => {
        const isOwner = trip.ownerId === user.uid;
        const isMember = trip.members && trip.members[user.uid];
        return isOwner || !!isMember;
      });
      setTrips(filtered);
    });
  }, [user.uid]);

  useEffect(() => {
    const q = query(collectionGroup(db, "expenses"), orderBy("createdAt", "desc"), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const exps = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, "id">) }))
          .filter((e) => e.splits.some((s) => s.uid === user.uid) || e.paidBy === user.uid);
        setAllExpenses(exps);
      },
      (err) => {
        console.warn("expenses CG listener:", err.message);
      },
    );
  }, [user.uid]);

  const myNet = useMemo(() => {
    if (!trips) return 0;
    let total = 0;
    for (const t of trips) {
      const tripExpenses = allExpenses.filter((e) => e.tripId === t.id);
      const balances = computeBalances(t.members || {}, tripExpenses || []);
      const me = balances.find((b) => b.uid === user.uid);
      if (me) total += me.net;
    }
    return total;
  }, [trips, allExpenses, user.uid]);

  const totalSpent = useMemo(
    () => allExpenses.reduce((sum, e) => (e.paidBy === user.uid ? sum + e.amount : sum), 0),
    [allExpenses, user.uid],
  );

  const totalAll = useMemo(() => allExpenses.reduce((sum, e) => sum + e.amount, 0), [allExpenses]);
  const myPercent = totalAll ? Math.round((Math.abs(myNet) / totalAll) * 100) : 0;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6"
      >
        <div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-2">
            Welcome back,{" "}
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              {user.fullName?.split(" ")?.[0] ?? "Traveler"}
            </span>
          </h1>
          <p className="text-zinc-400">Manage your trips and expense splittings in one place</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/profile"
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 transition-all"
          >
            <Settings size={18} />
          </Link>
          <Link
            to="/trips/new"
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 rounded-lg font-medium transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
          >
            <Plus size={18} /> New Trip
          </Link>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <motion.div variants={itemVariants}>
          <StatCard
            icon={<Users className="text-blue-400" size={20} />}
            label="Active Trips"
            value={trips ? trips.length.toString() : "—"}
            gradient="from-blue-500/20 to-blue-600/10"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            icon={
              myNet >= 0 ? (
                <ArrowUpRight className="text-green-400" size={20} />
              ) : (
                <ArrowDownLeft className="text-red-400" size={20} />
              )
            }
            label="Your Balance"
            value={trips ? formatCurrency(myNet) : "—"}
            sub={myNet >= 0 ? "Others owe you" : "You owe others"}
            gradient={
              myNet >= 0 ? "from-green-500/20 to-green-600/10" : "from-red-500/20 to-red-600/10"
            }
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            icon={<TrendingUp className="text-purple-400" size={20} />}
            label="Your Share"
            value={trips ? `${myPercent}%` : "—"}
            sub={myPercent >= 50 ? "High contributor" : "Balanced"}
            gradient="from-purple-500/20 to-purple-600/10"
          />
        </motion.div>
      </motion.div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <section>
          <motion.h2
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-6 text-sm font-bold uppercase tracking-widest text-white/70"
          >
            Your Trips
          </motion.h2>

          {trips === null ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[...Array(2)].map((_, i) => (
                <Skeleton key={i} className="h-48 rounded-2xl" />
              ))}
            </div>
          ) : trips.length === 0 ? (
            <EmptyTrips />
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid gap-4 sm:grid-cols-2"
            >
              <AnimatePresence mode="popLayout">
                {trips.map((t) => (
                  <motion.div key={t.id} variants={itemVariants} layout>
                    <TripCard
                      trip={t}
                      expenses={allExpenses.filter((e) => e.tripId === t.id)}
                      uid={user.uid}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>

        {/* Sidebar */}
        <aside className="space-y-4">
          {/* Join with Code */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="glass rounded-2xl p-6 border border-white/10 hover:border-white/20 transition-all"
          >
            <div className="flex items-center gap-2 mb-4 font-semibold">
              <Hash className="text-blue-400" size={18} />
              Join with Code
            </div>
            <JoinByCode />
          </motion.div>

          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="glass rounded-2xl p-6 border border-white/10 hover:border-white/20 transition-all"
          >
            <h3 className="font-semibold mb-4">Recent Activity</h3>
            {allExpenses.length === 0 ? (
              <p className="text-xs text-white/50">No recent expenses yet.</p>
            ) : (
              <motion.ul
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-3"
              >
                {allExpenses.slice(0, 5).map((e, idx) => (
                  <motion.li
                    key={e.id}
                    variants={itemVariants}
                    className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-white/5 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white truncate">{e.title}</div>
                      <div className="text-xs text-white/50">{e.category}</div>
                    </div>
                    <div className="ml-2 font-medium text-white/80 whitespace-nowrap">
                      {formatCurrency(e.amount)}
                    </div>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </motion.div>

          {/* Quick Stats */}
          {trips && trips.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="glass rounded-2xl p-6 border border-white/10"
            >
              <h3 className="font-semibold mb-4">Quick Stats</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-white/70">Total Spent</span>
                  <span className="font-medium">{formatCurrency(totalSpent)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white/70">Total Expenses</span>
                  <span className="font-medium">{allExpenses.length}</span>
                </div>
                <div className="h-px bg-white/10 my-2" />
                <div className="flex items-center justify-between font-semibold text-blue-400">
                  <span>Net Balance</span>
                  <span>{formatCurrency(myNet)}</span>
                </div>
              </div>
            </motion.div>
          )}
        </aside>
      </div>
    </motion.div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  gradient,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  gradient?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-6 border border-white/10 group cursor-default`}
    >
      <div
        className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
      />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-3">
          {icon}
          <span className="text-xs font-bold uppercase tracking-widest text-white/60">{label}</span>
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-3xl md:text-4xl font-black tracking-tight"
        >
          {value}
        </motion.div>
        {sub && <p className="mt-2 text-xs text-white/50">{sub}</p>}
      </div>
    </div>
  );
}

function TripCard({ trip, expenses, uid }: { trip: Trip; expenses: Expense[]; uid: string }) {
  const balances = computeBalances(trip.members || {}, expenses || []);
  const me = balances.find((b) => b.uid === uid);
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <Link to={`/trips/${trip.id}`} className="block h-full">
      <motion.div
        whileHover={{ y: -8 }}
        className="relative h-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-transparent hover:border-blue-500/30 transition-all duration-300 group cursor-pointer"
      >
        {/* Header Image */}
        <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-blue-500/20 to-purple-500/20">
          {trip.imageURL ? (
            <img
              src={trip.imageURL}
              alt={trip.name}
              className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <Users className="text-white/20" size={40} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>

        {/* Content */}
        <div className="relative p-5 pt-4">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold truncate group-hover:text-blue-400 transition-colors">
                {trip.name}
              </h3>
              {trip.description && (
                <p className="text-xs text-white/50 truncate mt-1">{trip.description}</p>
              )}
            </div>
            <motion.div
              initial={{ scale: 1 }}
              whileHover={{ scale: 1.1 }}
              className="inline-block px-3 py-1 bg-blue-500/20 text-blue-400 text-xs font-semibold rounded-full whitespace-nowrap"
            >
              {trip.memberIds?.length || 0} members
            </motion.div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white/60">Total Spent</span>
              <span className="font-semibold text-white">{formatCurrency(total)}</span>
            </div>
            {me && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`flex items-center justify-between text-sm font-semibold ${
                  me.net >= 0 ? "text-green-400" : "text-red-400"
                }`}
              >
                <span className="text-white/60">{me.net >= 0 ? "Owed to you" : "You owe"}</span>
                <span>
                  {me.net >= 0 ? "+" : ""}
                  {formatCurrency(me.net)}
                </span>
              </motion.div>
            )}
          </div>
        </div>

        {/* Hover Effect */}
        <div className="absolute inset-0 bg-gradient-to-t from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </motion.div>
    </Link>
  );
}

function EmptyTrips() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-transparent p-12 text-center"
    >
      <div className="mb-4 text-5xl">✈️</div>
      <p className="text-lg font-semibold mb-2">No trips yet</p>
      <p className="text-sm text-white/50 mb-6">
        Create your first trip or join one with a code to get started.
      </p>
      <Link
        to="/trips/new"
        className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 rounded-lg font-medium transition-all shadow-lg shadow-blue-500/20"
      >
        <Plus size={18} /> Create Trip
      </Link>
    </motion.div>
  );
}
