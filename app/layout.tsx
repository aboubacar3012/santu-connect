import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ServersProvider } from "./hooks/ServersContext";
import { CredentialsProvider } from "./hooks/CredentialsContext";

// Déclaration globale des types Electron API
declare global {
  interface Window {
    electronAPI?: {
      terminal: {
        create: (tabId: string) => Promise<{ success: boolean; error?: string }>;
        write: (tabId: string, data: string) => void;
        resize: (tabId: string, cols: number, rows: number) => void;
        close: (tabId: string) => void;
        onData: (callback: (tabId: string, data: string) => void) => void;
        onExit: (callback: (tabId: string, code: number) => void) => void;
        removeAllListeners: (channel: string) => void;
      };
      // APIs SFTP et Local - séparées du Terminal mais partagées dans la même interface
      sftp?: {
        connect: (config: { host: string; port?: number; username: string; password: string; privateKey?: string }) => Promise<{ success: boolean; error?: string }>;
        list: (remotePath: string) => Promise<{ success: boolean; files?: Array<{ name: string; type: "folder" | "file"; size?: string; modified?: string; permissions?: string }>; error?: string }>;
        disconnect: () => Promise<{ success: boolean; error?: string }>;
      };
      local?: {
        getHome: () => Promise<{ success: boolean; homePath?: string; error?: string }>;
        list: (localPath: string) => Promise<{ success: boolean; files?: Array<{ name: string; type: "folder" | "file"; size?: string; modified?: string; permissions?: string }>; error?: string }>;
      };
      // APIs SSH pour les connexions terminal distantes
      ssh?: {
        connect: (config: { host: string; port?: number; username: string; authType: "password" | "sshkey"; password?: string; sshKey?: string }) => Promise<{ success: boolean; error?: string; connectionId?: string }>;
        createTerminal: (connectionId: string, tabId: string) => Promise<{ success: boolean; error?: string }>;
        disconnect: (connectionId: string) => Promise<{ success: boolean; error?: string }>;
      };
      // APIs de stockage chiffré
      storage?: {
        readServers: () => Promise<{ success: boolean; data?: any[]; error?: string }>;
        writeServers: (servers: any[]) => Promise<{ success: boolean; error?: string }>;
        readCredentials: () => Promise<{ success: boolean; data?: any[]; error?: string }>;
        writeCredentials: (credentials: any[]) => Promise<{ success: boolean; error?: string }>;
      };
    };
  }
}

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
        className={`${geistSans.variable} ${geistMono.variable} bg-[#252526] antialiased`}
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
