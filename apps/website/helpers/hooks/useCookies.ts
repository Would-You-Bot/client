"use client";

import { useMemo } from "react";
import { useIsClient } from "@/helpers/hooks/useIsClient";
import { readCookies } from "@/lib/cookieUtils";

export function useCookies() {
  const isClient = useIsClient();
  const cookies_ = isClient ? readCookies() : "";

  return useMemo(() => {
    return cookies_.split(";").reduce((acc, cookie) => {
      const [key, value] = cookie.split("=");
      acc.set(key.trim(), value);
      return acc;
    }, new Map<string, string>());
  }, [cookies_]);
}
