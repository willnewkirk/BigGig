/**
 * Pure order-economics math. No side effects, no Supabase. Easy to unit-test
 * later. Inputs are validated for "enough data to compute" — if any required
 * field is missing or zero-ish, we return null so the UI can render "—".
 */

export type OrderMathInput = {
  pay_base: number;
  pay_tip: number;
  pay_promo?: number;
  miles: number;
  total_minutes: number; // accept → delivered
};

export type ProfileMathInput = {
  vehicle_mpg: number;
  local_gas_price: number; // dollars per gallon
  preferred_hourly_rate: number; // target $/hr
  target_per_mile: number; // target $/mile
};

export type OrderMetrics = {
  gross: number; // pay before expenses
  perHour: number; // gross $/hr
  perMile: number; // gross $/mile
  gasCost: number; // miles / mpg * price
  netProfit: number; // gross - gasCost
  netPerHour: number; // after gas, in $/hr
  meetsHourlyTarget: boolean;
  meetsMileTarget: boolean;
};

export function computeOrderMetrics(
  order: Partial<OrderMathInput>,
  profile: ProfileMathInput,
): OrderMetrics | null {
  const pay_base = order.pay_base;
  const pay_tip = order.pay_tip;
  const pay_promo = order.pay_promo ?? 0;
  const miles = order.miles;
  const total_minutes = order.total_minutes;

  if (
    pay_base == null ||
    pay_tip == null ||
    miles == null ||
    total_minutes == null ||
    total_minutes <= 0 ||
    miles <= 0
  ) {
    return null;
  }

  const gross = pay_base + pay_tip + pay_promo;
  const perHour = (gross / total_minutes) * 60;
  const perMile = gross / miles;
  const gasCost = (miles / profile.vehicle_mpg) * profile.local_gas_price;
  const netProfit = gross - gasCost;
  const netPerHour = (netProfit / total_minutes) * 60;

  return {
    gross,
    perHour,
    perMile,
    gasCost,
    netProfit,
    netPerHour,
    meetsHourlyTarget: netPerHour >= profile.preferred_hourly_rate,
    meetsMileTarget: perMile >= profile.target_per_mile,
  };
}

export function formatUSD(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function formatPerMile(n: number): string {
  return `$${n.toFixed(2)}/mi`;
}

export function formatPerHour(n: number): string {
  return `$${n.toFixed(2)}/hr`;
}
