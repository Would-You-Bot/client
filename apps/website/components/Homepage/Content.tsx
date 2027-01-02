import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { DailyPreview } from "@/components/Discord/DailyPreview";
import { HigherLowerPreview } from "@/components/Discord/HigherLowerPreview";
import { VotePreview } from "@/components/Discord/VotePreview";
import { DitherPanel } from "@/components/DitherPanel";
import { Button } from "@/components/ui/button";
import { PROFILES, REPLY_PANEL } from "@/constants/discord-preview";
import { dailyQuestion, previewQuestions } from "@/lib/preview-questions";
import { cn } from "@/lib/utils";
import type { FeaturedServer } from "@/types/featured-server";
import { Feature } from "./Feature";
import { ServerAvatars } from "./ServerAvatars";
import { ServerMarquee } from "./ServerMarquee";

interface HomeContentProps {
  serverCount: number;
  servers: ReadonlyArray<FeaturedServer>;
}

export function HomeContent({ serverCount, servers }: HomeContentProps) {
  const date = new Date();
  const threadName = `${[date.getFullYear(), date.getMonth() + 1, date.getDate()].join("/")} - Daily Message`;
  const half = Math.ceil(servers.length / 2);

  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-12 sm:pt-20 lg:grid-cols-2 lg:gap-14 lg:px-8">
        <div className="flex animate-rise flex-col items-start">
          <h1 className="text-[2.75rem] leading-[1.05] sm:text-6xl">
            Entertain Your
            <br />
            <span className="text-brand-red">Discord</span> <span className="text-brand-blue">Server</span>
          </h1>
          <p className="mt-6 max-w-lg text-pretty text-muted-foreground sm:text-lg">
            Play fun and entertaining games with Would You, featuring user polls and customization. Play Would
            You Rather, Truth or Dare, Never Have I Ever, Higher or Lower, and What Would You Do!{" "}
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link href="/invite" target="_blank" prefetch={false}>
              Unleash the Fun
              <ExternalLink className="size-4" />
            </Link>
          </Button>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ServerAvatars servers={servers.toReversed().slice(0, 5)} />
            <span className="text-sm text-muted-foreground">Trusted by your favorite servers!</span>
          </div>
        </div>
        <DitherPanel
          tone="split"
          className={cn(
            "flex min-w-0 animate-rise justify-center [animation-delay:80ms] sm:px-10",
            REPLY_PANEL,
          )}
        >
          <VotePreview
            game="wouldyourather"
            questions={previewQuestions("wouldyourather")}
            requester={PROFILES.dominik}
            username="dominikdev"
          />
        </DitherPanel>
      </section>
      <section id="slider" className="mt-24 sm:mt-32">
        <div className="px-5 text-center">
          <h2 className="text-3xl sm:text-4xl">
            Trusted by <span className="text-brand-soft">{serverCount.toLocaleString()}</span> communities
          </h2>
          <p className="mt-3 text-muted-foreground sm:text-lg">
            keeping <span className="font-medium text-brand-soft">10,000,000+</span> members entertained
          </p>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-col gap-4">
          <ServerMarquee servers={servers.slice(0, half)} />
          <ServerMarquee servers={servers.slice(half)} reverse />
        </div>
      </section>
      <section className="mx-auto mt-24 w-full max-w-6xl px-5 sm:mt-32 lg:px-8">
        <h2 className="text-3xl sm:text-4xl">Features</h2>
        <p className="mt-3 text-muted-foreground sm:text-lg">What Does Would You Offer To Your Server?</p>
        <div className="mt-12 flex flex-col gap-16 sm:gap-24">
          <Feature
            title="Increase user engagement"
            description='Keep your community engaged and active with daily "Would You Rather" messages!'
            tone="red"
          >
            <DailyPreview question={dailyQuestion()} threadName={threadName} />
          </Feature>
          <Feature
            reverse
            title="Entertain your server"
            description="Entertain your Discord server with fun and interactive games like Would You Rather, Truth or Dare, Never Have I Ever, Higher or Lower, and What Would You Do!"
            tone="blue"
          >
            <HigherLowerPreview />
          </Feature>
          <Feature
            title="Upgrade your server"
            description="Upgrade your server with Would You, featuring a wide variety of games and customized questions."
            tone="split"
            panelClassName={REPLY_PANEL}
          >
            <VotePreview
              game="neverhaveiever"
              questions={previewQuestions("neverhaveiever")}
              requester={PROFILES.pod}
              username="podskio"
            />
          </Feature>
        </div>
      </section>
      <section className="mx-auto mt-24 w-full max-w-6xl px-5 sm:mt-32 lg:px-8">
        <DitherPanel tone="split" className="flex flex-col items-center px-6 py-16 text-center sm:py-24">
          <h2 className="max-w-xl text-4xl leading-[1.1] sm:text-5xl">
            Keep Your Server Active with Would You
          </h2>
          <p className="mt-4 text-foreground/80 sm:text-lg">Invite To Your Server Now!</p>
          <Button asChild size="lg" className="mt-8">
            <Link href="/invite" target="_blank" prefetch={false}>
              Invite
            </Link>
          </Button>
        </DitherPanel>
      </section>
    </>
  );
}
