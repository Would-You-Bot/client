import type { Metadata, Viewport } from "next";
import { shardStatuses } from "@/lib/bot-status";
import PageContent from "./_components/PageContent";

export const metadata: Metadata = {
  title: "Status - Would You Bot",
  description: "The current status of the Would You shards.",
  twitter: {
    title: "Status - Would You Bot",
    description: "The current status of the Would You shards.",
  },
  openGraph: {
    title: "Status - Would You Bot",
    description: "The current status of the Would You shards.",
  },
};
export const viewport: Viewport = {
  themeColor: "#0598F6",
  maximumScale: 5,
};

export const dynamic = "force-dynamic";

const Status = async () => <PageContent shards={await shardStatuses()} />;

export default Status;
