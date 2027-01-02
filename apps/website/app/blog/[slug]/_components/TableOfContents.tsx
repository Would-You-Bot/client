interface TableOfContentsProps {
  toc: ReadonlyArray<string>;
}

export const TableOfContents = ({ toc }: TableOfContentsProps) =>
  toc.length > 0 && (
    <aside className="lg:order-last" data-ai-ignore>
      <div className="text-sm lg:sticky lg:top-28">
        <p className="font-medium">TABLE OF CONTENTS</p>
        <ol className="mt-3 flex flex-col gap-2 text-muted-foreground">
          {toc.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ol>
      </div>
    </aside>
  );
