"use client";

import Image from "next/image";
import { ServerBadge } from "@/components/ServerBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { FeaturedServer } from "@/types/featured-server";
import { formatMemberCount } from "@/utils/format-member-count";

interface ServerAvatarsProps {
  servers: ReadonlyArray<FeaturedServer>;
}

export const ServerAvatars = ({ servers }: ServerAvatarsProps) => (
  <div className="flex" data-ai-ignore>
    <TooltipProvider delayDuration={0}>
      {servers.map(({ features, iconUrl, id, memberCount, name }) => (
        <Tooltip key={id}>
          <TooltipTrigger asChild>
            <a href="#slider" className="-ml-2.5 rounded-full first:ml-0 hover:z-10">
              <Avatar className="size-9 border-2 border-background bg-background">
                <AvatarImage src={iconUrl} alt={`${name}'s Server Avatar`} />
                <AvatarFallback>
                  <Image
                    src="https://cdn.discordapp.com/embed/avatars/0.png"
                    alt="Fallback Discord Avatar"
                    width={36}
                    height={36}
                  />
                </AvatarFallback>
              </Avatar>
            </a>
          </TooltipTrigger>
          <TooltipContent>
            <span className="flex items-center gap-1.5">
              <span className="max-w-40 truncate">{name}</span>
              <ServerBadge features={features} />
            </span>
            <span className="text-muted-foreground">{formatMemberCount(memberCount)} Members</span>
          </TooltipContent>
        </Tooltip>
      ))}
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            href="#slider"
            className="relative -ml-2.5 flex size-9 items-center justify-center rounded-full border-2 border-background bg-foreground text-xs font-medium text-background"
          >
            +99
          </a>
        </TooltipTrigger>
        <TooltipContent>And more</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  </div>
);
