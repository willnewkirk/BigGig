import { View } from "react-native";
import { Button, Text } from "react-native-paper";

import { ScreenContainer } from "../components/ScreenContainer";
import { useAuthStore } from "../stores/auth";

export function SettingsScreen() {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);

  return (
    <ScreenContainer title="Settings" subtitle="Profile, vehicle, targets">
      <View className="flex-1">
        {session ? (
          <View
            style={{
              backgroundColor: "#F8FAFC",
              borderRadius: 10,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <Text variant="bodySmall" style={{ color: "#64748B" }}>
              Signed in as
            </Text>
            <Text variant="titleMedium" style={{ color: "#0F172A", fontWeight: "600" }}>
              {session.user.email}
            </Text>
            {profile?.state ? (
              <Text variant="bodySmall" style={{ marginTop: 8, color: "#64748B" }}>
                {profile.state} · target ${profile.preferred_hourly_rate ?? "—"}/hr ·{" "}
                {profile.vehicle_mpg ?? "—"} MPG
              </Text>
            ) : null}
          </View>
        ) : null}

        <Text style={{ color: "#64748B", marginBottom: 16 }}>
          Full settings editor coming in a later step.
        </Text>

        <Button mode="outlined" onPress={() => signOut()}>
          Sign out
        </Button>
      </View>
    </ScreenContainer>
  );
}
