// Copies the shared e-mail module into the Supabase Edge Function folder.
// Run after editing src/lib/emails/house-emails.ts, then redeploy `hov-mail`.
import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const src = fileURLToPath(new URL("../src/lib/emails/house-emails.ts", import.meta.url));
const dst = fileURLToPath(new URL("../../../supabase/functions/hov-mail/house-emails.ts", import.meta.url));
copyFileSync(src, dst);
console.log("hov-mail: house-emails.ts synced");
