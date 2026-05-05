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

// ---------- Log Order ----------
export const orderSchema = z.object({
  restaurant_name: z.string().min(1, "Restaurant name required").max(120),
  pay_base: z.number().min(0, "Must be ≥ 0").max(1000),
  pay_tip: z.number().min(0, "Must be ≥ 0").max(1000),
  pay_promo: z.number().min(0).max(1000).optional(),
  miles: z.number().positive("Must be > 0").max(200),
  total_minutes: z.number().positive("Must be > 0").max(600),
  wait_time_minutes: z.number().min(0).max(240).optional(),
  was_stacked: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
  drop_off_zip: z.string().max(10).optional(),
});

export type OrderFormInput = z.infer<typeof orderSchema>;
