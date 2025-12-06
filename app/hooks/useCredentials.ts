"use client";

import { useState, useEffect } from "react";

// Interface pour une clé SSH/Credential
export interface Credential {
  id: string;
  name: string;
  type: "sshkey" | "password";
  sshKey?: string;
  password?: string;
  username?: string;
  description?: string;
}

const STORAGE_KEY = "santu-connect-credentials";

/**
 * Hook personnalisé pour gérer les credentials (clés SSH, mots de passe) dans le localStorage
 */
export function useCredentials() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Charger les credentials depuis le localStorage au montage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedCredentials = JSON.parse(stored) as Credential[];
        setCredentials(parsedCredentials);
      }
    } catch (error) {
      console.error("Error loading credentials from localStorage:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sauvegarder les credentials dans le localStorage à chaque modification
  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
      } catch (error) {
        console.error("Error saving credentials to localStorage:", error);
      }
    }
  }, [credentials, isLoading]);

  /**
   * Ajouter un nouveau credential
   */
  const addCredential = (credentialData: Omit<Credential, "id">) => {
    const newCredential: Credential = {
      ...credentialData,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    };
    setCredentials((prev) => [...prev, newCredential]);
    return newCredential;
  };

  /**
   * Supprimer un credential par son ID
   */
  const removeCredential = (id: string) => {
    setCredentials((prev) => prev.filter((cred) => cred.id !== id));
  };

  /**
   * Récupérer un credential par son ID
   */
  const getCredential = (id: string): Credential | undefined => {
    return credentials.find((cred) => cred.id === id);
  };

  /**
   * Mettre à jour un credential
   */
  const updateCredential = (id: string, credentialData: Partial<Omit<Credential, "id">>) => {
    setCredentials((prev) =>
      prev.map((cred) =>
        cred.id === id ? { ...cred, ...credentialData } : cred
      )
    );
  };

  return {
    credentials,
    isLoading,
    addCredential,
    removeCredential,
    getCredential,
    updateCredential,
  };
}

