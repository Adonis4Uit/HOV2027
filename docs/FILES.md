# File manager and where files are saved (owner guide)

**Admin › File manager** (also **HOV APP › App files**, only the app's folders).

## The four places
| Place | What it is |
| --- | --- |
| Site server | `public_html/files` on Hostinger, served directly by the web server at `https://houseofvenus.pl/files/…` (fast, no Supabase traffic, survives every deploy) |
| Server · private | `domains/houseofvenus.pl/private_files`, outside the public part: only the vault owner with the vault password, files open through links signed for 1 hour |
| Supabase · media | Supabase Storage (where everything was until now) |
| Supabase · social | the images of the social posts |

## Where to save
Four switches — AI images, AI private vault, site uploads, HOV APP uploads — each **Supabase** or **Server (folders)**,
plus «Everything to the server» / «Everything in Supabase». Only new files follow the switch. If the server does not
answer, the file is saved in Supabase (nothing is lost). AI images on the server are organised as
`ai/<service>/<model>/<month>/…` (private: `vault/…`).

## Working with files
Folders and breadcrumbs, grid or list, search, **Select** → ZIP download, Share (link list), E-mail, Copy to the
server / to Supabase (the same content is never stored twice), Move / rename, Delete (admins), New folder, Upload.
«Use the new place everywhere» updates the address in every page, product, setting and the AI library.

## Move everything to the server
«Move everything to the server» copies every Supabase file (media, social) to the server, without duplicates, and uses
the new address everywhere, with a progress bar (you can stop it). Nothing is removed from Supabase until you press
**«Empty from Supabase»**, which removes only the old copies whose new copy answers. The private vault stays where it
is (Supabase private bucket) unless you choose the server for the vault: new private images then go to the server.

## Private vault on the server
Open the private folder in the File manager (vault password): the card **«Where the vault lives»** counts the private
images on the server and on Supabase. **«Copy everything to the server»** copies them to the private server folder
`vault/…`; the Supabase copy stays as a backup and the vault shows the server copy from then on. **«Back to Supabase»**
does the opposite. Deleting a private image removes both copies; making it public removes the backup.

## Super administrator
The account adonis.gagliardi@gmail.com is **Super administrator** (role Admin + the super flag, one account only).
Admins manage users and other admins as before; nobody but the super administrator changes the super account. Only
the super administrator decides who opens the private vault and changes its passwords.

## Picture sets (2026-12-20)
Admin › Images: set 1 «Modern 2026» (default), 2 «Classic» (original), 3 «Modern classic», Mix, and 4 «Yours»
(«Save the current pictures as Default 4»). «Custom» on = your uploads win; off = everything back to the set
(uploads kept); it turns on when you upload. Per-tile pins 1/2/3. The legal banner is the «legal» tile in Pages.
