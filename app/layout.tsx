import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ServersProvider } from "./hooks/ServersContext";
import { CredentialsProvider } from "./hooks/CredentialsContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Santu Connect",
  description: "Santu Connect",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ServersProvider>
          <CredentialsProvider>
            {children}
          </CredentialsProvider>
        </ServersProvider>
      </body>
    </html>
  );
}
