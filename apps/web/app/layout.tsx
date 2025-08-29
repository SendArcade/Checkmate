import "./globals.css";
import { Header } from "./header";
import { SolanaProvider } from "@/components/solana-provider";
import { Toaster } from "@/components/ui/sonner";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";

dayjs.extend(relativeTime);

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Chess on Solana",
  description: "Play chess, compete, and win SOL on the Solana blockchain",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${openSans.variable} antialiased min-h-screen w-full`}>
        <SolanaProvider>
          <Header />
          {children}
        </SolanaProvider>
        <Toaster />
      </body>
    </html>
  );
}
