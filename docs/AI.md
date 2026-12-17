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
