import Script from "next/script";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

const CustomLink = (props: ComponentProps<"a">) => <a {...props} target="_blank" rel="noopener" />;

const LateScript = ({ src }: ComponentProps<"script">) => <Script src={src} strategy="lazyOnload" />;

export const mdxComponents = {
  Button,
  a: CustomLink,
  LateScript,
};
