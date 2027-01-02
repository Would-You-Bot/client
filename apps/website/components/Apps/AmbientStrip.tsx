"use client";

import { type ReactNode, type UIEvent, useRef } from "react";
import { DitherCover } from "@/components/DitherCover";
import { useDither } from "@/helpers/hooks/useDither";
import { useDragScroll } from "@/helpers/hooks/useDragScroll";

interface AmbientStripProps {
  light: string;
  children: ReactNode;
}

export const AmbientStrip = ({ children, light }: AmbientStripProps) => {
  const lightRef = useRef<HTMLDivElement>(null);
  const { dither, hostRef } = useDither();
  const drag = useDragScroll();

  const moveLight = ({ currentTarget }: UIEvent<HTMLElement>) => {
    const { clientWidth, scrollLeft, scrollWidth } = currentTarget;
    const offset = Math.min(Math.max(scrollLeft, 0), scrollWidth - clientWidth);
    lightRef.current?.style.setProperty("transform", `translate3d(${-offset}px, 0, 0)`);
  };

  return (
    <div className="relative isolate overflow-hidden rounded-3xl [--card:14rem] [--gap:1rem] [--pad:1rem] sm:[--card:16rem] sm:[--gap:1.25rem] sm:[--pad:2rem]">
      <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-60">
        <div
          ref={lightRef}
          className="absolute inset-y-0 left-0 w-[calc(6*var(--card)+5*var(--gap)+2*var(--pad))] bg-size-[100%_100%] will-change-transform"
          style={{ backgroundImage: `url(${light})` }}
        />
        {dither && (
          <div className="absolute inset-0 animate-in opacity-60 fade-in duration-500">
            <DitherCover dither={dither} />
          </div>
        )}
      </div>
      <ul
        {...drag}
        onScroll={moveLight}
        className="grid cursor-grab snap-x auto-cols-(--card) grid-flow-col gap-(--gap) overflow-x-auto p-(--pad) select-none active:cursor-grabbing pointer-coarse:snap-mandatory pointer-fine:snap-none"
      >
        {children}
      </ul>
    </div>
  );
};
