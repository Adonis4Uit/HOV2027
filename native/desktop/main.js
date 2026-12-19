// House of Venus for Windows and Linux (Electron): the boutique houseofvenus.pl and the HOV Venus App
// (/hovapp) in their own window. The pages are the live site; this file only adds the window, a menu,
// the offline page, external links in the default browser and a check for new versions.
"use strict";
const { app, BrowserWindow, Menu, shell, ipcMain, session, dialog, clipboard, net } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const SITE = "https://houseofvenus.pl";
const HOSTS = new Set(["houseofvenus.pl", "www.houseofvenus.pl"]);
// Sign-in and payment pages that must open inside the window (they come back to the site when done).
const INSIDE = [/(^|\.)accounts\.google\.com$/, /(^|\.)facebook\.com$/, /(^|\.)appleid\.apple\.com$/, /\.supabase\.co$/, /(^|\.)stripe\.com$/, /(^|\.)przelewy24\.pl$/];
const RELEASES = "https://api.github.com/repos/Adonis4Uit/HOV2027/releases?per_page=20";
const VERSION = app.getVersion();

// ---------- settings (start page, window size) ----------
const SETTINGS = () => path.join(app.getPath("userData"), "settings.json");
let cfg = { start: "site", last: "", bounds: null, max: false, zoom: 0, skip: "" };
try { cfg = { ...cfg, ...JSON.parse(fs.readFileSync(SETTINGS(), "utf8")) }; } catch { /* first run */ }
const save = () => { try { fs.writeFileSync(SETTINGS(), JSON.stringify(cfg, null, 2)); } catch { /* read-only */ } };

// ---------- texts (Polish first, like the site) ----------
const LANG = (() => { const l = (app.getLocale() || "pl").slice(0, 2); return ["en", "it"].includes(l) ? l : "pl"; })();
const TX = {
  pl: { site: "Butik House of Venus", app: "HOV Venus App", go: "Przejdź", back: "Wstecz", fwd: "Dalej", reload: "Odśwież", home: "Strona główna", view: "Widok", zin: "Powiększ", zout: "Pomniejsz", zreset: "Rozmiar domyślny", full: "Pełny ekran", page: "Strona", browser: "Otwórz w przeglądarce", copy: "Kopiuj adres", start: "Przy uruchomieniu otwórz", sSite: "Butik", sApp: "HOV Venus App", sLast: "Ostatnią stronę", help: "Pomoc", upd: "Sprawdź aktualizacje", about: "O aplikacji", newv: "Jest nowa wersja", newd: (v) => `House of Venus ${v} jest gotowa. Pobrać ją teraz?`, dl: "Pobierz", later: "Później", skip: "Pomiń tę wersję", uptodate: "Masz najnowszą wersję.", ver: "Wersja", window: "Okno", quit: "Zakończ" },
  en: { site: "House of Venus boutique", app: "HOV Venus App", go: "Go", back: "Back", fwd: "Forward", reload: "Reload", home: "Home page", view: "View", zin: "Zoom in", zout: "Zoom out", zreset: "Actual size", full: "Full screen", page: "Page", browser: "Open in the browser", copy: "Copy address", start: "On start open", sSite: "The boutique", sApp: "HOV Venus App", sLast: "The last page", help: "Help", upd: "Check for updates", about: "About", newv: "A new version is ready", newd: (v) => `House of Venus ${v} is ready. Download it now?`, dl: "Download", later: "Later", skip: "Skip this version", uptodate: "You have the latest version.", ver: "Version", window: "Window", quit: "Quit" },
  it: { site: "Boutique House of Venus", app: "HOV Venus App", go: "Vai", back: "Indietro", fwd: "Avanti", reload: "Ricarica", home: "Pagina iniziale", view: "Vista", zin: "Ingrandisci", zout: "Riduci", zreset: "Dimensione normale", full: "Schermo intero", page: "Pagina", browser: "Apri nel browser", copy: "Copia l'indirizzo", start: "All'avvio apri", sSite: "La boutique", sApp: "HOV Venus App", sLast: "L'ultima pagina", help: "Aiuto", upd: "Controlla aggiornamenti", about: "Informazioni", newv: "C'è una nuova versione", newd: (v) => `House of Venus ${v} è pronta. La scarichi adesso?`, dl: "Scarica", later: "Più tardi", skip: "Salta questa versione", uptodate: "Hai già la versione più recente.", ver: "Versione", window: "Finestra", quit: "Esci" },
}[LANG];

const ours = (u) => { try { return HOSTS.has(new URL(u).hostname); } catch { return false; } };
const inside = (u) => { try { const h = new URL(u).hostname; return HOSTS.has(h) || INSIDE.some((r) => r.test(h)); } catch { return false; } };
const startUrl = () => (cfg.start === "app" ? `${SITE}/hovapp` : cfg.start === "last" && ours(cfg.last) ? cfg.last : SITE);

let win = null;

function createWindow() {
  const b = cfg.bounds || { width: 1280, height: 860 };
  win = new BrowserWindow({
    ...b,
    minWidth: 380,
    minHeight: 560,
    show: false,
    backgroundColor: "#0c0b0d",
    title: "House of Venus",
    icon: path.join(__dirname, "icon.png"),
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });
  if (cfg.max) win.maximize();
  win.once("ready-to-show", () => win.show());

  const wc = win.webContents;
  // The site recognises the computer app by «HOVDesktop/» (no install offers, data-native="desktop"); the word
  // «Electron» is left out so sign-in pages treat the window like the browser it is.
  const ua = wc.getUserAgent().replace(/\s?Electron\/\S+/, "").replace(/\s?house-of-venus\S*/i, "");
  wc.setUserAgent(`${ua} HOVDesktop/${VERSION} (${process.platform === "win32" ? "Windows" : "Linux"})`);

  wc.setWindowOpenHandler(({ url }) => {
    if (inside(url)) { wc.loadURL(url); return { action: "deny" }; }
    if (/^https?:|^mailto:|^tel:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (e, url) => {
    if (url.startsWith("file:") || inside(url)) return;
    e.preventDefault();
    if (/^https?:|^mailto:|^tel:/.test(url)) shell.openExternal(url);
  });
  wc.on("did-fail-load", (_e, code, _desc, url, isMain) => {
    if (!isMain || code === -3) return; // -3 = aborted by a newer navigation
    wc.loadFile(path.join(__dirname, "offline.html"), { query: { u: url || startUrl(), l: LANG } });
  });
  wc.on("did-navigate", (_e, url) => { if (ours(url)) { cfg.last = url; save(); } });
  wc.on("did-navigate-in-page", (_e, url) => { if (ours(url)) { cfg.last = url; save(); } });
  wc.on("zoom-changed", (_e, dir) => { cfg.zoom = Math.max(-3, Math.min(4, cfg.zoom + (dir === "in" ? 0.5 : -0.5))); wc.setZoomLevel(cfg.zoom); save(); });
  wc.on("did-finish-load", () => wc.setZoomLevel(cfg.zoom || 0));
  // Back and forward with the mouse's side buttons.
  win.on("app-command", (_e, cmd) => {
    if (cmd === "browser-backward" && wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
    if (cmd === "browser-forward" && wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
  });
  const keep = () => { if (!win) return; cfg.max = win.isMaximized(); if (!cfg.max && !win.isFullScreen()) cfg.bounds = win.getBounds(); save(); };
  win.on("resize", keep);
  win.on("move", keep);
  win.on("closed", () => { win = null; });

  wc.loadURL(startUrl());
}

function setStart(v) { cfg.start = v; save(); buildMenu(); }

function buildMenu() {
  const wc = () => win && win.webContents;
  const go = (u) => wc() && wc().loadURL(u);
  const tpl = [
    {
      label: "House of Venus",
      submenu: [
        { label: TX.site, accelerator: "CmdOrCtrl+1", click: () => go(SITE) },
        { label: TX.app, accelerator: "CmdOrCtrl+2", click: () => go(`${SITE}/hovapp`) },
        { type: "separator" },
        { label: TX.start, submenu: [
          { label: TX.sSite, type: "radio", checked: cfg.start === "site", click: () => setStart("site") },
          { label: TX.sApp, type: "radio", checked: cfg.start === "app", click: () => setStart("app") },
          { label: TX.sLast, type: "radio", checked: cfg.start === "last", click: () => setStart("last") },
        ] },
        { type: "separator" },
        { label: TX.quit, role: "quit" },
      ],
    },
    {
      label: TX.page,
      submenu: [
        { label: TX.back, accelerator: "Alt+Left", click: () => wc()?.navigationHistory.canGoBack() && wc().navigationHistory.goBack() },
        { label: TX.fwd, accelerator: "Alt+Right", click: () => wc()?.navigationHistory.canGoForward() && wc().navigationHistory.goForward() },
        { label: TX.reload, accelerator: "F5", click: () => wc()?.reload() },
        { label: TX.reload, accelerator: "CmdOrCtrl+R", visible: false, click: () => wc()?.reload() },
        { type: "separator" },
        { label: TX.browser, click: () => { const u = wc()?.getURL(); if (u && /^https?:/.test(u)) shell.openExternal(u); } },
        { label: TX.copy, click: () => { const u = wc()?.getURL(); if (u) clipboard.writeText(u); } },
      ],
    },
    {
      label: TX.view,
      submenu: [
        { label: TX.zin, accelerator: "CmdOrCtrl+=", click: () => { cfg.zoom = Math.min(4, cfg.zoom + 0.5); wc()?.setZoomLevel(cfg.zoom); save(); } },
        { label: TX.zin, accelerator: "CmdOrCtrl+Plus", visible: false, click: () => { cfg.zoom = Math.min(4, cfg.zoom + 0.5); wc()?.setZoomLevel(cfg.zoom); save(); } },
        { label: TX.zout, accelerator: "CmdOrCtrl+-", click: () => { cfg.zoom = Math.max(-3, cfg.zoom - 0.5); wc()?.setZoomLevel(cfg.zoom); save(); } },
        { label: TX.zreset, accelerator: "CmdOrCtrl+0", click: () => { cfg.zoom = 0; wc()?.setZoomLevel(0); save(); } },
        { type: "separator" },
        { label: TX.full, accelerator: "F11", click: () => win && win.setFullScreen(!win.isFullScreen()) },
      ],
    },
    {
      label: TX.help,
      submenu: [
        { label: TX.upd, click: () => checkUpdate(true) },
        { label: TX.about, click: () => dialog.showMessageBox(win, { type: "info", title: "House of Venus", message: "House of Venus", detail: `${TX.ver} ${VERSION}\n${SITE}`, icon: path.join(__dirname, "icon.png") }) },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

// ---------- new versions (from the repository's releases, tags native-vX.Y.Z) ----------
const newer = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function checkUpdate(manual) {
  try {
    const r = await net.fetch(RELEASES, { headers: { accept: "application/vnd.github+json", "user-agent": `HOVDesktop/${VERSION}` } });
    if (!r.ok) throw new Error(String(r.status));
    const list = await r.json();
    const rel = list.find((x) => /^native-v\d+\.\d+\.\d+$/.test(x.tag_name) && !x.draft && !x.prerelease);
    const v = rel && rel.tag_name.replace("native-v", "");
    if (!v || !newer(v, VERSION) || (!manual && cfg.skip === v)) {
      if (manual) dialog.showMessageBox(win, { type: "info", message: TX.uptodate, detail: `${TX.ver} ${VERSION}` });
      return;
    }
    const want = process.platform === "win32" ? /Setup.*\.exe$/ : /\.AppImage$/;
    const asset = (rel.assets || []).find((a) => want.test(a.name));
    const { response } = await dialog.showMessageBox(win, { type: "info", buttons: [TX.dl, TX.later, TX.skip], defaultId: 0, cancelId: 1, message: TX.newv, detail: TX.newd(v) });
    if (response === 0) shell.openExternal(asset ? asset.browser_download_url : rel.html_url);
    if (response === 2) { cfg.skip = v; save(); }
  } catch (e) {
    if (manual) dialog.showMessageBox(win, { type: "warning", message: TX.upd, detail: String(e && e.message || e) });
  }
}

// ---------- start ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    // Camera (self scanner), notifications, clipboard and full screen only for House of Venus itself.
    const okPerm = new Set(["media", "notifications", "clipboard-sanitized-write", "fullscreen", "geolocation"]);
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb, details) => cb(okPerm.has(perm) && ours(details.requestingUrl || wc.getURL())));
    session.defaultSession.setPermissionCheckHandler((_wc, perm, origin) => okPerm.has(perm) && ours(origin));
    ipcMain.on("hov:open", (_e, url) => { if (typeof url === "string" && /^(https?:|mailto:|tel:)/.test(url)) shell.openExternal(url); });
    ipcMain.on("hov:retry", (_e, url) => { if (win) win.webContents.loadURL(ours(url) ? url : startUrl()); });
    buildMenu();
    createWindow();
    setTimeout(() => checkUpdate(false), 8000);
    app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on("window-all-closed", () => app.quit());
}
