// Kiosk shell for the ticket UI: serves the CRA build/ folder on a local port and shows it
// fullscreen. Replaces the old "serve -s build" + Chrome --kiosk pair. The Arduino API
// (server.js) still runs separately under plain Node: its serialport native module does not
// build against Electron.
const { app, BrowserWindow, powerSaveBlocker } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const DEV = process.argv.includes('--dev');
const BUILD_DIR = path.join(__dirname, '..', 'build');
const INDEX = path.join(BUILD_DIR, 'index.html');

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Maps a request path to a file in build/. Anything that isn't a real file (including paths
// that try to climb out of build/) gets index.html, so BrowserRouter routes like /ticket load.
function resolveFile(urlPath) {
  const file = path.join(BUILD_DIR, decodeURIComponent(urlPath.split('?')[0]));
  const inside = file.startsWith(BUILD_DIR + path.sep);
  return inside && fs.existsSync(file) && fs.statSync(file).isFile() ? file : INDEX;
}

function serveBuild() {
  const server = http.createServer((req, res) => {
    const file = resolveFile(req.url);
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  // Port 0 = any free port, so it can't clash with a dev server or a leftover "serve" task.
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

if (require.main === module && !process.versions.electron) {
  // `node electron/main.js`: self-check of the path mapping (needs `npm run build` first).
  const assert = require('assert');
  assert.strictEqual(resolveFile('/'), INDEX);
  assert.strictEqual(resolveFile('/ticketdisplay'), INDEX, 'app routes fall back to index.html');
  assert.strictEqual(resolveFile('/../package.json'), INDEX, 'cannot read outside build/');
  assert.strictEqual(resolveFile('/favicon.ico?v=1'), path.join(BUILD_DIR, 'favicon.ico'));
  console.log('ok');
} else {
  // Same switches the Chrome kiosk task used.
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  app.commandLine.appendSwitch('disable-pinch');

  app.whenReady().then(async () => {
    if (!fs.existsSync(INDEX)) {
      console.error(`No UI build at ${INDEX}. Run "npm run build" first.`);
      app.exit(1);
      return;
    }
    const port = await serveBuild();
    const win = new BrowserWindow({
      kiosk: !DEV,
      frame: DEV,
      alwaysOnTop: !DEV,
      autoHideMenuBar: true,
      backgroundColor: '#000000',
    });
    win.loadURL(`http://127.0.0.1:${port}/`);

    // Unattended: keep the display on, and reload instead of leaving a dead screen.
    powerSaveBlocker.start('prevent-display-sleep');
    win.webContents.on('render-process-gone', (_e, details) => {
      console.error(`Renderer gone (${details.reason}), reloading`);
      win.reload();
    });
  });

  app.on('window-all-closed', () => app.quit());
}
