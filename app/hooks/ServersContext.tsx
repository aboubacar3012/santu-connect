"use client";

import { createContext, useContext, ReactNode } from "react";
import { useServers } from "./useServers";
import { Server } from "./useServers";
import { ServerFormData } from "../components/ServersSection/ServerForm";

interface ServersContextType {
  servers: Server[];
  isLoading: boolean;
  addServer: (serverData: ServerFormData) => Server;
  removeServer: (id: string) => void;
  getServer: (id: string) => Server | undefined;
  updateServer: (id: string, serverData: Partial<ServerFormData>) => void;
}

const ServersContext = createContext<ServersContextType | undefined>(undefined);

export function ServersProvider({ children }: { children: ReactNode }) {
  const serversData = useServers();
  
  return (
    <ServersContext.Provider value={serversData}>
      {children}
    </ServersContext.Provider>
  );
}

export function useServersContext() {
  const context = useContext(ServersContext);
  if (context === undefined) {
    throw new Error("useServersContext must be used within a ServersProvider");
  }
  return context;
}

