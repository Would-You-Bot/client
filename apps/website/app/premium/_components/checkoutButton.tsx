"use client";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";

interface CheckoutButtonProps {
  plan: "monthly" | "yearly";
  serverId: string | undefined;
}

interface CheckoutAnswer {
  url?: string;
  message?: string;
  action?: boolean;
}

const startCheckout = (body: CheckoutButtonProps): Promise<CheckoutAnswer> =>
  fetch("/api/subs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(
    (response) => response.json(),
    () => ({}),
  );

export default function CheckoutButton({ plan, serverId }: CheckoutButtonProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    setLoading(true);
    const { action, message, url } = await startCheckout({ plan, serverId });
    if (url) {
      window.location.assign(url);
      return;
    }
    toast({
      variant: "destructive",
      title: "Uh oh! Something went wrong.",
      description: message ?? "The checkout could not be started. Please try again later.",
      action: action ? (
        <ToastAction onClick={() => window.open("/api/subs/manage", "_blank")} altText="Manage">
          Manage
        </ToastAction>
      ) : undefined,
    });
    setLoading(false);
  };

  return (
    <Button size="lg" disabled={!serverId || loading} onClick={handleCheckout}>
      {loading ? (
        <>
          <LoaderCircle className="size-4 animate-spin" />
          Loading...
        </>
      ) : (
        "Checkout"
      )}
    </Button>
  );
}
