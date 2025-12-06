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
        create: () => ipcRenderer.invoke("terminal:create"),
        write: (data) => ipcRenderer.send("terminal:write", data),
        resize: (cols, rows) => ipcRenderer.send("terminal:resize", { cols, rows }),
        onData: (callback) => {
            ipcRenderer.on("terminal:data", (event, data) => callback(data));
        },
        onExit: (callback) => {
            ipcRenderer.on("terminal:exit", (event, code) => callback(code));
        },
        removeAllListeners: (channel) => {
            ipcRenderer.removeAllListeners(channel);
        }
    },
});