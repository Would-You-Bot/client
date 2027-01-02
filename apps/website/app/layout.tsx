import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import type React from "react";
import Alert from "@/components/Alert";
import { AnalyticsScript } from "@/components/analytics-script";
import { CookieProvider } from "@/components/cookies";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { getIdToken } from "@/helpers/oauth";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const idToken = await getIdToken();

  return (
    <html lang="en">
      <body className={inter.className}>
        <AnalyticsScript />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <CookieProvider>
            <Alert href="/premium" className="bg-brand-customPrimary text-white" active>
              <b>Would You Bot</b> • Upgrade your server with Premium
            </Alert>
            <div className="w-full relative min-h-dvh flex flex-col">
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
