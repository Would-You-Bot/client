import { MOBILE_APPS } from "@/constants/apps";
import { appPath } from "@/utils/app-paths";

export const TWIN_PAGES = [
  "/",
  "/commands",
  "/premium",
  "/status",
  "/blog",
  "/team",
  ...MOBILE_APPS.map(({ slug }) => appPath(slug)),
  "/terms",
  "/privacy",
  "/refunds",
  "/legal",
  "/legal-de",
];

export const TWIN_TTL_MS = 60_000;
export const TWIN_CACHE_CONTROL = "private, no-cache";
export const DEFAULT_PORT = "2123";
