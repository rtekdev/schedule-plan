import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cele"
};

export default function CeleLayout({ children }: { children: React.ReactNode }) {
  return children;
}
