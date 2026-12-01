// Pure money math, all in integer cents so totals always add up exactly.

// Where the bill being edited is kept in the browser.
export const BILL_STORAGE_KEY = "bill-splitter-v1";

export function toCents(value) {
  const n = parseFloat(String(value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

export function formatMoney(cents) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

// Split `total` cents across `weights` proportionally, handing leftover
// cents to the largest fractional remainders (so the parts sum to total).
function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0 || total === 0) return weights.map(() => 0);
  const raw = weights.map((w) => (total * w) / sum);
  const parts = raw.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) {
    parts[order[k].i] += 1;
  }
  return parts;
}

export function computeSplit({ people, items, taxPercent, tipPercent }) {
  const index = new Map(people.map((p, i) => [p.id, i]));
  const subtotals = people.map(() => 0);
  let unassigned = 0;

  for (const item of items) {
    const price = toCents(item.price);
    const sharers = item.sharedBy.filter((id) => index.has(id));
    if (price === 0) continue;
    if (sharers.length === 0) {
      unassigned += price;
      continue;
    }
    const parts = allocate(price, sharers.map(() => 1));
    sharers.forEach((id, k) => {
      subtotals[index.get(id)] += parts[k];
    });
  }

  const subtotal = subtotals.reduce((a, b) => a + b, 0);
  const tax = Math.round((subtotal * (parseFloat(taxPercent) || 0)) / 100);
  const tip = Math.round((subtotal * (parseFloat(tipPercent) || 0)) / 100);
  const taxes = allocate(tax, subtotals);
  const tips = allocate(tip, subtotals);

  const perPerson = people.map((p, i) => ({
    ...p,
    subtotal: subtotals[i],
    tax: taxes[i],
    tip: tips[i],
    total: subtotals[i] + taxes[i] + tips[i],
  }));

  return { perPerson, subtotal, tax, tip, total: subtotal + tax + tip, unassigned };
}
