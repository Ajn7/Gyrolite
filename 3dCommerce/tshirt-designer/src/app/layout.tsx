import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "GYROLITe — Custom 3D T-Shirt Designer",
  description:
    "Design custom T-shirts and preview them live on a realistic interactive 3D shirt.",
};

/**
 * Design fonts are loaded from Google Fonts with their literal family names
 * (e.g. "Montserrat") so Fabric.js can rasterize text with them directly.
 * Keep this list in sync with DESIGN_FONTS.
 */
const GOOGLE_FONTS =
  "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700&family=Poppins:wght@400;600;700&family=Oswald:wght@400;700&family=Bebas+Neue&family=Playfair+Display:wght@400;700&family=Lobster&family=Roboto+Mono:wght@400;700&display=swap";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={GOOGLE_FONTS} />
      </head>
      <body
        className={`${inter.variable} ${plexMono.variable} font-sans bg-white text-neutral-900 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
