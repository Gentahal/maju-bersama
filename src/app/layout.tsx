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
import { VoiceRouteGuard } from "@/components/layout/voice-route-guard";
import { HelpSheet } from "@/components/safety/help-sheet";

export const metadata: Metadata = {
  title: {
    default: "LIRA (A Little Light Along the Way)",
    template: "%s · LIRA",
  },
  description:
    "Cerita ke Lira, dapat ringkasan, lalu pilih langkah berikutnya, termasuk ke psikolog. Bukan pengganti psikolog.",
  icons: {
    icon: [
      { url: "/lira/icons/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/lira/icons/favicon.svg",
    apple: "/lira/icons/favicon.svg",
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
      suppressHydrationWarning
      className={`h-full ${newsreader.variable} ${playfairDisplay.variable} ${plusJakartaSans.variable}`}
    >
      <body className="flex min-h-full flex-col">
        {/* Lewati splash di halaman selain beranda dan setelah dilihat sekali (sebelum cat pertama). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.pathname!=='/'||sessionStorage.getItem('lira-splash-seen'))document.documentElement.setAttribute('data-no-splash','1')}catch(e){}",
          }}
        />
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
        <VoiceRouteGuard />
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
