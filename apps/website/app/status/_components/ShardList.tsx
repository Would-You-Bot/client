"use client";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SLOW_PING_MS } from "@/constants/status";
import { cn } from "@/lib/utils";
import type { ShardState, ShardStatus } from "@/types/status";
import { pingLabel } from "@/utils/shard-summary";

interface ShardListProps {
  shards: ReadonlyArray<ShardStatus>;
  selectedId: number | null;
}

const TILE_COLORS: Record<ShardState, string> = {
  online: "text-status-green hover:bg-status-green/10",
  degraded: "bg-status-yellow/10 text-status-yellow hover:bg-status-yellow/20",
  offline: "bg-status-red/10 text-status-red hover:bg-status-red/20",
};

const pingColor = (ping: number): string => {
  if (ping < 0) return "text-status-red";
  return ping > SLOW_PING_MS ? "text-status-yellow" : "text-status-green";
};

export const ShardList = ({ selectedId, shards }: ShardListProps) => (
  <TooltipProvider delayDuration={0}>
    <div className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] sm:gap-3">
      {shards.map(({ id, label, ping, state }) => {
        const dimmed = selectedId !== null && selectedId !== id;
        return (
          <Tooltip key={id}>
            <TooltipTrigger
              aria-label={`Shard ${id}: ${label}`}
              className={cn(
                "flex aspect-square items-center justify-center rounded-xl border font-medium tabular-nums transition-[background-color,opacity]",
                TILE_COLORS[state],
                selectedId === id && "animate-ring border-current",
                dimmed && "pointer-events-none opacity-30",
              )}
            >
              {id}
            </TooltipTrigger>
            <TooltipContent>
              <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1">
                <dt className="text-muted-foreground">Shard</dt>
                <dd>{id}</dd>
                <dt className="text-muted-foreground">Status</dt>
                <dd>{label}</dd>
                <dt className="text-muted-foreground">Ping</dt>
                <dd className={pingColor(ping)}>{pingLabel(ping)}</dd>
              </dl>
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  </TooltipProvider>
);
