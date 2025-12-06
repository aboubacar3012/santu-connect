"use client";

import { useState } from "react";
import { X, Server, Key } from "lucide-react";
import ServersSection from "./ServersSection";
import CredentialsSection from "./CredentialsSection";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

type SectionType = "servers" | "credentials";

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const [activeSection, setActiveSection] = useState<SectionType>("servers");

  if (!isOpen) return null;

  return (
    <>
      {/* Panneau latéral - affichage persistant */}
      <div className="fixed top-0 left-0 h-full w-64 bg-[#252526] border-r border-[#3e3e42] z-50 flex flex-col shadow-lg">
        {/* En-tête du panneau */}
        <div className="h-10 flex items-center justify-between px-3 border-b border-[#3e3e42] bg-[#2d2d30]">
          <h2 className="text-xs font-semibold text-white uppercase tracking-wider">Ressources</h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded transition-colors"
            title="Fermer le panneau"
          >
            <X size={14} />
          </button>
        </div>

        {/* Navigation par onglets */}
        <div className="flex border-b border-[#3e3e42] bg-[#2d2d30]">
          <button
            onClick={() => setActiveSection("servers")}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
              activeSection === "servers"
                ? "text-white bg-[#252526] border-b-2 border-blue-500"
                : "text-gray-400 hover:text-gray-300 hover:bg-[#252526]"
            }`}
          >
            <Server size={12} />
            <span>Serveurs</span>
          </button>
          <button
            onClick={() => setActiveSection("credentials")}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
              activeSection === "credentials"
                ? "text-white bg-[#252526] border-b-2 border-green-500"
                : "text-gray-400 hover:text-gray-300 hover:bg-[#252526]"
            }`}
          >
            <Key size={12} />
            <span>Credentials</span>
          </button>
        </div>

        {/* Contenu du panneau */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {activeSection === "servers" ? (
            <ServersSection />
          ) : (
            <CredentialsSection />
          )}
        </div>
      </div>
    </>
  );
}

