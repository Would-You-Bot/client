import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DiscordWindowProps {
  summary: string;
  children: ReactNode;
  className?: string;
}

export const DiscordWindow = ({ children, className, summary }: DiscordWindowProps) => (
  <div
    data-ai-content={summary}
    className={cn(
      "flex w-full flex-col gap-5 rounded-[1.375rem] border-[5px] border-white bg-discord p-4 text-left text-[0.9375rem]/snug text-discord-text shadow-[0_12px_32px_-12px_rgba(15,23,42,0.28)] sm:p-5 dark:border-white/10 dark:shadow-none",
      className,
    )}
  >
    {children}
  </div>
);
