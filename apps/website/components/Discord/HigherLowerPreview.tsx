import { HIGHER_LOWER_PREVIEW, PROFILES } from "@/constants/discord-preview";
import { DiscordButtonFace } from "./Button";
import { DiscordEmbed } from "./Embed";
import { DiscordContext, DiscordMessage } from "./Message";
import { DiscordWindow } from "./Window";

const { gameId, history, image, keyword } = HIGHER_LOWER_PREVIEW;

const SUMMARY = `> Do you think that **${keyword.name}** has higher or lower searches than **${history.name}**?`;

const ImageSource = ({ name, url }: typeof keyword | typeof history) => (
  <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-discord-accent">
    {name}
  </a>
);

export const HigherLowerPreview = () => (
  <DiscordWindow summary={SUMMARY}>
    <DiscordMessage
      profile={PROFILES.wouldyou}
      context={
        <DiscordContext profile={PROFILES.finn}>
          used <span className="text-discord-accent">/higherlower</span>
        </DiscordContext>
      }
    >
      <DiscordEmbed footer={`finndev | Game ID: ${gameId}`} image={image}>
        <p>
          Do you think that <ImageSource {...keyword} /> has higher or lower searches than{" "}
          <ImageSource {...history} />?
        </p>
      </DiscordEmbed>
      <div className="mt-1 flex gap-2">
        <DiscordButtonFace variant="success">Higher</DiscordButtonFace>
        <DiscordButtonFace variant="danger">Lower</DiscordButtonFace>
      </div>
    </DiscordMessage>
    <DiscordMessage
      profile={PROFILES.paulos}
      context={<DiscordContext profile={PROFILES.wouldyou}>Click to see command</DiscordContext>}
    >
      <p>McDonalds probably has a lot more</p>
    </DiscordMessage>
    <DiscordMessage profile={PROFILES.dominik}>
      <p>Yep should be McDonalds</p>
    </DiscordMessage>
    <DiscordMessage
      profile={PROFILES.gersti}
      context={<DiscordContext profile={PROFILES.dominik}>Yep should be McDonalds</DiscordContext>}
    >
      <p>Soooo, we gonna press higher?</p>
    </DiscordMessage>
    <DiscordMessage profile={PROFILES.invalid}>
      <p>Yep!</p>
    </DiscordMessage>
  </DiscordWindow>
);
