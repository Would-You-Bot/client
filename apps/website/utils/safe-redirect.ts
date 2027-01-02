const ORIGIN = "https://website.invalid";

export const safeRedirect = (target: string | null | undefined): string => {
  if (!target?.startsWith("/")) return "/";
  const url = URL.parse(target, ORIGIN);
  return url?.origin === ORIGIN ? `${url.pathname}${url.search}${url.hash}` : "/";
};
