const PLACEHOLDERS = ["first", "second", "third"];

export const BlogListSkeleton = () => (
  <div className="flex animate-pulse flex-col">
    {PLACEHOLDERS.map((placeholder) => (
      <div key={placeholder} className="flex flex-col gap-3 border-t py-8">
        <div className="h-7 w-2/3 rounded-lg bg-muted" />
        <div className="h-5 w-full rounded-lg bg-muted sm:w-3/4" />
        <div className="h-5 w-1/3 rounded-lg bg-muted" />
      </div>
    ))}
  </div>
);
