"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHeading } from "@/components/Page";
import { COMMAND_CATEGORIES } from "@/constants/commands";
import commands from "@/data/commands.json";
import { searchCommands } from "@/utils/search-commands";
import { Input } from "../ui/input";
import { CommandRow } from "./CommandRow";

export default function Commands() {
  const [searchTerm, setSearchTerm] = useState("");
  const found = searchCommands(commands, searchTerm);

  return (
    <>
      <PageHeading>Commands</PageHeading>
      <div className="mt-8 flex flex-col gap-2" data-ai-ignore>
        <label htmlFor="search" className="text-sm font-medium">
          Search for a command
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            id="search"
            className="h-11 pl-9"
            placeholder="Enter a command to search (e.g., 'help')"
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      </div>
      {COMMAND_CATEGORIES.map((category) => {
        const inCategory = found.filter((command) => command.category === category);
        return (
          inCategory.length > 0 && (
            <section key={category} className="mt-12">
              <h2 className="text-2xl">{category}</h2>
              <div className="mt-4 overflow-hidden rounded-2xl border">
                {inCategory.map((command) => (
                  <CommandRow key={command.name} command={command} group={category} />
                ))}
              </div>
            </section>
          )
        );
      })}
      {found.length === 0 && (
        <p className="mt-10 text-muted-foreground">
          No commands for your search were found!{" "}
          <Link
            className="font-medium text-link underline-offset-4 hover:underline"
            href="/discord"
            target="_blank"
            prefetch={false}
          >
            Maybe suggest it?
          </Link>
        </p>
      )}
    </>
  );
}
