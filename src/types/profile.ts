export type Profile = {
  id: string;
  email: string;
  preferred_hourly_rate: number | null;
  target_per_mile: number | null;
  vehicle_mpg: number | null;
  local_gas_price: number | null;
  state: string | null;
  native_language: string;
  created_at: string;
  updated_at: string;
};

// A profile is "complete enough to use the app" when the core economics
// fields are set. Language and target_per_mile have safe defaults.
export function isProfileComplete(profile: Profile | null): boolean {
  if (!profile) return false;
  return (
    profile.state != null &&
    profile.vehicle_mpg != null &&
    profile.local_gas_price != null &&
    profile.preferred_hourly_rate != null
  );
}
