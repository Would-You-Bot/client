import type { Metadata, Viewport } from "next";
import { Page } from "@/components/Page";
import Content from "@/components/Premium/Content";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  metadataBase: new URL("https://wouldyoubot.gg"),
  title: "Premium - Would You Bot",
  description: "Get premium for Would You Bot and unlock all features!",
  twitter: {
    title: "Premium - Would You Bot",
    description: "Get premium for Would You Bot and unlock all features!",
  },
  openGraph: {
    title: "Premium - Would You Bot",
    description: "Get premium for Would You Bot and unlock all features!",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#facc15",
  maximumScale: 5,
};

export default function Premium() {
  return (
    <Page>
      <Content />
      <Toaster />
    </Page>
  );
}
