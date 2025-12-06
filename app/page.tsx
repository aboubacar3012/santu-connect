"use client";

import { useState } from "react";
import TerminalComponent from "./components/Terminal";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import SFTPExplorer from "./components/SFTPExplorer";

export interface Tab {
  id: string;
  number: number;
  name: string;
  type: "terminal" | "sftp";
}

export default function Home() {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: "sftp", number: 0, name: "SFTP", type: "sftp" },
    { id: "1", number: 1, name: "Terminal", type: "terminal" },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("1");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

  const handleNewTab = () => {
    // Compter seulement les onglets terminaux (exclure SFTP)
    const terminalTabs = tabs.filter((tab) => tab.type === "terminal");
    const newNumber = terminalTabs.length + 1;
    const newTab: Tab = {
      id: Date.now().toString(),
      number: newNumber,
      name: newNumber === 1 ? "Terminal" : `Terminal ${newNumber}`,
      type: "terminal",
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  const handleCloseTab = (tabId: string) => {
    // Ne pas fermer l'onglet SFTP
    if (tabId === "sftp") {
      return;
    }

    // Compter seulement les onglets terminaux
    const terminalTabs = tabs.filter((tab) => tab.type === "terminal");
    if (terminalTabs.length === 1) {
      // Ne pas fermer le dernier onglet terminal
      return;
    }

    // Fermer le terminal de l'onglet avant de le supprimer
    if (typeof window !== "undefined" && window.electronAPI) {
      window.electronAPI.terminal.close(tabId);
    }

    const newTabs = tabs.filter((tab) => tab.id !== tabId);
    setTabs(newTabs);

    // Si l'onglet fermé était actif, activer le précédent ou le suivant
    if (activeTabId === tabId) {
      const closedIndex = tabs.findIndex((tab) => tab.id === tabId);
      const newActiveIndex = closedIndex > 0 ? closedIndex - 1 : 0;
      setActiveTabId(newTabs[newActiveIndex].id);
    }
  };

  const activeTab = tabs.find((tab) => tab.id === activeTabId) || tabs[0];

  return (
    <>
      <Header
        tabs={tabs}
        activeTabId={activeTabId}
        onNewTab={handleNewTab}
        onCloseTab={handleCloseTab}
        onSelectTab={setActiveTabId}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isSidebarOpen={isSidebarOpen}
      />

      {/* Panneau latéral */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Afficher SFTP ou Terminal selon l'onglet actif */}
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={activeTabId === tab.id ? "fixed inset-0" : "hidden"}
          style={
            isSidebarOpen ? { left: "192px", top: "40px" } : { top: "40px" }
          }
        >
          {tab.type === "sftp" ? (
            <SFTPExplorer />
          ) : (
            <TerminalComponent tabId={tab.id} />
          )}
        </div>
      ))}
    </>
  );
}
