import type { Dithering } from "@paper-design/shaders-react";
import { useEffect, useRef, useState } from "react";
import { DITHER_MARGIN } from "@/constants/dither";
import { supportsWebGl } from "@/utils/supports-webgl";

interface DitherState {
  readonly Shader: typeof Dithering;
  readonly still: boolean;
}

const loadShader = (): Promise<DitherState | null> =>
  import("@paper-design/shaders-react").then(
    ({ Dithering }) =>
      supportsWebGl()
        ? { Shader: Dithering, still: matchMedia("(prefers-reduced-motion: reduce)").matches }
        : null,
    () => null,
  );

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
        loadShader().then(setDither);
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
