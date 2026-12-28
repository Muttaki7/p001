import type { Metadata, Viewport } from "next";
import "./globals.css";
import { demoMode } from "../lib/demo";

// DEMO_MODE is read when the page is served, not when it is built.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "ERP", description: "Enterprise Resource Planning", manifest: "/manifest.webmanifest", icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#4f46e5" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script src="/boot.js" /><script src="/tilt.js" defer /></head>
      <body>
        {children}
        {/* Public demo only: reports visited pages to the Vibe96 bar that frames it. */}
        {demoMode() && <script src="https://vibe96.com/js/v96-demo.js" defer />}
      </body>
    </html>
  );
}
