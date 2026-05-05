import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  ActivityIndicator,
  SegmentedButtons,
  Text,
} from "react-native-paper";

import { ScreenContainer } from "../components/ScreenContainer";
import { formatPerHour, formatPerMile, formatUSD } from "../lib/calculations";
import { fetchOrdersSince } from "../lib/orders";
import {
  computePeriodStats,
  formatHours,
  periodLabel,
  periodStart,
  type OrderWithMetrics,
  type Period,
  type PeriodStats,
} from "../lib/stats";
import { useAuthStore } from "../stores/auth";

const PALETTE = {
  ink: "#0F172A",
  muted: "#64748B",
  card: "#F8FAFC",
  border: "#E2E8F0",
  goodBg: "#ECFDF5",
  goodText: "#047857",
  goodAccent: "#10B981",
  badBg: "#FEF2F2",
  badText: "#B91C1C",
  badAccent: "#EF4444",
};

export function DashboardScreen() {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);

  const [period, setPeriod] = useState<Period>("today");
  const [stats, setStats] = useState<PeriodStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (showSpinner: boolean) => {
      if (!session || !profile) return;
      if (showSpinner) setLoading(true);
      setError(null);
      try {
        const since = periodStart(period).toISOString();
        const orders = await fetchOrdersSince(session.user.id, since);
        const s = computePeriodStats(orders, {
          vehicle_mpg: profile.vehicle_mpg ?? 0,
          local_gas_price: profile.local_gas_price ?? 0,
        });
        setStats(s);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session, profile, period],
  );

  useEffect(() => {
    void load(true);
  }, [load]);

  // Re-fetch whenever the Dashboard tab gains focus (e.g. after logging an order).
  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(false);
  }, [load]);

  return (
    <ScreenContainer title="Dashboard" subtitle={periodLabel(period)}>
      <SegmentedButtons
        value={period}
        onValueChange={(v) => setPeriod(v as Period)}
        buttons={[
          { value: "today", label: "Today" },
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
        ]}
        style={{ marginBottom: 16 }}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading && !stats ? (
          <View style={{ alignItems: "center", paddingVertical: 40 }}>
            <ActivityIndicator />
          </View>
        ) : error ? (
          <Text style={{ color: PALETTE.badText }}>Error: {error}</Text>
        ) : !stats || stats.count === 0 ? (
          <EmptyState period={period} />
        ) : (
          <StatsView stats={stats} hourlyTarget={profile?.preferred_hourly_rate ?? null} />
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function EmptyState({ period }: { period: Period }) {
  return (
    <View
      style={{
        backgroundColor: PALETTE.card,
        borderRadius: 12,
        padding: 24,
        alignItems: "center",
      }}
    >
      <Text variant="titleMedium" style={{ color: PALETTE.ink, marginBottom: 6 }}>
        No orders {period === "today" ? "today" : "yet this period"}
      </Text>
      <Text variant="bodyMedium" style={{ color: PALETTE.muted, textAlign: "center" }}>
        Tap the Log order tab to get started. Your stats will show up here.
      </Text>
    </View>
  );
}

function StatsView({
  stats,
  hourlyTarget,
}: {
  stats: PeriodStats;
  hourlyTarget: number | null;
}) {
  const meetsTarget =
    stats.netPerHour != null &&
    hourlyTarget != null &&
    stats.netPerHour >= hourlyTarget;

  return (
    <View>
      <Hero stats={stats} meetsTarget={meetsTarget} hourlyTarget={hourlyTarget} />

      <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
        <StatCard
          label="Gross $/hr"
          value={stats.grossPerHour != null ? formatPerHour(stats.grossPerHour) : "—"}
        />
        <StatCard
          label="$/mile"
          value={stats.grossPerMile != null ? formatPerMile(stats.grossPerMile) : "—"}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
        <StatCard label="Miles" value={`${stats.totalMiles.toFixed(1)} mi`} />
        <StatCard
          label="Hours"
          value={stats.totalMinutes > 0 ? formatHours(stats.totalMinutes) : "—"}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 10, marginBottom: 16 }}>
        <StatCard label="Gas cost" value={formatUSD(stats.totalGasCost)} />
        <StatCard label="Net" value={formatUSD(stats.totalNet)} />
      </View>

      {stats.best ? (
        <Highlight kind="best" entry={stats.best} />
      ) : null}
      {stats.worst ? (
        <Highlight kind="worst" entry={stats.worst} />
      ) : null}
    </View>
  );
}

function Hero({
  stats,
  meetsTarget,
  hourlyTarget,
}: {
  stats: PeriodStats;
  meetsTarget: boolean;
  hourlyTarget: number | null;
}) {
  const bg = meetsTarget ? PALETTE.goodBg : PALETTE.badBg;
  const accent = meetsTarget ? PALETTE.goodAccent : PALETTE.badAccent;
  const text = meetsTarget ? PALETTE.goodText : PALETTE.badText;

  const hasHourly = stats.netPerHour != null;

  return (
    <View
      style={{
        backgroundColor: hasHourly ? bg : PALETTE.card,
        borderRadius: 12,
        padding: 16,
        borderLeftWidth: 4,
        borderLeftColor: hasHourly ? accent : PALETTE.border,
      }}
    >
      <Text variant="bodySmall" style={{ color: PALETTE.muted }}>
        {stats.count} {stats.count === 1 ? "order" : "orders"}
      </Text>
      <Text
        variant="displaySmall"
        style={{ fontWeight: "800", color: PALETTE.ink, marginTop: 2 }}
      >
        {formatUSD(stats.totalGross)}
      </Text>
      {hasHourly && stats.netPerHour != null ? (
        <Text
          variant="titleMedium"
          style={{ color: text, fontWeight: "600", marginTop: 4 }}
        >
          {formatPerHour(stats.netPerHour)} net
          {hourlyTarget != null
            ? meetsTarget
              ? "  ·  ✓ on target"
              : `  ·  target ${formatPerHour(hourlyTarget)}`
            : ""}
        </Text>
      ) : null}
    </View>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: PALETTE.card,
        borderRadius: 10,
        padding: 12,
        borderWidth: 1,
        borderColor: PALETTE.border,
      }}
    >
      <Text variant="bodySmall" style={{ color: PALETTE.muted }}>
        {label}
      </Text>
      <Text
        variant="titleLarge"
        style={{ color: PALETTE.ink, fontWeight: "700", marginTop: 2 }}
      >
        {value}
      </Text>
    </View>
  );
}

function Highlight({
  kind,
  entry,
}: {
  kind: "best" | "worst";
  entry: OrderWithMetrics;
}) {
  const accent = kind === "best" ? PALETTE.goodAccent : PALETTE.badAccent;
  const bg = kind === "best" ? PALETTE.goodBg : PALETTE.badBg;
  const heading = kind === "best" ? "Best order" : "Worst order";
  const name =
    entry.order.restaurant_name_freetext ?? "Unknown restaurant";

  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 12,
        padding: 14,
        marginTop: 10,
        borderLeftWidth: 4,
        borderLeftColor: accent,
      }}
    >
      <Text variant="bodySmall" style={{ color: PALETTE.muted }}>
        {heading}
      </Text>
      <Text
        variant="titleMedium"
        style={{ color: PALETTE.ink, fontWeight: "700", marginTop: 2 }}
      >
        {name}
      </Text>
      <View style={{ flexDirection: "row", gap: 16, marginTop: 6 }}>
        <Text variant="bodyMedium" style={{ color: PALETTE.muted }}>
          {entry.grossPerHour != null ? formatPerHour(entry.grossPerHour) : "—"}
        </Text>
        <Text variant="bodyMedium" style={{ color: PALETTE.muted }}>
          {entry.grossPerMile != null ? formatPerMile(entry.grossPerMile) : "—"}
        </Text>
        <Text variant="bodyMedium" style={{ color: PALETTE.muted }}>
          {formatUSD(entry.gross)}
        </Text>
      </View>
    </View>
  );
}
