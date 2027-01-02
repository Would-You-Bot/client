"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import Discord from "@/icons/Discord";

interface DiscordLoginButtonProps {
  className?: string;
  redirect?: string;
}

export default function DiscordLoginButton({ className, redirect }: DiscordLoginButtonProps) {
  const pathname = usePathname();
  return (
    <Button asChild variant="discord" className={className}>
      <a data-ai-ignore href={`/login?redirect=${encodeURIComponent(redirect ?? pathname)}&prompt=yes`}>
        <span className="hidden lg:inline">Login with Discord</span>
        <span className="lg:hidden">Login</span>
        <Discord className="size-5" />
      </a>
    </Button>
  );
}
