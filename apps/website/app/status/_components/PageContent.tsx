"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ShardStatus } from "@/types/status";
import { shardOfServer } from "@/utils/shard-of-server";
import { ShardList } from "./ShardList";

interface PageContentProps {
  shards: ReadonlyArray<ShardStatus> | null;
}

const summaryOf = (shards: PageContentProps["shards"]): { text: string; color: string } | null => {
  if (shards === null || shards.length === 0) {
    return {
      text: "The status is not available right now",
      color: "border-status-yellow/25 bg-status-yellow/25",
    };
  }
  if (shards.every(({ state }) => state === "online")) return null;
  return shards.every(({ state }) => state === "offline")
    ? { text: "All systems are down", color: "border-status-red/25 bg-status-red/25" }
    : { text: "Some systems are degraded", color: "border-status-yellow/25 bg-status-yellow/25" };
};

const PageContent = ({ shards }: PageContentProps) => {
  const [serverId, setServerId] = useState("");
  const summary = summaryOf(shards);

  return (
    <main className="mx-auto w-full max-w-8xl flex-1 px-8">
      <div className="flex flex-wrap justify-between gap-6">
        <h1 className="text-4xl font-bold text-brand-red-100 drop-shadow-red-glow">Status</h1>
        <div className="flex items-center rounded-xl bg-secondary px-3">
          <Search className="mr-2 h-5 w-5 shrink-0 opacity-50" />
          <input
            type="text"
            inputMode="numeric"
            placeholder="Server ID"
            aria-label="Server ID"
            onChange={(event) => setServerId(event.target.value.trim())}
            className="flex h-11 w-full rounded-md bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>
      {summary && (
        <span className={cn("mt-8 flex w-fit rounded-2xl border px-6 py-4", summary.color)}>
          {summary.text}
        </span>
      )}
      {shards && shards.length > 0 && (
        <div className="mt-8">
          <ShardList shards={shards} selectedId={shardOfServer(serverId, shards.length)} />
        </div>
      )}
    </main>
  );
};

export default PageContent;
