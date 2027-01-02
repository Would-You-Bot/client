"use client";

import { LayoutDashboardIcon, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import DiscordLoginButton from "@/components/DiscordLoginButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useIdToken } from "@/helpers/hooks/useIdToken";
import type { IdTokenJWT } from "@/helpers/oauth/types";
import { Crown } from "@/icons/Crown";
import UserDropdown from "./UserDropdown";

interface NavbarProps {
  idToken: IdTokenJWT | null;
}

interface NavLinksProps {
  className: string;
  onNavigate?: () => void;
}

const menuItems = [
  {
    label: "Manage Subscription",
    href: "/api/subs/manage",
    icon: LayoutDashboardIcon,
  },
];

const NavLinks = ({ className, onNavigate }: NavLinksProps) => (
  <>
    <Link href="/commands" className={className} onClick={onNavigate}>
      Commands
    </Link>
    <Link href="/blog" className={className} onClick={onNavigate}>
      Blog
    </Link>
    <Link href="/premium" className={className} onClick={onNavigate}>
      Premium
      <Crown />
    </Link>
  </>
);

const Navbar = ({ idToken: initialIdToken }: NavbarProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const idToken = useIdToken(initialIdToken);
  const closeMenu = () => setIsOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <nav className="mx-auto flex h-16 w-full max-w-6xl items-center gap-8 px-5 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" onClick={closeMenu}>
          <Image
            src="/Logo.svg"
            className="rounded-full"
            alt="Would You Logo"
            width="28"
            height="28"
            priority
          />
          <span className="font-display text-lg font-medium tracking-[-0.02em]">Would You</span>
        </Link>
        <div className="hidden items-center gap-1 md:flex">
          <NavLinks className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground" />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <div className="hidden md:block">
            {idToken ? <UserDropdown idToken={idToken} items={menuItems} /> : <DiscordLoginButton />}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Menu"
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </nav>
      {isOpen && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full flex flex-col border-b bg-background px-5 pt-2 pb-6 shadow-lg md:hidden"
        >
          <NavLinks
            className="flex items-center gap-2 border-b py-3.5 text-base text-foreground"
            onNavigate={closeMenu}
          />
          <div className="pt-5">
            {idToken ? (
              <UserDropdown idToken={idToken} items={menuItems} />
            ) : (
              <DiscordLoginButton className="h-11 w-full" />
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
