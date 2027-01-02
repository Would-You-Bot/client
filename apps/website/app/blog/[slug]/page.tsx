import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { Tags } from "@/app/blog/_components/Tags";
import { TableOfContents } from "@/app/blog/[slug]/_components/TableOfContents";
import { getPost } from "@/app/blog/[slug]/_data";
import { Page } from "@/components/Page";
import { postPaths } from "@/utils/mdx";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { frontmatter } = await getPost(slug);
  const title = `${frontmatter.title}- Would You Bot`;

  return {
    title,
    description: frontmatter.description,
    metadataBase: new URL("https://wouldyoubot.gg/"),
    twitter: {
      title,
      description: frontmatter.description,
      card: "summary_large_image",
      images: frontmatter.thumbnail?.large,
    },
    openGraph: {
      title,
      publishedTime: frontmatter.seoDate,
      type: "article",
      description: frontmatter.description,
      authors: frontmatter.author.name,
      tags: frontmatter.tags,
      images: frontmatter.thumbnail?.large,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export const viewport: Viewport = {
  maximumScale: 5,
  themeColor: "#0598F6",
};

export function generateStaticParams() {
  return postPaths.map((path) => path.replace(/\.mdx?$/, "")).map((slug) => ({ slug }));
}

const BlogPost = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const { content, frontmatter } = await getPost(slug);
  const { author, date, description, tags, thumbnail, title, toc = [] } = frontmatter;

  return (
    <Page className="max-w-5xl">
      <Link
        href="/blog"
        data-ai-ignore
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        &larr; Back
      </Link>
      {thumbnail?.banner && (
        <Image
          src={thumbnail.banner}
          alt={`${title}- Would You Bot`}
          width={1000}
          height={200}
          className="mt-6 h-auto w-full rounded-2xl"
        />
      )}
      <header className="mt-6 flex max-w-3xl flex-col gap-5">
        <h1 className="text-4xl leading-[1.1] sm:text-5xl">{title}</h1>
        <p className="text-pretty text-muted-foreground sm:text-lg">{description}</p>
        <div className="flex items-center gap-3">
          <Image
            src={author.avatar}
            alt={author.name}
            width={80}
            height={80}
            className="size-10 rounded-full"
            data-ai-ignore
          />
          <div className="text-sm">
            <p className="font-medium">{author.name}</p>
            <p className="text-muted-foreground">{date}</p>
          </div>
        </div>
        <Tags tags={tags} />
      </header>
      <div className="mt-10 grid gap-10 border-t pt-10 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <TableOfContents toc={toc} />
        <div className="prose prose-post max-w-3xl min-w-0 first:col-start-1">{content}</div>
      </div>
    </Page>
  );
};

export default BlogPost;
