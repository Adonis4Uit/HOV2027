// The only bridge between the pages and the computer: open a link in the default browser, retry after offline.
"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("hovDesktop", {
  openExternal: (url) => ipcRenderer.send("hov:open", String(url)),
  retry: (url) => ipcRenderer.send("hov:retry", String(url || "")),
});
