import { View } from "react-native";
import { ActivityIndicator, Text } from "react-native-paper";

export function SplashScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#10B981" />
      <Text variant="bodyMedium" style={{ marginTop: 12, color: "#64748B" }}>
        Loading…
      </Text>
    </View>
  );
}
