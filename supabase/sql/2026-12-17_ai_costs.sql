-- House of Venus — real and hypothetical cost of every AI call (additive).
-- cost_usd = what was really paid (0 for free services and models included in a subscription).
-- est_usd  = the same tokens at the list price of the cheapest paid route (value of free use).
alter table public.vision_calls add column if not exists est_usd numeric;
alter table public.vision_calls add column if not exists billing text;      -- free | sub | paid
alter table public.vision_calls add column if not exists provider text;
alter table public.vision_calls add column if not exists real_model text;   -- the model the provider says answered
alter table public.ai_images add column if not exists cost_usd numeric;
alter table public.ai_images add column if not exists est_usd numeric;
create index if not exists vision_calls_model_at on public.vision_calls (model, at desc);
