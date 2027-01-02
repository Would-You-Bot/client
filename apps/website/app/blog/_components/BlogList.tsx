import { Pin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getPosts } from "@/app/blog/_data";
import { Tags } from "./Tags";

export async function BlogList() {
  const posts = await getPosts();
  if (posts.length === 0) return <p className="text-muted-foreground">There are no blog posts yet.</p>;

  return (
    <ul className="flex flex-col">
      {posts
        .toSorted((a, b) => Number(b.data.pinned ?? false) - Number(a.data.pinned ?? false))
        .map(({ data, filePath }) => (
          <li key={filePath} className="border-t">
            <Link
              href={`/blog/${filePath.replace(/\.mdx?$/, "")}`}
              className="group flex flex-col-reverse gap-5 py-8 sm:flex-row sm:justify-between sm:gap-10"
            >
              <div className="flex max-w-2xl min-w-0 flex-col gap-3">
                <h2 className="flex items-start gap-2 text-2xl leading-snug transition-colors group-hover:text-link">
                  {data.title}
                  {data.pinned && <Pin className="mt-2 size-4 shrink-0 text-muted-foreground" />}
                </h2>
                <p className="text-pretty text-muted-foreground">{data.description}</p>
                <Tags tags={data.tags.slice(0, 4)} />
                <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <Image
                    src={data.author.avatar}
                    alt={data.author.name}
                    width={48}
                    height={48}
                    className="size-6 rounded-full"
                    data-ai-ignore
                  />
                  <p>{data.date}</p>
                </div>
              </div>
              {data.thumbnail?.large && (
                <div
                  className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border sm:w-64 sm:self-start"
                  data-ai-ignore
                >
                  <Image
                    src={data.thumbnail.large}
                    alt={data.thumbnail.alt || data.title}
                    className="object-cover"
                    sizes="(min-width: 640px) 256px, 100vw"
                    fill
                  />
                </div>
              )}
            </Link>
          </li>
        ))}
    </ul>
  );
}
