export function buildUpiUri(opts: { upiId: string; name: string; amount?: number; note?: string }) {
  const params = new URLSearchParams({
    pa: opts.upiId,
    pn: opts.name,
    cu: "INR",
  });
  if (opts.amount !== undefined) {
    params.set("am", opts.amount.toFixed(2));
  }
  if (opts.note) params.set("tn", opts.note);
  return `upi://pay?${params.toString()}`;
}
