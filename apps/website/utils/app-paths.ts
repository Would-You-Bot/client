import { MOBILE_APPS } from "@/constants/apps";

export const findApp = (slug: string) => MOBILE_APPS.find((app) => app.slug === slug);

export const appPath = (slug: string) => `/app/${slug}`;

export const appAsset = (slug: string, file: string) => `/apps/${slug}/${file}`;
