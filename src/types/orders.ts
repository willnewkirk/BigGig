export type OrderSource = "manual" | "ocr" | "email" | "accessibility" | "api";

export type Order = {
  id: string;
  user_id: string;
  platform_id: number;
  restaurant_id: string | null;
  restaurant_name_freetext: string | null;
  accepted_at: string | null;
  picked_up_at: string | null;
  delivered_at: string;
  pay_base: number;
  pay_tip: number;
  pay_promo: number;
  miles: number;
  wait_time_minutes: number | null;
  total_minutes: number | null;
  drop_off_zip: string | null;
  notes: string | null;
  was_stacked: boolean;
  source: OrderSource;
  created_at: string;
  updated_at: string;
};
