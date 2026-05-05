import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  HelperText,
  Portal,
  Snackbar,
  Switch,
  Text,
  TextInput,
} from "react-native-paper";

import { ScreenContainer } from "../components/ScreenContainer";
import { LiveMetricsCard } from "../components/LiveMetricsCard";
import { orderSchema, type OrderFormInput } from "../lib/schemas";
import { computeOrderMetrics } from "../lib/calculations";
import { createOrder } from "../lib/orders";
import { useAuthStore } from "../stores/auth";

// Sensible empty defaults. Numerics start undefined so they render as empty
// inputs rather than "0", and so the live-metrics card shows the neutral
// "fill in pay, miles, and total time" state until the user types enough.
const EMPTY_DEFAULTS = {
  restaurant_name: "",
  was_stacked: false,
} satisfies Partial<OrderFormInput>;

export function LogOrderScreen() {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    visible: boolean;
    message: string;
    error?: boolean;
  }>({ visible: false, message: "" });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrderFormInput>({
    resolver: zodResolver(orderSchema),
    mode: "onChange",
    defaultValues: EMPTY_DEFAULTS,
  });

  // Watch numeric fields so the live-metrics card recomputes on every keystroke.
  const watched = useWatch({ control });

  const metrics = useMemo(() => {
    if (!profile) return null;
    if (
      profile.vehicle_mpg == null ||
      profile.local_gas_price == null ||
      profile.preferred_hourly_rate == null ||
      profile.target_per_mile == null
    ) {
      return null;
    }
    return computeOrderMetrics(
      {
        pay_base: watched.pay_base,
        pay_tip: watched.pay_tip,
        pay_promo: watched.pay_promo,
        miles: watched.miles,
        total_minutes: watched.total_minutes,
      },
      {
        vehicle_mpg: profile.vehicle_mpg,
        local_gas_price: profile.local_gas_price,
        preferred_hourly_rate: profile.preferred_hourly_rate,
        target_per_mile: profile.target_per_mile,
      },
    );
  }, [
    profile,
    watched.pay_base,
    watched.pay_tip,
    watched.pay_promo,
    watched.miles,
    watched.total_minutes,
  ]);

  const onSubmit = async (values: OrderFormInput) => {
    if (!session) return;
    setSubmitting(true);
    try {
      await createOrder(session.user.id, values);
      reset(EMPTY_DEFAULTS);
      setShowAdvanced(false);
      setSnackbar({ visible: true, message: "Order saved" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setSnackbar({ visible: true, message: `Save failed: ${message}`, error: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer title="Log order" subtitle="DoorDash">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={80}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          <LiveMetricsCard
            metrics={metrics}
            hourlyTarget={profile?.preferred_hourly_rate ?? null}
          />

          <Field
            label="Restaurant"
            error={errors.restaurant_name?.message}
          >
            <Controller
              control={control}
              name="restaurant_name"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  value={value ?? ""}
                  onChangeText={onChange}
                  mode="outlined"
                  placeholder="e.g. McDonald's"
                  autoCapitalize="words"
                  error={!!errors.restaurant_name}
                />
              )}
            />
          </Field>

          <Row>
            <Field
              label="Base pay"
              style={{ flex: 1 }}
              error={errors.pay_base?.message}
            >
              <Controller
                control={control}
                name="pay_base"
                render={({ field: { onChange, value } }) => (
                  <DecimalInput
                    value={value}
                    onChange={onChange}
                    hasError={!!errors.pay_base}
                    left={<TextInput.Affix text="$" />}
                  />
                )}
              />
            </Field>
            <Field
              label="Tip"
              style={{ flex: 1 }}
              error={errors.pay_tip?.message}
            >
              <Controller
                control={control}
                name="pay_tip"
                render={({ field: { onChange, value } }) => (
                  <DecimalInput
                    value={value}
                    onChange={onChange}
                    hasError={!!errors.pay_tip}
                    left={<TextInput.Affix text="$" />}
                  />
                )}
              />
            </Field>
          </Row>

          <Row>
            <Field
              label="Miles"
              style={{ flex: 1 }}
              error={errors.miles?.message}
            >
              <Controller
                control={control}
                name="miles"
                render={({ field: { onChange, value } }) => (
                  <DecimalInput
                    value={value}
                    onChange={onChange}
                    hasError={!!errors.miles}
                    right={<TextInput.Affix text="mi" />}
                  />
                )}
              />
            </Field>
            <Field
              label="Total minutes"
              style={{ flex: 1 }}
              error={errors.total_minutes?.message}
            >
              <Controller
                control={control}
                name="total_minutes"
                render={({ field: { onChange, value } }) => (
                  <DecimalInput
                    value={value}
                    onChange={onChange}
                    hasError={!!errors.total_minutes}
                    right={<TextInput.Affix text="min" />}
                  />
                )}
              />
            </Field>
          </Row>

          <Field
            label="Wait time at restaurant (optional)"
            error={errors.wait_time_minutes?.message}
          >
            <Controller
              control={control}
              name="wait_time_minutes"
              render={({ field: { onChange, value } }) => (
                <DecimalInput
                  value={value}
                  onChange={onChange}
                  hasError={!!errors.wait_time_minutes}
                  right={<TextInput.Affix text="min" />}
                />
              )}
            />
          </Field>

          <Button
            mode="text"
            onPress={() => setShowAdvanced((v) => !v)}
            style={{ alignSelf: "flex-start", marginBottom: 4 }}
          >
            {showAdvanced ? "▾ Hide advanced" : "▸ Advanced"}
          </Button>

          {showAdvanced ? (
            <View>
              <Field label="Promo / bonus" error={errors.pay_promo?.message}>
                <Controller
                  control={control}
                  name="pay_promo"
                  render={({ field: { onChange, value } }) => (
                    <DecimalInput
                      value={value}
                      onChange={onChange}
                      hasError={!!errors.pay_promo}
                      left={<TextInput.Affix text="$" />}
                    />
                  )}
                />
              </Field>
              <Field label="Drop-off ZIP" error={errors.drop_off_zip?.message}>
                <Controller
                  control={control}
                  name="drop_off_zip"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value ?? ""}
                      onChangeText={onChange}
                      mode="outlined"
                      keyboardType="number-pad"
                      maxLength={10}
                    />
                  )}
                />
              </Field>
              <Field label="Notes" error={errors.notes?.message}>
                <Controller
                  control={control}
                  name="notes"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value ?? ""}
                      onChangeText={onChange}
                      mode="outlined"
                      multiline
                      numberOfLines={3}
                    />
                  )}
                />
              </Field>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginTop: 4,
                  marginBottom: 12,
                }}
              >
                <Text variant="bodyMedium" style={{ color: "#0F172A" }}>
                  Stacked order
                </Text>
                <Controller
                  control={control}
                  name="was_stacked"
                  render={({ field: { onChange, value } }) => (
                    <Switch value={!!value} onValueChange={onChange} color="#10B981" />
                  )}
                />
              </View>
            </View>
          ) : null}

          <Button
            mode="contained"
            onPress={handleSubmit(onSubmit)}
            loading={submitting}
            disabled={submitting}
            buttonColor="#10B981"
            style={{ marginTop: 8 }}
          >
            Save order
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>

      <Portal>
        <Snackbar
          visible={snackbar.visible}
          onDismiss={() => setSnackbar({ visible: false, message: "" })}
          duration={2500}
          style={{
            backgroundColor: snackbar.error ? "#EF4444" : "#0F172A",
          }}
        >
          {snackbar.message}
        </Snackbar>
      </Portal>
    </ScreenContainer>
  );
}

// ---------- Small presentational helpers ----------

function Field({
  label,
  error,
  style,
  children,
}: {
  label: string;
  error?: string;
  style?: object;
  children: React.ReactNode;
}) {
  return (
    <View style={[{ marginBottom: 4 }, style]}>
      <Text
        variant="bodySmall"
        style={{ color: "#64748B", marginBottom: 4, marginLeft: 2 }}
      >
        {label}
      </Text>
      {children}
      <HelperText type="error" visible={!!error} padding="none">
        {error ?? " "}
      </HelperText>
    </View>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>{children}</View>
  );
}

/**
 * Numeric text input that accepts decimals and keeps its own string state.
 *
 * Why: the naive pattern `value={String(numericValue)}` swallows an in-progress
 * decimal point. Typing "3." parses to 3, which re-stringifies back to "3",
 * erasing the dot before the user can type the fractional digit.
 *
 * This component holds the raw text as the source of truth for display, and
 * only pushes a parsed number up to the form when the text is a valid number.
 * It re-syncs from the external `value` only when that value actually diverges
 * from the current text (e.g. when the form is reset after a successful save).
 */
function DecimalInput({
  value,
  onChange,
  hasError,
  left,
  right,
}: {
  value: number | undefined;
  onChange: (n: number | undefined) => void;
  hasError?: boolean;
  left?: React.ReactNode;
  right?: React.ReactNode;
}) {
  const [text, setText] = useState<string>(value != null ? String(value) : "");

  useEffect(() => {
    setText((prev) => {
      const parsedPrev = prev === "" ? undefined : Number(prev);
      const prevMatches =
        value === parsedPrev && !(typeof parsedPrev === "number" && Number.isNaN(parsedPrev));
      if (prevMatches) return prev;
      return value != null ? String(value) : "";
    });
  }, [value]);

  const handleChange = (raw: string) => {
    const digitsAndDot = raw.replace(/[^0-9.]/g, "");
    const firstDot = digitsAndDot.indexOf(".");
    const normalized =
      firstDot === -1
        ? digitsAndDot
        : digitsAndDot.slice(0, firstDot + 1) +
          digitsAndDot.slice(firstDot + 1).replace(/\./g, "");

    setText(normalized);

    if (normalized === "" || normalized === ".") {
      onChange(undefined);
      return;
    }
    const n = Number(normalized);
    if (!Number.isNaN(n)) onChange(n);
  };

  return (
    <TextInput
      value={text}
      onChangeText={handleChange}
      keyboardType="decimal-pad"
      mode="outlined"
      left={left as never}
      right={right as never}
      error={hasError}
    />
  );
}
