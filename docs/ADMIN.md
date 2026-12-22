# The dashboard (`/admin`) — section by section

Open it at `https://houseofvenus.pl/<pl|en|it>/admin` with a staff account. The dashboard speaks
Italian, English or Polish (switch at the bottom of the side menu). **Ctrl/⌘ K** opens the command
palette (sections, pieces, people, orders, articles, pages). Every customisable part has a
"back to the original / default" button.

## Roles
| Role | Opens |
|---|---|
| `admin` | everything |
| `shop_manager` | overview, stats, pieces, categories, discounts, orders, images, e-mails, social, Salon, guides, HOV APP, Venus Lab |
| `editor` | overview, stats, journal, zine, help, pages, texts, oracle, images, social, guides |
| `moderator` | overview, orders, readings, users, help, newsletter, e-mails, Salon, guides |
| `astrologer` | overview, readings, oracle, guides |
| customer ("Venus User") | no dashboard |

`adonis.gagliardi@gmail.com` is made admin automatically. Roles are changed in Users.

## Sections (menu order)
| Section | What you can do |
|---|---|
| Overview | today at a glance: orders, readings, visitors, alerts |
| Statistics | visits, visitors, top pages and pieces, searches, devices, languages (1/7/30/90 days); switch on/off |
| Pieces | add/edit products: photos, prices PLN/EUR, sizes, Venus sign, status, sale |
| Categories | shop categories, order, names in three languages |
| Discounts & referrals | codes, limits, referral programme |
| Orders | status, tracking, notes, e-mails to the customer |
| Readings | paid readings queue, answers |
| Users | people, roles, notes |
| Journal | articles with the rich editor, covers, galleries |
| Zine | magazine issues |
| Help centre | questions and answers shown on `/help` |
| Pages | free pages `/p/<slug>` |
| Texts | override any text of the site, per language |
| Oracle | tarot decks, card texts, numbers |
| Images | replace every editorial image; **Image speed**: make heavy pictures lighter in one click |
| Site editor | menus, footer, payment marks, hero video, live preview |
| Menus | **Top menu** (entries, sub-menus, icons), **Header look** (ready-made skins, layout per device, fonts, sizes, spacing, colours, hover and opening effects, drop-down, logos light/dark, per-entry style, live preview, back to original), **Member menu** (avatar drop-down: entries in order, on/off, text pl/en/it, icon or own picture, style plain/dark/soft/pill, staff only, also in the phone menu, custom entries, Admin bar, header and sign-out, width/text size, live preview staff/member, back to original), **Footer**, **Bottom bar (phone)** (tabs, icons, back to original), **Fan menu** (items, look, opening, distances, live preview, back to original) |
| Theme Site | 14 skins of the whole site; five with a photographic background (strength adjustable) and matching bottom-menu icons |
| Pop-up notices | announcements and pop-ups |
| Site map & SEO | map of every page, titles, descriptions, sharing image, structured data |
| Sections & modules | switch any section on/off, home blocks order, zodiac style, phone navigation, maintenance |
| Newsletter | subscribers, export |
| Settings | shop on/off, shipping, reading prices, EUR rate, contacts and company data, bank transfer, login providers |
| E-mails | every automatic e-mail, in three languages, test sends, log |
| Social | posts shown on the site (Instagram, TikTok, the house's own) |
| Salon | community moderation, categories, reports |
| Guides | internal how-to guides for the team |
| HOV APP | the app at `/hovapp`: plans, credits, skins, banner, scanners |
| Venus Lab | lab tools and their settings |
| Notifications | which events notify the team and members |

## Where settings are stored
All switches and looks are rows of `site_settings` (see `docs/DATABASE.md`); images replaced in
Images are in `site_media`; texts changed in Texts are in `site_messages`.
