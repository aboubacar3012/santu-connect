"use client";

import { useState, useEffect } from "react";
import { Folder, File, ChevronLeft, ChevronRight, Home, Server, Loader2, Search, Filter } from "lucide-react";

interface FileItem {
  name: string;
  type: "folder" | "file";
  size?: string;
  modified?: string;
  permissions?: string;
}

interface SFTPExplorerProps {
  // Pas besoin de onBack, on utilise les onglets pour naviguer
}

// Les types Electron sont déclarés dans Terminal.tsx (partagés mais fonctionnellement séparés)

// Composant pour un panneau de fichiers (réutilisable pour Local et SFTP)
function FilePanel({
  title,
  files,
  currentPath,
  history,
  historyIndex,
  isLoading,
  error,
  isLocal,
  isConnected,
  onPathChange,
  onBack,
  onForward,
  onHome,
  onFolderClick,
  onConnect,
  onDisconnect,
  showConnectionPrompt,
}: {
  title: string;
  files: FileItem[];
  currentPath: string;
  history: string[];
  historyIndex: number;
  isLoading: boolean;
  error: string | null;
  isLocal: boolean;
  isConnected: boolean;
  onPathChange: (path: string) => void;
  onBack: () => void;
  onForward: () => void;
  onHome: () => void;
  onFolderClick: (folderName: string) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  showConnectionPrompt: boolean;
}) {
  const sortedFiles = [...files].sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === "folder" ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });

  const renderBreadcrumb = () => {
    if (isLocal) {
      const parts = currentPath.split(/[/\\]/).filter(Boolean);
      const isWindows = currentPath.match(/^[A-Z]:/);
      const root = isWindows ? currentPath.substring(0, 2) + "\\" : (currentPath.startsWith("/") ? "/" : "");
      
      return (
        <>
          {root && <span className="text-white">{root}</span>}
          {parts.map((segment, index, array) => (
            <span key={index} className="flex items-center gap-1">
              <span className="text-gray-500">/</span>
              <button
                onClick={() => {
                  const separator = isWindows ? "\\" : "/";
                  const newPath = root + array.slice(0, index + 1).join(separator);
                  onPathChange(newPath);
                }}
                className="hover:text-white transition-colors"
              >
                {segment}
              </button>
            </span>
          ))}
        </>
      );
    } else {
      return currentPath === "/" ? (
        <span className="text-white">/</span>
      ) : (
        <>
          <button
            onClick={() => onPathChange("/")}
            className="hover:text-white transition-colors"
          >
            /
          </button>
          {currentPath.split("/").filter(Boolean).map((segment, index, array) => (
            <span key={index} className="flex items-center gap-1">
              <span className="text-gray-500">/</span>
              <button
                onClick={() => {
                  const newPath = "/" + array.slice(0, index + 1).join("/");
                  onPathChange(newPath);
                }}
                className="hover:text-white transition-colors"
              >
                {segment}
              </button>
            </span>
          ))}
        </>
      );
    }
  };

  if (showConnectionPrompt) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#1e1e1e]">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="w-16 h-16 rounded-full bg-[#2d2d30] flex items-center justify-center">
              <Server size={32} className="text-gray-500" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Connect to host</h3>
          <p className="text-sm text-gray-400 mb-4">
            Start by connecting to a saved host to manage your files with SFTP.
          </p>
          {onConnect && (
            <button
              onClick={onConnect}
              className="px-4 py-2 bg-[#2d2d30] hover:bg-[#3e3e42] text-white rounded transition-colors"
            >
              Select host
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#1e1e1e] border-r border-[#3e3e42]">
      {/* En-tête du panneau */}
      <div className="h-10 bg-[#2d2d30] border-b border-[#3e3e42] flex items-center px-3 gap-2">
        <span className="text-sm font-medium text-white">{title}</span>
        <div className="flex-1 flex items-center gap-1 px-3 text-xs text-gray-400">
          {renderBreadcrumb()}
        </div>
        <div className="flex items-center gap-2">
          <button className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded">
            <Search size={14} />
          </button>
          <button className="px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded">
            Filter
          </button>
          <button className="px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded">
            Actions
          </button>
        </div>
      </div>

      {/* Barre de navigation */}
      <div className="h-8 bg-[#252526] border-b border-[#3e3e42] flex items-center px-3 gap-1">
        <button
          onClick={onBack}
          disabled={historyIndex === 0}
          className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded disabled:opacity-50 disabled:cursor-not-allowed"
          title="Retour"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          onClick={onForward}
          disabled={historyIndex === history.length - 1}
          className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded disabled:opacity-50 disabled:cursor-not-allowed"
          title="Avant"
        >
          <ChevronRight size={14} />
        </button>
        <button
          onClick={onHome}
          className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded"
          title="Accueil"
        >
          <Home size={14} />
        </button>
        {onDisconnect && isConnected && (
          <button
            onClick={onDisconnect}
            className="ml-auto px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded"
          >
            Déconnecter
          </button>
        )}
      </div>

      {/* Message d'erreur */}
      {error && (
        <div className="px-3 py-1 bg-red-500/20 border-b border-red-500/50 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Indicateur de chargement */}
      {isLoading && (
        <div className="px-3 py-1 bg-[#2d2d30] border-b border-[#3e3e42] flex items-center gap-2 text-gray-400 text-xs">
          <Loader2 size={12} className="animate-spin" />
          <span>Chargement...</span>
        </div>
      )}

      {/* Tableau des fichiers */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#252526] border-b border-[#3e3e42]">
            <tr>
              <th className="text-left px-4 py-2 text-xs font-semibold text-gray-400 uppercase">
                Name
              </th>
              <th className="text-left px-4 py-2 text-xs font-semibold text-gray-400 uppercase">
                Date Modified
              </th>
              <th className="text-left px-4 py-2 text-xs font-semibold text-gray-400 uppercase">
                Size
              </th>
              <th className="text-left px-4 py-2 text-xs font-semibold text-gray-400 uppercase">
                Kind
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedFiles.map((file, index) => (
              <tr
                key={index}
                className="border-b border-[#2d2d30] hover:bg-[#2d2d30] cursor-pointer transition-colors"
                onClick={() => file.type === "folder" && onFolderClick(file.name)}
              >
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    {file.type === "folder" ? (
                      <Folder size={16} className="text-blue-400 flex-shrink-0" />
                    ) : (
                      <File size={16} className="text-gray-400 flex-shrink-0" />
                    )}
                    <span className="text-gray-300">{file.name}</span>
                    {file.permissions && (
                      <span className="text-xs text-gray-500 ml-2 font-mono">
                        {file.permissions}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2 text-gray-400">
                  {file.modified || "-"}
                </td>
                <td className="px-4 py-2 text-gray-400">
                  {file.size || "-"}
                </td>
                <td className="px-4 py-2 text-gray-400 capitalize">
                  {file.type}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function SFTPExplorer({}: SFTPExplorerProps) {
  // État pour le panneau Local (gauche)
  const [localPath, setLocalPath] = useState<string>("");
  const [localHistory, setLocalHistory] = useState<string[]>([]);
  const [localHistoryIndex, setLocalHistoryIndex] = useState(0);
  const [localFiles, setLocalFiles] = useState<FileItem[]>([]);
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // État pour le panneau SFTP (droit)
  const [sftpPath, setSftpPath] = useState<string>("/");
  const [sftpHistory, setSftpHistory] = useState<string[]>(["/"]);
  const [sftpHistoryIndex, setSftpHistoryIndex] = useState(0);
  const [sftpFiles, setSftpFiles] = useState<FileItem[]>([]);
  const [sftpLoading, setSftpLoading] = useState(false);
  const [sftpError, setSftpError] = useState<string | null>(null);
  const [isSftpConnected, setIsSftpConnected] = useState(false);
  const [showConnectionForm, setShowConnectionForm] = useState(false);
  const [connectionConfig, setConnectionConfig] = useState({
    host: "",
    port: 22,
    username: "",
    password: "",
  });

  // Initialiser le panneau Local
  useEffect(() => {
    if (!localPath) {
      initializeLocal();
    }
  }, []);

  // Charger les fichiers locaux quand le chemin change
  useEffect(() => {
    if (localPath) {
      loadLocalFiles(localPath);
    }
  }, [localPath]);

  // Charger les fichiers SFTP quand le chemin change
  useEffect(() => {
    if (sftpPath && isSftpConnected) {
      loadSftpFiles(sftpPath);
    }
  }, [sftpPath, isSftpConnected]);

  const initializeLocal = async () => {
    if (!window.electronAPI?.local) {
      setLocalError("Local file system API not available");
      return;
    }

    setLocalLoading(true);
    try {
      const result = await window.electronAPI.local.getHome();
      if (result.success && result.homePath) {
        setLocalPath(result.homePath);
        setLocalHistory([result.homePath]);
        setLocalHistoryIndex(0);
        await loadLocalFiles(result.homePath);
      } else {
        setLocalError(result.error || "Failed to get home directory");
      }
    } catch (err: any) {
      setLocalError(err.message || "Error initializing local file system");
    } finally {
      setLocalLoading(false);
    }
  };

  const loadLocalFiles = async (path: string) => {
    if (!window.electronAPI?.local) {
      setLocalError("Local file system API not available");
      return;
    }

    setLocalLoading(true);
    setLocalError(null);

    try {
      const result = await window.electronAPI.local.list(path);
      if (result.success && result.files) {
        setLocalFiles(result.files);
      } else {
        setLocalError(result.error || "Failed to load files");
      }
    } catch (err: any) {
      setLocalError(err.message || "Error loading files");
    } finally {
      setLocalLoading(false);
    }
  };

  const loadSftpFiles = async (path: string) => {
    if (!window.electronAPI?.sftp) {
      setSftpError("SFTP API not available");
      return;
    }

    setSftpLoading(true);
    setSftpError(null);

    try {
      const result = await window.electronAPI.sftp.list(path);
      if (result.success && result.files) {
        setSftpFiles(result.files);
      } else {
        setSftpError(result.error || "Failed to load files");
      }
    } catch (err: any) {
      setSftpError(err.message || "Error loading files");
    } finally {
      setSftpLoading(false);
    }
  };

  const handleLocalFolderClick = (folderName: string) => {
    const newPath = localPath.endsWith("/") || localPath.endsWith("\\") 
      ? `${localPath}${folderName}` 
      : `${localPath}/${folderName}`;
    setLocalPath(newPath);
    const newHistory = localHistory.slice(0, localHistoryIndex + 1);
    newHistory.push(newPath);
    setLocalHistory(newHistory);
    setLocalHistoryIndex(newHistory.length - 1);
  };

  const handleSftpFolderClick = (folderName: string) => {
    const newPath = sftpPath === "/" ? `/${folderName}` : `${sftpPath}/${folderName}`;
    setSftpPath(newPath);
    const newHistory = sftpHistory.slice(0, sftpHistoryIndex + 1);
    newHistory.push(newPath);
    setSftpHistory(newHistory);
    setSftpHistoryIndex(newHistory.length - 1);
  };

  const handleLocalBack = () => {
    if (localHistoryIndex > 0) {
      const newIndex = localHistoryIndex - 1;
      setLocalHistoryIndex(newIndex);
      setLocalPath(localHistory[newIndex]);
    }
  };

  const handleLocalForward = () => {
    if (localHistoryIndex < localHistory.length - 1) {
      const newIndex = localHistoryIndex + 1;
      setLocalHistoryIndex(newIndex);
      setLocalPath(localHistory[newIndex]);
    }
  };

  const handleLocalHome = async () => {
    if (window.electronAPI?.local) {
      const result = await window.electronAPI.local.getHome();
      if (result.success && result.homePath) {
        setLocalPath(result.homePath);
        setLocalHistory([result.homePath]);
        setLocalHistoryIndex(0);
      }
    }
  };

  const handleSftpBack = () => {
    if (sftpHistoryIndex > 0) {
      const newIndex = sftpHistoryIndex - 1;
      setSftpHistoryIndex(newIndex);
      setSftpPath(sftpHistory[newIndex]);
    }
  };

  const handleSftpForward = () => {
    if (sftpHistoryIndex < sftpHistory.length - 1) {
      const newIndex = sftpHistoryIndex + 1;
      setSftpHistoryIndex(newIndex);
      setSftpPath(sftpHistory[newIndex]);
    }
  };

  const handleSftpHome = () => {
    const homePath = "/";
    setSftpPath(homePath);
    setSftpHistory([homePath]);
    setSftpHistoryIndex(0);
  };

  const handleConnect = async () => {
    if (!window.electronAPI?.sftp) {
      setSftpError("SFTP API not available");
      return;
    }

    setSftpLoading(true);
    setSftpError(null);

    try {
      const result = await window.electronAPI.sftp.connect(connectionConfig);
      if (result.success) {
        setIsSftpConnected(true);
        setShowConnectionForm(false);
        setSftpPath("/");
        setSftpHistory(["/"]);
        setSftpHistoryIndex(0);
        await loadSftpFiles("/");
      } else {
        setSftpError(result.error || "Failed to connect");
      }
    } catch (err: any) {
      setSftpError(err.message || "Error connecting to server");
    } finally {
      setSftpLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.electronAPI?.sftp) return;

    setSftpLoading(true);
    try {
      await window.electronAPI.sftp.disconnect();
      setIsSftpConnected(false);
      setSftpFiles([]);
      setSftpPath("/");
      setSftpHistory(["/"]);
      setSftpHistoryIndex(0);
    } catch (err: any) {
      setSftpError(err.message || "Error disconnecting");
    } finally {
      setSftpLoading(false);
    }
  };

  // Formulaire de connexion SFTP
  if (showConnectionForm) {
    return (
      <div className="fixed inset-0 bg-[#1e1e1e] flex items-center justify-center" style={{ top: "40px" }}>
        <div className="bg-[#252526] border border-[#3e3e42] rounded-lg p-6 w-96">
          <div className="flex items-center gap-2 mb-4">
            <Server size={20} className="text-blue-400" />
            <h2 className="text-lg font-semibold text-white">Connexion SFTP</h2>
          </div>
          
          {sftpError && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {sftpError}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Host</label>
              <input
                type="text"
                value={connectionConfig.host}
                onChange={(e) => setConnectionConfig({ ...connectionConfig, host: e.target.value })}
                className="w-full px-3 py-2 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="example.com"
              />
            </div>
            
            <div>
              <label className="block text-sm text-gray-400 mb-1">Port</label>
              <input
                type="number"
                value={connectionConfig.port}
                onChange={(e) => setConnectionConfig({ ...connectionConfig, port: parseInt(e.target.value) || 22 })}
                className="w-full px-3 py-2 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="22"
              />
            </div>
            
            <div>
              <label className="block text-sm text-gray-400 mb-1">Username</label>
              <input
                type="text"
                value={connectionConfig.username}
                onChange={(e) => setConnectionConfig({ ...connectionConfig, username: e.target.value })}
                className="w-full px-3 py-2 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="user"
              />
            </div>
            
            <div>
              <label className="block text-sm text-gray-400 mb-1">Password</label>
              <input
                type="password"
                value={connectionConfig.password}
                onChange={(e) => setConnectionConfig({ ...connectionConfig, password: e.target.value })}
                className="w-full px-3 py-2 bg-[#1e1e1e] border border-[#3e3e42] rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="••••••••"
                onKeyDown={(e) => e.key === "Enter" && handleConnect()}
              />
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setShowConnectionForm(false)}
                className="flex-1 px-4 py-2 bg-[#3e3e42] hover:bg-[#3e3e42]/80 text-white rounded transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleConnect}
                disabled={sftpLoading || !connectionConfig.host || !connectionConfig.username || !connectionConfig.password}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded transition-colors flex items-center justify-center gap-2"
              >
                {sftpLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Connexion...</span>
                  </>
                ) : (
                  <span>Se connecter</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-[#1e1e1e] flex flex-col" style={{ top: "40px" }}>
      {/* Split view : Local à gauche, SFTP à droite */}
      <div className="flex-1 flex">
        {/* Panneau Local (gauche) */}
        <FilePanel
          title="Local"
          files={localFiles}
          currentPath={localPath}
          history={localHistory}
          historyIndex={localHistoryIndex}
          isLoading={localLoading}
          error={localError}
          isLocal={true}
          isConnected={false}
          onPathChange={setLocalPath}
          onBack={handleLocalBack}
          onForward={handleLocalForward}
          onHome={handleLocalHome}
          onFolderClick={handleLocalFolderClick}
          showConnectionPrompt={false}
        />

        {/* Panneau SFTP (droit) */}
        <FilePanel
          title={isSftpConnected ? connectionConfig.host || "SFTP" : "SFTP"}
          files={sftpFiles}
          currentPath={sftpPath}
          history={sftpHistory}
          historyIndex={sftpHistoryIndex}
          isLoading={sftpLoading}
          error={sftpError}
          isLocal={false}
          isConnected={isSftpConnected}
          onPathChange={setSftpPath}
          onBack={handleSftpBack}
          onForward={handleSftpForward}
          onHome={handleSftpHome}
          onFolderClick={handleSftpFolderClick}
          onConnect={() => setShowConnectionForm(true)}
          onDisconnect={handleDisconnect}
          showConnectionPrompt={!isSftpConnected}
        />
      </div>
    </div>
  );
}
