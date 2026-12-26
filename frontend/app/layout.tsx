import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SightAhead | Road Safety Command Center",
  description: "Software simulation for roadside hazard detection and early warning."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
