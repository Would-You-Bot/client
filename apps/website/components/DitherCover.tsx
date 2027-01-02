"use client";

import { useTheme } from "next-themes";
import { DITHER_COVERS, DITHER_SHADER } from "@/constants/dither";
import type { DitherState } from "@/helpers/hooks/useDither";

interface DitherCoverProps {
  dither: DitherState;
}

export const DitherCover = ({ dither }: DitherCoverProps) => {
  const { resolvedTheme } = useTheme();

  return (
    <dither.Shader
      {...DITHER_SHADER}
      speed={dither.still ? 0 : DITHER_SHADER.speed}
      maxPixelCount={dither.maxPixelCount}
      colorFront={resolvedTheme === "dark" ? DITHER_COVERS.dark : DITHER_COVERS.light}
      className="size-full"
    />
  );
};
