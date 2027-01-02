import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DiscordEmbedProps {
  children: ReactNode;
  footer: string;
  footerIcon?: string;
  image?: string;
  className?: string;
}

export const DiscordEmbed = ({ children, className, footer, footerIcon, image }: DiscordEmbedProps) => (
  <div
    className={cn(
      "flex max-w-md flex-col gap-2.5 rounded-md border border-l-4 border-discord-line border-l-discord-accent bg-discord-embed p-3",
      className,
    )}
  >
    <div>{children}</div>
    {image && (
      <Image
        src={image}
        alt=""
        width={1200}
        height={820}
        sizes="(min-width: 640px) 26rem, 80vw"
        className="h-auto w-full rounded"
      />
    )}
    <div className="mt-auto flex items-center gap-2 text-xs">
      {footerIcon && (
        <Image src={footerIcon} alt="" width={20} height={20} className="size-5 shrink-0 rounded-full" />
      )}
      <span className="min-w-0 wrap-anywhere">{footer}</span>
    </div>
  </div>
);
