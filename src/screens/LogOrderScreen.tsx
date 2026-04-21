import { View } from "react-native";
import { Text } from "react-native-paper";
import { ScreenContainer } from "../components/ScreenContainer";

export function LogOrderScreen() {
  return (
    <ScreenContainer title="Log order" subtitle="We'll build the fast-entry form here">
      <View className="flex-1 items-center justify-center">
        <Text className="text-brand-muted">Form coming in Step 4.</Text>
      </View>
    </ScreenContainer>
  );
}
