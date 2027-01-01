import type { Metadata } from "next";

export const metadata: Metadata = {
  // A plain title here would drop the site name from nested profile pages.
  title: { default: "Profile", template: "%s · Media Tracker" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
