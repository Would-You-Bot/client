export const DATA_DIRECTORY = new URL(
  import.meta.url.includes("/dist/") ? "./data/" : "../../data/",
  import.meta.url,
);
