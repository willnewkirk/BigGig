import { View } from "react-native";
import { Text } from "react-native-paper";
import { ScreenContainer } from "../components/ScreenContainer";

export function RestaurantsScreen() {
  return (
    <ScreenContainer title="Restaurants" subtitle="Community wait times & tips">
      <View className="flex-1 items-center justify-center">
        <Text className="text-brand-muted">Coming soon.</Text>
      </View>
    </ScreenContainer>
  );
}
