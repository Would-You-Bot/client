import type { ReactNode } from "react";
import { Page, PageHeading } from "@/components/Page";

interface LegalPageProps {
  title: string;
  children: ReactNode;
}

export const LegalPage = ({ children, title }: LegalPageProps) => (
  <Page className="max-w-3xl">
    <PageHeading>{title}</PageHeading>
    <div className="prose mt-10 flex flex-col gap-6 border-t pt-10">{children}</div>
  </Page>
);
