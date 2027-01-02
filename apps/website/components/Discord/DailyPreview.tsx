import Image from "next/image";
import { PROFILES } from "@/constants/discord-preview";
import type { PreviewQuestion } from "@/types/discord-preview";
import { DiscordEmbed } from "./Embed";
import { DiscordMessage } from "./Message";
import { DiscordWindow } from "./Window";

interface DailyPreviewProps {
  question: PreviewQuestion;
  threadName: string;
}

export const DailyPreview = ({ question, threadName }: DailyPreviewProps) => (
  <DiscordWindow summary={`> ${question.question}`}>
    <DiscordMessage profile={PROFILES.wouldyou}>
      <span className="w-fit rounded bg-[#1abc9c]/20 px-1 text-[#4fd6bb]">@QOTD</span>
      <DiscordEmbed footer={`Daily Message | Type: Mixed | ID: ${question.id}`}>
        <p className="font-semibold text-white">{question.question}</p>
      </DiscordEmbed>
      <div className="mt-1 flex w-fit max-w-full flex-col gap-1 rounded-lg bg-discord-embed px-3 py-2 text-sm">
        <p className="font-semibold text-white">{threadName}</p>
        <p className="flex items-center gap-1.5">
          <Image
            src={PROFILES.nightkiller.avatar}
            alt=""
            width={16}
            height={16}
            className="size-4 rounded-full"
          />
          <span className="font-medium" style={{ color: PROFILES.nightkiller.color }}>
            {PROFILES.nightkiller.author}
          </span>
          Wow that...
        </p>
      </div>
    </DiscordMessage>
  </DiscordWindow>
);
