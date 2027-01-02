import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { Page, PageHeading } from "@/components/Page";
import { TEAM_ROLES } from "@/constants/team";
import staffs from "@/data/staffs.json";

export const metadata: Metadata = {
  metadataBase: new URL("https://wouldyoubot.gg"),
  title: "Our Team - Would You Bot",
  description: "Meet the amazing team and contributors behind Would You.",
  twitter: {
    title: "Our Team - Would You Bot",
    description: "Meet the amazing team and contributors behind Would You.",
  },
  openGraph: {
    title: "Our Team - Would You Bot",
    description: "Meet the amazing team and contributors behind Would You.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0598F6",
  maximumScale: 5,
};

export default function Team() {
  return (
    <Page>
      <PageHeading description="Meet the amazing team and contributors behind Would You.">
        Meet the Team
      </PageHeading>
      <div className="mt-12 flex flex-col">
        {TEAM_ROLES.map((role) => (
          <section key={role} className="grid gap-6 border-t py-10 lg:grid-cols-[1fr_3fr]">
            <h2 className="text-xl">{role}</h2>
            <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {staffs
                .filter((staff) => staff.categories.includes(role))
                .map((staff) => (
                  <li key={staff.name} className="flex items-center gap-4">
                    <Image
                      className="size-14 shrink-0 rounded-full bg-muted object-cover"
                      src={staff.imageUrl}
                      width={112}
                      height={112}
                      alt={`${staff.name}'s profile picture`}
                    />
                    <div className="min-w-0">
                      <h3 className="font-sans text-[0.9375rem] tracking-normal">
                        {staff.websiteUrl !== null ? (
                          <a
                            href={staff.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                          >
                            {staff.name}
                          </a>
                        ) : (
                          staff.name
                        )}
                      </h3>
                      <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{staff.description}</p>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
