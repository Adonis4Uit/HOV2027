/**
 * Typed client for the House of Venus API, shared by the web app and the future mobile app.
 * Run `pnpm --filter @hov/api-client generate` with the API running to refresh schema.d.ts.
 */
import createClient from "openapi-fetch";

export const createHovClient = (baseUrl: string) => createClient({ baseUrl });
