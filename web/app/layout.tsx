import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IMGW – dane klimatyczne",
  description: "Stacje synoptyczne IMGW i wykresy z danych dobowych",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
