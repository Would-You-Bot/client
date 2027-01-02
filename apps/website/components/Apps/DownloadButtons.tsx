import { Button } from "@/components/ui/button";
import { APP_STORE_NAMES } from "@/constants/apps";
import { StoreIcon } from "@/icons/StoreIcon";
import type { AppDownload } from "@/types/app";

interface DownloadButtonsProps {
  downloads: ReadonlyArray<AppDownload>;
}

export const DownloadButtons = ({ downloads }: DownloadButtonsProps) => (
  <ul className="flex flex-wrap justify-center gap-3">
    {downloads.map(({ href, store }, index) => (
      <li key={store}>
        <Button asChild size="lg" variant={index === 0 ? "default" : "outline"}>
          <a href={href} target="_blank" rel="noopener">
            <StoreIcon store={store} className="size-4.5" />
            {APP_STORE_NAMES[store]}
          </a>
        </Button>
      </li>
    ))}
  </ul>
);
