"use client";

import { createContext, useContext, ReactNode } from "react";

interface SSHConnectionContextType {
  connectToServer: (server: {
    id: string;
    name: string;
    ip: string;
    sshPort: number;
    username: string;
    authType: "password" | "sshkey";
    password?: string;
    sshKey?: string;
  }) => Promise<void>;
}

const SSHConnectionContext = createContext<SSHConnectionContextType | undefined>(undefined);

export function SSHConnectionProvider({ children, onConnectToServer }: { children: ReactNode; onConnectToServer: (server: any) => Promise<void> }) {
  return (
    <SSHConnectionContext.Provider value={{ connectToServer: onConnectToServer }}>
      {children}
    </SSHConnectionContext.Provider>
  );
}

export function useSSHConnection() {
  const context = useContext(SSHConnectionContext);
  if (context === undefined) {
    throw new Error("useSSHConnection must be used within a SSHConnectionProvider");
  }
  return context;
}

