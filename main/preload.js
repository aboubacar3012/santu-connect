/**
 * SCRIPT DE PRÉCHARGEMENT (PRELOAD SCRIPT)
 * 
 * Ce fichier s'exécute dans un contexte isolé entre le processus principal (main)
 * et le processus de rendu (renderer). Il sert de pont sécurisé pour la communication IPC.
 * 
 * RÔLE PRINCIPAL :
 * - Exposer de manière sécurisée les APIs Electron au code React/Next.js
 * - Permettre la communication bidirectionnelle entre le renderer et le main process
 * - Respecter les bonnes pratiques de sécurité Electron (contextIsolation, pas de nodeIntegration)
 * 
 * IMPORTANT : Ce script s'exécute AVANT que le contenu de la page web ne soit chargé,
 * ce qui permet d'exposer l'API avant que le code React ne s'exécute.
 */

// Import des modules Electron nécessaires
const { contextBridge, ipcRenderer } = require("electron");

/**
 * Expose une API sécurisée dans l'objet global "window" du renderer
 * 
 * contextBridge.exposeInMainWorld() est la méthode sécurisée pour exposer
 * des APIs depuis le preload script vers le renderer process.
 * 
 * L'objet exposé sera accessible via window.electronAPI dans le code React/Next.js
 */
contextBridge.exposeInMainWorld("electronAPI", {
    /**
     * Fonction générique pour écouter les événements IPC
     * 
     * @param {string} channel - Nom du canal IPC à écouter
     * @param {Function} callback - Fonction à appeler quand un message arrive sur ce canal
     * 
     * Permet d'écouter n'importe quel événement IPC depuis le renderer
     */
    on: (channel, callback) => {
        ipcRenderer.on(channel, callback);
    },
    
    /**
     * Fonction générique pour envoyer des messages IPC (unidirectionnel)
     * 
     * @param {string} channel - Nom du canal IPC
     * @param {any} args - Arguments à envoyer au main process
     * 
     * Envoie un message au main process sans attendre de réponse
     */
    send: (channel, args) => {
        ipcRenderer.send(channel, args);
    },
    
    /**
     * APIs spécifiques au terminal
     * 
     * Ces fonctions encapsulent la communication IPC pour les opérations de terminal,
     * offrant une interface plus simple et plus sûre au code React.
     */
    terminal: {
        /**
         * Créer un nouveau terminal PTY pour un onglet
         * 
         * @param {string} tabId - Identifiant unique de l'onglet
         * @returns {Promise<Object>} - { success: boolean, error?: string }
         * 
         * Utilise ipcRenderer.invoke() pour une communication bidirectionnelle
         * (envoie une requête et attend une réponse)
         */
        create: (tabId) => ipcRenderer.invoke("terminal:create", tabId),
        
        /**
         * Écrire des données dans le terminal (simuler la frappe au clavier)
         * 
         * @param {string} tabId - Identifiant de l'onglet
         * @param {string} data - Données à écrire (caractères tapés)
         * 
         * Envoie les caractères tapés par l'utilisateur au processus PTY correspondant
         */
        write: (tabId, data) => ipcRenderer.send("terminal:write", { tabId, data }),
        
        /**
         * Redimensionner le terminal
         * 
         * @param {string} tabId - Identifiant de l'onglet
         * @param {number} cols - Nombre de colonnes
         * @param {number} rows - Nombre de lignes
         * 
         * Met à jour la taille du PTY quand l'utilisateur redimensionne la fenêtre
         */
        resize: (tabId, cols, rows) => ipcRenderer.send("terminal:resize", { tabId, cols, rows }),
        
        /**
         * Fermer un terminal spécifique
         * 
         * @param {string} tabId - Identifiant de l'onglet à fermer
         * 
         * Tue le processus PTY et nettoie les ressources
         */
        close: (tabId) => ipcRenderer.send("terminal:close", tabId),
        
        /**
         * Écouter les données sortantes du terminal (stdout/stderr)
         * 
         * @param {Function} callback - Fonction appelée avec (tabId, data) quand des données arrivent
         * 
         * Cette fonction permet au renderer de recevoir les sorties du terminal
         * pour les afficher dans l'interface utilisateur
         */
        onData: (callback) => {
            ipcRenderer.on("terminal:data", (event, { tabId, data }) => callback(tabId, data));
        },
        
        /**
         * Écouter la fermeture d'un terminal
         * 
         * @param {Function} callback - Fonction appelée avec (tabId, code) quand le terminal se ferme
         * 
         * Permet au renderer de savoir quand un terminal s'est terminé
         * (par exemple, quand l'utilisateur tape "exit")
         */
        onExit: (callback) => {
            ipcRenderer.on("terminal:exit", (event, { tabId, code }) => callback(tabId, code));
        },
        
        /**
         * Supprimer tous les listeners d'un canal IPC
         * 
         * @param {string} channel - Nom du canal dont on veut supprimer les listeners
         * 
         * Utile pour le nettoyage lors de la fermeture d'un composant React
         * pour éviter les fuites de mémoire
         */
        removeAllListeners: (channel) => {
            ipcRenderer.removeAllListeners(channel);
        }
    },
    
    /**
     * APIs spécifiques à SFTP
     * 
     * SFTP est une page séparée sans onglets, donc pas besoin de tabId
     * Ces fonctions encapsulent la communication IPC pour les opérations SFTP,
     * offrant une interface simple et sûre au code React.
     */
    sftp: {
        /**
         * Se connecter à un serveur SFTP
         * 
         * @param {Object} config - Configuration { host, port, username, password, privateKey? }
         * @returns {Promise<Object>} - { success: boolean, error?: string }
         */
        connect: (config) => ipcRenderer.invoke("sftp:connect", config),
        
        /**
         * Lister les fichiers d'un répertoire SFTP
         * 
         * @param {string} remotePath - Chemin du répertoire distant
         * @returns {Promise<Object>} - { success: boolean, files?: Array, error?: string }
         */
        list: (remotePath) => ipcRenderer.invoke("sftp:list", remotePath),
        
        /**
         * Se déconnecter d'un serveur SFTP
         * 
         * @returns {Promise<Object>} - { success: boolean, error?: string }
         */
        disconnect: () => ipcRenderer.invoke("sftp:disconnect"),
    },
    
    /**
     * APIs spécifiques au système de fichiers local
     * 
     * Ces fonctions permettent d'accéder au système de fichiers local
     * sans nécessiter de connexion SFTP.
     */
    local: {
        /**
         * Obtenir le répertoire home de l'utilisateur
         * 
         * @returns {Promise<Object>} - { success: boolean, homePath?: string, error?: string }
         */
        getHome: () => ipcRenderer.invoke("local:getHome"),
        
        /**
         * Lister les fichiers d'un répertoire local
         * 
         * @param {string} localPath - Chemin du répertoire local
         * @returns {Promise<Object>} - { success: boolean, files?: Array, error?: string }
         */
        list: (localPath) => ipcRenderer.invoke("local:list", localPath),
    },
    
    /**
     * APIs spécifiques à SSH (connexions terminal distantes)
     * 
     * Ces fonctions permettent de se connecter à des serveurs distants via SSH
     * et de créer des terminaux interactifs sur ces serveurs.
     */
    ssh: {
        /**
         * Tester et établir une connexion SSH en arrière-plan
         * 
         * @param {Object} config - Configuration { host, port, username, authType, password?, sshKey? }
         * @returns {Promise<Object>} - { success: boolean, error?: string, connectionId?: string }
         */
        connect: (config) => ipcRenderer.invoke("ssh:connect", config),
        
        /**
         * Créer un terminal PTY connecté via SSH
         * 
         * @param {string} connectionId - ID de la connexion SSH établie
         * @param {string} tabId - ID de l'onglet terminal
         * @returns {Promise<Object>} - { success: boolean, error?: string }
         */
        createTerminal: (connectionId, tabId) => ipcRenderer.invoke("ssh:createTerminal", connectionId, tabId),
        
        /**
         * Fermer une connexion SSH
         * 
         * @param {string} connectionId - ID de la connexion SSH
         * @returns {Promise<Object>} - { success: boolean, error?: string }
         */
        disconnect: (connectionId) => ipcRenderer.invoke("ssh:disconnect", connectionId),
    },
    
    /**
     * APIs spécifiques au stockage chiffré des données
     * 
     * Ces fonctions permettent de lire et écrire les serveurs et credentials
     * dans des fichiers JSON chiffrés stockés dans ~/.santu-connect/
     */
    storage: {
        /**
         * Lire les serveurs depuis le fichier chiffré
         * 
         * @returns {Promise<Object>} - { success: boolean, data?: Array, error?: string }
         */
        readServers: () => ipcRenderer.invoke("storage:readServers"),
        
        /**
         * Écrire les serveurs dans le fichier chiffré
         * 
         * @param {Array} servers - Liste des serveurs à sauvegarder
         * @returns {Promise<Object>} - { success: boolean, error?: string }
         */
        writeServers: (servers) => ipcRenderer.invoke("storage:writeServers", servers),
        
        /**
         * Lire les credentials depuis le fichier chiffré
         * 
         * @returns {Promise<Object>} - { success: boolean, data?: Array, error?: string }
         */
        readCredentials: () => ipcRenderer.invoke("storage:readCredentials"),
        
        /**
         * Écrire les credentials dans le fichier chiffré
         * 
         * @param {Array} credentials - Liste des credentials à sauvegarder
         * @returns {Promise<Object>} - { success: boolean, error?: string }
         */
        writeCredentials: (credentials) => ipcRenderer.invoke("storage:writeCredentials", credentials),
    },
});