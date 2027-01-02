import { PARTNERED_BADGE, VERIFIED_BADGE } from "@/constants/server-badges";
import { cn } from "@/lib/utils";
import type { ServerBadgeIcon } from "@/types/server-badge";

interface ServerBadgeProps {
  features: ReadonlyArray<string>;
  className?: string;
}

const badgeOf = (features: ReadonlyArray<string>): ServerBadgeIcon | null => {
  if (features.includes("VERIFIED")) return VERIFIED_BADGE;
  return features.includes("PARTNERED") ? PARTNERED_BADGE : null;
};

export const ServerBadge = ({ className, features }: ServerBadgeProps) => {
  const badge = badgeOf(features);
  return (
    badge && (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 60 61"
        role="img"
        aria-label={badge.label}
        className={cn("size-4 shrink-0", className)}
      >
        <path fill={badge.color} fillRule="evenodd" clipRule="evenodd" d={badge.seal} />
        <path fill="#fff" d={badge.symbol} />
      </svg>
    )
  );
};
