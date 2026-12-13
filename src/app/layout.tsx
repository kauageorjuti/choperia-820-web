import type { Metadata } from "next";
import "./globals.css";
import { Young_Serif, Instrument_Sans } from "next/font/google";

const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Young_Serif({ subsets: ["latin"], variable: "--font-display", weight: "400", display: "swap" });

export const metadata: Metadata = {
  title: "Choperia 820 - Admin",
  description: "Painel Administrativo da Choperia 820",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`h-full antialiased ${body.variable} ${display.variable}`}>
      <body className="min-h-full w-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
