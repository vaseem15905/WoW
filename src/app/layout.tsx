import type { Metadata, Viewport } from "next";
import { Bangers, Nunito } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const heading = Bangers({ weight: "400", subsets: ["latin"], variable: "--font-comic" });
const text = Nunito({ subsets: ["latin"], variable: "--font-text" });

export const metadata: Metadata = {
  title: "Words of Wisdom",
  description: "A comic-book diary of the things worth remembering.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Wisdom", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffd93d",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
