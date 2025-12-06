"use client";

import type { Tab } from "../page";
import { PanelLeft, PanelLeftOpen, FolderTree } from "lucide-react";

interface HeaderProps {
  tabs: Tab[];
  activeTabId: string;
  onNewTab: () => void;
  onCloseTab: (tabId: string) => void;
  onSelectTab: (tabId: string) => void;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

export default function Header({ tabs, activeTabId, onNewTab, onCloseTab, onSelectTab, onToggleSidebar, isSidebarOpen }: HeaderProps) {
  // Séparer les onglets SFTP et Terminal
  const sftpTab = tabs.find(tab => tab.type === "sftp");
  const terminalTabs = tabs.filter(tab => tab.type === "terminal");
  return (
    <div 
      className="fixed top-0 left-0 right-0 z-50 bg-[#252526] border-b border-[#3e3e42] h-10 flex items-center justify-between transition-all duration-200"
      style={isSidebarOpen ? { left: "256px" } : {}}
    >
      <div className="flex items-center justify-start flex-1 px-2 gap-1 overflow-x-auto">
        {/* Bouton pour ouvrir/fermer le panneau latéral */}
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className={`p-1.5 text-gray-400 hover:text-white hover:bg-[#3e3e42]/50 rounded-md transition-colors mr-1 ${
              isSidebarOpen ? "bg-[#252526] text-white" : ""
            }`}
            title={isSidebarOpen ? "Fermer le panneau" : "Ouvrir le panneau"}
          >
            {isSidebarOpen ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeft size={16} />
            )}
          </button>
        )}
        
        {/* Onglet SFTP à gauche */}
        {/* L'onglet SFTP ne peut pas être fermé */}
        {/* {sftpTab && (
          <div
            className={`flex items-center gap-1 px-3 py-1.5 rounded-t-md transition-colors min-w-fit ${
              activeTabId === sftpTab.id
                ? "bg-[#1e1e1e] text-white border-t border-x border-[#3e3e42]"
                : "bg-[#3e3e42] text-gray-400 hover:text-white hover:bg-[#3e3e42]/80"
            }`}
          >
            <button
              onClick={() => onSelectTab(sftpTab.id)}
              className="flex items-center gap-1.5 text-sm font-medium whitespace-nowrap"
            >
              <FolderTree size={14} className="flex-shrink-0" />
              <span>{sftpTab.name}</span>
            </button>

          </div>
        )} */}
        
        {/* Liste des onglets Terminal */}
        {terminalTabs.map((tab) => (
          <div
            key={tab.id}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-t-md transition-colors min-w-fit ${
              activeTabId === tab.id
                ? "bg-[#1e1e1e] text-white border-t border-x border-[#3e3e42]"
                : "bg-[#3e3e42] text-gray-400 hover:text-white hover:bg-[#3e3e42]/80"
            }`}
          >
            <button
              onClick={() => onSelectTab(tab.id)}
              className="flex items-center gap-1.5 text-sm font-medium whitespace-nowrap"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="flex-shrink-0"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M6 8h.01" />
                <path d="M6 12h.01" />
                <path d="M6 16h.01" />
                <path d="M10 8h4" />
                <path d="M10 12h4" />
                <path d="M10 16h4" />
              </svg>
              <span>{tab.name}</span>
            </button>
            {terminalTabs.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className="ml-1 p-0.5 hover:bg-[#3e3e42] rounded transition-colors"
                title="Fermer l'onglet"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        ))}

        {/* Bouton pour ouvrir un nouvel onglet Terminal */}
        <button
          onClick={onNewTab}
          className="p-1.5 text-gray-400 hover:text-white hover:bg-[#3e3e42]/50 rounded-md transition-colors ml-1"
          title="Nouvel onglet Terminal"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

