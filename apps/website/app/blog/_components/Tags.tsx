interface TagsProps {
  tags: ReadonlyArray<string>;
}

export const Tags = ({ tags }: TagsProps) => (
  <ul className="flex flex-wrap gap-1.5" data-ai-ignore>
    {tags.map((tag) => (
      <li key={tag} className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
        {tag}
      </li>
    ))}
  </ul>
);
