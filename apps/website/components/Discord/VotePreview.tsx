"use client";

import Image from "next/image";
import { useState } from "react";
import { PROFILES, VOTE_GAMES } from "@/constants/discord-preview";
import { cn } from "@/lib/utils";
import type { PreviewProfile, PreviewQuestion, VoteGame } from "@/types/discord-preview";
import { DiscordButton, DiscordButtonFace, DiscordButtonLink } from "./Button";
import { DiscordEmbed } from "./Embed";
import { DiscordContext, DiscordMessage } from "./Message";
import { DiscordWindow } from "./Window";

interface VotePreviewProps {
  game: VoteGame;
  questions: ReadonlyArray<PreviewQuestion>;
  requester: PreviewProfile;
  username: string;
}

export const VotePreview = ({ game, questions, requester, username }: VotePreviewProps) => {
  const [index, setIndex] = useState(0);
  const { choices, title } = VOTE_GAMES[game];

  return (
    <DiscordWindow summary={`> ${questions[0].question}`}>
      <DiscordMessage
        profile={PROFILES.wouldyou}
        context={
          <DiscordContext profile={requester}>
            used <span className="text-discord-accent">/{game}</span>
          </DiscordContext>
        }
      >
        <div className="grid">
          {questions.map(({ id, question }, position) => (
            <DiscordEmbed
              key={id}
              className={cn("[grid-area:1/1]", position !== index && "invisible")}
              footer={`Requested by ${username} | Type: ${title} | ID: ${id}`}
              footerIcon={requester.avatar}
            >
              <p className="font-semibold text-white">{question}</p>
            </DiscordEmbed>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap gap-2">
          <DiscordButton variant="secondary" disabled>
            Results
          </DiscordButton>
          {choices.map(({ emoji, label }) => (
            <DiscordButtonFace key={label}>
              <Image src={emoji} alt={label} width={20} height={20} className="size-5" />
            </DiscordButtonFace>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap gap-2">
          {index < questions.length - 1 ? (
            <DiscordButton onClick={() => setIndex(index + 1)}>
              <Image src="/emojis/refresh.svg" alt="" width={16} height={16} className="size-4" />
              New Question
            </DiscordButton>
          ) : (
            <DiscordButtonLink variant="secondary" href="/invite" target="_blank">
              <Image src="/emojis/external.svg" alt="" width={16} height={16} className="size-4" />
              Invite Would You
            </DiscordButtonLink>
          )}
        </div>
      </DiscordMessage>
    </DiscordWindow>
  );
};
