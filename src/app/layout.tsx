import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { DepthSync } from "@/components/layout/depth-sync";
import { HelpSheet } from "@/components/safety/help-sheet";

export const metadata: Metadata = {
  title: {
    default: "Jembatan Curhat",
    template: "%s · Jembatan Curhat",
  },
  description:
    "Ruang tenang untuk merapikan cerita dan menemukan bantuan yang cocok. Nonklinis, tanpa akun.",
};

export const viewport: Viewport = {
  themeColor: "#164C69",
  colorScheme: "dark",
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
    <html lang="id" data-depth="0" className="h-full">
      <body className="flex min-h-full flex-col">
        <a
          href="#konten-utama"
          className="visually-hidden fixed top-3 left-3 z-50 rounded-[10px] px-4 py-3 text-[0.9375rem] font-semibold"
          style={{ background: "var(--amber)", color: "var(--ink)" }}
        >
          Lewati ke isi
        </a>

        <DepthSync />
        <AppHeader />

        <main className="relative z-[1] mx-auto w-full max-w-[1040px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>

        <AppFooter />
        <HelpSheet />
      </body>
    </html>
  );
}
