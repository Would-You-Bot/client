"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { Page, PageHeading } from "@/components/Page";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ShardStatus } from "@/types/status";
import { shardOfServer } from "@/utils/shard-of-server";
import { shardTable } from "@/utils/shard-summary";
import { ShardList } from "./ShardList";

interface PageContentProps {
  shards: ReadonlyArray<ShardStatus> | null;
}

const summaryOf = (shards: PageContentProps["shards"]): { text: string; color: string } | null => {
  if (shards === null || shards.length === 0) {
    return {
      text: "The status is not available right now",
      color: "border-status-yellow/25 bg-status-yellow/10 text-status-yellow",
    };
  }
  if (shards.every(({ state }) => state === "online")) return null;
  return shards.every(({ state }) => state === "offline")
    ? { text: "All systems are down", color: "border-status-red/25 bg-status-red/10 text-status-red" }
    : {
        text: "Some systems are degraded",
        color: "border-status-yellow/25 bg-status-yellow/10 text-status-yellow",
      };
};

const PageContent = ({ shards }: PageContentProps) => {
  const [serverId, setServerId] = useState("");
  const summary = summaryOf(shards);

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageHeading>Status</PageHeading>
        <div className="relative w-full sm:w-64" data-ai-ignore>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            inputMode="numeric"
            placeholder="Server ID"
            aria-label="Server ID"
            className="h-11 pl-9"
            onChange={(event) => setServerId(event.target.value.trim())}
          />
        </div>
      </div>
      {summary && (
        <p className={cn("mt-8 w-fit rounded-xl border px-4 py-3 text-sm font-medium", summary.color)}>
          {summary.text}
        </p>
      )}
      {shards && shards.length > 0 && (
        <div className="mt-8" data-ai-content={shardTable(shards)}>
          <ShardList shards={shards} selectedId={shardOfServer(serverId, shards.length)} />
        </div>
      )}
    </Page>
  );
};

export default PageContent;
