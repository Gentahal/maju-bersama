import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { EmergencyDock } from "@/components/safety/emergency-dock";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Jembatan Curhat — Jembatan dari Curhat ke Konselor",
    template: "%s | Jembatan Curhat",
  },
  description:
    "Web app pendengar nonklinis berbahasa Indonesia yang membantu mahasiswa merapikan cerita dan menemukan layanan dukungan profesional.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#konten-utama"
          className="visually-hidden fixed top-3 left-3 z-50 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-[#07131f] shadow-lg"
        >
          Lewati ke konten utama
        </a>

        <AppHeader />

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 pb-24 sm:px-6">
          {children}
        </main>

        <AppFooter />
        <EmergencyDock />
      </body>
    </html>
  );
}
