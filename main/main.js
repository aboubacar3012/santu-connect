const { app, BrowserWindow, ipcMain } = require("electron");
const serve = require("electron-serve");
const path = require("path");
const pty = require("node-pty");

const appServe = app.isPackaged ? serve({
  directory: path.join(__dirname, "../out")
}) : null;

// Map pour stocker les instances PTY par onglet (tabId)
const ptyProcesses = new Map();
let mainWindow = null;

const createWindow = () => {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    minWidth: 600,
    minHeight: 400,
    backgroundColor: "#1e1e1e",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow = win;

  // Afficher la fenêtre en plein écran par défaut
  win.maximize();

  if (app.isPackaged) {
    appServe(win).then(() => {
      win.loadURL("app://-");
    });
  } else {
    win.loadURL("http://localhost:3000");
    // win.webContents.openDevTools();
    win.webContents.on("did-fail-load", (e, code, desc) => {
      win.webContents.reloadIgnoringCache();
    });
  }
}

app.on("ready", () => {
    createWindow();
});

app.on("window-all-closed", () => {
    if(process.platform !== "darwin"){
        app.quit();
    }
});

// Handler IPC pour créer le terminal PTY
ipcMain.handle("terminal:create", (event, tabId) => {
    try {
        // Si un terminal existe déjà pour cet onglet, le fermer d'abord
        const existingProcess = ptyProcesses.get(tabId);
        if (existingProcess) {
            existingProcess.kill();
            ptyProcesses.delete(tabId);
        }

        // Déterminer le shell selon l'OS
        let shell = process.platform === "win32" ? "powershell.exe" : process.env.SHELL || "/bin/bash";
        let args = [];
        
        // Pour Zsh, utiliser les options -i (interactive) et -l (login) pour charger la config
        if (shell.includes("zsh")) {
            args = ["-i", "-l"];
        } else if (shell.includes("bash")) {
            args = ["-i", "-l"];
        }
        
        // Créer l'environnement avec les variables nécessaires
        const env = {
            ...process.env,
            TERM: "xterm-256color",
            COLORTERM: "truecolor"
        };
        
        // Créer le processus PTY pour cet onglet spécifique
        const ptyProcess = pty.spawn(shell, args, {
            name: "xterm-256color",
            cols: 80,
            rows: 24,
            cwd: process.env.HOME || process.env.USERPROFILE || process.cwd(),
            env: env
        });

        // Stocker le processus avec son tabId
        ptyProcesses.set(tabId, ptyProcess);

        // Écouter les données du terminal et les envoyer au renderer avec le tabId
        ptyProcess.onData((data) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send("terminal:data", { tabId, data });
            }
        });

        // Gérer la fermeture du terminal
        ptyProcess.onExit((code) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send("terminal:exit", { tabId, code });
            }
            ptyProcesses.delete(tabId);
        });

        return { success: true };
    } catch (error) {
        console.error("Error creating PTY:", error);
        return { success: false, error: error.message };
    }
});

// Handler pour écrire dans le terminal
ipcMain.on("terminal:write", (event, { tabId, data }) => {
    const ptyProcess = ptyProcesses.get(tabId);
    if (ptyProcess) {
        ptyProcess.write(data);
    }
});

// Handler pour redimensionner le terminal
ipcMain.on("terminal:resize", (event, { tabId, cols, rows }) => {
    const ptyProcess = ptyProcesses.get(tabId);
    if (ptyProcess) {
        try {
            ptyProcess.resize(cols, rows);
        } catch (error) {
            console.error("Error resizing terminal:", error);
        }
    }
});

// Handler pour fermer un terminal spécifique
ipcMain.on("terminal:close", (event, tabId) => {
    const ptyProcess = ptyProcesses.get(tabId);
    if (ptyProcess) {
        ptyProcess.kill();
        ptyProcesses.delete(tabId);
    }
});

// Nettoyer tous les processus PTY à la fermeture de l'application
app.on("before-quit", () => {
    ptyProcesses.forEach((ptyProcess) => {
        ptyProcess.kill();
    });
    ptyProcesses.clear();
});