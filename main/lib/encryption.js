/**
 * MODULE DE CHIFFREMENT
 * 
 * Ce module fournit les fonctions de chiffrement/déchiffrement pour les données sensibles.
 * Utilise AES-256-GCM (Galois/Counter Mode) pour un chiffrement authentifié.
 * 
 * La clé de chiffrement est dérivée d'un identifiant unique de la machine,
 * garantissant que seules les données créées sur cette machine peuvent être déchiffrées.
 */

const crypto = require("crypto");
const os = require("os");

/**
 * Génère un identifiant unique de la machine
 * Combine plusieurs facteurs pour créer un identifiant stable et unique
 * 
 * @returns {string} Identifiant unique de la machine
 */
function getMachineIdentifier() {
  // Combiner plusieurs facteurs pour créer un identifiant unique
  const hostname = os.hostname();
  const platform = os.platform();
  const arch = os.arch();
  const homedir = os.homedir();
  
  // Créer un identifiant composite
  const identifier = `${platform}-${arch}-${hostname}-${homedir}`;
  
  return identifier;
}

/**
 * Génère la clé de chiffrement à partir de l'identifiant de la machine
 * Utilise PBKDF2 pour dériver une clé de 32 bytes (256 bits) pour AES-256
 * 
 * @returns {Buffer} Clé de chiffrement de 32 bytes
 */
function getEncryptionKey() {
  const machineId = getMachineIdentifier();
  const salt = "santu-connect-encryption-salt-v1";
  
  // Dériver la clé avec PBKDF2 (100,000 itérations pour la sécurité)
  const key = crypto.pbkdf2Sync(machineId, salt, 100000, 32, "sha256");
  
  return key;
}

/**
 * Chiffre un objet JSON avec AES-256-GCM
 * 
 * @param {any} data - Données à chiffrer (sera converti en JSON)
 * @returns {string} Données chiffrées encodées en base64
 */
function encryptData(data) {
  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(16); // Initialization Vector (16 bytes pour AES)
    
    // Créer le cipher en mode GCM (Galois/Counter Mode)
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    
    // Chiffrer les données JSON
    const jsonData = JSON.stringify(data);
    const encrypted = Buffer.concat([
      cipher.update(jsonData, "utf8"),
      cipher.final()
    ]);
    
    // Récupérer le tag d'authentification (16 bytes)
    const authTag = cipher.getAuthTag();
    
    // Combiner IV + AuthTag + Données chiffrées
    // Format: [IV (16 bytes)][AuthTag (16 bytes)][Encrypted Data]
    const result = Buffer.concat([iv, authTag, encrypted]);
    
    // Encoder en base64 pour faciliter le stockage
    return result.toString("base64");
  } catch (error) {
    console.error("Erreur lors du chiffrement:", error);
    throw new Error("Impossible de chiffrer les données");
  }
}

/**
 * Déchiffre des données chiffrées avec AES-256-GCM
 * 
 * @param {string} encryptedData - Données chiffrées encodées en base64
 * @returns {any} Données déchiffrées (objet JavaScript)
 */
function decryptData(encryptedData) {
  try {
    const key = getEncryptionKey();
    
    // Décoder depuis base64
    const buffer = Buffer.from(encryptedData, "base64");
    
    // Extraire les composants
    const iv = buffer.slice(0, 16); // 16 premiers bytes = IV
    const authTag = buffer.slice(16, 32); // 16 bytes suivants = AuthTag
    const encrypted = buffer.slice(32); // Le reste = données chiffrées
    
    // Créer le decipher en mode GCM
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag); // Définir le tag d'authentification
    
    // Déchiffrer les données
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);
    
    // Parser le JSON et retourner l'objet
    return JSON.parse(decrypted.toString("utf8"));
  } catch (error) {
    console.error("Erreur lors du déchiffrement:", error);
    throw new Error("Impossible de déchiffrer les données. Les données peuvent être corrompues ou créées sur une autre machine.");
  }
}

module.exports = {
  encryptData,
  decryptData,
  getMachineIdentifier
};

