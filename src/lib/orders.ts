import { supabase } from "./supabase";
import { getDoordashPlatformId } from "./platforms";
import type { Order } from "../types/orders";

export type NewOrderInput = {
  restaurant_name: string;
  pay_base: number;
  pay_tip: number;
  pay_promo?: number;
  miles: number;
  total_minutes: number;
  wait_time_minutes?: number;
  was_stacked?: boolean;
  notes?: string;
  drop_off_zip?: string;
};

export async function createOrder(
  userId: string,
  input: NewOrderInput,
): Promise<Order> {
  const platformId = await getDoordashPlatformId();
  const { data, error } = await supabase
    .from("orders")
    .insert({
      user_id: userId,
      platform_id: platformId,
      restaurant_id: null,
      restaurant_name_freetext: input.restaurant_name.trim(),
      pay_base: input.pay_base,
      pay_tip: input.pay_tip,
      pay_promo: input.pay_promo ?? 0,
      miles: input.miles,
      total_minutes: input.total_minutes,
      wait_time_minutes: input.wait_time_minutes ?? null,
      was_stacked: input.was_stacked ?? false,
      notes: input.notes?.trim() || null,
      drop_off_zip: input.drop_off_zip?.trim() || null,
      source: "manual",
    })
    .select()
    .single();
  if (error) throw error;
  return data as Order;
}

export async function fetchOrdersSince(
  userId: string,
  sinceISO: string,
): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .gte("delivered_at", sinceISO)
    .order("delivered_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Order[];
}
