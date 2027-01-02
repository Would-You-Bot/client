import type { ComponentProps } from "react";
import Button from "@/components/Button";

export const mdxComponents = {
  Button: Button,
  a: CustomLink,
};

function CustomLink(props: ComponentProps<"a">) {
  return <a {...props} target="_blank" rel="noopener" />;
}
