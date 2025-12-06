"use client";

import { useState } from "react";
import { Plus, Pencil } from "lucide-react";
import ServerForm, { ServerFormData } from "./ServerForm";
import { useServersContext } from "../../hooks/ServersContext";
import { Server } from "../../hooks/useServers";

export default function ServersSection() {
  const [showForm, setShowForm] = useState(false);
  const [serverToEdit, setServerToEdit] = useState<Server | null>(null);
  const { servers, isLoading } = useServersContext();

  const handleAddServer = () => {
    setServerToEdit(null);
    setShowForm(true);
  };

  const handleEditServer = (server: Server) => {
    setServerToEdit(server);
    setShowForm(true);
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

  return (
    <div>
      {/* Bouton pour ajouter un serveur */}
      <button
        onClick={handleAddServer}
        className="w-full mb-3 px-2 py-1.5 text-sm text-gray-300 bg-[#2d2d30] hover:bg-[#3e3e42] rounded transition-colors flex items-center gap-2 justify-center"
      >
        <Plus size={14} />
        <span>Ajouter un serveur</span>
      </button>

      {/* Formulaire d'ajout/modification */}
      {showForm && (
        <ServerForm
          onClose={handleFormClose}
          onSubmit={handleFormSubmit}
          serverToEdit={serverToEdit || undefined}
        />
      )}

      {/* Liste des serveurs */}
      {isLoading ? (
        <div className="text-xs text-gray-400 text-center py-2">Chargement...</div>
      ) : servers.length === 0 ? (
        <div className="text-xs text-gray-400 text-center py-2">Aucun serveur</div>
      ) : (
        <ul className="space-y-1">
          {servers.map((server) => (
            <li key={server.id}>
              <div className="flex items-center gap-1 group">
                <button className="flex-1 text-left px-2 py-1.5 text-sm text-gray-300 hover:bg-[#2d2d30] rounded transition-colors">
                  {server.name}
                </button>
                <button
                  onClick={() => handleEditServer(server)}
                  className="p-1.5 text-gray-400 hover:text-white hover:bg-[#2d2d30] rounded transition-colors opacity-0 group-hover:opacity-100"
                  title="Modifier le serveur"
                >
                  <Pencil size={12} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

