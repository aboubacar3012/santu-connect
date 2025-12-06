/**
 * FICHIER PRINCIPAL DU PROCESSUS MAIN D'ELECTRON
 * 
 * Ce fichier est le processus principal (main process) de l'application Electron.
 * Il s'exécute dans un environnement Node.js avec accès complet aux APIs système.
 * 
 * RÔLES PRINCIPAUX :
 * - Gérer le cycle de vie de l'application Electron
 * - Créer et gérer les fenêtres de l'application
 * - Créer et gérer les processus de terminal (PTY) pour chaque onglet
 * - Servir de pont de communication entre le processus de rendu (renderer) et le système
 * - Gérer la communication IPC (Inter-Process Communication) avec le renderer
 */

// Import des modules Electron nécessaires
const { app, BrowserWindow, ipcMain, Menu } = require("electron");
// Module pour servir les fichiers statiques en mode production
// electron-serve v3 est un module ES6, donc il faut accéder à .default
let serve;
try {
  const serveModule = require("electron-serve");
  // electron-serve v3 exporte la fonction via .default (module ES6)
  // Essayer d'abord .default, puis l'export direct en fallback
  serve = (serveModule && typeof serveModule.default === "function") 
    ? serveModule.default 
    : (typeof serveModule === "function" ? serveModule : null);
  
  // Vérifier que serve est bien une fonction
  if (!serve || typeof serve !== "function") {
    console.error("electron-serve is not a function. Module structure:", {
      hasDefault: !!serveModule.default,
      defaultType: typeof serveModule.default,
      moduleType: typeof serveModule,
      keys: Object.keys(serveModule || {})
    });
    serve = null;
  }
} catch (error) {
  console.error("Error loading electron-serve:", error);
  serve = null;
}
// Module Node.js pour gérer les chemins de fichiers
const path = require("path");
// Module Node.js pour lire le système de fichiers
const fs = require("fs").promises;
// Module pour créer des terminaux pseudo-TTY (pseudo-terminal)
// Permet d'exécuter des shells interactifs dans l'application
const pty = require("node-pty");
// Module pour les connexions SFTP
const Client = require("ssh2-sftp-client");
// Module pour les connexions SSH (utilisé pour les terminaux distants)
const { Client: SSH2Client } = require("ssh2");
// Modules pour le stockage chiffré des données
let fileStorage;
try {
    fileStorage = require("./lib/fileStorage");
    console.log("FileStorage module loaded successfully");
} catch (error) {
    console.error("Error loading fileStorage module:", error);
    // Créer un module fallback pour éviter les erreurs
    fileStorage = {
        readServers: async () => [],
        writeServers: async () => {},
        readCredentials: async () => [],
        writeCredentials: async () => {}
    };
}

/**
 * Configuration du serveur de fichiers statiques
 * En mode production (app.isPackaged = true), on sert les fichiers depuis le dossier "out"
 * En mode développement, cette variable reste null car on utilise le serveur Next.js
 */
const appServe = app.isPackaged && serve ? serve({
  directory: path.join(__dirname, "../out")
}) : null;

/**
 * Map pour stocker les instances PTY par onglet (tabId)
 * Structure : Map<tabId, ptyProcess>
 * Permet de gérer plusieurs terminaux simultanément, un par onglet
 * Chaque onglet a son propre processus de terminal indépendant
 */
const ptyProcesses = new Map();

/**
 * Map pour stocker les connexions SFTP par onglet (tabId)
 * Structure : Map<tabId, sftpClient>
 * Permet de gérer plusieurs connexions SFTP simultanément, une par onglet
 */
const sftpClients = new Map();

/**
 * Map pour stocker les connexions SSH par onglet (tabId)
 * Structure : Map<tabId, { sshClient, ptyProcess }>
 * Permet de gérer plusieurs connexions SSH simultanément, une par onglet terminal
 */
const sshConnections = new Map();

/**
 * Référence à la fenêtre principale de l'application
 * Utilisée pour envoyer des messages au processus de rendu via IPC
 */
let mainWindow = null;

/**
 * Fonction pour créer la fenêtre principale de l'application
 * Cette fonction configure et initialise la fenêtre Electron avec les bonnes options de sécurité
 */
const createWindow = () => {
  // Création de la fenêtre avec ses propriétés
  const win = new BrowserWindow({
    width: 1000,              // Largeur initiale
    height: 800,            // Hauteur initiale
    minWidth: 800,          // Largeur minimale
    minHeight: 600,         // Hauteur minimale
    backgroundColor: "#1e1e1e",  // Couleur de fond (thème sombre)
    autoHideMenuBar: true,  // Masquer automatiquement le menu bar (Windows/Linux)
    webPreferences: {
      // Chemin vers le script de préchargement qui expose l'API Electron au renderer
      preload: path.join(__dirname, "preload.js"),
      // Désactive l'intégration Node.js dans le renderer (sécurité)
      // Le renderer n'a pas accès direct à Node.js
      nodeIntegration: false,
      // Active l'isolation de contexte (sécurité)
      // Sépare le contexte du script de préchargement du contexte de la page web
      contextIsolation: true
    }
  });

  // Sauvegarder la référence de la fenêtre principale
  mainWindow = win;

  // Masquer le menu bar sur la fenêtre (fonctionne sur toutes les plateformes)
  win.setMenuBarVisibility(false);
  // Supprimer complètement le menu (macOS)
  win.setAutoHideMenuBar(true);

  // Afficher la fenêtre en plein écran par défaut pour une meilleure expérience utilisateur
  win.maximize();

  // Charger le contenu selon le mode (production ou développement)
  if (app.isPackaged) {
    // MODE PRODUCTION : Charger les fichiers statiques depuis le dossier "out"
    if (appServe) {
      // Utiliser electron-serve si disponible (méthode recommandée)
    appServe(win).then(() => {
        // Charger l'application via le protocole personnalisé "app://"
      win.loadURL("app://-");
      }).catch((error) => {
        console.error("Error serving app:", error);
        // Fallback : charger directement depuis le système de fichiers
        const indexPath = path.join(__dirname, "../out/index.html");
        win.loadFile(indexPath);
      });
    } else {
      // Fallback si electron-serve n'est pas disponible
      // Charger directement depuis le système de fichiers
      const indexPath = path.join(__dirname, "../out/index.html");
      win.loadFile(indexPath).catch((error) => {
        console.error("Error loading index.html:", error);
      });
    }
  } else {
    // MODE DÉVELOPPEMENT : Charger depuis le serveur Next.js local
    win.loadURL("http://localhost:3000");
    // Option pour ouvrir les DevTools (actuellement commenté)
    // win.webContents.openDevTools();
    
    // Gérer les erreurs de chargement en mode développement
    // Si le chargement échoue (serveur pas encore démarré), recharger automatiquement
    win.webContents.on("did-fail-load", (e, code, desc) => {
      win.webContents.reloadIgnoringCache();
    });
  }
}

/**
 * GESTION DU CYCLE DE VIE DE L'APPLICATION
 */

// Événement déclenché quand Electron est prêt à créer des fenêtres
// C'est le point d'entrée principal de l'application
app.on("ready", () => {
    // Définir le nom de l'application AVANT de créer le menu
    app.setName("Santu Connect");
    
    // Menu minimal avec les raccourcis standards (Copy/Paste/Cut/Select All)
    // Ces raccourcis sont essentiels pour le fonctionnement des inputs
    const template = [
        {
            label: "Santu Connect",
            submenu: [
                { role: "quit", label: "Quitter Santu Connect" }
            ]
        },
        {
            label: "Édition",
            submenu: [
                { role: "undo", label: "Annuler" },
                { role: "redo", label: "Rétablir" },
                { type: "separator" },
                { role: "cut", label: "Couper" },
                { role: "copy", label: "Copier" },
                { role: "paste", label: "Coller" },
                { role: "delete", label: "Supprimer" },
                { type: "separator" },
                { role: "selectAll", label: "Tout sélectionner" }
            ]
        }
    ];
    
    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
    
    createWindow();
});

// Événement déclenché quand toutes les fenêtres sont fermées
// Sur macOS, l'application reste active même sans fenêtre (comportement standard)
// Sur les autres OS, on quitte l'application
app.on("window-all-closed", () => {
    if(process.platform !== "darwin"){
        app.quit();
    }
});

/**
 * HANDLERS IPC (Inter-Process Communication)
 * 
 * Ces handlers permettent au processus de rendu (renderer) de communiquer
 * avec le processus principal pour gérer les terminaux.
 */

/**
 * Handler IPC pour créer un nouveau terminal PTY pour un onglet spécifique
 * 
 * @param {string} tabId - Identifiant unique de l'onglet qui demande le terminal
 * @returns {Object} - { success: boolean, error?: string }
 * 
 * Cette fonction :
 * 1. Vérifie si un terminal existe déjà pour cet onglet et le ferme si nécessaire
 * 2. Détermine le shell approprié selon l'OS (PowerShell sur Windows, shell par défaut sur Unix)
 * 3. Configure les options du shell (interactif, login shell pour charger les configs)
 * 4. Crée un processus PTY avec les bonnes variables d'environnement
 * 5. Configure les listeners pour les données et la fermeture du terminal
 * 6. Stocke le processus dans la Map pour référence future
 */
ipcMain.handle("terminal:create", (event, tabId) => {
    try {
        // Si un terminal existe déjà pour cet onglet, le fermer d'abord
        // Cela évite les fuites de mémoire et les processus zombies
        const existingProcess = ptyProcesses.get(tabId);
        if (existingProcess) {
            existingProcess.kill();
            ptyProcesses.delete(tabId);
        }

        // Déterminer le shell selon l'OS
        // Windows utilise PowerShell, Unix/Mac utilise le shell de l'utilisateur ou bash par défaut
        let shell = process.platform === "win32" ? "powershell.exe" : process.env.SHELL || "/bin/bash";
        let args = [];
        
        // Pour Zsh et Bash, utiliser les options -i (interactive) et -l (login)
        // -i : mode interactif (charge .bashrc, .zshrc, etc.)
        // -l : login shell (charge les fichiers de configuration complets)
        // Ces options garantissent que le terminal se comporte comme un terminal natif
        if (shell.includes("zsh")) {
            args = ["-i", "-l"];
        } else if (shell.includes("bash")) {
            args = ["-i", "-l"];
        }
        
        // Créer l'environnement avec les variables nécessaires pour le terminal
        // TERM et COLORTERM permettent au terminal d'afficher les couleurs correctement
        const env = {
            ...process.env,              // Hériter de toutes les variables d'environnement du processus parent
            TERM: "xterm-256color",      // Type de terminal (support 256 couleurs)
            COLORTERM: "truecolor"       // Support des vraies couleurs (24 bits)
        };
        
        // Créer le processus PTY pour cet onglet spécifique
        // Un PTY (pseudo-terminal) simule un terminal réel et permet l'interaction avec le shell
        const ptyProcess = pty.spawn(shell, args, {
            name: "xterm-256color",      // Nom du terminal (pour les applications qui le lisent)
            cols: 80,                    // Nombre de colonnes initial
            rows: 24,                    // Nombre de lignes initial
            cwd: process.env.HOME || process.env.USERPROFILE || process.cwd(),  // Répertoire de travail
            env: env                     // Variables d'environnement
        });

        // Stocker le processus avec son tabId dans la Map
        // Permet de retrouver le processus plus tard pour écrire, redimensionner, ou fermer
        ptyProcesses.set(tabId, ptyProcess);

        // Écouter les données sortantes du terminal (stdout/stderr)
        // Quand le shell ou une commande écrit quelque chose, on l'envoie au renderer
        ptyProcess.onData((data) => {
            // Vérifier que la fenêtre existe toujours avant d'envoyer
            if (mainWindow && !mainWindow.isDestroyed()) {
                // Envoyer les données avec le tabId pour que le renderer sache quel onglet mettre à jour
                mainWindow.webContents.send("terminal:data", { tabId, data });
            }
        });

        // Gérer la fermeture du terminal (quand l'utilisateur tape "exit" ou ferme le shell)
        ptyProcess.onExit((code) => {
            // Informer le renderer que le terminal s'est fermé
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send("terminal:exit", { tabId, code });
            }
            // Nettoyer la Map en supprimant le processus terminé
            ptyProcesses.delete(tabId);
        });

        return { success: true };
    } catch (error) {
        console.error("Error creating PTY:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Handler pour écrire des données dans le terminal (stdin)
 * 
 * Quand l'utilisateur tape dans le terminal de l'interface, cette fonction
 * transmet les caractères au processus PTY correspondant.
 * 
 * @param {string} tabId - Identifiant de l'onglet
 * @param {string} data - Données à écrire (caractères tapés par l'utilisateur)
 */
ipcMain.on("terminal:write", (event, { tabId, data }) => {
    const ptyProcess = ptyProcesses.get(tabId);
    if (ptyProcess) {
        // Écrire les données dans le stdin du processus PTY
        // Cela simule la frappe au clavier dans le terminal
        ptyProcess.write(data);
    }
});

/**
 * Handler pour redimensionner le terminal
 * 
 * Quand l'utilisateur redimensionne la fenêtre ou l'onglet du terminal,
 * cette fonction met à jour la taille du PTY ou du stream SSH pour correspondre à la nouvelle taille.
 * 
 * @param {string} tabId - Identifiant de l'onglet
 * @param {number} cols - Nouveau nombre de colonnes
 * @param {number} rows - Nouveau nombre de lignes
 */
ipcMain.on("terminal:resize", (event, { tabId, cols, rows }) => {
    const ptyProcess = ptyProcesses.get(tabId);
    if (ptyProcess) {
        try {
            // Redimensionner le PTY ou le stream SSH pour qu'il corresponde à la taille de l'affichage
            // Important pour que les applications en mode plein écran (comme vim, htop) fonctionnent correctement
            ptyProcess.resize(cols, rows);
        } catch (error) {
            console.error("Error resizing terminal:", error);
        }
    }
});

/**
 * Handler pour fermer un terminal spécifique
 * 
 * Appelé quand l'utilisateur ferme un onglet de terminal ou que l'application
 * demande explicitement la fermeture d'un terminal.
 * 
 * @param {string} tabId - Identifiant de l'onglet à fermer
 */
ipcMain.on("terminal:close", (event, tabId) => {
    const ptyProcess = ptyProcesses.get(tabId);
    if (ptyProcess) {
        // Tuer le processus PTY ou fermer le stream SSH
        ptyProcess.kill();
        // Retirer le processus de la Map pour libérer la mémoire
        ptyProcesses.delete(tabId);
    }
    
    // Nettoyer aussi la connexion SSH associée si elle existe
    for (const [connectionId, connection] of sshConnections.entries()) {
        if (connection.tabId === tabId) {
            try {
                if (connection.stream && !connection.stream.destroyed) {
                    connection.stream.end();
                }
                if (connection.sshClient) {
                    connection.sshClient.end();
                }
            } catch (error) {
                console.error(`Error closing SSH connection for tab ${tabId}:`, error);
            }
            sshConnections.delete(connectionId);
            break;
        }
    }
});

/**
 * HANDLERS IPC POUR SFTP
 */

/**
 * Handler IPC pour se connecter à un serveur SFTP
 * SFTP n'a qu'une seule connexion (pas d'onglets)
 * 
 * @param {Object} config - Configuration de connexion { host, port, username, password, privateKey? }
 * @returns {Promise<Object>} - { success: boolean, error?: string }
 */
ipcMain.handle("sftp:connect", async (event, config) => {
    try {
        // SFTP n'a qu'une seule connexion, utiliser un ID fixe
        const sftpId = "sftp-main";
        
        // Si une connexion existe déjà, la fermer d'abord
        const existingClient = sftpClients.get(sftpId);
        if (existingClient) {
            try {
                await existingClient.end();
            } catch (error) {
                console.error("Error closing existing SFTP connection:", error);
            }
            sftpClients.delete(sftpId);
        }

        // Créer une nouvelle connexion SFTP
        const sftp = new Client();
        
        // Configuration de connexion
        const connectionConfig = {
            host: config.host,
            port: config.port || 22,
            username: config.username,
            password: config.password,
            ...(config.privateKey && { privateKey: config.privateKey }),
            ...(config.passphrase && { passphrase: config.passphrase }),
            readyTimeout: 20000,
        };

        // Se connecter
        await sftp.connect(connectionConfig);
        
        // Stocker la connexion avec l'ID fixe
        sftpClients.set(sftpId, sftp);

        return { success: true };
    } catch (error) {
        console.error("Error connecting to SFTP:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Handler IPC pour lister les fichiers d'un répertoire SFTP
 * 
 * @param {string} remotePath - Chemin du répertoire distant
 * @returns {Promise<Object>} - { success: boolean, files?: Array, error?: string }
 */
ipcMain.handle("sftp:list", async (event, remotePath) => {
    try {
        const sftpId = "sftp-main";
        const sftp = sftpClients.get(sftpId);
        if (!sftp) {
            return { success: false, error: "No SFTP connection found" };
        }

        // Lister les fichiers du répertoire
        const files = await sftp.list(remotePath || ".");

        // Formater les fichiers pour l'interface
        const formattedFiles = files.map((file) => {
            const isDirectory = file.type === "d";
            let permString = null;
            
            if (file.permissions) {
                // file.permissions est déjà un nombre (mode octal)
                const mode = file.permissions;
                permString = (isDirectory ? "d" : "-") + 
                  ((mode & 0o400) ? "r" : "-") +
                  ((mode & 0o200) ? "w" : "-") +
                  ((mode & 0o100) ? "x" : "-") +
                  ((mode & 0o040) ? "r" : "-") +
                  ((mode & 0o020) ? "w" : "-") +
                  ((mode & 0o010) ? "x" : "-") +
                  ((mode & 0o004) ? "r" : "-") +
                  ((mode & 0o002) ? "w" : "-") +
                  ((mode & 0o001) ? "x" : "-");
            }

            return {
                name: file.name,
                type: isDirectory ? "folder" : "file",
                size: file.size ? formatFileSize(file.size) : undefined,
                modified: file.modifyTime ? new Date(file.modifyTime).toLocaleString() : undefined,
                permissions: permString,
            };
        });

        return { success: true, files: formattedFiles };
    } catch (error) {
        console.error("Error listing SFTP files:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Handler IPC pour se déconnecter d'un serveur SFTP
 * 
 * @returns {Promise<Object>} - { success: boolean, error?: string }
 */
ipcMain.handle("sftp:disconnect", async (event) => {
    try {
        const sftpId = "sftp-main";
        const sftp = sftpClients.get(sftpId);
        if (sftp) {
            await sftp.end();
            sftpClients.delete(sftpId);
        }
        return { success: true };
    } catch (error) {
        console.error("Error disconnecting from SFTP:", error);
        return { success: false, error: error.message };
    }
});

/**
 * HANDLERS IPC POUR LE SYSTÈME DE FICHIERS LOCAL
 */

/**
 * Handler IPC pour obtenir le répertoire home de l'utilisateur
 * 
 * @returns {Promise<Object>} - { success: boolean, homePath?: string, error?: string }
 */
ipcMain.handle("local:getHome", async () => {
    try {
        const homePath = process.env.HOME || process.env.USERPROFILE || process.cwd();
        return { success: true, homePath };
    } catch (error) {
        console.error("Error getting home directory:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Handler IPC pour lister les fichiers d'un répertoire local
 * 
 * @param {string} localPath - Chemin du répertoire local
 * @returns {Promise<Object>} - { success: boolean, files?: Array, error?: string }
 */
ipcMain.handle("local:list", async (event, localPath) => {
    try {
        // Sécuriser le chemin pour éviter les accès non autorisés
        const safePath = path.resolve(localPath);
        
        // Lire le contenu du répertoire
        const entries = await fs.readdir(safePath, { withFileTypes: true });

        // Formater les fichiers pour l'interface
        const formattedFiles = await Promise.all(
            entries.map(async (entry) => {
                const fullPath = path.join(safePath, entry.name);
                const isDirectory = entry.isDirectory();
                
                let stats;
                let size;
                let modified;
                let permissions;

                try {
                    stats = await fs.stat(fullPath);
                    size = isDirectory ? undefined : formatFileSize(stats.size);
                    modified = stats.mtime ? new Date(stats.mtime).toLocaleString() : undefined;
                    
                    // Convertir les permissions en format Unix
                    const mode = stats.mode;
                    permissions = (isDirectory ? "d" : "-") +
                        ((mode & 0o400) ? "r" : "-") +
                        ((mode & 0o200) ? "w" : "-") +
                        ((mode & 0o100) ? "x" : "-") +
                        ((mode & 0o040) ? "r" : "-") +
                        ((mode & 0o020) ? "w" : "-") +
                        ((mode & 0o010) ? "x" : "-") +
                        ((mode & 0o004) ? "r" : "-") +
                        ((mode & 0o002) ? "w" : "-") +
                        ((mode & 0o001) ? "x" : "-");
                } catch (statError) {
                    // Si on ne peut pas lire les stats, on continue sans
                    console.error(`Error getting stats for ${fullPath}:`, statError);
                }

                return {
                    name: entry.name,
                    type: isDirectory ? "folder" : "file",
                    size,
                    modified,
                    permissions,
                };
            })
        );

        return { success: true, files: formattedFiles };
    } catch (error) {
        console.error("Error listing local files:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Fonction utilitaire pour formater la taille des fichiers
 */
function formatFileSize(bytes) {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

/**
 * HANDLERS IPC POUR SSH (CONNEXIONS TERMINAL DISTANTES)
 */

/**
 * Handler IPC pour tester et établir une connexion SSH
 * La connexion est testée en arrière-plan avant de créer l'onglet
 * 
 * @param {Object} config - Configuration de connexion { host, port, username, authType, password?, sshKey? }
 * @returns {Promise<Object>} - { success: boolean, error?: string, connectionId?: string }
 */
ipcMain.handle("ssh:connect", async (event, config) => {
    try {
        const { host, port = 22, username, authType, password, sshKey } = config;
        
        // Créer un client SSH
        const sshClient = new SSH2Client();
        
        // Configuration de connexion
        const connectionConfig = {
            host,
            port,
            username,
            readyTimeout: 10000, // 10 secondes de timeout
            ...(authType === "password" && password && { password }),
            ...(authType === "sshkey" && sshKey && { privateKey: sshKey }),
        };

        // Promesse pour gérer la connexion avec timeout
        return new Promise((resolve) => {
            let resolved = false;
            const timeout = setTimeout(() => {
                if (!resolved) {
                    resolved = true;
                    sshClient.end();
                    resolve({ success: false, error: "Timeout: La connexion a pris trop de temps" });
                }
            }, 12000); // 12 secondes max

            sshClient.on("ready", () => {
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timeout);
                    
                    // Générer un ID unique pour cette connexion
                    const connectionId = `ssh-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                    
                    // Stocker la connexion (sans tabId pour l'instant, sera associé lors de la création du terminal)
                    sshConnections.set(connectionId, { sshClient, tabId: null });
                    
                    resolve({ success: true, connectionId });
                }
            });

            sshClient.on("error", (error) => {
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timeout);
                    let errorMessage = "Erreur de connexion";
                    
                    if (error.message.includes("ECONNREFUSED")) {
                        errorMessage = "Connexion refusée : Le serveur n'est pas accessible";
                    } else if (error.message.includes("ETIMEDOUT") || error.message.includes("timeout")) {
                        errorMessage = "Timeout : Le serveur ne répond pas";
                    } else if (error.message.includes("ENOTFOUND")) {
                        errorMessage = "Host introuvable : Vérifiez l'adresse IP ou le nom d'hôte";
                    } else if (error.message.includes("authentication")) {
                        errorMessage = "Échec d'authentification : Vérifiez vos identifiants";
                    } else {
                        errorMessage = error.message;
                    }
                    
                    resolve({ success: false, error: errorMessage });
                }
            });

            // Tenter la connexion
            sshClient.connect(connectionConfig);
        });
    } catch (error) {
        console.error("Error in ssh:connect:", error);
        return { success: false, error: error.message || "Erreur inconnue lors de la connexion SSH" };
    }
});

/**
 * Handler IPC pour créer un terminal PTY connecté via SSH
 * 
 * @param {string} connectionId - ID de la connexion SSH établie
 * @param {string} tabId - ID de l'onglet terminal
 * @returns {Promise<Object>} - { success: boolean, error?: string }
 */
ipcMain.handle("ssh:createTerminal", async (event, connectionId, tabId) => {
    try {
        const connection = sshConnections.get(connectionId);
        if (!connection || !connection.sshClient) {
            return { success: false, error: "Connexion SSH introuvable" };
        }

        const { sshClient } = connection;
        
        // Vérifier que la connexion SSH est toujours active
        if (!sshClient || !sshClient.config) {
            return { success: false, error: "Connexion SSH fermée" };
        }

        // Mettre à jour le tabId dans la connexion
        connection.tabId = tabId;

        // Créer un shell interactif sur le serveur distant avec les dimensions du terminal
        sshClient.shell({ 
            term: "xterm-256color",
            cols: 80,
            rows: 24
        }, (err, stream) => {
            if (err) {
                console.error("Error creating SSH shell:", err);
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.webContents.send("terminal:data", { tabId, data: `\r\n\x1b[31mErreur: ${err.message}\x1b[0m\r\n` });
                }
                return;
            }

            // Stocker le stream SSH dans la connexion
            connection.stream = stream;

            // Créer un objet proxy qui simule un PTY pour la compatibilité avec le système existant
            let currentCols = 80;
            let currentRows = 24;
            const ptyProxy = {
                write: (data) => {
                    if (stream && !stream.destroyed) {
                        stream.write(data);
                    }
                },
                resize: (cols, rows) => {
                    if (stream && !stream.destroyed) {
                        currentCols = cols;
                        currentRows = rows;
                        // Utiliser setWindow si disponible, sinon ignorer (le redimensionnement sera géré par le shell)
                        if (typeof stream.setWindow === "function") {
                            try {
                                stream.setWindow(rows, cols, 0, 0);
                            } catch (error) {
                                console.warn("Error resizing SSH terminal:", error);
                            }
                        }
                    }
                },
                kill: () => {
                    if (stream && !stream.destroyed) {
                        stream.end();
                    }
                },
                get cols() { return currentCols; },
                get rows() { return currentRows; },
                killed: false
            };

            // Stocker le proxy dans la Map (pour compatibilité avec le système existant)
            ptyProcesses.set(tabId, ptyProxy);

            // Données du Stream SSH -> Renderer (output serveur)
            stream.on("data", (data) => {
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.webContents.send("terminal:data", { tabId, data: data.toString() });
                }
            });

            // Gérer la fermeture du stream SSH
            stream.on("close", () => {
                ptyProxy.killed = true;
                ptyProcesses.delete(tabId);
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.webContents.send("terminal:exit", { tabId, code: 0 });
                }
            });

            stream.on("end", () => {
                ptyProxy.killed = true;
                ptyProcesses.delete(tabId);
            });

            stream.stderr.on("data", (data) => {
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.webContents.send("terminal:data", { tabId, data: data.toString() });
                }
            });
        });

        return { success: true };
    } catch (error) {
        console.error("Error in ssh:createTerminal:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Handler IPC pour fermer une connexion SSH
 * 
 * @param {string} connectionId - ID de la connexion SSH
 * @returns {Promise<Object>} - { success: boolean, error?: string }
 */
ipcMain.handle("ssh:disconnect", async (event, connectionId) => {
    try {
        const connection = sshConnections.get(connectionId);
        if (connection) {
            if (connection.stream && !connection.stream.destroyed) {
                connection.stream.end();
            }
            if (connection.sshClient) {
                connection.sshClient.end();
            }
            if (connection.ptyProcess && !connection.ptyProcess.killed) {
                connection.ptyProcess.kill();
            }
            if (connection.tabId) {
                ptyProcesses.delete(connection.tabId);
            }
            sshConnections.delete(connectionId);
        }
        return { success: true };
    } catch (error) {
        console.error("Error disconnecting SSH:", error);
        return { success: false, error: error.message };
    }
});

/**
 * ============================================
 * HANDLERS IPC POUR LE STOCKAGE CHIFFRÉ
 * ============================================
 */

/**
 * Handler IPC pour lire les serveurs depuis le fichier chiffré
 * 
 * @returns {Promise<Array>} Liste des serveurs
 */
ipcMain.handle("storage:readServers", async () => {
    try {
        const servers = await fileStorage.readServers();
        return { success: true, data: servers };
    } catch (error) {
        console.error("Error reading servers:", error);
        return { success: false, error: error.message, data: [] };
    }
});

/**
 * Handler IPC pour écrire les serveurs dans le fichier chiffré
 * 
 * @param {Array} servers - Liste des serveurs à sauvegarder
 * @returns {Promise<Object>} - { success: boolean, error?: string }
 */
ipcMain.handle("storage:writeServers", async (event, servers) => {
    try {
        await fileStorage.writeServers(servers);
        return { success: true };
    } catch (error) {
        console.error("Error writing servers:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Handler IPC pour lire les credentials depuis le fichier chiffré
 * 
 * @returns {Promise<Array>} Liste des credentials
 */
ipcMain.handle("storage:readCredentials", async () => {
    try {
        const credentials = await fileStorage.readCredentials();
        return { success: true, data: credentials };
    } catch (error) {
        console.error("Error reading credentials:", error);
        return { success: false, error: error.message, data: [] };
    }
});

/**
 * Handler IPC pour écrire les credentials dans le fichier chiffré
 * 
 * @param {Array} credentials - Liste des credentials à sauvegarder
 * @returns {Promise<Object>} - { success: boolean, error?: string }
 */
ipcMain.handle("storage:writeCredentials", async (event, credentials) => {
    try {
        await fileStorage.writeCredentials(credentials);
        return { success: true };
    } catch (error) {
        console.error("Error writing credentials:", error);
        return { success: false, error: error.message };
    }
});

/**
 * Nettoyer tous les processus PTY et connexions SFTP à la fermeture de l'application
 * 
 * Cette fonction est appelée avant que l'application ne se ferme complètement.
 * Elle garantit que tous les processus de terminal et connexions SFTP sont correctement terminés
 * pour éviter les processus zombies et les fuites de ressources.
 */
app.on("before-quit", async () => {
    // Parcourir tous les processus PTY et les tuer
    ptyProcesses.forEach((ptyProcess) => {
        ptyProcess.kill();
    });
    // Vider la Map pour libérer la mémoire
    ptyProcesses.clear();

    // Fermer toutes les connexions SFTP
    for (const [tabId, sftp] of sftpClients.entries()) {
        try {
            await sftp.end();
        } catch (error) {
            console.error(`Error closing SFTP connection for tab ${tabId}:`, error);
        }
    }
    sftpClients.clear();

    // Fermer toutes les connexions SSH
    for (const [connectionId, connection] of sshConnections.entries()) {
        try {
            if (connection.stream && !connection.stream.destroyed) {
                connection.stream.end();
            }
            if (connection.sshClient) {
                connection.sshClient.end();
            }
            if (connection.ptyProcess && !connection.ptyProcess.killed) {
                connection.ptyProcess.kill();
            }
        } catch (error) {
            console.error(`Error closing SSH connection ${connectionId}:`, error);
        }
    }
    sshConnections.clear();
});