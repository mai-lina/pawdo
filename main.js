const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

// Gleicher Datenordner in Entwicklung und als .exe (sonst wären die Todos getrennt)
// Interne Namen (Ordner, IDs, Speicher-Schlüssel) bleiben „todo-katze“, damit Daten und Autostart erhalten bleiben
app.setPath('userData', path.join(app.getPath('appData'), 'todo-katze'));
app.setAppUserModelId('com.mailina.todokatze');

// Eingeklappt = nur der runde Knopf, ausgeklappt = Panel (Knopf sitzt an derselben Stelle unten rechts)
const SIZE = { closed: { w: 64, h: 64 }, open: { w: 336, h: 546 } };
let win, tray, isOpen = false, blurAt = 0;

// ---- kleine Einstellungen (Autostart) ----
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
function loadSettings() { try { return JSON.parse(fs.readFileSync(settingsFile, 'utf8')); } catch { return {}; } }
function saveSettings(s) { fs.mkdirSync(path.dirname(settingsFile), { recursive: true }); fs.writeFileSync(settingsFile, JSON.stringify(s)); }
let settings = { autostart: true, sound: true, ...loadSettings() };

function applyAutostart() {
  if (!app.isPackaged) return; // nur die fertige .exe in den Autostart
  const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  app.setLoginItemSettings({ openAtLogin: settings.autostart, path: exe });
}

// Anker = untere rechte Ecke des Knopfs (Bildschirmkoordinaten). Standard: unten rechts über der Taskleiste.
function defaultAnchor() { const wa = screen.getPrimaryDisplay().workArea; return { x: wa.x + wa.width, y: wa.y + wa.height - 6 }; }
function anchor() { return settings.anchor || defaultAnchor(); }
// Fenster an den Anker setzen; ragt es aus dem Bildschirm, wird es hineingeschoben
function fit(x, y, w, h) {
  const wa = screen.getDisplayNearestPoint({ x: Math.round(x + w / 2), y: Math.round(y + h / 2) }).workArea;
  return { x: Math.round(Math.min(Math.max(x, wa.x), wa.x + wa.width - w)), y: Math.round(Math.min(Math.max(y, wa.y), wa.y + wa.height - h)), width: w, height: h };
}
function place(size) {
  const a = anchor();
  win.setBounds(fit(a.x - size.w, a.y - size.h, size.w, size.h));
}

function createWindow() {
  win = new BrowserWindow({
    width: SIZE.closed.w, height: SIZE.closed.h,
    frame: false, transparent: true, resizable: false, movable: false,
    alwaysOnTop: true, skipTaskbar: true, hasShadow: false, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  place(SIZE.closed);
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.once('ready-to-show', () => win.showInactive());
  // woanders hingeklickt -> Panel fährt ein
  win.on('blur', () => { if (isOpen) { blurAt = Date.now(); win.webContents.send('panel:blur'); } });
}

ipcMain.handle('panel:open', () => { isOpen = true; place(SIZE.open); win.focus(); });
ipcMain.handle('panel:close', () => { isOpen = false; place(SIZE.closed); });
ipcMain.handle('sound:get', () => settings.sound);

// Knopf mit gedrückter Maustaste verschieben: das Fenster folgt der Maus
let drag = null;
ipcMain.on('drag:start', () => { drag = { cur: screen.getCursorScreenPoint(), b: win.getBounds() }; });
ipcMain.on('drag:move', () => {
  if (!drag) return;
  const c = screen.getCursorScreenPoint();
  win.setBounds({ x: drag.b.x + c.x - drag.cur.x, y: drag.b.y + c.y - drag.cur.y, width: drag.b.width, height: drag.b.height });
});
ipcMain.on('drag:end', () => {
  if (!drag) return;
  drag = null;
  const b = fit(...Object.values(win.getBounds()).slice(0, 4)); // erst in den Bildschirm schieben
  win.setBounds(b);
  settings.anchor = { x: b.x + b.width, y: b.y + b.height }; saveSettings(settings);
});

function buildMenu() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Ein-/Ausfahren', click: () => win.webContents.send('panel:toggle') },
    { label: 'Mit Windows starten', type: 'checkbox', checked: settings.autostart, enabled: app.isPackaged,
      click: (item) => { settings.autostart = item.checked; saveSettings(settings); applyAutostart(); } },
    { label: 'Töne', type: 'checkbox', checked: settings.sound,
      click: (item) => { settings.sound = item.checked; saveSettings(settings); win.webContents.send('sound:set', item.checked); } },
    { label: 'Position zurücksetzen', click: () => { delete settings.anchor; saveSettings(settings); place(isOpen ? SIZE.open : SIZE.closed); } },
    { type: 'separator' },
    { label: 'Beenden', click: () => app.quit() },
  ]));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(() => {
    createWindow();
    applyAutostart();
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png')));
    tray.setToolTip('Pawdo');
    tray.on('click', () => { if (Date.now() - blurAt > 400) win.webContents.send('panel:toggle'); });
    buildMenu();
    screen.on('display-metrics-changed', () => place(isOpen ? SIZE.open : SIZE.closed));
  });
}
