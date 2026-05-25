import { useMemo } from "react";
import type { Trip, Expense } from "@/lib/types";
import { computeBalances } from "@/lib/settlements";
import { formatCurrency } from "@/lib/utils";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const COLORS = ["#5eead4", "#a78bfa", "#f472b6", "#fbbf24", "#60a5fa", "#34d399", "#f87171"];

export default function AnalyticsTab({ trip, expenses }: { trip: Trip; expenses: Expense[] }) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const balances = computeBalances(trip.members, expenses);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of expenses) map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [expenses]);

  const byPayer = useMemo(
    () =>
      balances
        .map((b) => ({ name: b.name.split(" ")[0], paid: b.paid }))
        .sort((a, b) => b.paid - a.paid),
    [balances],
  );

  const topSpender = [...balances].sort((a, b) => b.paid - a.paid)[0];
  const budget = trip.budget ?? 0;
  const usedPct = budget ? Math.min(100, Math.round((total / budget) * 100)) : 0;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="glass rounded-2xl p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Overview
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Stat label="Total spent" value={formatCurrency(total)} />
          <Stat label="Expenses" value={expenses.length.toString()} />
          <Stat
            label="Top spender"
            value={
              topSpender
                ? `${topSpender.name.split(" ")[0]} · ${formatCurrency(topSpender.paid)}`
                : "—"
            }
          />
          <Stat
            label="Per-member avg"
            value={formatCurrency(balances.length ? total / balances.length : 0)}
          />
        </div>
        {budget > 0 && (
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs">
              <span>Budget used</span>
              <span>
                {usedPct}% · {formatCurrency(total)} / {formatCurrency(budget)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full ${usedPct > 90 ? "bg-[var(--destructive)]" : "bg-[var(--primary)]"}`}
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-5">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Spending by category
        </h3>
        {byCategory.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">No data yet.</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={byCategory}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {byCategory.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{
                    background: "#1c1c2e",
                    border: "1px solid #ffffff20",
                    borderRadius: 8,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-5 lg:col-span-2">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Contribution by member
        </h3>
        {byPayer.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">No data yet.</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={byPayer}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="name" stroke="#ffffff60" fontSize={12} />
                <YAxis stroke="#ffffff60" fontSize={12} />
                <Tooltip
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{
                    background: "#1c1c2e",
                    border: "1px solid #ffffff20",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="paid" fill="#5eead4" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/5 p-3">
      <div className="text-xs text-[var(--muted-foreground)]">{label}</div>
      <div className="mt-1 text-base font-semibold">{value}</div>
    </div>
  );
}
