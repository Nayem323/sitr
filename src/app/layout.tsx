import type { Metadata, Viewport } from "next";
// Hind Siliguri, self-hosted: clean Latin + full Bangla for product names and addresses.
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "./globals.css";

export const metadata: Metadata = { title: { default: "SITR", template: "%s | SITR" }, robots: { index: false } };
export const viewport: Viewport = { themeColor: "#9e2420" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
