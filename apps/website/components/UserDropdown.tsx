"use client";

import { LogOut, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/user-dropdown-menu";
import type { IdTokenJWT } from "@/helpers/oauth/types";

interface UserDropdownProps {
  idToken: IdTokenJWT | null;
  items: { label: string; href: string; icon: LucideIcon }[];
}

export default function UserDropdown({ idToken, items }: UserDropdownProps) {
  const user = idToken?.payload;
  const currentPathname = usePathname();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors hover:bg-muted">
        <Avatar className="size-6">
          <AvatarImage src={`https://cdn.discordapp.com/avatars/${user?.id}/${user?.avatar}.jpg`} alt="" />
          <AvatarFallback>
            <Image src="https://cdn.discordapp.com/embed/avatars/1.png" alt="" width={48} height={48} />
          </AvatarFallback>
        </Avatar>
        <span className="max-w-40 truncate">{user?.username}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {items.map(({ href, icon: Icon, label }) => (
          <DropdownMenuItem key={href} asChild>
            <a href={href}>
              <Icon className="size-4" />
              {label}
            </a>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="text-status-red">
          <a href={`/logout?redirect=${encodeURIComponent(currentPathname)}`}>
            <LogOut className="size-4" />
            Logout
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
