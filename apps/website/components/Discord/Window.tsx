import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DiscordWindowProps {
  summary: string;
  children: ReactNode;
  reply?: ReactNode;
  replyShown?: boolean;
}

const INSET = "col-start-1 px-[calc(1rem+5px)] sm:px-[calc(1.25rem+5px)]";

export const DiscordWindow = ({ children, reply, replyShown = false, summary }: DiscordWindowProps) => (
  <div data-ai-content={summary} className="grid w-full text-left text-[0.9375rem]/snug text-discord-text">
    <div
      aria-hidden
      className={cn(
        "col-start-1 row-start-1 rounded-[1.375rem] border-[5px] border-white bg-discord shadow-[0_12px_32px_-12px_rgba(15,23,42,0.28)] dark:border-white/10 dark:shadow-none",
        replyShown ? "row-end-3" : "row-end-2",
      )}
    />
    <div
      className={cn(
        INSET,
        "row-start-1 flex min-w-0 flex-col gap-5 py-[calc(1rem+5px)] sm:py-[calc(1.25rem+5px)]",
      )}
    >
      {children}
    </div>
    {reply && (
      <div
        className={cn(
          INSET,
          "row-start-2 min-w-0 pb-[calc(1rem+5px)] sm:pb-[calc(1.25rem+5px)]",
          !replyShown && "invisible",
        )}
      >
        {reply}
      </div>
    )}
  </div>
);
