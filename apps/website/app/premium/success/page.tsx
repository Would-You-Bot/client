import type { Metadata } from "next";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Would You - Premium",
};

interface SuccessProps {
  searchParams: Promise<{ type?: string; server?: string }>;
}

export default async function Success({ searchParams }: SuccessProps) {
  const { server, type } = await searchParams;

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 pt-24 text-center">
      <h1 className="text-4xl sm:text-6xl">Payment Successful!</h1>
      <p className="mt-4 text-muted-foreground sm:text-lg">
        Your payment for Would You Premium billed{" "}
        <b className="font-medium text-foreground">{type === "monthly" ? "monthly" : "annually"}</b> was
        successful!
      </p>
      <Button asChild size="lg" className="mt-8">
        <a
          href={`https://discord.com/channels/${encodeURIComponent(String(server))}/`}
          target="_blank"
          rel="noopener"
        >
          <span>
            Click to visit your new <b>Premium</b> server
          </span>
        </a>
      </Button>
    </main>
  );
}
