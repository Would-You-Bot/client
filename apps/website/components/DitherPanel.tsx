"use client";

import type { ReactNode } from "react";
import { DITHER_BACKGROUNDS, DITHER_LAYERS, DITHER_SHADER } from "@/constants/dither";
import { useDither } from "@/helpers/hooks/useDither";
import { cn } from "@/lib/utils";
import type { DitherTone } from "@/types/dither";

interface DitherPanelProps {
  tone: DitherTone;
  className?: string;
  children: ReactNode;
}

export const DitherPanel = ({ children, className, tone }: DitherPanelProps) => {
  const { dither, hostRef } = useDither();

  return (
    <div className={cn("relative isolate overflow-hidden rounded-3xl", DITHER_BACKGROUNDS[tone], className)}>
      <div
        ref={hostRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-20 dark:opacity-25"
      >
        {dither &&
          DITHER_LAYERS[tone].map(({ clip, color }) => (
            <dither.Shader
              key={color}
              {...DITHER_SHADER}
              speed={dither.still ? 0 : DITHER_SHADER.speed}
              colorFront={color}
              className="absolute inset-0 size-full animate-in fade-in duration-500"
              style={{ clipPath: clip }}
            />
          ))}
      </div>
      {children}
    </div>
  );
};
