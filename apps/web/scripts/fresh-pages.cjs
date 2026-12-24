/**
 * Pages are kept by the server for a minute and written again behind the scenes. Next says so with «s-maxage=60, stale-while-revalidate=one year»,
 * a sentence meant for a CDN: Chrome obeys it too and shows a returning visitor the page of her LAST visit, even after a publication.
 * Here the same pages tell the browser to ask every time (the answer is usually «304, nothing new»: no weight, no wait).
 * standalone-assets.mjs copies this file next to the server and loads it first.
 */
const http = require("node:http");
const P = http.ServerResponse.prototype, set = P.setHeader;
const fresh = (v) => (typeof v === "string" ? v.replace(/^s-maxage=(\d+)(?:, stale-while-revalidate(?:=\d+)?)?$/, "public, max-age=0, must-revalidate, s-maxage=$1") : v);
P.setHeader = function setHeader(k, v) { return set.call(this, k, String(k).toLowerCase() === "cache-control" ? fresh(v) : v); };
module.exports = { fresh };
