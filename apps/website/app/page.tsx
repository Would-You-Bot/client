import type { Metadata, Viewport } from "next";
import { HomeContent } from "@/components/Homepage/Content";
import { HomeSchemaMetadata } from "@/components/Homepage/SchemaMetadata";
import { getRandomQuestion } from "@/helpers/getRandomQuestion";
import { botReach } from "@/lib/bot-status";

export const metadata: Metadata = {
  metadataBase: new URL("https://wouldyoubot.gg"),
  title: "Would You - The Discord Bot",
  description:
    "Would you lets you play Would You Rather, Never Have I Ever, Higher or Lower, Truth or Dare and What Would You Do on Discord!",
  robots: "index, follow",
  publisher: "Rivo",
  openGraph: {
    title: "Would You - The Discord Bot",
    images: "https://wouldyoubot.gg/showcase.png",
    description:
      "Would you lets you play Would You Rather, Never Have I Ever, Higher or Lower, Truth or Dare and What Would You Do on Discord!",
    type: "website",
    url: "https://wouldyoubot.gg",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Would You - The Discord Bot",
    images: "https://wouldyoubot.gg/showcase.png",
    description:
      "Would you lets you play Would You Rather, Never Have I Ever, Higher or Lower, Truth or Dare and What Would You Do on Discord!",
    site: "@WouldYouBot",
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
    shortcut: "/favicon-16x16.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0598F6",
  maximumScale: 5,
};

export const dynamic = "force-dynamic";

const Home = async () => {
  const { serverCount, servers } = await botReach();

  return (
    <>
      <main className="flex w-full flex-col items-center overflow-x-hidden">
        <HomeContent
          initialRatherQuestion={getRandomQuestion("rather")}
          initialNhieQuestion={getRandomQuestion("nhie")}
          serverCount={serverCount}
          servers={servers}
        />
      </main>
      <HomeSchemaMetadata />
    </>
  );
};

export default Home;
