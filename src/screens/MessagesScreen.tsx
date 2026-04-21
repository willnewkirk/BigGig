import { View } from "react-native";
import { Text } from "react-native-paper";
import { ScreenContainer } from "../components/ScreenContainer";

export function MessagesScreen() {
  return (
    <ScreenContainer title="Messages" subtitle="Tap to copy · DeepL toggle coming">
      <View className="flex-1 items-center justify-center">
        <Text className="text-brand-muted">Templates coming soon.</Text>
      </View>
    </ScreenContainer>
  );
}
