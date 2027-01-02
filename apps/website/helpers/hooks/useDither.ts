import { useEffect, useRef, useState } from "react";
import type { DitherShader } from "@/components/DitherShader";
import { DITHER_MARGIN, DITHER_PIXELS } from "@/constants/dither";
import type { DeviceHints } from "@/types/network";
import { affordsDecoration } from "@/utils/affords-decoration";
import { supportsWebGl } from "@/utils/supports-webgl";
import { whenIdle } from "@/utils/when-idle";

export interface DitherState {
  readonly Shader: typeof DitherShader;
  readonly still: boolean;
  readonly maxPixelCount: number;
}

const loadShader = async (): Promise<DitherState | null> => {
  if (!affordsDecoration(navigator as DeviceHints)) return null;
  await whenIdle();
  if (!supportsWebGl()) return null;
  const { DitherShader } = await import("@/components/DitherShader");
  return {
    Shader: DitherShader,
    still: matchMedia("(prefers-reduced-motion: reduce)").matches,
    maxPixelCount: matchMedia("(pointer: coarse)").matches ? DITHER_PIXELS.touch : DITHER_PIXELS.desktop,
  };
};

let shader: Promise<DitherState | null> | undefined;

const sharedShader = () => {
  shader ??= loadShader().catch(() => null);
  return shader;
};

export const useDither = () => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [dither, setDither] = useState<DitherState | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (host === null) return;
    let requested = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (!entry.isIntersecting || requested) return;
        requested = true;
        sharedShader().then(setDither);
      },
      { rootMargin: DITHER_MARGIN },
    );
    const giveUp = () => setDither(null);
    observer.observe(host);
    host.addEventListener("webglcontextlost", giveUp, true);
    return () => {
      observer.disconnect();
      host.removeEventListener("webglcontextlost", giveUp, true);
    };
  }, []);

  return { hostRef, dither: visible ? dither : null };
};
