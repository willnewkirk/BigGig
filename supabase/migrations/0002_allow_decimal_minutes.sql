-- Allow fractional minutes for total_minutes and wait_time_minutes so that
-- users can log orders with sub-minute precision (e.g. 12.5 min).
--
-- numeric (arbitrary precision) is exact and avoids floating-point weirdness.
-- Existing integer rows are cast cleanly into numeric.

alter table public.orders
  alter column total_minutes type numeric using total_minutes::numeric,
  alter column wait_time_minutes type numeric using wait_time_minutes::numeric;
