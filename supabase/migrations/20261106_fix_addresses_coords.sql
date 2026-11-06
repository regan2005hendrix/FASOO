-- FASOO ADDRESSES TABLE FIX
-- Fixes not-null constraint on latitude and longitude by setting default Mumbai coordinates
-- and relaxing the NOT NULL requirement for graceful address saving.

ALTER TABLE public.addresses ALTER COLUMN latitude SET DEFAULT 19.0596;
ALTER TABLE public.addresses ALTER COLUMN longitude SET DEFAULT 72.8295;
ALTER TABLE public.addresses ALTER COLUMN latitude DROP NOT NULL;
ALTER TABLE public.addresses ALTER COLUMN longitude DROP NOT NULL;

