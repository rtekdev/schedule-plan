import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Konto"
};

export default function KontoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
