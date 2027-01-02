import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const discordButton = cva(
  "inline-flex h-8 min-w-14 items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-medium text-white transition-[filter]",
  {
    variants: {
      variant: {
        primary: "bg-discord-blurple",
        secondary: "bg-discord-line",
        success: "bg-[#1f7f45]",
        danger: "bg-[#c93b3e]",
      },
      interactive: {
        true: "hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", interactive: false },
  },
);

type DiscordButtonStyle = VariantProps<typeof discordButton>;

export const DiscordButton = ({
  className,
  variant,
  ...props
}: ComponentProps<"button"> & Pick<DiscordButtonStyle, "variant">) => (
  <button
    type="button"
    className={cn(discordButton({ variant, interactive: true }), "disabled:opacity-50", className)}
    {...props}
  />
);

export const DiscordButtonFace = ({
  className,
  variant,
  ...props
}: ComponentProps<"span"> & Pick<DiscordButtonStyle, "variant">) => (
  <span className={cn(discordButton({ variant }), className)} {...props} />
);

export const DiscordButtonLink = ({
  children,
  className,
  variant,
  ...props
}: ComponentProps<"a"> & Pick<DiscordButtonStyle, "variant">) => (
  <a className={cn(discordButton({ variant, interactive: true }), className)} {...props}>
    {children}
  </a>
);
