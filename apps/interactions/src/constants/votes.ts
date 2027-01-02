export const TOPGG_VOTES_PATH = "/votes/topgg";
export const DSCBOT_VOTES_PATH = "/votes/dscbot";
export const TOPGG_SIGNATURE_HEADER = "x-topgg-signature";
export const SIGNATURE_TOLERANCE_SECONDS = 300;
export const REPEATED_VOTE_MS = 60 * 60 * 1000;

export const VOTE_EMOJIS = [
  "<a:jammiesyou:1009965703484424282>",
  "<a:nyancatyou:1009965705808056350>",
  "<a:partyparrotyou:1009965704621080678>",
  "<a:shootyou:1009965706978267136>",
  "<a:catjamyou:1009965950101110806>",
  "<a:patyou:1009964589678612581>",
  "<a:patyoufast:1009964759216574586>",
] as const;
