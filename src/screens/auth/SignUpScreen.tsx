import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, HelperText, Text, TextInput } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { supabase } from "../../lib/supabase";
import { signUpSchema, type SignUpInput } from "../../lib/schemas";
import type { AuthStackParamList } from "../../navigation/types";

export function SignUpScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: SignUpInput) => {
    setServerError(null);
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp(values);
    setSubmitting(false);
    if (error) {
      setServerError(error.message);
      return;
    }
    if (!data.session) {
      // Email confirmation is still enabled in Supabase.
      setServerError(
        "Account created but 'Confirm email' is enabled in Supabase. Turn it off in Authentication → Providers → Email for dev, then try signing in.",
      );
      return;
    }
    // Success: auth listener fires, store flips to signedIn → RootNavigator
    // renders Onboarding next.
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-white"
    >
      <View className="flex-1 px-6 pt-16">
        <Text variant="headlineLarge" style={{ fontWeight: "700", color: "#0F172A" }}>
          Create account
        </Text>
        <Text variant="bodyMedium" style={{ marginTop: 6, marginBottom: 24, color: "#64748B" }}>
          Start tracking your real hourly rate.
        </Text>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, value } }) => (
            <TextInput
              label="Email"
              value={value}
              onChangeText={onChange}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              mode="outlined"
              error={!!errors.email}
            />
          )}
        />
        <HelperText type="error" visible={!!errors.email}>
          {errors.email?.message}
        </HelperText>

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value } }) => (
            <TextInput
              label="Password"
              value={value}
              onChangeText={onChange}
              secureTextEntry
              autoComplete="password-new"
              mode="outlined"
              error={!!errors.password}
            />
          )}
        />
        <HelperText type="error" visible={!!errors.password}>
          {errors.password?.message}
        </HelperText>

        {serverError ? (
          <HelperText type="error" visible>
            {serverError}
          </HelperText>
        ) : null}

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={submitting}
          disabled={submitting}
          buttonColor="#10B981"
          style={{ marginTop: 8 }}
        >
          Create account
        </Button>

        <Button
          mode="text"
          onPress={() => navigation.navigate("SignIn")}
          style={{ marginTop: 4 }}
        >
          Already have an account? Sign in
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}
