import Image from "next/image";
import { SCREENSHOT_WIDTH } from "@/constants/apps";
import type { MobileApp } from "@/types/app";
import { appAsset } from "@/utils/app-paths";

interface ScreenshotsProps {
  app: MobileApp;
}

export const Screenshots = ({ app }: ScreenshotsProps) => (
  <ul className="grid snap-x snap-mandatory auto-cols-[14rem] grid-flow-col gap-4 overflow-x-auto p-4 sm:auto-cols-[16rem] sm:gap-5 sm:p-8">
    {app.screenshots.captions.map((caption, index) => (
      <li key={caption} className="snap-center">
        <Image
          src={appAsset(app.slug, `screenshot-${index + 1}.webp`)}
          alt={caption}
          width={SCREENSHOT_WIDTH}
          height={app.screenshots.height}
          sizes="16rem"
          preload={index < 2}
          className="h-auto w-full rounded-2xl"
        />
      </li>
    ))}
  </ul>
);
