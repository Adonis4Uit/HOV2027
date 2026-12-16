# Database (Supabase project `kwtphyuywrnlxulanqsd`, eu-west-1)

Postgres with Row Level Security on every table. Changes only through additive migrations
(Supabase connector `apply_migration`). Snapshot of 16/12/2026.

## Tables (schema `public`)
| Area | Tables |
|---|---|
| People | `profiles` (role, locale, theme, Venus…), `community_profiles`, `customer_notes`, `testers`, `privacy_requests` |
| Shop | `products`, `product_categories`, `wishlist`, `orders`, `order_items`, `discount_codes`, `discount_redemptions`, `piece_holds`, `piece_hold_log`, `reviews`, `house_requests` |
| Astrology | `readings`, `saved_charts`, `tarot_decks`, `venus_alerts_sent` |
| HOV APP | `app_profiles`, `app_daily_cards`, `app_ledger`, `app_orders`, `app_saves` |
| Content | `articles`, `site_pages`, `site_content` (oracle patches), `site_media` (image overrides), `site_messages` (text overrides), `site_settings` (key → JSON), `social_posts`, `media_import_tokens` |
| Salon (community) | `forum_categories`, `forum_threads`, `forum_posts`, `wall_posts`, `salon_likes`, `direct_messages`, `reports` |
| Mail and alerts | `newsletter`, `email_log`, `notifications`, `notification_batches`, `admin_events`, `admin_event_reads` |
| Analytics and errors | `site_stats` (anonymous page counts via `track_hit` / `track_search`), `client_errors` |

## `site_settings` keys
`shop_enabled`, `announcement`, `shipping`, `reading_prices`, `payment`, `payment_methods`, `contact`,
`fx`, `nav`, `nav_extra`, `footer`, `hero_video`, `sections`, `home_blocks`, `zodiac_style`,
`mobile_nav`, `maintenance`, `referral`, `decks_limit`, `emails`, `float_dock` (fan menu),
`social`, `app_plans`, `hov_app`, `tryon_garments`, `auth_providers`, `test_mode`, `bottom_nav`,
`bottom_icon_set`, `lab`, `hold`, `notifications`, `admin_events`, `site_theme`, `notices`, `zine`,
`seo`, `help`, `analytics`, `header_style` (header look), `user_menu` (member drop-down). A key that is missing means "default".

## Main functions (RPC)
`is_admin`, `is_staff`, `has_role`, `place_order`, `set_order_status`, `cancel_my_order`,
`order_reading`, `admin_stats`, `piece_price`, `discount_for`, `check_discount`, `my_referral_code`,
`refresh_fx` / `eur_rate` / `admin_refresh_fx`, `admin_media_list`, `admin_heavy_media`,
`admin_set_mail_secret`, `track_hit`, `track_search`.

## Storage buckets
`media` (public; staff upload/update/delete), `social` (team), `avatars` (each user their own folder).

## Edge Functions
`hov-mail` (all e-mails through Resend, three languages), `hov-social` (social feed sync), `hov-import`.

## Cron (pg_cron)
`hov-refresh-fx` every 6 h (EUR rate from NBP) · `hov-social-sync` daily 05:17 · `hov-keep-awake`
every 4 min (keeps the Node app warm).

## Auth
E-mail + password; Google and Facebook (keys only in Supabase). Site URL and redirect allow-list in
Supabase › Authentication › URL Configuration must contain the live domain.
