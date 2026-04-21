import { supabase } from "./supabase";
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

/**
 * Upsert the user's DoorDash row in user_platforms. Looks up the platform_id
 * by name so we don't hardcode it (platforms table is seeded once per project).
 */
export async function upsertDoordashPlatform(
  userId: string,
  patch: { tier: string | null },
): Promise<void> {
  const { data: platform, error: pErr } = await supabase
    .from("platforms")
    .select("id")
    .eq("name", "DoorDash")
    .single();
  if (pErr) throw pErr;

  const { error } = await supabase.from("user_platforms").upsert({
    user_id: userId,
    platform_id: platform.id,
    tier: patch.tier,
    active: true,
  });
  if (error) throw error;
}
