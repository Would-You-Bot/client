import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { BlogList, BlogListSkeleton } from "@/app/blog/_components";
import { Page, PageHeading } from "@/components/Page";

export const metadata: Metadata = {
  metadataBase: new URL("https://wouldyoubot.gg"),
  title: "Blog - Would You Bot",
  description:
    "The official blog of Would You Bot. Stay up to date with the latest Discord related news, updates, and announcements.",
  twitter: {
    title: "Blog - Would You Bot",
    description:
      "The official blog of Would You Bot. Stay up to date with the latest Discord related news, updates, and announcements.",
  },
  openGraph: {
    title: "Blog - Would You Bot",
    description:
      "The official blog of Would You Bot. Stay up to date with the latest Discord related news, updates, and announcements.",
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

const BlogPosts = () => (
  <Page className="max-w-4xl">
    <PageHeading>
      <span className="text-brand-red">Would</span> <span className="text-brand-blue">You</span> Blog
    </PageHeading>
    <div className="mt-10">
      <Suspense fallback={<BlogListSkeleton />}>
        <BlogList />
      </Suspense>
    </div>
  </Page>
);

export default BlogPosts;
