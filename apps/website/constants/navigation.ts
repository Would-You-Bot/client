import type { FooterColumn } from "@/types/navigation";

export const FOOTER_COLUMNS: ReadonlyArray<FooterColumn> = [
  {
    title: "Recommended",
    links: [
      { name: "Home", href: "/" },
      { name: "Commands", href: "/commands" },
      { name: "Team", href: "/team" },
      { name: "Reddit", href: "/reddit", newTab: true },
    ],
  },
  {
    title: "Links",
    links: [
      { name: "Support Server", href: "/discord", newTab: true },
      { name: "Invite", href: "/invite", newTab: true },
      { name: "Status", href: "/status" },
    ],
  },
  {
    title: "Legal",
    links: [
      { name: "Legal Notice", href: "/legal" },
      { name: "Privacy Policy", href: "/privacy" },
      { name: "Terms of Service", href: "/terms" },
      { name: "Refund Policy", href: "/refunds" },
    ],
  },
];
