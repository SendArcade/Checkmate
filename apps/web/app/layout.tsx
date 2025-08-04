import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Toaster } from "@/components/ui/sonner";
import { SolanaProvider } from "@/components/solana-provider";
import "./globals.css";
import { Header } from "./header";

dayjs.extend(relativeTime);

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Chess on Solana",
  description: "Play chess, compete, and win SOL on the Solana blockchain",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen w-full bg-gray-50`}
      >
        <SolanaProvider>
          <Header />
          {children}
        </SolanaProvider>
        <Toaster />
      </body>
    </html>
  );
}
