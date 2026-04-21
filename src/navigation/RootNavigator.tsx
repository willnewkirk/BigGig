import { useEffect } from "react";

import { useAuthStore } from "../stores/auth";
import { SplashScreen } from "../screens/SplashScreen";
import { OnboardingScreen } from "../screens/onboarding/OnboardingScreen";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabs } from "./MainTabs";

/**
 * Top-level "smart" navigator. Reads the auth store and picks which sub-tree
 * to render. Auth state transitions (sign in / sign out / finish onboarding)
 * cause this component to swap the rendered navigator automatically.
 */
export function RootNavigator() {
  const status = useAuthStore((s) => s.status);
  const needsOnboarding = useAuthStore((s) => s.needsOnboarding);
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    void init().then((u) => {
      unsubscribe = u;
    });
    return () => {
      unsubscribe?.();
    };
  }, [init]);

  if (status === "loading") return <SplashScreen />;
  if (status === "signedOut") return <AuthNavigator />;
  if (needsOnboarding) return <OnboardingScreen />;
  return <MainTabs />;
}
