import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageProps {
  children: ReactNode;
  className?: string;
}

interface PageHeadingProps {
  children: ReactNode;
  description?: ReactNode;
  className?: string;
}

export const Page = ({ children, className }: PageProps) => (
  <main className={cn("mx-auto w-full max-w-6xl flex-1 px-5 pt-12 sm:pt-20 lg:px-8", className)}>
    {children}
  </main>
);

export const PageHeading = ({ children, className, description }: PageHeadingProps) => (
  <div className={cn("flex max-w-2xl flex-col gap-3", className)}>
    <h1 className="text-4xl leading-[1.1] sm:text-5xl">{children}</h1>
    {description && <p className="text-pretty text-muted-foreground sm:text-lg">{description}</p>}
  </div>
);
