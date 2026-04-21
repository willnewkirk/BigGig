import { z } from "zod";

// ---------- Auth ----------
export const signInSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

export const signUpSchema = signInSchema;

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

// ---------- Onboarding ----------
export const DASHER_TIERS = ["None", "Silver", "Gold", "Platinum", "Top Dasher"] as const;
export type DasherTier = (typeof DASHER_TIERS)[number];

// Numeric fields use plain z.number(); the UI converts text → number before
// writing to form state (keeps form value types clean as `number | undefined`).
export const onboardingSchema = z.object({
  native_language: z.string().min(2),
  state: z
    .string()
    .length(2, "Use 2-letter code (e.g. CA)")
    .regex(/^[A-Za-z]{2}$/, "Letters only"),
  vehicle_mpg: z.number().positive("Must be > 0").max(200),
  local_gas_price: z.number().positive("Must be > 0").max(20),
  tier: z.enum(DASHER_TIERS),
  preferred_hourly_rate: z.number().positive("Must be > 0").max(500),
  target_per_mile: z.number().positive("Must be > 0").max(50),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
