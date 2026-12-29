"use client";
import { SearchMine } from "@/components/account/SearchMine";
import { usePathname } from "@/i18n/navigation";

/** The search of the account: on its first page and on the lists of texts and pieces, where one looks for something. */
const AT = ["/account", "/account/documents", "/account/saved", "/account/orders", "/account/reports", "/account/readings"];
export function SearchMineTop() { return AT.includes(usePathname()) ? <SearchMine className="mb-8" /> : null; }
