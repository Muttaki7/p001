/** Pure calculations behind the AI Analysis page. No database, no network. */

/** Least-squares straight line through the values, extended one step. Null if too short. */
export function forecastNext(values: number[]): number | null {
  const n = values.length;
  if (n < 3) return null;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let top = 0;
  let bottom = 0;
  values.forEach((y, x) => {
    top += (x - meanX) * (y - meanY);
    bottom += (x - meanX) ** 2;
  });
  return Math.max(0, Math.round((meanY + (top / bottom) * (n - meanX)) * 100) / 100);
}

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** Entries more than three times the median of their category (four or more entries needed). */
export function unusualAmounts<T extends { category: string; amount: number }>(entries: T[]) {
  const groups = new Map<string, number[]>();
  for (const e of entries) groups.set(e.category, [...(groups.get(e.category) ?? []), e.amount]);
  return entries.flatMap((e) => {
    const group = groups.get(e.category)!;
    const typical = median(group);
    return group.length >= 4 && typical > 0 && e.amount > 3 * typical ? [{ ...e, typical }] : [];
  });
}

export interface StockInput { id: number; name: string; quantity: number; reorderLevel: number; used: number }

/** `used` is the quantity sold in the last `windowDays` days. Looks 30 days ahead. */
export function stockRisks(products: StockInput[], windowDays = 90) {
  return products
    .map((p) => {
      const perDay = p.used / windowDays;
      const daysLeft = perDay > 0 ? Math.floor(p.quantity / perDay) : null;
      const reorder = Math.max(0, Math.ceil(p.reorderLevel + perDay * 30 - p.quantity));
      return { ...p, daysLeft, reorder };
    })
    .filter((p) => p.quantity <= p.reorderLevel || (p.daysLeft !== null && p.daysLeft <= 30))
    .sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity) || a.quantity - b.quantity);
}
