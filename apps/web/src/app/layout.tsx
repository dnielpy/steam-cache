import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";

import { Providers } from "@/components/Providers";
import { Shell } from "@/components/Shell";

import "./globals.css";

// Segoe UI first, as in Orus; Inter where it is not installed
const inter = Inter({ variable: "--font-web", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Game Center", template: "%s · Game Center" },
  description: "La caché de Steam de casa: biblioteca y cola de descargas",
};

export const viewport: Viewport = { themeColor: "#16181b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
