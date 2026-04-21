import type { PropsWithChildren } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "react-native-paper";

type Props = PropsWithChildren<{ title: string; subtitle?: string }>;

export function ScreenContainer({ title, subtitle, children }: Props) {
  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <View className="px-5 pt-4 pb-2">
        <Text variant="headlineMedium" className="font-bold text-brand-ink">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodyMedium" className="mt-1 text-brand-muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="flex-1 px-5 pb-4">{children}</View>
    </SafeAreaView>
  );
}
