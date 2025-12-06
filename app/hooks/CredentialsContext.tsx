"use client";

import { createContext, useContext, ReactNode } from "react";
import { useCredentials } from "./useCredentials";
import { Credential } from "./useCredentials";

interface CredentialsContextType {
  credentials: Credential[];
  isLoading: boolean;
  addCredential: (credentialData: Omit<Credential, "id">) => Credential;
  removeCredential: (id: string) => void;
  getCredential: (id: string) => Credential | undefined;
  updateCredential: (id: string, credentialData: Partial<Omit<Credential, "id">>) => void;
}

const CredentialsContext = createContext<CredentialsContextType | undefined>(undefined);

export function CredentialsProvider({ children }: { children: ReactNode }) {
  const credentialsData = useCredentials();
  
  return (
    <CredentialsContext.Provider value={credentialsData}>
      {children}
    </CredentialsContext.Provider>
  );
}

export function useCredentialsContext() {
  const context = useContext(CredentialsContext);
  if (context === undefined) {
    throw new Error("useCredentialsContext must be used within a CredentialsProvider");
  }
  return context;
}

