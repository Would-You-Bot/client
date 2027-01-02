import { DEFAULT_WEBSITE_URL } from "@/constants/site";

export const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

export const websiteUrl = (path: string): string =>
  new URL(path, process.env.WEBSITE_URL || DEFAULT_WEBSITE_URL).toString();
