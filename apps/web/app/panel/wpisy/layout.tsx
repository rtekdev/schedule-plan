import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wpisy"
};

export default function WpisyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
