import type { Order } from "../types/orders";

export type Period = "today" | "week" | "month";

export function periodStart(period: Period, now: Date = new Date()): Date {
  const d = new Date(now);
  if (period === "today") {
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (period === "week") {
    d.setDate(d.getDate() - 7);
    return d;
  }
  d.setDate(d.getDate() - 30);
  return d;
}

export function periodLabel(period: Period): string {
  if (period === "today") return "Today";
  if (period === "week") return "Last 7 days";
  return "Last 30 days";
}

export type OrderWithMetrics = {
  order: Order;
  gross: number;
  grossPerHour: number | null;
  grossPerMile: number | null;
  netProfit: number;
  netPerHour: number | null;
};

export type PeriodStats = {
  count: number;
  totalGross: number;
  totalNet: number;
  totalGasCost: number;
  totalMiles: number;
  totalMinutes: number;
  grossPerHour: number | null;
  netPerHour: number | null;
  grossPerMile: number | null;
  best: OrderWithMetrics | null;
  worst: OrderWithMetrics | null;
};

export type GasProfile = { vehicle_mpg: number; local_gas_price: number };

function metricsFor(o: Order, profile: GasProfile): OrderWithMetrics {
  const gross = o.pay_base + o.pay_tip + o.pay_promo;
  const gasCost =
    profile.vehicle_mpg > 0
      ? (o.miles / profile.vehicle_mpg) * profile.local_gas_price
      : 0;
  const netProfit = gross - gasCost;
  const grossPerHour =
    o.total_minutes != null && o.total_minutes > 0
      ? (gross / o.total_minutes) * 60
      : null;
  const netPerHour =
    o.total_minutes != null && o.total_minutes > 0
      ? (netProfit / o.total_minutes) * 60
      : null;
  const grossPerMile = o.miles > 0 ? gross / o.miles : null;
  return {
    order: o,
    gross,
    grossPerHour,
    grossPerMile,
    netProfit,
    netPerHour,
  };
}

export function computePeriodStats(
  orders: Order[],
  profile: GasProfile,
): PeriodStats {
  if (orders.length === 0) {
    return {
      count: 0,
      totalGross: 0,
      totalNet: 0,
      totalGasCost: 0,
      totalMiles: 0,
      totalMinutes: 0,
      grossPerHour: null,
      netPerHour: null,
      grossPerMile: null,
      best: null,
      worst: null,
    };
  }

  const enriched = orders.map((o) => metricsFor(o, profile));

  let totalGross = 0;
  let totalNet = 0;
  let totalGasCost = 0;
  let totalMiles = 0;
  let totalMinutes = 0;
  for (const e of enriched) {
    totalGross += e.gross;
    totalNet += e.netProfit;
    totalGasCost += e.gross - e.netProfit;
    totalMiles += e.order.miles;
    if (e.order.total_minutes != null) totalMinutes += e.order.total_minutes;
  }

  // Best / worst by gross $/hr (skip orders with no total_minutes).
  const ranked = enriched.filter((e) => e.grossPerHour != null);
  ranked.sort((a, b) => (b.grossPerHour ?? 0) - (a.grossPerHour ?? 0));
  const best = ranked[0] ?? null;
  const worst = ranked.length > 1 ? ranked[ranked.length - 1] : null;

  return {
    count: orders.length,
    totalGross,
    totalNet,
    totalGasCost,
    totalMiles,
    totalMinutes,
    grossPerHour: totalMinutes > 0 ? (totalGross / totalMinutes) * 60 : null,
    netPerHour: totalMinutes > 0 ? (totalNet / totalMinutes) * 60 : null,
    grossPerMile: totalMiles > 0 ? totalGross / totalMiles : null,
    best,
    worst,
  };
}

export function formatHours(totalMinutes: number): string {
  // Round for display — summing fractional minutes across many orders can
  // produce ugly values like 87.73m. Stored data keeps full precision.
  const rounded = Math.round(totalMinutes);
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
