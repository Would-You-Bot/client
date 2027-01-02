"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { copy } from "@/utils/copy-to-clipboard";

interface CopyCommandProps {
  children: string;
}

export default function CopyCommand({ children }: CopyCommandProps) {
  const [copied, setCopied] = useState(false);
  const reset = () => setCopied(false);

  const handleCopy = () => {
    copy(children.split(" ")[0]);
    setCopied(true);
  };

  return (
    <button
      type="button"
      data-ai-content={`\`${children}\``}
      className="group/copy grid cursor-pointer rounded-md border bg-muted px-2 py-1 text-center font-mono text-xs leading-5 *:col-start-1 *:row-start-1"
      onClick={handleCopy}
      onMouseLeave={reset}
      onBlur={reset}
    >
      <span className={cn("group-hover/copy:invisible", copied && "invisible")}>{children}</span>
      <span
        aria-hidden
        className={cn("invisible text-muted-foreground", !copied && "group-hover/copy:visible")}
      >
        --Click To Copy--
      </span>
      <span role="status" className={cn(!copied && "invisible")}>
        {copied && "Copied!"}
      </span>
    </button>
  );
}
