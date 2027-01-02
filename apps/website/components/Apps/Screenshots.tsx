import Image from "next/image";
import { AmbientStrip } from "@/components/Apps/AmbientStrip";
import { SCREENSHOT_WIDTH } from "@/constants/apps";
import type { MobileApp } from "@/types/app";
import { appAsset } from "@/utils/app-paths";

interface ScreenshotsProps {
  app: MobileApp;
}

export const Screenshots = ({ app }: ScreenshotsProps) => (
  <AmbientStrip light={app.screenshots.light}>
    {app.screenshots.captions.map((caption, index) => (
      <li key={caption} className="snap-center">
        <Image
          src={appAsset(app.slug, `screenshot-${index + 1}.webp`)}
          alt={caption}
          width={SCREENSHOT_WIDTH}
          height={app.screenshots.height}
          sizes="16rem"
          preload={index < 2}
          draggable={false}
          className="h-auto w-full rounded-2xl"
        />
      </li>
    ))}
  </AmbientStrip>
);
