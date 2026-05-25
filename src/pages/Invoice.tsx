import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, getDoc, collection, getDocs, orderBy, query } from "firebase/firestore";
import jsPDF from "jspdf";
import { db } from "@/lib/firebase";
import type { Trip, Expense } from "@/lib/types";
import { computeBalances, simplifyDebts } from "@/lib/settlements";
import { formatCurrency } from "@/lib/utils";
import { FullPageLoader, Spinner } from "@/components/Loader";
import { Download, ArrowLeft } from "lucide-react";

export default function Invoice() {
  const { id } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const tSnap = await getDoc(doc(db, "trips", id));
      if (!tSnap.exists()) {
        setTrip(null);
        return;
      }
      setTrip({ id: tSnap.id, ...(tSnap.data() as Omit<Trip, "id">) });
      const eSnap = await getDocs(
        query(collection(db, "trips", id, "expenses"), orderBy("createdAt", "asc")),
      );
      setExpenses(eSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, "id">) })));
    })();
  }, [id]);

  if (trip === undefined) return <FullPageLoader />;
  if (trip === null) return <p>Trip not found.</p>;

  const balances = computeBalances(trip.members, expenses);
  const settlements = simplifyDebts(balances);
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  const download = async () => {
    setBusy(true);
    try {
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      let y = 50;

      // Header
      pdf.setFillColor(20, 20, 35);
      pdf.rect(0, 0, pageW, 90, "F");
      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold").setFontSize(22).text("Sygnix", 40, 45);
      pdf.setFont("helvetica", "normal").setFontSize(10).text("Made by Sygnix", 40, 65);
      pdf
        .setFontSize(11)
        .text(`Invoice · ${new Date().toLocaleDateString()}`, pageW - 40, 45, { align: "right" });

      pdf.setTextColor(20, 20, 35);
      y = 120;
      pdf.setFont("helvetica", "bold").setFontSize(18).text(trip.name, 40, y);
      y += 18;
      if (trip.description) {
        pdf
          .setFont("helvetica", "normal")
          .setFontSize(10)
          .text(trip.description, 40, y, { maxWidth: pageW - 80 });
        y += 14;
      }
      pdf.setFontSize(10).text(`Join code: ${trip.joinCode}`, 40, y);
      y += 12;
      pdf.text(
        `Members: ${Object.values(trip.members)
          .map((m) => m.fullName)
          .join(", ")}`,
        40,
        y,
        { maxWidth: pageW - 80 },
      );
      y += 24;

      pdf.setFont("helvetica", "bold").setFontSize(12).text("Expenses", 40, y);
      y += 14;
      pdf.setFont("helvetica", "normal").setFontSize(10);
      pdf.setDrawColor(220);
      pdf.line(40, y, pageW - 40, y);
      y += 12;
      for (const e of expenses) {
        if (y > 760) {
          pdf.addPage();
          y = 50;
        }
        const payer = trip.members[e.paidBy]?.fullName ?? "—";
        pdf.text(`${e.title} (${e.category})`, 40, y);
        pdf.text(`paid by ${payer}`, 260, y);
        pdf.text(formatCurrency(e.amount), pageW - 40, y, { align: "right" });
        y += 14;
      }
      y += 6;
      pdf
        .setFont("helvetica", "bold")
        .text(`Total: ${formatCurrency(total)}`, pageW - 40, y, { align: "right" });
      y += 24;

      // Balances
      if (y > 700) {
        pdf.addPage();
        y = 50;
      }
      pdf.setFont("helvetica", "bold").setFontSize(12).text("Balances", 40, y);
      y += 14;
      pdf.setFont("helvetica", "normal").setFontSize(10);
      for (const b of balances) {
        if (y > 770) {
          pdf.addPage();
          y = 50;
        }
        pdf.text(b.name, 40, y);
        pdf.text(`paid ${formatCurrency(b.paid)} · share ${formatCurrency(b.share)}`, 200, y);
        pdf.text(`${b.net >= 0 ? "+" : ""}${formatCurrency(b.net)}`, pageW - 40, y, {
          align: "right",
        });
        y += 14;
      }
      y += 12;

      // Settlements
      if (y > 700) {
        pdf.addPage();
        y = 50;
      }
      pdf.setFont("helvetica", "bold").setFontSize(12).text("Settlements", 40, y);
      y += 14;
      pdf.setFont("helvetica", "normal").setFontSize(10);
      if (settlements.length === 0) {
        pdf.text("All settled. 🎉", 40, y);
        y += 14;
      } else {
        for (const t of settlements) {
          if (y > 770) {
            pdf.addPage();
            y = 50;
          }
          pdf.text(`${t.fromName}  ->  ${t.toName}`, 40, y);
          pdf.text(formatCurrency(t.amount), pageW - 40, y, { align: "right" });
          y += 14;
        }
      }

      // Footer
      const pageCount = pdf.getNumberOfPages();
      for (let p = 1; p <= pageCount; p++) {
        pdf.setPage(p);
        pdf.setFontSize(9).setTextColor(120);
        pdf.text("Sygnix · Made by Sygnix ", 40, 820);
        pdf.text(`Page ${p}/${pageCount}`, pageW - 40, 820, { align: "right" });
      }

      pdf.save(`Sygnix_${trip.name.replace(/\s+/g, "_")}_invoice.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <Link to={`/trips/${trip.id}`} className="btn-ghost inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Back
        </Link>
        <button
          onClick={download}
          disabled={busy}
          className="btn-primary inline-flex items-center gap-2"
        >
          {busy ? <Spinner size={14} /> : <Download size={16} />} Download PDF
        </button>
      </div>

      <div className="glass rounded-2xl p-6">
        <h1 className="font-display text-2xl font-semibold">Invoice · {trip.name}</h1>
        <p className="text-xs text-[var(--muted-foreground)]">
          Generated {new Date().toLocaleString()}
        </p>

        <h3 className="mt-5 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Expenses
        </h3>
        <table className="mt-2 w-full text-sm">
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id} className="border-b border-white/5">
                <td className="py-1.5">{e.title}</td>
                <td className="text-[var(--muted-foreground)]">
                  {trip.members[e.paidBy]?.fullName}
                </td>
                <td className="text-right">{formatCurrency(e.amount)}</td>
              </tr>
            ))}
            <tr>
              <td
                colSpan={2}
                className="pt-3 text-right text-xs uppercase tracking-wider text-[var(--muted-foreground)]"
              >
                Total
              </td>
              <td className="pt-3 text-right font-semibold">{formatCurrency(total)}</td>
            </tr>
          </tbody>
        </table>

        <h3 className="mt-5 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Settlements
        </h3>
        {settlements.length === 0 ? (
          <p className="text-sm">All settled. 🎉</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {settlements.map((t, i) => (
              <li key={i} className="flex justify-between">
                <span>
                  {t.fromName} → {t.toName}
                </span>
                <span className="font-medium">{formatCurrency(t.amount)}</span>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 text-center text-[10px] uppercase tracking-[0.25em] text-[var(--muted-foreground)]">
          Sygnix · Made by Sygnix
        </p>
      </div>
    </div>
  );
}
