import "./globals.css";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { ThemeBootstrap } from "@/components/theme-bootstrap";
import { Toaster } from "@/components/ui/toaster";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";

const sansFont = localFont({
  src: [
    {
      path: "./fonts/LiberationSans-Regular.ttf",
      weight: "400",
      style: "normal"
    },
    {
      path: "./fonts/LiberationSans-Bold.ttf",
      weight: "700",
      style: "normal"
    }
  ],
  variable: "--font-sans",
  display: "swap"
});

const displayFont = localFont({
  src: [
    {
      path: "./fonts/DejaVuSerif.ttf",
      weight: "400",
      style: "normal"
    },
    {
      path: "./fonts/DejaVuSerif-Bold.ttf",
      weight: "700",
      style: "normal"
    }
  ],
  variable: "--font-display",
  display: "swap"
});

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} | Strona główna`,
    template: `${APP_NAME} | %s`
  },
  description: APP_TAGLINE
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <body className={`${sansFont.variable} ${displayFont.variable}`}>
        <ThemeBootstrap />
        <div className="app-shell-bg min-h-screen transition-colors">{children}</div>
        <Toaster />
      </body>
    </html>
  );
}
