import type { Expense, TripMember, SettlementRecord } from "./types";

export interface MemberBalance {
  uid: string;
  name: string;
  paid: number;
  share: number;
  net: number; // positive = others owe them, negative = they owe others
}

export function computeBalances(
  members: Record<string, TripMember> | undefined | null,
  expenses: Expense[] | undefined | null,
  settlements: SettlementRecord[] | undefined | null = null,
): MemberBalance[] {
  const map = new Map<string, MemberBalance>();
  if (members) {
    for (const m of Object.values(members)) {
      map.set(m.uid, { uid: m.uid, name: m.fullName, paid: 0, share: 0, net: 0 });
    }
  }
  if (expenses) {
    for (const e of expenses) {
      const payer = map.get(e.paidBy);
      if (payer) payer.paid += e.amount;
      for (const s of e.splits) {
        const m = map.get(s.uid);
        if (m) m.share += s.share;
      }
    }
  }

  for (const b of map.values()) b.net = round2(b.paid - b.share);

  // Apply settlements
  if (settlements) {
    for (const s of settlements) {
      if (s.status === "paid") {
        const fromM = map.get(s.fromUid);
        const toM = map.get(s.toUid);
        if (fromM) fromM.net = round2(fromM.net + s.amount);
        if (toM) toM.net = round2(toM.net - s.amount);
      }
    }
  }

  return Array.from(map.values());
}

export interface Transfer {
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  amount: number;
}

/** Greedy debt simplification — minimizes number of transfers. */
export function simplifyDebts(balances: MemberBalance[]): Transfer[] {
  const creditors = balances
    .filter((b) => b.net > 0.01)
    .map((b) => ({ ...b }))
    .sort((a, b) => b.net - a.net);
  const debtors = balances
    .filter((b) => b.net < -0.01)
    .map((b) => ({ ...b, net: -b.net }))
    .sort((a, b) => b.net - a.net);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const amt = round2(Math.min(d.net, c.net));
    if (amt > 0.01) {
      transfers.push({
        fromUid: d.uid,
        fromName: d.name,
        toUid: c.uid,
        toName: c.name,
        amount: amt,
      });
    }
    d.net = round2(d.net - amt);
    c.net = round2(c.net - amt);
    if (d.net < 0.01) i++;
    if (c.net < 0.01) j++;
  }
  return transfers;
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function equalSplit(amount: number, uids: string[]) {
  if (uids.length === 0) return [];
  const each = round2(amount / uids.length);
  const splits = uids.map((uid) => ({ uid, share: each }));
  // adjust last to fix rounding drift
  const diff = round2(amount - each * uids.length);
  if (splits.length && diff !== 0)
    splits[splits.length - 1].share = round2(splits[splits.length - 1].share + diff);
  return splits;
}
