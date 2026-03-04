import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lista życzeń"
};

export default function ListaZyczenLayout({ children }: { children: React.ReactNode }) {
  return children;
}
