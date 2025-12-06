"use client";

import { useState } from "react";
import { Plus, Pencil, Server, Loader2, Trash2 } from "lucide-react";
import ServerForm, { ServerFormData } from "./ServerForm";
import { useServersContext } from "../../hooks/ServersContext";
import { Server as ServerType } from "../../hooks/useServers";
import { useSSHConnection } from "../../hooks/SSHConnectionContext";

export default function ServersSection() {
  const [showForm, setShowForm] = useState(false);
  const [serverToEdit, setServerToEdit] = useState<ServerType | null>(null);
  const [connectingServerId, setConnectingServerId] = useState<string | null>(null);
  const { servers, isLoading, removeServer } = useServersContext();
  const { connectToServer } = useSSHConnection();

  const handleAddServer = () => {
    setServerToEdit(null);
    setShowForm(true);
  };

  const handleEditServer = (server: ServerType, e: React.MouseEvent) => {
    e.stopPropagation();
    setServerToEdit(server);
    setShowForm(true);
  };

  const handleDeleteServer = (server: ServerType, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Êtes-vous sûr de vouloir supprimer "${server.name}" ?`)) {
      removeServer(server.id);
    }
  };

  const handleFormClose = () => {
    setShowForm(false);
    setServerToEdit(null);
  };

  const handleFormSubmit = (serverData: ServerFormData) => {
    // Le serveur est déjà ajouté/modifié via le hook dans ServerForm
    setShowForm(false);
    setServerToEdit(null);
  };

  const handleServerClick = async (server: ServerType) => {
    // Ne pas permettre plusieurs connexions simultanées pour le même serveur
    if (connectingServerId === server.id) {
      return;
    }

    setConnectingServerId(server.id);
    try {
      await connectToServer({
        id: server.id,
        name: server.name,
        ip: server.ip,
        sshPort: server.sshPort,
        username: server.username,
        authType: server.authType,
        password: server.password,
        sshKey: server.sshKey,
      });
    } catch (error) {
      console.error("Error connecting to server:", error);
    } finally {
      setConnectingServerId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Bouton pour ajouter un serveur */}
      <div className="p-3 border-b border-[#3e3e42]">
        <button
          onClick={handleAddServer}
          className="w-full px-3 py-2 text-xs font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-md transition-colors flex items-center gap-2 justify-center shadow-sm"
        >
          <Plus size={14} />
          <span>Ajouter un serveur</span>
        </button>
      </div>

      {/* Formulaire d'ajout/modification */}
      {showForm && (
        <ServerForm
          onClose={handleFormClose}
          onSubmit={handleFormSubmit}
          serverToEdit={serverToEdit || undefined}
        />
      )}

      {/* Liste des serveurs */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={16} className="animate-spin text-gray-400" />
            <span className="ml-2 text-xs text-gray-400">Chargement...</span>
          </div>
        ) : servers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 px-4">
            <Server size={32} className="text-gray-500 mb-2" />
            <p className="text-xs text-gray-400 text-center">Aucun serveur</p>
            <p className="text-xs text-gray-500 text-center mt-1">Ajoutez votre premier serveur</p>
          </div>
        ) : (
          <div className="p-2">
            <ul className="space-y-1">
              {servers.map((server) => {
                const isConnecting = connectingServerId === server.id;
                return (
                  <li key={server.id}>
                    <div className="group relative">
                      <div
                        onClick={() => !isConnecting && handleServerClick(server)}
                        className={`w-full text-left px-3 py-2.5 rounded-md transition-all duration-150 ${
                          isConnecting
                            ? "bg-blue-500/20 border border-blue-500/30 cursor-wait"
                            : "bg-[#2d2d30] hover:bg-[#3e3e42] border border-transparent hover:border-[#3e3e42] cursor-pointer"
                        }`}
                        title={isConnecting ? "Connexion en cours..." : `Se connecter à ${server.name}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`flex-shrink-0 ${isConnecting ? "text-blue-400" : "text-gray-400"}`}>
                            {isConnecting ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Server size={14} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium truncate ${
                              isConnecting ? "text-blue-300" : "text-gray-200"
                            }`}>
                              {isConnecting ? "Connexion..." : server.name}
                            </p>
                            {!isConnecting && (
                              <p className="text-xs text-gray-500 truncate mt-0.5">
                                {server.ip}:{server.sshPort}
                              </p>
                            )}
                          </div>
                          {!isConnecting && (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => handleEditServer(server, e)}
                                className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded transition-all flex-shrink-0"
                                title="Modifier le serveur"
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                onClick={(e) => handleDeleteServer(server, e)}
                                className="p-1 text-gray-400 hover:text-red-400 hover:bg-[#3e3e42] rounded transition-all flex-shrink-0"
                                title="Supprimer le serveur"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

