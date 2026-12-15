import { defineRouting } from "next-intl/routing";

/** Polish is the house language; English and Italian follow. The visitor's choice is kept in the NEXT_LOCALE cookie. */
export const routing = defineRouting({
  locales: ["pl", "en", "it"],
  defaultLocale: "pl",
  localePrefix: "always",
});
