import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  metadataBase: new URL("https://wouldyoubot.gg"),
  title: "Legal Notice - Would You Bot",
  alternates: {
    languages: {
      de: "https://wouldyoubot.gg/legal-de",
    },
  },
  description: "The legal notice of Would You Bot.",
  twitter: {
    title: "Legal Notice - Would You Bot",
    description: "The legal notice of Would You Bot.",
  },
  openGraph: {
    title: "Legal Notice - Would You Bot",
    description: "The legal notice of Would You Bot.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0598F6",
  maximumScale: 5,
};

export default function legalnotice() {
  return (
    <LegalPage title="Legal Notice">
      <p>
        <span className="mr-1.5 text-lg" role="img" aria-label="German flag">
          🇩🇪
        </span>
        For the German version please visit <Link href="/legal-de">this page</Link>.
      </p>
      <p>Information according to § 5 TMG.</p>
      <div>
        <h3>Sole proprietorship</h3>
        <p className="select-none">Dominik Koch</p>
      </div>
      <div>
        <h3>Contact</h3>
        <p className="select-none">
          Dominik Koch
          <br />
          c/o IP-Management #8532
          <br />
          Ludwig-Erhard-Str. 18
          <br />
          20459 Hamburg
          <br />
          Germany
        </p>
      </div>
      <p>No acceptance of parcels or packages.</p>
      <p className="select-none">Email: dominik@wouldyoubot.com</p>
      <p className="select-none">Phone: +49 151 23793107</p>
      <div>
        <h3>Privacy Policy</h3>
        <Link href="https://wouldyoubot.gg/privacy/">https://wouldyoubot.gg/privacy/</Link>
      </div>
    </LegalPage>
  );
}
