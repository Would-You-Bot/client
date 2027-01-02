"use client";

import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import { DITHER_BACKGROUNDS, DITHER_COLORS, DITHER_COVERS, DITHER_SHADER } from "@/constants/dither";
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
  const { resolvedTheme } = useTheme();

  return (
    <div className={cn("relative isolate overflow-hidden rounded-3xl", DITHER_BACKGROUNDS[tone], className)}>
      <div
        ref={hostRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-20 dark:opacity-25"
      >
        {dither && (
          <div className={cn("absolute inset-0 animate-in fade-in duration-500", DITHER_COLORS[tone])}>
            <dither.Shader
              {...DITHER_SHADER}
              speed={dither.still ? 0 : DITHER_SHADER.speed}
              colorFront={resolvedTheme === "dark" ? DITHER_COVERS.dark : DITHER_COVERS.light}
              className="size-full"
            />
          </div>
        )}
      </div>
      {children}
    </div>
  );
};
