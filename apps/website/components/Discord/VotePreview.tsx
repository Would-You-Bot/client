"use client";

import { ExternalLink, RefreshCw } from "lucide-react";
import { useState } from "react";
import { PROFILES, VOTE_GAMES } from "@/constants/discord-preview";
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
  const question = questions[index];

  const nextQuestion = () => {
    setIndex(index + 1);
    setVoted(null);
  };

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
        <DiscordEmbed
          footer={`Requested by ${username} | Type: ${title} | ID: ${question.id}`}
          footerIcon={requester.avatar}
        >
          <p className="font-semibold text-white">{question.question}</p>
        </DiscordEmbed>
        <div className="mt-1 flex flex-wrap gap-2">
          <DiscordButton variant="secondary" disabled>
            Results
          </DiscordButton>
          {choices.map(({ emoji, label }, choice) => (
            <DiscordButton key={label} aria-label={label} onClick={() => setVoted(choice)}>
              {emoji}
            </DiscordButton>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap gap-2">
          {index < questions.length - 1 ? (
            <DiscordButton onClick={nextQuestion}>
              <RefreshCw className="size-4" />
              New Question
            </DiscordButton>
          ) : (
            <DiscordButtonLink variant="secondary" href="/invite" target="_blank">
              <ExternalLink className="size-4" />
              Invite Would You
            </DiscordButtonLink>
          )}
        </div>
      </DiscordMessage>
      {voted !== null && (
        <div className="-m-2 animate-rise rounded-lg bg-discord-blurple/10 p-2">
          <DiscordMessage profile={PROFILES.wouldyou}>
            <p>
              You voted for <b>{choices[voted].label}</b>.
            </p>
            {choices.map(({ label }, choice) => (
              <p key={label}>
                <b>{label}:</b> {choice === voted ? "1 (100%)" : "0 (0%)"}
              </p>
            ))}
          </DiscordMessage>
        </div>
      )}
    </DiscordWindow>
  );
};
