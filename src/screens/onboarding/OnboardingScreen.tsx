import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  HelperText,
  ProgressBar,
  SegmentedButtons,
  Text,
  TextInput,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  DASHER_TIERS,
  onboardingSchema,
  type OnboardingInput,
} from "../../lib/schemas";
import {
  fetchProfile,
  updateProfile,
  upsertDoordashPlatform,
} from "../../lib/profile";
import { useAuthStore } from "../../stores/auth";

const STEP_LABELS = ["Language", "Location", "Vehicle", "Platform", "Targets"] as const;

// Which form fields to validate before allowing the user to advance past each step.
const STEP_FIELDS: Record<number, Array<keyof OnboardingInput>> = {
  0: ["native_language"],
  1: ["state"],
  2: ["vehicle_mpg", "local_gas_price"],
  3: ["tier"],
  4: ["preferred_hourly_rate", "target_per_mile"],
};

export function OnboardingScreen() {
  const session = useAuthStore((s) => s.session);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    mode: "onChange",
    // DefaultValues<T> in RHF allows partial/undefined, so unfilled numerics
    // simply stay undefined until the user types — the resolver then blocks
    // advancement with a "required" error.
    defaultValues: {
      native_language: "en",
      state: "",
      tier: "None",
    },
  });

  const goNext = async () => {
    const ok = await trigger(STEP_FIELDS[step]);
    if (!ok) return;
    setStep((s) => Math.min(STEP_LABELS.length - 1, s + 1));
  };

  const goBack = () => setStep((s) => Math.max(0, s - 1));

  const onFinish = async (values: OnboardingInput) => {
    if (!session) return;
    setSubmitting(true);
    try {
      await updateProfile(session.user.id, {
        native_language: values.native_language,
        state: values.state.toUpperCase(),
        vehicle_mpg: values.vehicle_mpg,
        local_gas_price: values.local_gas_price,
        preferred_hourly_rate: values.preferred_hourly_rate,
        target_per_mile: values.target_per_mile,
      });
      await upsertDoordashPlatform(session.user.id, { tier: values.tier });
      const fresh = await fetchProfile(session.user.id);
      setProfile(fresh);
      // Store flip to needsOnboarding=false → RootNavigator renders MainTabs.
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      Alert.alert("Couldn't save your profile", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="px-6 pt-4">
          <Text variant="bodySmall" style={{ color: "#64748B" }}>
            Step {step + 1} of {STEP_LABELS.length} · {STEP_LABELS[step]}
          </Text>
          <ProgressBar
            progress={(step + 1) / STEP_LABELS.length}
            color="#10B981"
            style={{ marginTop: 8, borderRadius: 999 }}
          />
        </View>

        <ScrollView
          className="flex-1 px-6 pt-6"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {step === 0 && (
            <View>
              <Text variant="headlineMedium" style={{ fontWeight: "700", color: "#0F172A" }}>
                Welcome to BigGig
              </Text>
              <Text style={{ marginTop: 8, marginBottom: 24, color: "#64748B" }}>
                Pick your preferred language. You can change this later.
              </Text>
              <Controller
                control={control}
                name="native_language"
                render={({ field: { onChange, value } }) => (
                  <SegmentedButtons
                    value={value}
                    onValueChange={onChange}
                    buttons={[
                      { value: "en", label: "English" },
                      { value: "es", label: "Español" },
                      { value: "pt", label: "Português" },
                      { value: "other", label: "Other" },
                    ]}
                  />
                )}
              />
            </View>
          )}

          {step === 1 && (
            <View>
              <Text variant="headlineMedium" style={{ fontWeight: "700", color: "#0F172A" }}>
                Where are you?
              </Text>
              <Text style={{ marginTop: 8, marginBottom: 24, color: "#64748B" }}>
                Two-letter state code, e.g. CA, TX, NY.
              </Text>
              <Controller
                control={control}
                name="state"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    label="State"
                    value={value}
                    onChangeText={(t) => onChange(t.toUpperCase())}
                    autoCapitalize="characters"
                    maxLength={2}
                    mode="outlined"
                    error={!!errors.state}
                  />
                )}
              />
              <HelperText type="error" visible={!!errors.state}>
                {errors.state?.message}
              </HelperText>
            </View>
          )}

          {step === 2 && (
            <View>
              <Text variant="headlineMedium" style={{ fontWeight: "700", color: "#0F172A" }}>
                Your vehicle
              </Text>
              <Text style={{ marginTop: 8, marginBottom: 24, color: "#64748B" }}>
                These drive the gas cost on every order.
              </Text>
              <Controller
                control={control}
                name="vehicle_mpg"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    label="MPG (miles per gallon)"
                    value={value != null ? String(value) : ""}
                    onChangeText={(t) => onChange(t === "" ? undefined : Number(t))}
                    keyboardType="decimal-pad"
                    mode="outlined"
                    error={!!errors.vehicle_mpg}
                  />
                )}
              />
              <HelperText type="error" visible={!!errors.vehicle_mpg}>
                {errors.vehicle_mpg?.message}
              </HelperText>

              <Controller
                control={control}
                name="local_gas_price"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    label="Local gas price (per gallon)"
                    value={value != null ? String(value) : ""}
                    onChangeText={(t) => onChange(t === "" ? undefined : Number(t))}
                    keyboardType="decimal-pad"
                    mode="outlined"
                    left={<TextInput.Affix text="$" />}
                    error={!!errors.local_gas_price}
                  />
                )}
              />
              <HelperText type="error" visible={!!errors.local_gas_price}>
                {errors.local_gas_price?.message}
              </HelperText>
            </View>
          )}

          {step === 3 && (
            <View>
              <Text variant="headlineMedium" style={{ fontWeight: "700", color: "#0F172A" }}>
                DoorDash tier
              </Text>
              <Text style={{ marginTop: 8, marginBottom: 24, color: "#64748B" }}>
                Pick None if you don't have one. You can change later in Settings.
              </Text>
              <Controller
                control={control}
                name="tier"
                render={({ field: { onChange, value } }) => (
                  <View style={{ gap: 8 }}>
                    {DASHER_TIERS.map((t) => {
                      const selected = value === t;
                      return (
                        <Button
                          key={t}
                          mode={selected ? "contained" : "outlined"}
                          onPress={() => onChange(t)}
                          buttonColor={selected ? "#10B981" : undefined}
                          textColor={selected ? "#FFFFFF" : "#0F172A"}
                        >
                          {t}
                        </Button>
                      );
                    })}
                  </View>
                )}
              />
            </View>
          )}

          {step === 4 && (
            <View>
              <Text variant="headlineMedium" style={{ fontWeight: "700", color: "#0F172A" }}>
                Your targets
              </Text>
              <Text style={{ marginTop: 8, marginBottom: 24, color: "#64748B" }}>
                We'll show a green/red indicator on each order based on these.
              </Text>
              <Controller
                control={control}
                name="preferred_hourly_rate"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    label="Target hourly rate"
                    value={value != null ? String(value) : ""}
                    onChangeText={(t) => onChange(t === "" ? undefined : Number(t))}
                    keyboardType="decimal-pad"
                    mode="outlined"
                    left={<TextInput.Affix text="$" />}
                    right={<TextInput.Affix text="/hour" />}
                    error={!!errors.preferred_hourly_rate}
                  />
                )}
              />
              <HelperText type="error" visible={!!errors.preferred_hourly_rate}>
                {errors.preferred_hourly_rate?.message}
              </HelperText>

              <Controller
                control={control}
                name="target_per_mile"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    label="Target per mile"
                    value={value != null ? String(value) : ""}
                    onChangeText={(t) => onChange(t === "" ? undefined : Number(t))}
                    keyboardType="decimal-pad"
                    mode="outlined"
                    left={<TextInput.Affix text="$" />}
                    right={<TextInput.Affix text="/mile" />}
                    error={!!errors.target_per_mile}
                  />
                )}
              />
              <HelperText type="error" visible={!!errors.target_per_mile}>
                {errors.target_per_mile?.message}
              </HelperText>
            </View>
          )}
        </ScrollView>

        <View className="flex-row px-6 pb-6 pt-2" style={{ gap: 12 }}>
          {step > 0 ? (
            <Button mode="outlined" onPress={goBack} style={{ flex: 1 }}>
              Back
            </Button>
          ) : null}
          {step < STEP_LABELS.length - 1 ? (
            <Button
              mode="contained"
              onPress={goNext}
              buttonColor="#10B981"
              style={{ flex: 1 }}
            >
              Next
            </Button>
          ) : (
            <Button
              mode="contained"
              onPress={handleSubmit(onFinish)}
              loading={submitting}
              disabled={submitting}
              buttonColor="#10B981"
              style={{ flex: 1 }}
            >
              Finish
            </Button>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
