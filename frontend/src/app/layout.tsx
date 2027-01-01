import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "./components/Header";
import { QuickAddProvider } from "./components/QuickAddProvider";

export const metadata: Metadata = {
  title: { default: "Media Tracker: movies, shows, games and books in one library", template: "%s · Media Tracker" },
  description: "Keep a personal library of the movies, shows, games, and books that shape your taste.",
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex flex-col">
        <QuickAddProvider>
          <Header />
          {/* The phone tab bar is fixed, so signed-in pages keep clear of it. */}
          <main className="page-shell flex-1 max-lg:pb-28">{children}</main>
        </QuickAddProvider>
      </body>
    </html>
  );
}
