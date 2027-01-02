import { useTheme } from "next-themes";
import { type RefObject, useEffect, useRef } from "react";
import { DITHER_COVERS, DITHER_MARGIN } from "@/constants/dither";
import { FRAME_CELL_PX, FRAME_INTERVAL_MS } from "@/constants/dither-frame";
import type { DeviceHints } from "@/types/network";
import { affordsDecoration } from "@/utils/affords-decoration";
import { packColor, paintDitherFrame } from "@/utils/dither-frame";
import { whenIdle } from "@/utils/when-idle";

export const useDitherFrame = (paddedRef: RefObject<HTMLElement | null>) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const padded = paddedRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !padded || !context) return;

    const color = packColor(resolvedTheme === "dark" ? DITHER_COVERS.dark : DITHER_COVERS.light);
    const still =
      matchMedia("(prefers-reduced-motion: reduce)").matches || !affordsDecoration(navigator as DeviceHints);
    let image: ImageData | null = null;
    let depth = 1;
    let request = 0;
    let lastPaint = 0;
    let stopped = false;

    const paint = (now: number) => {
      if (image === null) return;
      const pixels = new Uint32Array(image.data.buffer);
      paintDitherFrame({ pixels, columns: image.width, rows: image.height, depth, color, time: now / 1000 });
      context.putImageData(image, 0, 0);
      canvas.dataset.painted = "";
    };
    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      if (now - lastPaint < FRAME_INTERVAL_MS) return;
      lastPaint = now;
      paint(now);
    };
    const resize = new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.ceil(canvas.clientWidth / FRAME_CELL_PX));
      canvas.height = Math.max(1, Math.ceil(canvas.clientHeight / FRAME_CELL_PX));
      depth = Number.parseFloat(getComputedStyle(padded).paddingTop) / FRAME_CELL_PX;
      image = context.createImageData(canvas.width, canvas.height);
      paint(performance.now());
    });
    const visibility = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(request);
        if (entry.isIntersecting && !still) request = requestAnimationFrame(loop);
      },
      { rootMargin: DITHER_MARGIN },
    );

    whenIdle().then(() => {
      if (stopped) return;
      resize.observe(canvas);
      visibility.observe(canvas);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
      resize.disconnect();
      visibility.disconnect();
    };
  }, [paddedRef, resolvedTheme]);

  return canvasRef;
};
