import { View } from "react-native";
import { Text } from "react-native-paper";
import { ScreenContainer } from "../components/ScreenContainer";

export function DashboardScreen() {
  return (
    <ScreenContainer title="Dashboard" subtitle="Today · Week · Month">
      <View className="flex-1 items-center justify-center">
        <Text style={{ color: "#64748B" }}>No orders logged yet.</Text>
      </View>
    </ScreenContainer>
  );
}
