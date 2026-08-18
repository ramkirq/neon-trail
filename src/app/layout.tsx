import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snake & Ladder — High Noon Arcade",
  description: "A 90s western road-trip game of snake and ladder.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
