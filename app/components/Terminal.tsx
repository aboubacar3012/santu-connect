"use client";

import { useEffect, useRef, useState } from "react";

// Importer dynamiquement xterm.js uniquement côté client
const loadXterm = async () => {
  if (typeof window !== "undefined") {
    const { Terminal } = await import("xterm");
    const { FitAddon } = await import("@xterm/addon-fit");
    await import("xterm/css/xterm.css");
    return { Terminal, FitAddon };
  }
  return null;
};

declare global {
  interface Window {
    electronAPI?: {
      terminal: {
        create: () => Promise<{ success: boolean; error?: string }>;
        write: (data: string) => void;
        resize: (cols: number, rows: number) => void;
        onData: (callback: (data: string) => void) => void;
        onExit: (callback: (code: number) => void) => void;
        removeAllListeners: (channel: string) => void;
      };
    };
  }
}

export default function TerminalComponent() {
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
          selection: "#264f78",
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
          window.electronAPI?.terminal.resize(cols, rows);
        } catch (error) {
          console.error("Error fitting terminal:", error);
        }
      }, 100);

      terminalInstanceRef.current = term;
      fitAddonRef.current = fitAddon;

      // Créer le processus PTY
      window.electronAPI.terminal.create().then((result) => {
        if (result.success) {
          setIsReady(true);
        } else {
          term.writeln(`\x1b[31mError creating terminal: ${result.error}\x1b[0m`);
        }
      });

      // Écouter les données du terminal
      window.electronAPI.terminal.onData((data) => {
        term.write(data);
      });

      // Écouter la fermeture du terminal
      window.electronAPI.terminal.onExit((code) => {
        term.writeln(`\r\n\x1b[31mTerminal exited with code ${code}\x1b[0m`);
      });

      // Gérer l'input utilisateur
      term.onData((data) => {
        window.electronAPI?.terminal.write(data);
      });

      // Redimensionner le terminal quand la fenêtre change de taille
      const handleResize = () => {
        if (fitAddonRef.current) {
          try {
            fitAddonRef.current.fit();
            const { cols, rows } = term;
            window.electronAPI?.terminal.resize(cols, rows);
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
        if (terminalInstanceRef.current) {
          terminalInstanceRef.current.dispose();
          terminalInstanceRef.current = null;
        }
      };
    });

    // Cleanup au démontage
    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, [isMounted]);

  return (
    <div className="fixed inset-0 bg-[#1e1e1e] flex flex-col">
      <div className="flex-1 p-4 pt-14">
        <div ref={terminalRef} className="h-full w-full" />
      </div>
    </div>
  );
}

