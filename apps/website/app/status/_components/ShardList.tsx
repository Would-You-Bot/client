"use client";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SLOW_PING_MS } from "@/constants/status";
import { cn } from "@/lib/utils";
import type { ShardState, ShardStatus } from "@/types/status";

interface ShardListProps {
  shards: ReadonlyArray<ShardStatus>;
  selectedId: number | null;
}

const TILE_COLORS: Record<ShardState, string> = {
  online: "text-status-green sm:hover:bg-status-green/25 sm:hover:text-foreground",
  degraded: "text-status-yellow sm:hover:bg-status-yellow/25 sm:hover:text-foreground",
  offline: "text-status-red sm:hover:bg-status-red/25 sm:hover:text-foreground",
};

const pingColor = (ping: number): string => {
  if (ping < 0) return "text-status-red";
  return ping > SLOW_PING_MS ? "text-status-yellow" : "text-status-green";
};

export const ShardList = ({ selectedId, shards }: ShardListProps) => (
  <div className="rounded-xl bg-foreground/10 p-4 dark:bg-black/25 sm:rounded-2xl sm:p-6">
    <TooltipProvider delayDuration={0}>
      <div className="flex flex-wrap gap-2 xs:gap-3 sm:gap-4">
        {shards.map(({ id, label, ping, state }) => {
          const dimmed = selectedId !== null && selectedId !== id;
          return (
            <Tooltip key={id}>
              <TooltipTrigger className={dimmed ? "pointer-events-none" : undefined}>
                <div
                  className={cn(
                    "flex h-[43px] w-[43px] items-center justify-center rounded-lg bg-foreground/5 xs:h-14 xs:w-14 xs:rounded-xl sm:h-16 sm:w-16 sm:rounded-2xl",
                    TILE_COLORS[state],
                    selectedId === id && "ring-pulse",
                    dimmed && "!text-foreground/50 opacity-50",
                  )}
                >
                  {id}
                </div>
              </TooltipTrigger>
              <TooltipContent className="hidden rounded-xl border-0 px-4 py-2 sm:flex">
                <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-1 text-sm sm:text-base">
                  <dt className="text-foreground/50">Shard</dt>
                  <dd>{id}</dd>
                  <dt className="text-foreground/50">Status</dt>
                  <dd>{label}</dd>
                  <dt className="text-foreground/50">Ping</dt>
                  <dd className={pingColor(ping)}>{ping < 0 ? "Unknown" : `${ping}ms`}</dd>
                </dl>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  </div>
);
