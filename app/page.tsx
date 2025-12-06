"use client";

import { useState } from "react";
import TerminalComponent from "./components/Terminal";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";

export interface Tab {
  id: string;
  number: number;
  name: string;
}

export default function Home() {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: "1", number: 1, name: "Terminal" }
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("1");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  const handleNewTab = () => {
    const newNumber = tabs.length + 1;
    const newTab: Tab = {
      id: Date.now().toString(),
      number: newNumber,
      name: newNumber === 1 ? "Terminal" : `Terminal ${newNumber}`
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  const handleCloseTab = (tabId: string) => {
    if (tabs.length === 1) {
      // Ne pas fermer le dernier onglet
      return;
    }
    
    // Fermer le terminal de l'onglet avant de le supprimer
    if (typeof window !== "undefined" && window.electronAPI) {
      window.electronAPI.terminal.close(tabId);
    }
    
    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);
    
    // Si l'onglet fermé était actif, activer le précédent ou le suivant
    if (activeTabId === tabId) {
      const closedIndex = tabs.findIndex(tab => tab.id === tabId);
      const newActiveIndex = closedIndex > 0 ? closedIndex - 1 : 0;
      setActiveTabId(newTabs[newActiveIndex].id);
    }
  };

  const activeTab = tabs.find(tab => tab.id === activeTabId) || tabs[0];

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
      <Sidebar 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      
      {/* Rendre tous les terminaux mais n'afficher que celui de l'onglet actif */}
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={activeTabId === tab.id ? "fixed inset-0" : "hidden"}
          style={isSidebarOpen ? { left: "192px" } : {}}
        >
          <TerminalComponent tabId={tab.id} />
        </div>
      ))}
    </>
  );
}
