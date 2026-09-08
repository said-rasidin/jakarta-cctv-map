import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Peta CCTV Jakarta",
  description: "Peta interaktif CCTV publik DKI Jakarta.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://dki-jkt.balitower.co.id:7028" />
        <link rel="preconnect" href="https://cctv-jsc.balitower.co.id:8011" />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
