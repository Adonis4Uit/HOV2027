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

`ARLIAI_API_KEY_IMAGE` is ready for image creation (not used yet).

## Settings

`site_settings`: key `vision` (photos) and key `ai` (texts). The defaults are in
`apps/web/src/lib/vision-settings.ts`, `apps/web/src/lib/ai-settings.ts` and, as a copy, at the top of each Edge
Function: change both together.

## Safety

* The NanoGPT key was once pasted in a chat: create a new one on nano-gpt.com and replace the secret
  `NANOGPT_API_KEY` (same name), then delete the old key.
* Photos are sent once, reduced to about 1024 px, and not stored.
* The assistant only reads (no writes) and answers staff accounts only.
