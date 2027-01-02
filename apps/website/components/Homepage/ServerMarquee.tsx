import Image from "next/image";
import { ServerBadge } from "@/components/ServerBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MIN_MARQUEE_ITEMS, SECONDS_PER_SERVER } from "@/constants/marquee";
import { cn } from "@/lib/utils";
import type { FeaturedServer } from "@/types/featured-server";

interface ServerMarqueeProps {
  servers: ReadonlyArray<FeaturedServer>;
  reverse?: boolean;
}

interface ServerRowProps {
  servers: ReadonlyArray<FeaturedServer>;
  copy?: boolean;
}

const ServerRow = ({ copy = false, servers }: ServerRowProps) => (
  <ul className="flex shrink-0" aria-hidden={copy} data-ai-ignore={copy || undefined}>
    {servers.map(({ features, iconUrl, id, memberCount, name, vanityUrlCode }) => (
      <li key={id} className="pr-4">
        <a
          href={`https://discord.gg/${vanityUrlCode}`}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={copy ? -1 : undefined}
          className="flex w-72 items-center gap-4 rounded-2xl border bg-background p-4 sm:w-80 transition-colors hover:bg-muted"
        >
          <Avatar className="size-14 rounded-xl">
            <AvatarImage src={iconUrl} alt={copy ? "" : `${name}'s server icon`} loading="lazy" />
            <AvatarFallback className="rounded-xl">
              <Image src="/Logo.svg" alt="" width={56} height={56} />
            </AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1.5">
              <span className="truncate font-medium">{name}</span>
              <ServerBadge features={features} className="size-5" />
            </span>
            <span className="text-sm text-muted-foreground">{memberCount.toLocaleString()} Members</span>
          </span>
        </a>
      </li>
    ))}
  </ul>
);

export const ServerMarquee = ({ reverse, servers }: ServerMarqueeProps) => {
  if (servers.length === 0) return null;
  const copies = Math.ceil(MIN_MARQUEE_ITEMS / servers.length);
  const halves = Array.from({ length: copies * 2 }, (_, index) => index);

  return (
    <div className="overflow-hidden mask-x-from-90% motion-reduce:overflow-x-auto">
      <div
        className={cn(
          "flex w-max animate-marquee focus-within:[animation-play-state:paused] hover:[animation-play-state:paused]",
          reverse && "[animation-direction:reverse]",
        )}
        style={{ animationDuration: `${copies * servers.length * SECONDS_PER_SERVER}s` }}
      >
        {halves.map((index) => (
          <ServerRow key={index} servers={servers} copy={index > 0} />
        ))}
      </div>
    </div>
  );
};
