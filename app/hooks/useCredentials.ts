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

/**
 * Hook personnalisé pour gérer les credentials (clés SSH, mots de passe) dans des fichiers chiffrés
 * Les données sont stockées dans ~/.santu-connect/credentials.encrypted.json
 */
export function useCredentials() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Charger les credentials depuis le fichier chiffré au montage
  useEffect(() => {
    const loadCredentials = async () => {
      try {
        if (typeof window !== "undefined" && window.electronAPI?.storage) {
          const result = await window.electronAPI.storage.readCredentials();
          if (result.success && result.data) {
            setCredentials(result.data);
          } else {
            console.error("Error loading credentials:", result.error);
            setCredentials([]);
          }
        } else {
          // Fallback si Electron API n'est pas disponible (mode développement web)
          console.warn("Electron API not available, using empty array");
          setCredentials([]);
        }
      } catch (error) {
        console.error("Error loading credentials from encrypted file:", error);
        setCredentials([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadCredentials();
  }, []);

  // Sauvegarder les credentials dans le fichier chiffré à chaque modification
  useEffect(() => {
    if (!isLoading) {
      const saveCredentials = async () => {
        try {
          if (typeof window !== "undefined" && window.electronAPI?.storage) {
            const result = await window.electronAPI.storage.writeCredentials(credentials);
            if (!result.success) {
              console.error("Error saving credentials:", result.error);
            }
          }
        } catch (error) {
          console.error("Error saving credentials to encrypted file:", error);
        }
      };

      saveCredentials();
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

