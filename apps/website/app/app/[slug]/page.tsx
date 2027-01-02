import { CheckIcon } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AppSchema } from "@/components/Apps/AppSchema";
import { DownloadButtons } from "@/components/Apps/DownloadButtons";
import { OtherApps } from "@/components/Apps/OtherApps";
import { Screenshots } from "@/components/Apps/Screenshots";
import { Page, PageHeading } from "@/components/Page";
import { APP_DEVELOPER, APP_DEVELOPER_AVATAR, MOBILE_APPS } from "@/constants/apps";
import { appAsset, appPath, findApp } from "@/utils/app-paths";

interface AppPageProps {
  params: Promise<{ slug: string }>;
}

export const generateMetadata = async ({ params }: AppPageProps): Promise<Metadata> => {
  const app = findApp((await params).slug);
  if (!app) notFound();
  const title = `${app.name} - Would You`;
  const images = appAsset(app.slug, "og.png");

  return {
    metadataBase: new URL("https://wouldyoubot.gg"),
    title,
    description: app.tagline,
    alternates: { canonical: appPath(app.slug) },
    openGraph: { title, description: app.tagline, images, url: appPath(app.slug), type: "website" },
    twitter: { card: "summary_large_image", title, description: app.tagline, images },
    robots: { index: true, follow: true },
  };
};

export const viewport: Viewport = {
  themeColor: "#0598F6",
  maximumScale: 5,
};

export const generateStaticParams = () => MOBILE_APPS.map(({ slug }) => ({ slug }));

const AppPage = async ({ params }: AppPageProps) => {
  const app = findApp((await params).slug);
  if (!app) notFound();

  return (
    <Page>
      <AppSchema app={app} />
      <div className="flex flex-col items-center gap-8 text-center">
        <Image
          src={appAsset(app.slug, "icon.webp")}
          alt=""
          width={112}
          height={112}
          preload
          className="size-28 rounded-[1.75rem]"
        />
        <PageHeading description={app.tagline}>{app.name}</PageHeading>
        <DownloadButtons downloads={app.downloads} />
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Made and published by{" "}
          <Image src={APP_DEVELOPER_AVATAR} alt="" width={48} height={48} className="size-6 rounded-full" />
          <a
            href={APP_DEVELOPER.url}
            target="_blank"
            rel="noopener"
            className="text-foreground underline-offset-4 hover:underline"
          >
            {APP_DEVELOPER.name}
          </a>
        </p>
      </div>
      <div className="mt-14">
        <Screenshots app={app} />
      </div>
      <div className="mt-16 grid gap-12 sm:mt-20 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-5 text-pretty text-muted-foreground sm:text-lg">
          {app.description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <div>
          <ul className="flex flex-col gap-3.5">
            {app.features.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <CheckIcon className="size-4.5 shrink-0 text-link" />
                {feature}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">{app.note}</p>
        </div>
      </div>
      <OtherApps slug={app.slug} />
    </Page>
  );
};

export default AppPage;
