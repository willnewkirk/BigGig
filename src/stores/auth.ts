import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";

import { supabase } from "../lib/supabase";
import { fetchProfile } from "../lib/profile";
import { type Profile, isProfileComplete } from "../types/profile";

type Status = "loading" | "signedOut" | "signedIn";

type AuthState = {
  status: Status;
  session: Session | null;
  profile: Profile | null;
  needsOnboarding: boolean;

  /** Hydrate current session + subscribe to auth changes. Returns an unsubscribe fn. */
  init: () => Promise<() => void>;

  /** Replace the in-memory profile (e.g. after onboarding finish). */
  setProfile: (profile: Profile | null) => void;

  /** Sign out of Supabase; auth listener will flip status to signedOut. */
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: "loading",
  session: null,
  profile: null,
  needsOnboarding: false,

  init: async () => {
    const { data } = await supabase.auth.getSession();
    await applySession(data.session, set);

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      await applySession(session, set);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  },

  setProfile: (profile) =>
    set({ profile, needsOnboarding: !isProfileComplete(profile) }),

  signOut: async () => {
    await supabase.auth.signOut();
  },
}));

type Setter = (partial: Partial<AuthState>) => void;

async function applySession(session: Session | null, set: Setter): Promise<void> {
  if (!session) {
    set({
      status: "signedOut",
      session: null,
      profile: null,
      needsOnboarding: false,
    });
    return;
  }

  let profile: Profile | null = null;
  try {
    profile = await fetchProfile(session.user.id);
  } catch (err) {
    // If we fail to fetch the profile (e.g. transient RLS/timing), don't crash
    // the app — we treat it as "needs onboarding" so the UI forces a retry path.
    console.warn("[auth] fetchProfile failed:", err);
  }

  set({
    status: "signedIn",
    session,
    profile,
    needsOnboarding: !isProfileComplete(profile),
  });
}
