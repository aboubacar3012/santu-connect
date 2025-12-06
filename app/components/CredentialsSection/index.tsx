"use client";

import { useState } from "react";
import { Plus, Pencil, Key, Lock, Trash2 } from "lucide-react";
import CredentialForm from "./CredentialForm";
import { useCredentialsContext } from "../../hooks/CredentialsContext";
import { Credential } from "../../hooks/useCredentials";

export default function CredentialsSection() {
  const [showForm, setShowForm] = useState(false);
  const [credentialToEdit, setCredentialToEdit] = useState<Credential | null>(null);
  const { credentials, isLoading, removeCredential } = useCredentialsContext();

  const handleAddCredential = () => {
    setCredentialToEdit(null);
    setShowForm(true);
  };

  const handleEditCredential = (credential: Credential, e: React.MouseEvent) => {
    e.stopPropagation();
    setCredentialToEdit(credential);
    setShowForm(true);
  };

  const handleDeleteCredential = (credential: Credential, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Êtes-vous sûr de vouloir supprimer "${credential.name}" ?`)) {
      removeCredential(credential.id);
    }
  };

  const handleFormClose = () => {
    setShowForm(false);
    setCredentialToEdit(null);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Bouton pour ajouter un credential */}
      <div className="p-3 border-b border-[#3e3e42]">
        <button
          onClick={handleAddCredential}
          className="w-full px-3 py-2 text-xs font-medium text-white bg-green-500 hover:bg-green-600 rounded-md transition-colors flex items-center gap-2 justify-center shadow-sm"
        >
          <Plus size={14} />
          <span>Ajouter un credential</span>
        </button>
      </div>

      {/* Formulaire d'ajout/modification */}
      {showForm && (
        <CredentialForm
          onClose={handleFormClose}
          credentialToEdit={credentialToEdit || undefined}
        />
      )}

      {/* Liste des credentials */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <span className="text-xs text-gray-400">Chargement...</span>
          </div>
        ) : credentials.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 px-4">
            <Key size={32} className="text-gray-500 mb-2" />
            <p className="text-xs text-gray-400 text-center">Aucun credential</p>
            <p className="text-xs text-gray-500 text-center mt-1">Ajoutez votre premier credential</p>
          </div>
        ) : (
          <div className="p-2">
            <ul className="space-y-1">
              {credentials.map((credential) => (
                <li key={credential.id}>
                  <div className="group relative">
                    <div className="w-full text-left px-3 py-2.5 rounded-md bg-[#2d2d30] hover:bg-[#3e3e42] border border-transparent hover:border-[#3e3e42] transition-all duration-150">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-shrink-0 text-gray-400">
                          {credential.type === "sshkey" ? (
                            <Key size={14} />
                          ) : (
                            <Lock size={14} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-200 truncate">
                            {credential.name}
                          </p>
                          {credential.description && (
                            <p className="text-xs text-gray-500 truncate mt-0.5">
                              {credential.description}
                            </p>
                          )}
                          <p className="text-xs text-gray-500 truncate mt-0.5">
                            {credential.type === "sshkey" ? "Clé SSH" : `User: ${credential.username || "N/A"}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => handleEditCredential(credential, e)}
                            className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded transition-all"
                            title="Modifier"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            onClick={(e) => handleDeleteCredential(credential, e)}
                            className="p-1 text-gray-400 hover:text-red-400 hover:bg-[#3e3e42] rounded transition-all"
                            title="Supprimer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

