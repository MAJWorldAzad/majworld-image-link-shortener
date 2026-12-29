const { app, BrowserWindow, dialog } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
let server;
function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 850, minWidth: 850, minHeight: 650,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  win.loadURL("http://localhost:3000");
}
app.whenReady().then(() => {
  server = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", DATA_DIR: path.join(app.getPath("userData"), "data"), PORT: "3000", ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "ChangeThisPassword123!" },
    stdio: "ignore",
    windowsHide: true
  });
  let tries = 0;
  const timer = setInterval(async () => {
    tries++;
    try {
      const response = await fetch("http://localhost:3000/health");
      if (response.ok) { clearInterval(timer); createWindow(); }
    } catch {}
    if (tries > 30) {
      clearInterval(timer);
      dialog.showErrorBox("Server Error", "লোকাল সার্ভার চালু করা যায়নি। আবার চেষ্টা করুন।");
      app.quit();
    }
  }, 500);
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("before-quit", () => { if (server && !server.killed) server.kill(); });
