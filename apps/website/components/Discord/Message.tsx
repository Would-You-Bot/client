import { Check } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import type { PreviewProfile } from "@/types/discord-preview";

interface DiscordMessageProps {
  profile: PreviewProfile;
  context?: ReactNode;
  children: ReactNode;
}

interface DiscordContextProps {
  profile: PreviewProfile;
  children: ReactNode;
}

export const DiscordContext = ({ children, profile }: DiscordContextProps) => (
  <div className="relative flex min-w-0 items-center gap-1.5 pl-12 text-[0.8125rem] text-discord-muted before:absolute before:top-1/2 before:left-[1.125rem] before:h-2.5 before:w-6 before:rounded-tl-md before:border-t-2 before:border-l-2 before:border-discord-line">
    <Image src={profile.avatar} alt="" width={16} height={16} className="size-4 rounded-full" />
    <span className="font-medium text-discord-text" style={{ color: profile.color }}>
      {profile.author}
    </span>
    <span className="truncate">{children}</span>
  </div>
);

export const DiscordMessage = ({ children, context, profile }: DiscordMessageProps) => (
  <div className="flex flex-col gap-1">
    {context}
    <div className="flex gap-3">
      <Image src={profile.avatar} alt="" width={72} height={72} className="size-9 shrink-0 rounded-full" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-white" style={{ color: profile.color }}>
            {profile.author}
          </span>
          {profile.app && (
            <span className="inline-flex items-center gap-0.5 rounded bg-discord-blurple px-1 py-0.5 text-[0.625rem]/none font-semibold text-white">
              <Check className="size-2.5" strokeWidth={4} />
              APP
            </span>
          )}
        </div>
        {children}
      </div>
    </div>
  </div>
);
