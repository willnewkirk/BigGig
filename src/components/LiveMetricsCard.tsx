import { View } from "react-native";
import { Text } from "react-native-paper";

import {
  formatPerHour,
  formatPerMile,
  formatUSD,
  type OrderMetrics,
} from "../lib/calculations";

type Props = {
  metrics: OrderMetrics | null;
  hourlyTarget: number | null;
};

const PALETTE = {
  neutralBg: "#F1F5F9", // slate-100
  neutralText: "#475569", // slate-600
  goodBg: "#ECFDF5", // emerald-50
  goodText: "#047857", // emerald-700
  goodAccent: "#10B981",
  badBg: "#FEF2F2", // red-50
  badText: "#B91C1C", // red-700
  badAccent: "#EF4444",
  ink: "#0F172A",
  muted: "#64748B",
};

export function LiveMetricsCard({ metrics, hourlyTarget }: Props) {
  if (!metrics) {
    return (
      <View
        style={{
          backgroundColor: PALETTE.neutralBg,
          borderRadius: 12,
          padding: 16,
          marginBottom: 16,
        }}
      >
        <Text variant="bodySmall" style={{ color: PALETTE.muted }}>
          Live metrics
        </Text>
        <Text
          variant="headlineMedium"
          style={{ fontWeight: "700", color: PALETTE.neutralText, marginTop: 4 }}
        >
          — / hour
        </Text>
        <Text variant="bodySmall" style={{ color: PALETTE.muted, marginTop: 4 }}>
          Fill in pay, miles, and total time to see profitability.
        </Text>
      </View>
    );
  }

  const good = metrics.meetsHourlyTarget;
  const bg = good ? PALETTE.goodBg : PALETTE.badBg;
  const headline = good ? PALETTE.goodText : PALETTE.badText;
  const accent = good ? PALETTE.goodAccent : PALETTE.badAccent;

  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderLeftWidth: 4,
        borderLeftColor: accent,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
        <Text variant="bodySmall" style={{ color: PALETTE.muted }}>
          Net (after gas)
        </Text>
        <Text variant="bodySmall" style={{ color: headline, fontWeight: "600" }}>
          {good ? "✓ meets target" : "✗ below target"}
          {hourlyTarget != null ? `  ·  ${formatPerHour(hourlyTarget)}` : ""}
        </Text>
      </View>

      <Text
        variant="displaySmall"
        style={{ fontWeight: "800", color: headline, marginTop: 2 }}
      >
        {formatPerHour(metrics.netPerHour)}
      </Text>

      <View
        style={{
          flexDirection: "row",
          marginTop: 12,
          gap: 16,
        }}
      >
        <Metric label="Gross" value={formatPerHour(metrics.perHour)} />
        <Metric label="Per mile" value={formatPerMile(metrics.perMile)} />
      </View>

      <View
        style={{
          flexDirection: "row",
          marginTop: 10,
          gap: 16,
        }}
      >
        <Metric label="Net profit" value={formatUSD(metrics.netProfit)} />
        <Metric label="Gas cost" value={formatUSD(metrics.gasCost)} />
      </View>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="bodySmall" style={{ color: PALETTE.muted }}>
        {label}
      </Text>
      <Text variant="titleMedium" style={{ color: PALETTE.ink, fontWeight: "600" }}>
        {value}
      </Text>
    </View>
  );
}
