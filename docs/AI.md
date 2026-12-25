# AI in House of Venus

Italian version: [it/IA.md](it/IA.md).

Everything that asks an AI for something goes through two Supabase Edge Functions. The keys live only in
**Supabase › Edge Functions › Secrets**: never in the code, never in chat.

| Function | What it does | Who can call it |
| --- | --- | --- |
| `hov-vision` | Reads photos: face scan (colours, season, undertone), garment check, wardrobe scanner | everyone (with daily limits); staff without limits |
| `hov-ai` | Text: Venus Assistant (agentic chat that reads the shop data), writing, translations, summaries | staff only |

Every call is written in the table `vision_calls` (kind, model, time, tokens, cost, error). Only staff can read it.

## Where to change things: Admin › AI

(also Admin › HOV APP › AI)

* **Overview**: switch on/off, calls and cost of today, 7 and 30 days, by model and by tool, the last errors.
* **Venus Assistant**: the team chat. It reads orders, pieces, members, readings, the HOV APP and the AI costs
  (read-only: it cannot change anything). Chats are kept in this browser.
* **Text studio**: write, translate (Polish/English/Italian), summarise, with ready examples.
* **Text models**: the models of each task (assistant, writing, translations, summaries), tried in order;
  house style, creativity, longest answer, seconds per model, what the assistant may read. **Default settings** puts
  everything back.
* **Providers & keys**: which keys are set and every text provider with its status.
* **Photo models**, **Tools**, **Limits & costs**, **AI brief**, **Test lab**, **Log**, **Guide**: the photo side
  (`site_settings` key `vision`).

## Providers

Models are written `provider:model` (for photos NanoGPT models have no prefix and ArliAI models start with `arliai:`).

| Provider | Key (Supabase secret) | Notes |
| --- | --- | --- |
| OVHcloud AI Endpoints (`ovh:`) | none | free, works now (limits per address). Good: `DeepSeek-V4.1-Flash-1017`, `Meta-Llama-3_3-70B-Instruct` |
| Kilo Gateway (`kilo:`) | none | free models, often "reasoning" ones (slower) |
| NanoGPT (`nano:`) | `NANOGPT_API_KEY` | subscription, used also for photos |
| ArliAI (`arliai:`) | `ARLIAI_API_KEY_TEXT` | unlimited plan, no logs. `Qwen3.8-27B` also reads photos |
| Groq (`groq:`) | `GROQ_API_KEY` | free plan, very fast |
| Google Gemini (`gemini:`) | `GEMINI_API_KEY` | free plan of AI Studio |
| OpenRouter (`openrouter:`) | `OPENROUTER_API_KEY` | models ending in `:free` are free |
| Mistral (`mistral:`) | `MISTRAL_API_KEY` | free "experiment" plan |

To add one: create the key on the provider's site, add it in Supabase › Edge Functions › Secrets with the name in
the table, then put its models in **Text models** (the button "Load models of" lists them).

`ARLIAI_API_KEY_IMAGE` is used for image creation (ArliAI Image Studio).

## Settings

`site_settings`: key `vision` (photos) and key `ai` (texts). The defaults are in
`apps/web/src/lib/vision-settings.ts`, `apps/web/src/lib/ai-settings.ts` and, as a copy, at the top of each Edge
Function: change both together.

## Safety

* The NanoGPT key was once pasted in a chat: create a new one on nano-gpt.com and replace the secret
  `NANOGPT_API_KEY` (same name), then delete the old key.
* Photos are sent once, reduced to about 1024 px, and not stored.
* The assistant only reads (no writes) and answers staff accounts only.

## AI Venus Studio (`/aistudio`) and AI Venus Mini (`/admin/ai`) — session 20

**AI Venus Studio** is the big AI workspace (menu of the dashboard, also `/aistudio?s=<section>`). Sections:
Overview, Chat, Image studio, **ArliAI Image Studio**, Library, Prompts, Models, Costs, Control, App, Settings, Guide.
**AI Venus Mini** is the smaller one inside Admin › AI (and HOV APP › AI).

* **Chat**: internal chats saved for the staff, persona per chat, photos, Venus + AI or Pure AI.
* **Image studio**: every image model of NanoGPT, ArliAI and the free services. Pick the **service first** (chips with
  the favicon, how many models and the cost tag), then the model: the list is grouped by service. Size, how many,
  steps, guidance, seed, negative prompt, reference photo (img2img), effects saved as a new image, upscale.
* **ArliAI Image Studio** (`?s=arliai`): the full SD.Next studio of ArliAI (unlimited with the subscription).
  Create / From a photo / Retouch with a mask (brush, eraser, undo, invert) / Upscale / Queue. Model catalogue with
  categories (photo, anime, semi-real, fast, uncensored, Qwen, Lumina), favourites, the model's own defaults
  ("Use the model settings"), samplers, upscalers and LoRA read live, clip skip, flow shift, hires fix, face fix,
  tiling, variation seed, negative presets, AI prompt helper and "prompt from a photo", presets, last settings, real
  seed of every image, compare before/after, privacy blur (H) and quick hide (Esc). It can also use the models of the
  other services ("Also models of other services", then pick the service).
* **Library**: every uploaded and created image (table `ai_images`, source, album, favourite, 18+, tags).
* **Prompts**: archive of prompts with their results (table `ai_prompts`).
* **Costs**: real cost (what was paid) and hypothetical cost (list price of the same tokens) per model; subscriptions
  (NanoGPT Pro $12, ArliAI Core $15 by default: edit them to your real plans). Number fields can be emptied.
* **Control**: switches **AI total**, **AI in the site admin**, **AI in the app admin**; **Venus + AI / Pure AI** per
  place; and **Active services**.

### Active services (switch a paid service off)

Subscriptions and credits end: in **Control › Active services** (also in Costs and in the Mini) every service has a
switch. A service switched off is skipped everywhere (chat, texts, images, photos of `hov-vision`, upscale); the free
ones keep working. "Only free services" switches off every subscription/paid service at once, "Switch all on" and
"↺ Default" put everything back. Saved in `site_settings.ai.off` (list of provider keys).
If every model of a task belongs to switched-off services, the answer is a clear message (error `provider_off`).

### Cost tags

Next to every service and model name there is a small coloured tag:
green **Free**, teal **Trial**, violet **Subscription** (included in an active subscription), indigo **Sub + paid**
(some models included, others paid: NanoGPT), amber **Free + paid** (OpenRouter: `:free` models free, others paid),
red **Paid**, grey **Off** (switched off in Active services). In the drop-down lists, where colours cannot be shown,
a dot 🟢 🔵 🟣 🟡 🔴 ⚫ does the same. "What the tags mean" opens the legend. The tags follow the switches and
subscriptions at once (`lib/ai-bill.ts`).

### Gemini keys

An AI Studio key is the free tier; Gemini PRO (the app subscription) does not raise the API limits. More keys only
from other Google Cloud projects, as extra secrets `GEMINI_API_KEY_ADO2`, `_ADO3`…: when one is out of quota the next
is used. Same for every provider with "more keys" (secret name + `_` + anything).

Other free services ready (add the secret and they work): `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `MISTRAL_API_KEY`,
`SAMBANOVA_API_KEY`, `NVIDIA_API_KEY`, `HF_TOKEN`, `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`, `ZAI_API_KEY`,
`COHERE_API_KEY` (trial).

## Session 21: skins, Venus AI Chat, private vault, studio password

### Look of the studio
AI Venus Studio › **Settings** › «Look and entrance of the Studio». Three looks: **Ivory (light)**, the default, **Plum and
ivory (medium)**: dark plum menu with light pages, **Night (dark)**: the first look. «Back to default» returns to Ivory with the password on.

### Studio password
The same card has the switch «Ask the Studio password at the entrance» (on by default). When on, every admin types the
studio password once per browser session. The owner changes it in **Private vault › Vault settings › Studio password**.

### Venus AI Chat
After «Chat» in the menu (the simple chat stays). What it does:
* chats saved per person, with **projects**, **pins**, search in every chat and a **temporary chat** (clock button);
* **model**: button at the top → by service, with the cost tag; the star keeps favourites; «Load every model» shows the
  whole catalogue of a service; **Automatic** uses the chains of the Settings;
* **Venus + AI / Pure AI**, and **No filters** (uncensored models, private tool of the team);
* **assistants** (stylist, copywriter, social, astrologer, translator, SEO, customer care, analyst, teacher, developer,
  prompt engineer) and your own;
* **chat settings** (sliders button): instructions, length, tone, study mode, think it through, creativity, about you,
  text size, Enter sends, back to default, «Summarise and continue»;
* type **/** for the commands (summary, translate, table, pros and cons, outline, titles, formal, friendly, fix, email,
  instagram, product, seo, explain, ideas, img, new, export);
* photos (clip, paste, drop, library), prompt archive, dictation, «Improve my question», image mode (with model);
* under every answer: copy, redo, redo with another model, listen, star, good / bad, and in «…» shorter, longer,
  simpler, translate, new chat from here, image from this, remove;
* **Compare models** (two columns button): the last question to 2–3 models, keep the answer you prefer;
* export in .md and the numbers of the chat.
Photos are not kept in the saved chat (only a mark).

### Private vault
Only the owner sees the section **Private vault** (e-mails in Vault settings › Who can use it).
* Unlock with the vault password. It is asked again when the page is reloaded.
* **Create something private**: in Image studio, ArliAI Image Studio, AI Mini › Images and in the image mode of Venus
  AI Chat there is the switch **Private** (lock). While it is on, what you create is saved only in the vault.
* **Make an old image private**: Library → open the image → «Make private».
* In the vault: view, download, copy the prompt, favourite, «Make public» (back to the library), delete.
* Private images are in a private storage bucket: they have no public address, they are not in the library, in the
  pickers, on the site or in the app. Passwords are stored only as a hash; 8 wrong tries = 10 minutes of pause.

### Scanners
The photo is sent to the AI while the scanning animation runs; a ring with the percentage shows the wait; the first
thing you read is what the AI saw (the garment described), then colours, season and the rest.

## Session 22: viewer, libraries, suggested settings

### Full-screen viewer (everywhere)
Tap any image in the Library, the Private vault, the Image studio or ArliAI Image Studio: it opens full screen. Zoom
with two fingers, the mouse wheel, a double tap or the + / − buttons («Fit» goes back); drag to move, swipe or use the
arrows for the next image; the strip at the bottom shows all of them. «Info» opens the same sheet everywhere: type,
origin, date, model, prompt, cost, settings, album, tags and the buttons (favourite, use the prompt, use as reference,
save the prompt, upscale ×2, copy link, open full size, download, make private / public, delete).

### Libraries
Library and Private vault have three views (grid, large, list), album chips and «Select»: tick images, then move them
to an album (or «No album»), mark or unmark favourites, make them private (library) or public (vault), or delete them.
In the vault you can also filter Created / Edited / Uploaded. The «Private» switch next to «Upload photos» sends the
uploads straight to the vault.

### Image studio
«Pure AI» is chosen by default. While it works the red «Stop» button shows the image number and the seconds; each image
appears as soon as it is ready, the last one big and the others under «This session».

### Suggested settings (both studios)
Under the chosen model a gold card shows the best starting values (steps, CFG, sampler, size, negative prompt) and the
tags Uncensored / 18+ / From a photo / Retouch. Values already in use are green. «Use the model's settings» applies
them, «Service defaults» clears them; «Apply automatically when I choose a model» (on by default) does it at every
choice.

## Deep readings (tarot, numbers, Matrix, sky, talk)
Admin › AI › **Deep readings**, or the **AI readings** tab inside Tarot, Numerology and Astrology (there only the readings of that subject).
* **Readings and terminal**: every reading, live. Open one: who asked, the text, the automatic mark, the terminal, the tokens step by step, what was sent and what came back.
* **Models**: the order for all the readings (first, second, third…) and, if you like, one just for a reading. «Show who will write» tells the real order. After yours the house models are tried, unless the reserve is off in Reports › AI rules.
* **Prompts**: who writes, the request, the Couture addition, the talk; then, for each reading, what it is about, words, chapters, freedom, tokens, on/off. «Back to default» puts the house text back. Words in braces are filled in when sent.
* **Test**: writes with the settings on the screen, also unsaved. No points taken, nothing in anyone's account. «Show what is sent» costs nothing.
* **Numbers**: calls, time, tokens and cost of the last 30 days, by reading and by model.
* **Limits and diary**: readings and questions a day per person, days to keep the diary, switch it off, empty it. Before the shop opens switch it off or shorten it: it holds names, birth dates and questions of clients.

The prompts of the **reports** are in Admin › AI › Generators · reports › **AI rules**, under the rules.
