"use client";

import { useState, useEffect } from "react";
import { ServerFormData } from "../components/ServersSection/ServerForm";

// Interface pour un serveur avec un ID unique
export interface Server extends ServerFormData {
  id: string;
}

const STORAGE_KEY = "santu-connect-servers";

/**
 * Hook personnalisé pour gérer les serveurs dans le localStorage
 * Permet d'ajouter, récupérer et supprimer des serveurs
 */
export function useServers() {
  const [servers, setServers] = useState<Server[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Charger les serveurs depuis le localStorage au montage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedServers = JSON.parse(stored) as Server[];
        setServers(parsedServers);
      }
    } catch (error) {
      console.error("Error loading servers from localStorage:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sauvegarder les serveurs dans le localStorage à chaque modification
  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(servers));
      } catch (error) {
        console.error("Error saving servers to localStorage:", error);
      }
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

