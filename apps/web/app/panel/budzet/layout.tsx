import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Budżet"
};

export default function BudzetLayout({ children }: { children: React.ReactNode }) {
  return children;
}
