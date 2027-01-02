import type { NextPage } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const NotFound: NextPage = () => (
  <main className="flex flex-1 flex-col items-center justify-center px-5 pt-24 text-center">
    <h1 className="text-5xl sm:text-6xl">
      Error <span className="text-brand-red">404</span>
    </h1>
    <p className="mt-4 text-muted-foreground sm:text-lg">The page you requested does not exist.</p>
    <Button asChild size="lg" className="mt-8">
      <Link href="/">Home</Link>
    </Button>
  </main>
);

export default NotFound;
