import Image from "next/image";
import Link from "next/link";
import { MOBILE_APPS } from "@/constants/apps";
import { appAsset, appPath } from "@/utils/app-paths";

interface OtherAppsProps {
  slug: string;
}

export const OtherApps = ({ slug }: OtherAppsProps) => (
  <ul className="mt-20 border-t sm:mt-28">
    {MOBILE_APPS.filter((app) => app.slug !== slug).map((app) => (
      <li key={app.slug}>
        <Link href={appPath(app.slug)} className="group flex items-center gap-5 py-8">
          <Image
            src={appAsset(app.slug, "icon.webp")}
            alt=""
            width={64}
            height={64}
            className="size-16 shrink-0 rounded-2xl"
          />
          <div>
            <h2 className="text-xl transition-colors group-hover:text-link">{app.name}</h2>
            <p className="mt-1 text-pretty text-muted-foreground">{app.tagline}</p>
          </div>
        </Link>
      </li>
    ))}
  </ul>
);
