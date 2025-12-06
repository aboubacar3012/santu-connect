"use client";

import { useState } from "react";
import { X, Server, Key, Lock } from "lucide-react";
import { useServersContext } from "../../hooks/ServersContext";
import { useCredentialsContext } from "../../hooks/CredentialsContext";

interface ServerFormProps {
  onClose: () => void;
  onSubmit?: (serverData: ServerFormData) => void;
  serverToEdit?: ServerFormData & { id?: string };
}

export interface ServerFormData {
  name: string;
  ip: string;
  sshPort: number;
  username: string;
  authType: "password" | "sshkey";
  password?: string;
  sshKey?: string;
}

export default function ServerForm({ onClose, onSubmit, serverToEdit }: ServerFormProps) {
  const { addServer, updateServer } = useServersContext();
  const { credentials } = useCredentialsContext();
  const [selectedCredentialId, setSelectedCredentialId] = useState<string>("");
  const [formData, setFormData] = useState<ServerFormData>(() => {
    // Si on édite un serveur, pré-remplir le formulaire
    if (serverToEdit) {
      return {
        name: serverToEdit.name || "",
        ip: serverToEdit.ip || "",
        sshPort: serverToEdit.sshPort || 22,
        username: serverToEdit.username || "",
        authType: serverToEdit.authType || "password",
        password: serverToEdit.password || "",
        sshKey: serverToEdit.sshKey || "",
      };
    }
    return {
      name: "",
      ip: "",
      sshPort: 22,
      username: "",
      authType: "password",
      password: "",
      sshKey: "",
    };
  });

  // Gérer la sélection d'un credential
  const handleCredentialSelect = (credentialId: string) => {
    setSelectedCredentialId(credentialId);
    
    if (credentialId) {
      const credential = credentials.find((c) => c.id === credentialId);
      if (credential) {
        setFormData((prev) => ({
          ...prev,
          username: credential.username || prev.username,
          authType: credential.type,
          ...(credential.type === "sshkey" && { sshKey: credential.sshKey || "", password: "" }),
          ...(credential.type === "password" && { password: credential.password || "", sshKey: "" }),
        }));
      }
    } else {
      // Réinitialiser les champs credentials si aucun credential n'est sélectionné
      setFormData((prev) => ({
        ...prev,
        username: "",
        password: "",
        sshKey: "",
        authType: "password",
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Lors de l'ajout d'un nouveau serveur, un credential doit être sélectionné
    if (!serverToEdit?.id && !selectedCredentialId) {
      alert("Veuillez sélectionner un credential pour ajouter un serveur");
      return;
    }
    
    // Si on édite un serveur existant
    if (serverToEdit?.id) {
      updateServer(serverToEdit.id, formData);
    } else {
      // Sinon, ajouter un nouveau serveur
      addServer(formData);
    }
    
    // Appeler le callback si fourni (pour compatibilité)
    if (onSubmit) {
      onSubmit(formData);
    }
    
    // Réinitialiser le formulaire après soumission
    setFormData({
      name: "",
      ip: "",
      sshPort: 22,
      username: "",
      authType: "password",
      password: "",
      sshKey: "",
    });
    setSelectedCredentialId("");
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
              <Server size={16} className="text-blue-400" />
              <h3 className="text-base font-semibold text-white">
                {serverToEdit ? "Modifier le serveur" : "Nouveau serveur"}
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
        {/* Informations de base - en 2 colonnes pour IP et Port */}
        <div className="space-y-2.5">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Nom</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
              placeholder="Mon serveur"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-gray-400 mb-1">IP</label>
              <input
                type="text"
                value={formData.ip}
                onChange={(e) => setFormData({ ...formData, ip: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="192.168.1.1"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">SSH Port</label>
              <input
                type="number"
                value={formData.sshPort}
                onChange={(e) => setFormData({ ...formData, sshPort: parseInt(e.target.value) || 22 })}
                className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="22"
                min="1"
                max="65535"
              />
            </div>
          </div>
        </div>

        {/* Section Credentials */}
        <div className="border-t border-[#3e3e42] pt-2.5">
          <h4 className="text-xs font-semibold text-gray-300 mb-2">Credentials</h4>
          
          <div className="space-y-2.5">
            {/* Si aucun credential n'existe, afficher un message */}
            {credentials.length === 0 ? (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded p-3 text-center">
                <p className="text-xs text-yellow-400 mb-2">
                  Aucun credential disponible. Veuillez créer un credential avant d'ajouter un serveur.
                </p>
                <p className="text-xs text-gray-400">
                  Allez dans l'onglet "Credentials" de la sidebar pour en créer un.
                </p>
              </div>
            ) : (
              <>
                {/* Sélecteur de credential existant - OBLIGATOIRE pour l'ajout */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Sélectionner un credential {!serverToEdit?.id && <span className="text-red-400">*</span>}
                  </label>
                  <select
                    value={selectedCredentialId}
                    onChange={(e) => handleCredentialSelect(e.target.value)}
                    className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                    required={!serverToEdit?.id}
                  >
                    <option value="">-- Sélectionner un credential --</option>
                    {credentials.map((cred) => (
                      <option key={cred.id} value={cred.id}>
                        {cred.name} ({cred.type === "sshkey" ? "SSH Key" : "Password"})
                      </option>
                    ))}
                  </select>
                  {selectedCredentialId && (
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                      {credentials.find((c) => c.id === selectedCredentialId)?.type === "sshkey" ? (
                        <Key size={12} />
                      ) : (
                        <Lock size={12} />
                      )}
                      Credential sélectionné
                    </p>
                  )}
                </div>

                {/* Afficher les champs de credentials manuels UNIQUEMENT lors de l'édition */}
                {serverToEdit?.id && !selectedCredentialId && (
                  <>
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

                    {/* Toggle entre Password et SSH Key */}
                    <div>
                      <label className="block text-xs text-gray-400 mb-1.5">Méthode d'authentification</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, authType: "password", sshKey: "" });
                          }}
                          className={`flex-1 px-2 py-1.5 text-xs rounded transition-colors ${
                            formData.authType === "password"
                              ? "bg-blue-500 text-white"
                              : "bg-[#1e1e1e] border border-[#3e3e42] text-gray-300 hover:bg-[#2d2d30]"
                          }`}
                        >
                          Mot de passe
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, authType: "sshkey", password: "" });
                          }}
                          className={`flex-1 px-2 py-1.5 text-xs rounded transition-colors ${
                            formData.authType === "sshkey"
                              ? "bg-blue-500 text-white"
                              : "bg-[#1e1e1e] border border-[#3e3e42] text-gray-300 hover:bg-[#2d2d30]"
                          }`}
                        >
                          SSH Key
                        </button>
                      </div>
                    </div>

                    {/* Champ Password ou SSH Key selon le choix */}
                    {formData.authType === "password" ? (
                      <div>
                        <label className="block text-xs text-gray-400 mb-1">Mot de passe</label>
                        <input
                          type="password"
                          value={formData.password || ""}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                          placeholder="••••••••"
                          required
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs text-gray-400 mb-1">SSH Key</label>
                        <textarea
                          value={formData.sshKey || ""}
                          onChange={(e) => setFormData({ ...formData, sshKey: e.target.value })}
                          className="w-full px-2 py-1.5 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-xs focus:outline-none focus:border-blue-500 font-mono"
                          placeholder="-----BEGIN RSA PRIVATE KEY-----..."
                          rows={3}
                          required
                        />
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Boutons d'action */}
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
            className="flex-1 px-3 py-2 text-xs text-white bg-blue-500 rounded hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!serverToEdit?.id && (!selectedCredentialId || credentials.length === 0)}
          >
            {serverToEdit ? "Modifier" : "Ajouter"}
          </button>
        </div>
      </form>
        </div>
      </div>
    </>
  );
}

