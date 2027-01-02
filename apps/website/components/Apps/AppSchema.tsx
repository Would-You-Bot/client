import { Schema } from "@/components/Schema";
import { APP_DEVELOPER } from "@/constants/apps";
import { DEFAULT_WEBSITE_URL } from "@/constants/site";
import type { MobileApp } from "@/types/app";
import { appAsset, appPath } from "@/utils/app-paths";

interface AppSchemaProps {
  app: MobileApp;
}

export const AppSchema = ({ app }: AppSchemaProps) => {
  const person = { "@type": "Person", ...APP_DEVELOPER };

  return (
    <Schema
      json={JSON.stringify({
        "@context": "https://schema.org",
        "@type": "MobileApplication",
        name: app.name,
        description: app.tagline,
        url: `${DEFAULT_WEBSITE_URL}${appPath(app.slug)}`,
        image: `${DEFAULT_WEBSITE_URL}${appAsset(app.slug, "icon.webp")}`,
        applicationCategory: "GameApplication",
        operatingSystem: app.operatingSystem,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        sameAs: app.downloads.map(({ href }) => href),
        author: person,
        publisher: person,
      })}
    />
  );
};
