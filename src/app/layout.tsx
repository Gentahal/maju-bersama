import type { Metadata, Viewport } from "next";
import {
  Newsreader,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";

const newsreader = Newsreader({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  variable: "--font-newsreader",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});
import "./globals.css";
import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { DepthSync } from "@/components/layout/depth-sync";
import { SplashScreen } from "@/components/layout/splash-screen";
import { HelpSheet } from "@/components/safety/help-sheet";

export const metadata: Metadata = {
  title: {
    default: "LIRA (A Little Light Along the Way)",
    template: "%s · LIRA (A Little Light Along the Way)",
  },
  description:
    "LIRA (A Little Light Along the Way) — ruang tenang untuk merapikan cerita dan menemukan bantuan yang cocok. Nonklinis, Dual-Mode (Tamu & Terhubung).",
  icons: {
    icon: [
      { url: "/lira/icons/favicon.svg", type: "image/svg+xml" },
      { url: "/lira/icons/lira-icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/lira/icons/lira-icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/lira/icons/lira-icon-180.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#F4EFE6",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-depth="0"
      className={`h-full ${newsreader.variable} ${playfairDisplay.variable} ${plusJakartaSans.variable}`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#konten-utama"
          className="visually-hidden fixed top-3 left-3 z-50 rounded-[8px] px-4 py-3 text-[0.9375rem] font-semibold"
          style={{
            background: "var(--mustard)",
            color: "var(--text-primary)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          Lewati ke isi
        </a>

        <DepthSync />
        <SplashScreen />
        <AppHeader />

        <main className="relative z-[1] mx-auto w-full max-w-[1140px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>

        <AppFooter />
        <HelpSheet />
      </body>
    </html>
  );
}
