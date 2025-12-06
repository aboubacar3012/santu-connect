"use client";

import { useState, useEffect } from "react";
import { ServerFormData } from "../components/ServersSection/ServerForm";

// Interface pour un serveur avec un ID unique
export interface Server extends ServerFormData {
  id: string;
}

/**
 * Hook personnalisé pour gérer les serveurs dans des fichiers chiffrés
 * Les données sont stockées dans ~/.santu-connect/servers.encrypted.json
 * Permet d'ajouter, récupérer et supprimer des serveurs
 */
export function useServers() {
  const [servers, setServers] = useState<Server[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Charger les serveurs depuis le fichier chiffré au montage
  useEffect(() => {
    const loadServers = async () => {
      try {
        if (typeof window !== "undefined" && window.electronAPI?.storage) {
          const result = await window.electronAPI.storage.readServers();
          if (result.success && result.data) {
            setServers(result.data);
          } else {
            console.error("Error loading servers:", result.error);
            setServers([]);
          }
        } else {
          // Fallback si Electron API n'est pas disponible (mode développement web)
          console.warn("Electron API not available, using empty array");
          setServers([]);
        }
      } catch (error) {
        console.error("Error loading servers from encrypted file:", error);
        setServers([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadServers();
  }, []);

  // Sauvegarder les serveurs dans le fichier chiffré à chaque modification
  useEffect(() => {
    if (!isLoading) {
      const saveServers = async () => {
        try {
          if (typeof window !== "undefined" && window.electronAPI?.storage) {
            const result = await window.electronAPI.storage.writeServers(servers);
            if (!result.success) {
              console.error("Error saving servers:", result.error);
            }
          }
        } catch (error) {
          console.error("Error saving servers to encrypted file:", error);
        }
      };

      saveServers();
    }
  }, [servers, isLoading]);

  /**
   * Ajouter un nouveau serveur
   */
  const addServer = (serverData: ServerFormData) => {
    const newServer: Server = {
      ...serverData,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    };
    setServers((prev) => [...prev, newServer]);
    return newServer;
  };

  /**
   * Supprimer un serveur par son ID
   */
  const removeServer = (id: string) => {
    setServers((prev) => prev.filter((server) => server.id !== id));
  };

  /**
   * Récupérer un serveur par son ID
   */
  const getServer = (id: string): Server | undefined => {
    return servers.find((server) => server.id === id);
  };

  /**
   * Mettre à jour un serveur
   */
  const updateServer = (id: string, serverData: Partial<ServerFormData>) => {
    setServers((prev) =>
      prev.map((server) =>
        server.id === id ? { ...server, ...serverData } : server
      )
    );
  };

  return {
    servers,
    isLoading,
    addServer,
    removeServer,
    getServer,
    updateServer,
  };
}

