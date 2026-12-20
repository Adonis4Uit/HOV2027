-- The reading written by hand by the astrologer (Admin › Readings › Write the reading). Applied as readings_body.
alter table public.readings add column if not exists body text, add column if not exists body_at timestamptz;
