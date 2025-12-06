/**
 * MODULE DE STOCKAGE DE FICHIERS
 * 
 * Ce module gère le stockage persistant des données dans ~/.santu-connect/
 * Les fichiers sont stockés en JSON chiffré pour la sécurité.
 * 
 * Structure:
 * ~/.santu-connect/
 *   ├── servers.encrypted.json
 *   └── credentials.encrypted.json
 */

const path = require("path");
const os = require("os");
const fs = require("fs").promises;
const { encryptData, decryptData } = require("./encryption");

/**
 * Chemin du dossier de stockage persistant
 * Utilise ~/.santu-connect/ pour garantir la persistance même après désinstallation
 */
const STORAGE_DIR = path.join(os.homedir(), ".santu-connect");

/**
 * Chemins des fichiers de données
 */
const SERVERS_FILE = path.join(STORAGE_DIR, "servers.encrypted.json");
const CREDENTIALS_FILE = path.join(STORAGE_DIR, "credentials.encrypted.json");

/**
 * Assure que le dossier de stockage existe
 * Crée le dossier ~/.santu-connect/ s'il n'existe pas
 * 
 * @returns {Promise<void>}
 */
async function ensureStorageDir() {
  try {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
  } catch (error) {
    console.error("Erreur lors de la création du dossier de stockage:", error);
    throw new Error("Impossible de créer le dossier de stockage");
  }
}

/**
 * Lit et déchiffre un fichier de données
 * 
 * @param {string} filePath - Chemin du fichier à lire
 * @returns {Promise<any>} Données déchiffrées (tableau vide si le fichier n'existe pas)
 */
async function readEncryptedFile(filePath) {
  try {
    // Vérifier si le fichier existe
    try {
      await fs.access(filePath);
    } catch {
      // Fichier n'existe pas, retourner un tableau vide
      return [];
    }
    
    // Lire le fichier
    const encryptedContent = await fs.readFile(filePath, "utf8");
    
    // Si le fichier est vide, retourner un tableau vide
    if (!encryptedContent.trim()) {
      return [];
    }
    
    // Déchiffrer les données
    const decryptedData = decryptData(encryptedContent);
    
    // S'assurer que c'est un tableau
    return Array.isArray(decryptedData) ? decryptedData : [];
  } catch (error) {
    console.error(`Erreur lors de la lecture du fichier ${filePath}:`, error);
    // Si erreur de déchiffrement, retourner un tableau vide plutôt que de planter
    if (error.message.includes("déchiffrer")) {
      console.warn("Les données semblent corrompues ou créées sur une autre machine. Retour d'un tableau vide.");
      return [];
    }
    throw error;
  }
}

/**
 * Chiffre et écrit des données dans un fichier
 * 
 * @param {string} filePath - Chemin du fichier à écrire
 * @param {any} data - Données à chiffrer et sauvegarder
 * @returns {Promise<void>}
 */
async function writeEncryptedFile(filePath, data) {
  try {
    // Assurer que le dossier existe
    await ensureStorageDir();
    
    // Chiffrer les données
    const encryptedContent = encryptData(data);
    
    // Écrire le fichier
    await fs.writeFile(filePath, encryptedContent, "utf8");
  } catch (error) {
    console.error(`Erreur lors de l'écriture du fichier ${filePath}:`, error);
    throw error;
  }
}

/**
 * Lit les serveurs depuis le fichier chiffré
 * 
 * @returns {Promise<Array>} Liste des serveurs
 */
async function readServers() {
  return readEncryptedFile(SERVERS_FILE);
}

/**
 * Écrit les serveurs dans le fichier chiffré
 * 
 * @param {Array} servers - Liste des serveurs à sauvegarder
 * @returns {Promise<void>}
 */
async function writeServers(servers) {
  return writeEncryptedFile(SERVERS_FILE, servers);
}

/**
 * Lit les credentials depuis le fichier chiffré
 * 
 * @returns {Promise<Array>} Liste des credentials
 */
async function readCredentials() {
  return readEncryptedFile(CREDENTIALS_FILE);
}

/**
 * Écrit les credentials dans le fichier chiffré
 * 
 * @param {Array} credentials - Liste des credentials à sauvegarder
 * @returns {Promise<void>}
 */
async function writeCredentials(credentials) {
  return writeEncryptedFile(CREDENTIALS_FILE, credentials);
}

/**
 * Obtient le chemin du dossier de stockage (pour debug/info)
 * 
 * @returns {string} Chemin du dossier de stockage
 */
function getStoragePath() {
  return STORAGE_DIR;
}

module.exports = {
  readServers,
  writeServers,
  readCredentials,
  writeCredentials,
  getStoragePath,
  ensureStorageDir
};

