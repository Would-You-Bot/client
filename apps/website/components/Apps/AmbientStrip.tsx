"use client";

import { type ReactNode, type UIEvent, useRef } from "react";
import { useDitherFrame } from "@/helpers/hooks/useDitherFrame";
import { useDragScroll } from "@/helpers/hooks/useDragScroll";

interface AmbientStripProps {
  light: string;
  children: ReactNode;
}

export const AmbientStrip = ({ children, light }: AmbientStripProps) => {
  const lightRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLUListElement>(null);
  const canvasRef = useDitherFrame(stripRef);
  const drag = useDragScroll();

  const moveLight = ({ currentTarget }: UIEvent<HTMLElement>) => {
    const { clientWidth, scrollLeft, scrollWidth } = currentTarget;
    const offset = Math.min(Math.max(scrollLeft, 0), scrollWidth - clientWidth);
    lightRef.current?.style.setProperty("transform", `translate3d(${-offset}px, 0, 0)`);
  };

  return (
    <div className="group relative isolate -mx-5 overflow-hidden [--card:14rem] [--gap:1rem] [--pad:2.5rem] sm:mx-0 sm:[--card:16rem] sm:[--gap:1.25rem] sm:[--pad:4rem]">
      <div
        ref={lightRef}
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-[calc(6*var(--card)+5*var(--gap)+2*var(--pad))] bg-size-[100%_100%] opacity-0 transition-opacity duration-500 will-change-transform group-has-data-painted:opacity-70"
        style={{ backgroundImage: `url(${light})` }}
      />
      <ul
        {...drag}
        ref={stripRef}
        onScroll={moveLight}
        className="grid cursor-grab snap-x auto-cols-(--card) grid-flow-col gap-(--gap) overflow-x-auto p-(--pad) select-none active:cursor-grabbing pointer-coarse:snap-mandatory pointer-fine:snap-none"
      >
        {children}
      </ul>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full [image-rendering:pixelated]"
      />
    </div>
  );
};
