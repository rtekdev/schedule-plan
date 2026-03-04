import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Symulatory"
};

export default function SymulatoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
