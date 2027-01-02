import { type PointerEvent, useRef } from "react";

export const useDragScroll = () => {
  const lastX = useRef<number | null>(null);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    lastX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (lastX.current === null) return;
    event.currentTarget.scrollLeft -= event.clientX - lastX.current;
    lastX.current = event.clientX;
  };

  const release = () => {
    lastX.current = null;
  };

  return { onPointerDown, onPointerMove, onPointerUp: release, onPointerCancel: release };
};
