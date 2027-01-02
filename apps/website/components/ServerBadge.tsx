import { BadgeCheck } from "lucide-react";

interface ServerBadgeProps {
  features: ReadonlyArray<string>;
}

const badgeColor = (features: ReadonlyArray<string>): string | null => {
  if (features.includes("VERIFIED")) return "fill-[#3ba55c]";
  return features.includes("PARTNERED") ? "fill-discord-blurple" : null;
};

export const ServerBadge = ({ features }: ServerBadgeProps) => {
  const color = badgeColor(features);
  return color && <BadgeCheck className={`size-4 shrink-0 text-white ${color}`} />;
};
