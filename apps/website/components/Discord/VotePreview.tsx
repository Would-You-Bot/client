"use client";

import Image from "next/image";
import { useState } from "react";
import { PROFILES, VOTE_GAMES } from "@/constants/discord-preview";
import { cn } from "@/lib/utils";
import type { PreviewProfile, PreviewQuestion, VoteGame } from "@/types/discord-preview";
import { DiscordButton, DiscordButtonLink } from "./Button";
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
  const [voted, setVoted] = useState<number | null>(null);
  const { choices, title } = VOTE_GAMES[game];

  const nextQuestion = () => {
    setIndex(index + 1);
    setVoted(null);
  };

  return (
    <DiscordWindow
      summary={`> ${questions[0].question}`}
      replyShown={voted !== null}
      reply={
        <div
          key={`${index}-${voted}`}
          className={cn("-m-2 rounded-lg bg-discord-blurple/10 p-2", voted !== null && "animate-rise")}
        >
          <DiscordMessage profile={PROFILES.wouldyou}>
            <p>
              You voted for <b>{choices[voted ?? 0].label}</b>.
            </p>
            {choices.map(({ label }, choice) => (
              <p key={label}>
                <b>{label}:</b> {choice === (voted ?? 0) ? "1 (100%)" : "0 (0%)"}
              </p>
            ))}
          </DiscordMessage>
        </div>
      }
    >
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
          {choices.map(({ emoji, label }, choice) => (
            <DiscordButton key={label} aria-label={label} onClick={() => setVoted(choice)}>
              <Image src={emoji} alt="" width={20} height={20} className="size-5" />
            </DiscordButton>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap gap-2">
          {index < questions.length - 1 ? (
            <DiscordButton onClick={nextQuestion}>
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
