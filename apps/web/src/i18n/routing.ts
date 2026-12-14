import { defineRouting } from "next-intl/routing";

/** Italian is ready: add "it" here once messages/it.json is translated. */
export const routing = defineRouting({
  locales: ["en", "pl"],
  defaultLocale: "en",
  localePrefix: "always",
});
