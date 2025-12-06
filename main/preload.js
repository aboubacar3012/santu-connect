const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
    on: (channel, callback) => {
        ipcRenderer.on(channel, callback);
    },
    send: (channel, args) => {
        ipcRenderer.send(channel, args);
    },
    // APIs spécifiques au terminal
    terminal: {
        create: (tabId) => ipcRenderer.invoke("terminal:create", tabId),
        write: (tabId, data) => ipcRenderer.send("terminal:write", { tabId, data }),
        resize: (tabId, cols, rows) => ipcRenderer.send("terminal:resize", { tabId, cols, rows }),
        close: (tabId) => ipcRenderer.send("terminal:close", tabId),
        onData: (callback) => {
            ipcRenderer.on("terminal:data", (event, { tabId, data }) => callback(tabId, data));
        },
        onExit: (callback) => {
            ipcRenderer.on("terminal:exit", (event, { tabId, code }) => callback(tabId, code));
        },
        removeAllListeners: (channel) => {
            ipcRenderer.removeAllListeners(channel);
        }
    },
});