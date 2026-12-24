-- 24/12/2026, owner's request: My wardrobe › more kinds, the precise type (or the member's own words), a personal palette.
alter table public.closet_items add column if not exists type text check (char_length(type) <= 40);
alter table public.closet_items drop constraint closet_items_kind_check;
alter table public.closet_items add constraint closet_items_kind_check check (kind in ('top','bottom','dress','outer','shoes','bag','accessory','under','sport','other'));
alter table public.closet_items drop constraint closet_items_occasions_check;
alter table public.closet_items add constraint closet_items_occasions_check check (coalesce(array_length(occasions, 1), 0) <= 14 and char_length(array_to_string(occasions, '')) <= 400);
alter table public.profiles add column if not exists palette text[] not null default '{}' check (coalesce(array_length(palette, 1), 0) <= 24 and char_length(array_to_string(palette, '')) <= 168);
