import type { ReactNode } from "react";
import { DitherPanel } from "@/components/DitherPanel";
import { cn } from "@/lib/utils";
import type { DitherTone } from "@/types/dither";

interface FeatureProps {
  title: string;
  description: string;
  tone: DitherTone;
  reverse?: boolean;
  panelClassName?: string;
  children: ReactNode;
}

export const Feature = ({ children, description, panelClassName, reverse, title, tone }: FeatureProps) => (
  <div
    className={cn(
      "grid items-center gap-8 lg:gap-16",
      reverse ? "lg:grid-cols-[3fr_2fr]" : "lg:grid-cols-[2fr_3fr]",
    )}
  >
    <div className={cn("flex flex-col gap-3", reverse && "lg:order-last")}>
      <h3 className="text-2xl sm:text-3xl">{title}</h3>
      <p className="text-pretty text-muted-foreground">{description}</p>
    </div>
    <DitherPanel tone={tone} className={cn("flex min-w-0 justify-center p-3 xs:p-6 sm:p-12", panelClassName)}>
      <div className="w-full max-w-lg">{children}</div>
    </DitherPanel>
  </div>
);
