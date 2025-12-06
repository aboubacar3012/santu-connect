"use client";

import { useState } from "react";
import { X, Key, Lock } from "lucide-react";
import { useCredentialsContext } from "../../hooks/CredentialsContext";
import { Credential } from "../../hooks/useCredentials";

interface CredentialFormProps {
  onClose: () => void;
  credentialToEdit?: Credential;
}

export default function CredentialForm({ onClose, credentialToEdit }: CredentialFormProps) {
  const { addCredential, updateCredential } = useCredentialsContext();
  const [formData, setFormData] = useState(() => {
    if (credentialToEdit) {
      return {
        name: credentialToEdit.name || "",
        sshKey: credentialToEdit.sshKey || "",
        password: credentialToEdit.password || "",
        username: credentialToEdit.username || "",
        description: credentialToEdit.description || "",
      };
    }
    return {
      name: "",
      sshKey: "",
      password: "",
      username: "",
      description: "",
    };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation : au moins un des deux (SSH Key ou Password) doit être rempli
    if (!formData.sshKey && !formData.password) {
      alert("Veuillez remplir au moins la clé SSH ou le mot de passe");
      return;
    }

    // Déterminer le type automatiquement selon ce qui est rempli
    // Si les deux sont remplis, on privilégie sshkey
    const type: "sshkey" | "password" = formData.sshKey ? "sshkey" : "password";
    
    const credentialData = {
      name: formData.name,
      type,
      username: formData.username,
      ...(formData.sshKey && { sshKey: formData.sshKey }),
      ...(formData.password && { password: formData.password }),
      ...(formData.description && { description: formData.description }),
    };

    if (credentialToEdit?.id) {
      updateCredential(credentialToEdit.id, credentialData);
    } else {
      addCredential(credentialData);
    }
    
    onClose();
  };

  return (
    <>
      {/* Overlay avec opacité faible */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />
      
      {/* Modal centré */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-[#252526] border border-[#3e3e42] rounded-lg p-4 w-full max-w-md max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Key size={16} className="text-blue-400" />
              <h3 className="text-base font-semibold text-white">
                {credentialToEdit ? "Modifier le credential" : "Nouveau credential"}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded transition-colors"
              title="Fermer"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Nom</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="Mon credential"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Username</label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="root"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                SSH Key <span className="text-gray-500">(optionnel)</span>
              </label>
              <textarea
                value={formData.sshKey}
                onChange={(e) => setFormData({ ...formData, sshKey: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-xs focus:outline-none focus:border-blue-500 font-mono"
                placeholder="-----BEGIN RSA PRIVATE KEY-----..."
                rows={3}
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Password <span className="text-gray-500">(optionnel)</span>
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="••••••••"
              />
            </div>

            <div className="text-xs text-gray-500 bg-[#1e1e1e] border border-[#3e3e42] rounded p-2">
              <p className="flex items-center gap-1">
                <Lock size={12} />
                Au moins un des deux (SSH Key ou Password) doit être rempli
              </p>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Description (optionnel)</label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="Description du credential"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-3 py-2 text-xs text-gray-300 bg-[#1e1e1e] border border-[#3e3e42] rounded hover:bg-[#2d2d30] transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="flex-1 px-3 py-2 text-xs text-white bg-blue-500 rounded hover:bg-blue-600 transition-colors"
              >
                {credentialToEdit ? "Modifier" : "Ajouter"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

