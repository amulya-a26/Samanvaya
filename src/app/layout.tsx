import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady — Clarity before creation",
  description: "Turn vague project requests into clear, reviewable project briefs.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
