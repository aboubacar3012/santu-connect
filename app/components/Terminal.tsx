"use client";

import { useEffect, useRef, useState } from "react";

// Importer dynamiquement xterm.js uniquement côté client
const loadXterm = async () => {
  if (typeof window !== "undefined") {
    const { Terminal } = await import("xterm");
    const { FitAddon } = await import("@xterm/addon-fit");
    // @ts-ignore
    await import("xterm/css/xterm.css");
    return { Terminal, FitAddon };
  }
  return null;
};

declare global {
  interface Window {
    electronAPI?: {
      terminal: {
        create: (tabId: string) => Promise<{ success: boolean; error?: string }>;
        write: (tabId: string, data: string) => void;
        resize: (tabId: string, cols: number, rows: number) => void;
        close: (tabId: string) => void;
        onData: (callback: (tabId: string, data: string) => void) => void;
        onExit: (callback: (tabId: string, code: number) => void) => void;
        removeAllListeners: (channel: string) => void;
      };
      // APIs SFTP et Local - séparées du Terminal mais partagées dans la même interface
      sftp?: {
        connect: (config: { host: string; port?: number; username: string; password: string; privateKey?: string }) => Promise<{ success: boolean; error?: string }>;
        list: (remotePath: string) => Promise<{ success: boolean; files?: Array<{ name: string; type: "folder" | "file"; size?: string; modified?: string; permissions?: string }>; error?: string }>;
        disconnect: () => Promise<{ success: boolean; error?: string }>;
      };
      local?: {
        getHome: () => Promise<{ success: boolean; homePath?: string; error?: string }>;
        list: (localPath: string) => Promise<{ success: boolean; files?: Array<{ name: string; type: "folder" | "file"; size?: string; modified?: string; permissions?: string }>; error?: string }>;
      };
      // APIs SSH pour les connexions terminal distantes
      ssh?: {
        connect: (config: { host: string; port?: number; username: string; authType: "password" | "sshkey"; password?: string; sshKey?: string }) => Promise<{ success: boolean; error?: string; connectionId?: string }>;
        createTerminal: (connectionId: string, tabId: string) => Promise<{ success: boolean; error?: string }>;
        disconnect: (connectionId: string) => Promise<{ success: boolean; error?: string }>;
      };
    };
  }
}

interface TerminalComponentProps {
  tabId: string;
  sshConnectionId?: string;
}

export default function TerminalComponent({ tabId, sshConnectionId }: TerminalComponentProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstanceRef = useRef<any>(null);
  const fitAddonRef = useRef<any>(null);
  const [isReady, setIsReady] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || !terminalRef.current) return;

    // Si le terminal existe déjà, juste le redimensionner
    if (terminalInstanceRef.current && fitAddonRef.current) {
      setTimeout(() => {
        try {
          fitAddonRef.current.fit();
          const { cols, rows } = terminalInstanceRef.current;
          window.electronAPI?.terminal.resize(tabId, cols, rows);
        } catch (error) {
          console.error("Error resizing existing terminal:", error);
        }
      }, 50);
      return;
    }

    // Vérifier que l'API Electron est disponible
    if (typeof window === "undefined" || !window.electronAPI) {
      console.error("Electron API not available");
      return;
    }

    let term: any;
    let fitAddon: any;
    let cleanup: (() => void) | null = null;

    // Charger xterm.js de manière asynchrone
    loadXterm().then((xtermModule) => {
      if (!xtermModule || !terminalRef.current) return;

      const { Terminal, FitAddon } = xtermModule;

      // Initialiser xterm.js
      term = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        theme: {
          background: "#1e1e1e",
          foreground: "#d4d4d4",
          cursor: "#aeafad",
          cursorAccent: "#000000",
          // selection: "#264f78",
          black: "#000000",
          red: "#cd3131",
          green: "#0dbc79",
          yellow: "#e5e510",
          blue: "#2472c8",
          magenta: "#bc3fbc",
          cyan: "#11a8cd",
          white: "#e5e5e5",
          brightBlack: "#666666",
          brightRed: "#f14c4c",
          brightGreen: "#23d18b",
          brightYellow: "#f5f543",
          brightBlue: "#3b8eea",
          brightMagenta: "#d670d6",
          brightCyan: "#29b8db",
          brightWhite: "#e5e5e5",
        },
        allowProposedApi: true,
      });

      fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(terminalRef.current);

      // Attendre que le terminal soit rendu avant de fit
      setTimeout(() => {
        try {
          fitAddon.fit();
          const { cols, rows } = term;
          window.electronAPI?.terminal.resize(tabId, cols, rows);
        } catch (error) {
          console.error("Error fitting terminal:", error);
        }
      }, 100);

      terminalInstanceRef.current = term;
      fitAddonRef.current = fitAddon;

      // Créer le processus PTY pour cet onglet spécifique
      if (window.electronAPI) {
        // Si c'est une connexion SSH, créer le terminal SSH
        if (sshConnectionId && window.electronAPI.ssh) {
          window.electronAPI.ssh.createTerminal(sshConnectionId, tabId).then((result) => {
            if (result.success) {
              setIsReady(true);
            } else {
              term.writeln(`\x1b[31mError creating SSH terminal: ${result.error}\x1b[0m`);
            }
          });
        } else {
          // Sinon, créer un terminal local normal
          window.electronAPI.terminal.create(tabId).then((result) => {
            if (result.success) {
              setIsReady(true);
            } else {
              term.writeln(`\x1b[31mError creating terminal: ${result.error}\x1b[0m`);
            }
          });
        }

        // Écouter les données du terminal (filtrer par tabId)
        window.electronAPI.terminal.onData((dataTabId, data) => {
          // Ne traiter que les données pour cet onglet
          if (dataTabId === tabId) {
            term.write(data);
          }
        });

        // Écouter la fermeture du terminal (filtrer par tabId)
        window.electronAPI.terminal.onExit((dataTabId, code) => {
          // Ne traiter que les événements pour cet onglet
          if (dataTabId === tabId) {
            term.writeln(`\r\n\x1b[31mTerminal exited with code ${code}\x1b[0m`);
          }
        });
      }

      // Gérer l'input utilisateur
      term.onData((data: string) => {
        window.electronAPI?.terminal.write(tabId, data);
      });

      // Redimensionner le terminal quand la fenêtre change de taille
      const handleResize = () => {
        if (fitAddonRef.current) {
          try {
            fitAddonRef.current.fit();
            const { cols, rows } = term;
            window.electronAPI?.terminal.resize(tabId, cols, rows);
          } catch (error) {
            console.error("Error resizing terminal:", error);
          }
        }
      };

      window.addEventListener("resize", handleResize);

      // Fonction de cleanup
      cleanup = () => {
        window.removeEventListener("resize", handleResize);
        window.electronAPI?.terminal.removeAllListeners("terminal:data");
        window.electronAPI?.terminal.removeAllListeners("terminal:exit");
        // Fermer le processus PTY pour cet onglet
        window.electronAPI?.terminal.close(tabId);
        if (terminalInstanceRef.current) {
          terminalInstanceRef.current.dispose();
          terminalInstanceRef.current = null;
        }
      };
    });

    // Cleanup au démontage (seulement si le composant est vraiment détruit)
    return () => {
      // Ne pas nettoyer ici car on veut conserver le terminal
      // Le cleanup se fera uniquement si l'onglet est fermé
    };
  }, [isMounted, tabId, sshConnectionId]);

  return (
    <div className="absolute inset-0 bg-[#1e1e1e] flex flex-col">
      <div className="flex-1 p-4">
        <div ref={terminalRef} className="h-full w-full" />
      </div>
    </div>
  );
}

