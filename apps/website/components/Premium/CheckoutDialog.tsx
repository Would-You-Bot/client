"use client";

import Image from "next/image";
import { useState } from "react";
import { myServers } from "@/app/premium/_actions/my-servers";
import CheckoutButton from "@/app/premium/_components/checkoutButton";
import { StripeSquare } from "@/app/premium/_components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DiscordServer } from "@/types/discord";

interface CheckoutDialogProps {
  isMonthly: boolean;
}

export const CheckoutDialog = ({ isMonthly }: CheckoutDialogProps) => {
  const [servers, setServers] = useState<ReadonlyArray<DiscordServer>>([]);
  const [serverId, setServerId] = useState<string>();

  const loadServers = async () => {
    setServers(await myServers());
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full" onClick={loadServers}>
          Continue with Stripe
          <StripeSquare className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>
            Buy <span className="text-brand-red">Would</span> <span className="text-brand-blue">You</span>
            {isMonthly ? " Monthly" : " Yearly"}
          </DialogTitle>
        </DialogHeader>
        <Select onValueChange={setServerId} defaultValue={serverId ?? ""}>
          <SelectTrigger>
            <SelectValue placeholder="Select a server to continue" />
          </SelectTrigger>
          <SelectContent>
            {servers.map((server) => (
              <SelectItem key={server.id} value={server.id}>
                <span className="flex items-center gap-2">
                  <Avatar className="size-6">
                    <AvatarImage
                      src={`https://cdn.discordapp.com/icons/${server.id}/${server.icon}.webp`}
                      alt=""
                    />
                    <AvatarFallback>
                      <Image
                        src="https://cdn.discordapp.com/embed/avatars/0.png"
                        alt=""
                        width={48}
                        height={48}
                      />
                    </AvatarFallback>
                  </Avatar>
                  <span className="line-clamp-1">{server.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <CheckoutButton plan={isMonthly ? "monthly" : "yearly"} serverId={serverId} />
      </DialogContent>
    </Dialog>
  );
};
