import { agentside, fromHtml } from "@usenotra/agentside";
import { DEFAULT_PORT, TWIN_CACHE_CONTROL, TWIN_PAGES, TWIN_TTL_MS } from "@/constants/agentside";
import { DEFAULT_WEBSITE_URL } from "@/constants/site";
import { postPaths } from "@/utils/mdx";

const ownOrigin = `http://127.0.0.1:${process.env.PORT || DEFAULT_PORT}`;

const ownPage = fromHtml({ url: ({ path }) => `${ownOrigin}${path}`, origins: [ownOrigin] });

const paths = [...TWIN_PAGES, ...postPaths.map((file) => `/blog/${file.replace(/\.mdx?$/, "")}`)];

export const twins = agentside({
  siteUrl: DEFAULT_WEBSITE_URL,
  routes: Object.fromEntries(paths.map((path) => [path, ownPage])),
  cache: { ttlMs: TWIN_TTL_MS },
  cacheControl: TWIN_CACHE_CONTROL,
  llms: {
    title: "Would You - The Discord Bot",
    description:
      "Would you lets you play Would You Rather, Never Have I Ever, Higher or Lower, Truth or Dare and What Would You Do on Discord!",
  },
  onError: (error, path) => console.error(`The markdown of ${path} could not be made`, error),
});
