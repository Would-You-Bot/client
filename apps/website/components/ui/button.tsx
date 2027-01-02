import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent font-medium whitespace-nowrap transition-[filter,background-color,color] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border-primary/60 bg-linear-to-b from-[color-mix(in_oklab,var(--primary),black_16%)] to-[color-mix(in_oklab,var(--primary),black_30%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.18)] hover:brightness-110",
        destructive:
          "border-destructive/60 bg-linear-to-b from-destructive to-[color-mix(in_oklab,var(--destructive),black_14%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.18)] hover:brightness-110",
        discord:
          "border-discord-blurple/60 bg-linear-to-b from-discord-blurple to-[color-mix(in_oklab,var(--color-discord-blurple),black_14%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.18)] hover:brightness-110",
        outline:
          "border-border bg-linear-to-b from-background to-muted text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_1px_2px_rgba(0,0,0,0.06)] hover:brightness-[0.97] dark:from-muted dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.4)] dark:hover:brightness-125",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
      },
      size: {
        default: "h-9 px-3.5 text-sm",
        lg: "h-11 px-5 text-[0.9375rem]",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = ({ asChild = false, className, size, type, variant, ...props }: ButtonProps) => {
  const classes = cn(buttonVariants({ variant, size, className }));
  return asChild ? (
    <Slot className={classes} {...props} />
  ) : (
    <button type={type ?? "button"} className={classes} {...props} />
  );
};

export { Button, buttonVariants };
