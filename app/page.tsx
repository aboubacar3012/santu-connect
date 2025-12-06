"use client";

import { useState } from "react";
import TerminalComponent from "./components/Terminal";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import SFTPExplorer from "./components/SFTPExplorer";
import { SSHConnectionProvider } from "./hooks/SSHConnectionContext";
import Toast from "./components/Toast";

export interface Tab {
  id: string;
  number: number;
  name: string;
  type: "terminal" | "sftp";
  sshConnectionId?: string;
}

export default function Home() {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: "sftp", number: 0, name: "SFTP", type: "sftp" },
    { id: "1", number: 1, name: "Terminal", type: "terminal" },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("1");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [toast, setToast] = useState<{ message: string; type: "error" | "success" } | null>(null);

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
      // Trouver l'onglet pour vérifier s'il a une connexion SSH
      const tabToClose = tabs.find((tab) => tab.id === tabId);
      if (tabToClose?.sshConnectionId && window.electronAPI.ssh) {
        // Fermer la connexion SSH
        window.electronAPI.ssh.disconnect(tabToClose.sshConnectionId);
      }
      // Fermer le terminal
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

  const handleConnectToServer = async (server: {
    id: string;
    name: string;
    ip: string;
    sshPort: number;
    username: string;
    authType: "password" | "sshkey";
    password?: string;
    sshKey?: string;
  }) => {
    // Vérifier que l'API Electron est disponible
    if (typeof window === "undefined" || !window.electronAPI?.ssh) {
      console.error("SSH API not available");
      return;
    }

    try {
      // Tester la connexion SSH en arrière-plan
      const result = await window.electronAPI.ssh.connect({
        host: server.ip,
        port: server.sshPort,
        username: server.username,
        authType: server.authType,
        password: server.password,
        sshKey: server.sshKey,
      });

      if (result.success && result.connectionId) {
        // Si la connexion réussit, créer un nouvel onglet avec le nom du serveur
        const terminalTabs = tabs.filter((tab) => tab.type === "terminal");
        const newNumber = terminalTabs.length + 1;
        const newTab: Tab = {
          id: Date.now().toString(),
          number: newNumber,
          name: server.name,
          type: "terminal",
          sshConnectionId: result.connectionId,
        };
        setTabs([...tabs, newTab]);
        setActiveTabId(newTab.id);
      } else {
        // Afficher une erreur via toast
        console.error("SSH connection failed:", result.error);
        setToast({
          message: `Connexion échouée : ${result.error || "Erreur inconnue"}`,
          type: "error",
        });
      }
    } catch (error) {
      console.error("Error connecting to server:", error);
      setToast({
        message: `Erreur lors de la connexion : ${error instanceof Error ? error.message : "Erreur inconnue"}`,
        type: "error",
      });
    }
  };

  return (
    <SSHConnectionProvider onConnectToServer={handleConnectToServer}>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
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
            isSidebarOpen ? { left: "256px", top: "40px" } : { top: "40px" }
          }
        >
          {tab.type === "sftp" ? (
            <SFTPExplorer />
          ) : (
            <TerminalComponent tabId={tab.id} sshConnectionId={tab.sshConnectionId} />
          )}
        </div>
      ))}
    </SSHConnectionProvider>
  );
}
