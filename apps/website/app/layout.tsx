import { Inter } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import { ThemeProvider } from "next-themes";
import type React from "react";
import { AnalyticsScript } from "@/components/analytics-script";
import { CookieProvider } from "@/components/cookies";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { getIdToken } from "@/helpers/oauth";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const satoshi = localFont({
  src: "../styles/fonts/Satoshi-Variable.woff2",
  variable: "--font-satoshi",
  weight: "300 900",
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const idToken = await getIdToken();

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${satoshi.variable}`}
      suppressHydrationWarning
    >
      <body>
        <AnalyticsScript />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <CookieProvider>
            <Link
              href="/premium"
              className="block border-b bg-muted px-5 py-2 text-center text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <b className="font-medium text-foreground">Would You Bot</b> • Upgrade your server with Premium
            </Link>
            <div className="flex min-h-dvh w-full flex-col">
              <Navbar idToken={idToken} />
              {children}
              <Footer />
            </div>
          </CookieProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
