"use client";

import { useHeadlessConsentUI } from "c15t/next/headless";
import { Settings } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FOOTER_COLUMNS } from "@/constants/navigation";
import { Button } from "./ui/button";

const Footer = () => {
  const { openDialog } = useHeadlessConsentUI();

  return (
    <footer className="mt-24 border-t sm:mt-32">
      <div className="mx-auto w-full max-w-6xl px-5 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-4 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-full flex flex-col items-start gap-4 lg:col-span-1">
            <div className="flex items-center gap-2.5">
              <Image src="/Logo.svg" alt="Logo" className="rounded-full" width="28" height="28" />
              <p className="font-display text-lg font-medium tracking-[-0.02em]">Would You</p>
            </div>
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()}{" "}
              <Link
                href="https://rivo.gg/"
                target="_blank"
                className="transition-colors hover:text-foreground"
              >
                <b className="font-medium">Rivo</b>
              </Link>
              . All rights reserved.
            </p>
            <Button variant="ghost" className="-ml-3.5" onClick={openDialog}>
              <Settings className="size-4" />
              Manage Cookies
            </Button>
          </div>
          {FOOTER_COLUMNS.map(({ links, title }) => (
            <div key={title}>
              <h2 className="font-sans text-sm tracking-normal">{title}</h2>
              <ul className="mt-3 flex flex-col">
                {links.map(({ href, name, newTab }) => (
                  <li key={name}>
                    <Link
                      href={href}
                      target={newTab ? "_blank" : "_self"}
                      prefetch={newTab ? false : undefined}
                      className="inline-block py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="border-t py-6 text-sm text-muted-foreground">
          Made with <span className="text-brand-red">♥</span> by{" "}
          <Link href="/team" className="text-foreground underline-offset-4 hover:underline">
            Would You Team
          </Link>{" "}
          &{" "}
          <Link
            href="https://github.com/Would-You-Bot/website-app/graphs/contributors"
            target="_blank"
            className="text-foreground underline-offset-4 hover:underline"
          >
            Contributors
          </Link>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
