import { supabase } from "./supabase";
import { getDoordashPlatformId } from "./platforms";
import type { Profile } from "../types/profile";

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
}

export async function updateProfile(
  userId: string,
  patch: Partial<Profile>,
): Promise<Profile> {
  const { data, error } = await supabase
    .from("users")
    .update(patch)
    .eq("id", userId)
    .select()
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function upsertDoordashPlatform(
  userId: string,
  patch: { tier: string | null },
): Promise<void> {
  const platformId = await getDoordashPlatformId();
  const { error } = await supabase.from("user_platforms").upsert({
    user_id: userId,
    platform_id: platformId,
    tier: patch.tier,
    active: true,
  });
  if (error) throw error;
}
