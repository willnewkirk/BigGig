import { supabase } from "./supabase";

// Small in-memory cache. Platforms is effectively a lookup table that never
// changes during an app session, so we look it up at most once per launch.
let cachedDoordashId: number | null = null;

export async function getDoordashPlatformId(): Promise<number> {
  if (cachedDoordashId != null) return cachedDoordashId;
  const { data, error } = await supabase
    .from("platforms")
    .select("id")
    .eq("name", "DoorDash")
    .single();
  if (error) throw error;
  cachedDoordashId = data.id as number;
  return cachedDoordashId;
}
